const express = require('express');
const compression = require('compression');
const path = require('path');

const site = require('./data/site');
const services = require('./data/services');
const towns = require('./data/towns');
const images = require('./data/images');
const { sendLead } = require('./lib/ghl');

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('trust proxy', true);
app.disable('x-powered-by');
app.use(compression());
app.use(express.urlencoded({ extended: true, limit: '100kb' }));
app.use(express.json({ limit: '100kb' }));

// Canonical host (no www) + strip trailing slashes
app.use((req, res, next) => {
  const host = (req.headers.host || '').toLowerCase();
  const canon = new URL(site.url).host;
  // Send any custom-domain variant (apex/www) to the canonical host; leave *.railway.app alone for testing
  if (process.env.NODE_ENV === 'production' && host !== canon && host.endsWith('curranlandscapingllc.com')) return res.redirect(301, site.url + req.originalUrl);
  if (req.path.length > 1 && req.path.endsWith('/')) return res.redirect(301, req.path.slice(0, -1) + req.url.slice(req.path.length));
  next();
});
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '30d' }));

const svcBySlug = Object.fromEntries(services.map(s => [s.slug, s]));
const townBySlug = Object.fromEntries(towns.map(t => [t.slug, t]));
const img = key => images.byKey[key];
const assetVersion = (process.env.RAILWAY_GIT_COMMIT_SHA || String(Date.now())).slice(0, 8);
Object.assign(app.locals, { site, services, towns, images, img, svcBySlug, townBySlug, year: new Date().getFullYear(), assetVersion });

// ---------- schema ----------
const business = {
  '@type': ['LandscapingBusiness', 'HomeAndConstructionBusiness'],
  '@id': site.url + '/#business',
  name: site.name, url: site.url, telephone: '+1-508-317-0362', email: site.email,
  image: site.url + '/img/work/pea-stone-fire-pit-patio-cobblestone-border-1800.webp', logo: site.logo,
  slogan: site.motto,
  founder: { '@type': 'Person', name: site.owner },
  address: { '@type': 'PostalAddress', addressLocality: site.city, addressRegion: site.region, postalCode: site.zip, addressCountry: 'US' },
  geo: { '@type': 'GeoCoordinates', latitude: site.geo.lat, longitude: site.geo.lng },
  openingHoursSpecification: site.hoursSchema.map(h => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: h.days, opens: h.opens, closes: h.closes })),
  areaServed: towns.map(t => ({ '@type': 'City', name: `${t.name}, MA` })),
  sameAs: [site.facebook],
  hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Landscaping & Hardscaping Services', itemListElement: services.map(s => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.name, url: `${site.url}/services/${s.slug}` } })) },
  review: site.reviews.map(r => ({ '@type': 'Review', author: { '@type': 'Person', name: r.name }, reviewBody: r.text, reviewRating: { '@type': 'Rating', ratingValue: 5, bestRating: 5 } })),
  priceRange: '$$'
};
const crumbs = list => ({ '@type': 'BreadcrumbList', itemListElement: list.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: site.url + url })) });
const faqSchema = faqs => ({ '@type': 'FAQPage', mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
function render(res, view, opts) {
  const graph = [business].concat(opts.schema || []);
  res.render(view, Object.assign({ ogImage: null, noindex: false, crumbs: null }, opts, { schema: { '@context': 'https://schema.org', '@graph': graph } }));
}

const homeFaqs = [
  ['What areas does Curran Landscaping serve?', 'We are based in Bourne and serve the Upper Cape and South Shore: Bourne, Sandwich, Falmouth, Mashpee, Barnstable, Wareham, Plymouth, Marion, Mattapoisett, Carver and Rochester.'],
  ['Do you offer free estimates?', 'Yes. Call or text (508) 317-0362 or send a request through the website and we will set up a time to walk the property with you.'],
  ['What kinds of projects do you take on?', 'Paver and bluestone patios, walkways, fire pits, retaining walls, granite steps, cobblestone edging, grading and loam, sod, hydroseeding, planting and mulch beds, landscape design-build, and spring and fall cleanups.'],
  ['When is the best time to start a landscaping project?', 'Spring and fall are the busiest seasons for good reason, but hardscape work can be done most of the year as long as the ground is not frozen. Booking early gets you the best start date.']
];
app.locals.homeFaqs = homeFaqs;

// ---------- pages ----------
app.get('/', (req, res) => render(res, 'home', {
  title: 'Curran Landscaping | Patios, Hardscaping & Sod in Bourne, MA & Cape Cod',
  description: 'Bourne-based landscape construction: paver patios, fire pits, retaining walls, granite steps, grading, sod and planting across Cape Cod and the South Shore. Free estimates: (508) 317-0362.',
  canonical: '/', ogImage: '/img/work/pea-stone-fire-pit-patio-cobblestone-border-1800.webp',
  schema: [{ '@type': 'WebSite', name: site.name, url: site.url }, faqSchema(homeFaqs)]
}));

app.get('/services', (req, res) => render(res, 'services', {
  title: 'Landscaping & Hardscaping Services | Cape Cod & South Shore | Curran Landscaping',
  description: 'Patios, walkways, fire pits, retaining walls, granite steps, grading, sod, hydroseeding, planting, landscape design and cleanups from Curran Landscaping in Bourne, MA.',
  canonical: '/services', crumbs: [['Home', '/'], ['Services', '/services']],
  schema: [crumbs([['Home', '/'], ['Services', '/services']])]
}));

app.get('/services/:slug', (req, res, next) => {
  const s = svcBySlug[req.params.slug];
  if (!s) return next();
  const c = [['Home', '/'], ['Services', '/services'], [s.name, `/services/${s.slug}`]];
  render(res, 'service', {
    s, title: s.metaTitle, description: s.metaDescription, canonical: `/services/${s.slug}`, crumbs: c, ogImage: img(s.hero).src,
    schema: [crumbs(c), { '@type': 'Service', name: s.name, serviceType: s.name, description: s.metaDescription, provider: { '@id': site.url + '/#business' }, areaServed: towns.map(t => `${t.name}, MA`) }, faqSchema(s.faqs)]
  });
});

app.get('/service-areas', (req, res) => render(res, 'areas', {
  title: 'Service Areas | Landscaping in Bourne, Falmouth, Sandwich & the Upper Cape | Curran Landscaping',
  description: 'Curran Landscaping serves Bourne, Sandwich, Falmouth, Mashpee, Barnstable, Wareham, Plymouth, Marion, Mattapoisett, Carver and Rochester, MA.',
  canonical: '/service-areas', crumbs: [['Home', '/'], ['Service Areas', '/service-areas']],
  schema: [crumbs([['Home', '/'], ['Service Areas', '/service-areas']])]
}));

app.get('/service-areas/:slug', (req, res, next) => {
  const t = townBySlug[req.params.slug];
  if (!t) return next();
  const c = [['Home', '/'], ['Service Areas', '/service-areas'], [`${t.name}, MA`, `/service-areas/${t.slug}`]];
  render(res, 'town', {
    t, title: `Landscaping & Hardscaping in ${t.name}, MA | Patios, Sod & Walls | Curran Landscaping`,
    description: `Paver patios, fire pits, retaining walls, granite steps, grading, sod and planting in ${t.name}, MA${t.villages.length ? ' including ' + t.villages.slice(0, 3).join(', ') : ''}. Free estimates from Curran Landscaping: (508) 317-0362.`,
    canonical: `/service-areas/${t.slug}`, crumbs: c, ogImage: img(t.hero).src,
    schema: [crumbs(c), faqSchema(t.faqs)]
  });
});

// Service + town combo pages for the most-searched pairings (home-base services in every town)
app.get('/service-areas/:town/:svc', (req, res, next) => {
  const t = townBySlug[req.params.town], s = svcBySlug[req.params.svc];
  if (!t || !s) return next();
  const c = [['Home', '/'], ['Service Areas', '/service-areas'], [`${t.name}, MA`, `/service-areas/${t.slug}`], [s.name, `/service-areas/${t.slug}/${s.slug}`]];
  render(res, 'combo', {
    t, s, title: `${s.name} in ${t.name}, MA | Curran Landscaping`,
    description: `${s.name} in ${t.name}, Massachusetts${t.villages.length ? ' — ' + t.villages.slice(0, 3).join(', ') : ''}. ${s.short} Free estimates: (508) 317-0362.`,
    canonical: `/service-areas/${t.slug}/${s.slug}`, crumbs: c, ogImage: img(s.hero).src,
    schema: [crumbs(c), { '@type': 'Service', name: `${s.name} in ${t.name}, MA`, serviceType: s.name, provider: { '@id': site.url + '/#business' }, areaServed: { '@type': 'City', name: `${t.name}, MA` } }]
  });
});

app.get('/gallery', (req, res) => render(res, 'gallery', {
  title: 'Project Gallery | Patios, Fire Pits, Sod & Plantings | Curran Landscaping',
  description: 'Photos of real Curran Landscaping projects across Cape Cod: paver patios, fire pits, granite steps, cobblestone edging, sod lawns and planting beds.',
  canonical: '/gallery', crumbs: [['Home', '/'], ['Our Work', '/gallery']],
  schema: [crumbs([['Home', '/'], ['Our Work', '/gallery']])]
}));

app.get('/about', (req, res) => render(res, 'about', {
  title: 'About Curran Landscaping | David Curran | Bourne, MA Landscape Contractor',
  description: 'Curran Landscaping LLC is a Bourne, MA landscape and hardscape contractor led by owner David Curran. Craftsmanship, clean jobsites and straight answers.',
  canonical: '/about', crumbs: [['Home', '/'], ['About', '/about']], ogImage: img('curran-landscaping-fleet-bourne-ma').src,
  schema: [crumbs([['Home', '/'], ['About', '/about']])]
}));

app.get('/contact', (req, res) => render(res, 'contact', {
  title: 'Get a Free Estimate | Curran Landscaping | (508) 317-0362',
  description: 'Request a free landscaping or hardscaping estimate from Curran Landscaping in Bourne, MA. Call or text (508) 317-0362 or send your project details online.',
  canonical: '/contact', crumbs: [['Home', '/'], ['Free Estimate', '/contact']],
  preService: req.query.service || '', preTown: req.query.town || ''
}));

app.get('/thank-you', (req, res) => render(res, 'thanks', { title: 'Thank You | Curran Landscaping', description: 'Your request was received.', canonical: '/thank-you', noindex: true }));
app.get('/privacy-policy', (req, res) => render(res, 'privacy', { title: 'Privacy Policy | Curran Landscaping', description: 'Privacy policy for curranlandscapingllc.com.', canonical: '/privacy-policy', noindex: true }));

// ---------- lead form ----------
const hits = new Map();
function limited(ip) {
  const now = Date.now(), list = (hits.get(ip) || []).filter(t => now - t < 10 * 60e3);
  list.push(now); hits.set(ip, list);
  return list.length > 6;
}
const clip = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
app.post('/api/lead', async (req, res) => {
  const b = req.body || {};
  const wantsJson = (req.headers.accept || '').includes('application/json');
  const done = (ok, extra = {}) => wantsJson ? res.status(ok ? 200 : 400).json({ ok, ...extra }) : res.redirect(303, ok ? '/thank-you' : '/contact?error=1');
  if (b.company_website) return done(true); // honeypot
  if (limited(req.ip)) return done(false, { error: 'Too many requests — please call (508) 317-0362.' });
  let svcs = b.services || b['services[]'] || [];
  if (!Array.isArray(svcs)) svcs = [svcs];
  const allowed = new Set(services.map(s => s.name).concat(['Other']));
  const lead = {
    name: clip(b.name, 120), email: clip(b.email, 160), phone: clip(b.phone, 40),
    services: svcs.map(s => clip(s, 80)).filter(s => allowed.has(s)),
    town: clip(b.town, 80), address: clip(b.address, 200), timeline: clip(b.timeline, 60), budget: clip(b.budget, 60),
    message: clip(b.message, 4000), page: clip(b.page, 300) || '/',
    test: b.test_key && process.env.TEST_KEY && b.test_key === process.env.TEST_KEY
  };
  if (!lead.name || (!lead.phone && !lead.email)) return done(false, { error: 'Please add your name and a phone number or email.' });
  console.log('[lead]', JSON.stringify(lead));
  try {
    const r = await sendLead(lead);
    console.log('[lead] ghl', JSON.stringify(r));
    return done(true, lead.test ? { ghl: r } : {});
  } catch (e) {
    console.error('[lead] ghl failed', e.message);
    return done(true); // lead is logged; never show the visitor an error for a delivery problem
  }
});

// ---------- legacy URLs from the old GHL site ----------
const legacy = {
  '/home-7323': '/', '/home': '/',
  '/sod-and-hydroseeding-services': '/services/sod-installation',
  '/custom-hardscaping': '/services/fire-pits-outdoor-living',
  '/planting-and-mulch-bed-design': '/services/planting-mulch-beds',
  '/lawn-installation-grading-services': '/services/lawn-installation-grading',
  '/patio-and-walkway': '/services/patios-walkways',
  '/retaining-walls-stone-borders': '/services/retaining-walls-stone-borders'
};
towns.forEach(t => { legacy['/' + t.slug] = '/service-areas/' + t.slug; });
Object.entries(legacy).forEach(([from, to]) => app.get(from, (req, res) => res.redirect(301, to)));

// ---------- SEO plumbing ----------
function comboUrls() { return towns.flatMap(t => t.popular.map(s => `/service-areas/${t.slug}/${s}`)); }
function allUrls() {
  return ['/', '/services', ...services.map(s => `/services/${s.slug}`), '/service-areas', ...towns.map(t => `/service-areas/${t.slug}`), ...comboUrls(), '/gallery', '/about', '/contact'];
}
app.locals.allUrls = allUrls;
app.get('/sitemap.xml', (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${allUrls().map(u => `  <url><loc>${site.url}${u === '/' ? '' : u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>`);
});
app.get('/robots.txt', (req, res) => res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /thank-you\n\nSitemap: ${site.url}/sitemap.xml\n`));
app.get('/healthz', (req, res) => res.send('ok'));

app.use((req, res) => { res.status(404); render(res, '404', { title: 'Page not found | Curran Landscaping', description: 'Page not found.', canonical: req.path, noindex: true }); });

const PORT = process.env.PORT || 3000;
if (require.main === module) app.listen(PORT, () => console.log(`Curran Landscaping site on :${PORT}`));
module.exports = app;
