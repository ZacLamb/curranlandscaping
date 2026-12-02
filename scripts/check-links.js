// Renders every sitemap URL and checks all internal links resolve (200 or redirect).
const http = require('http');
const app = require('../server');
const srv = app.listen(0, async () => {
  const base = `http://127.0.0.1:${srv.address().port}`;
  const get = u => new Promise(r => http.get(base + u, res => { let b = ''; res.on('data', d => b += d); res.on('end', () => r({ s: res.statusCode, b })); }));
  const urls = app.locals.allUrls(); const seen = new Set(); let bad = 0;
  for (const u of urls) {
    const { s, b } = await get(u);
    if (s !== 200) { console.log('PAGE', s, u); bad++; }
    for (const m of b.matchAll(/href="(\/[^"#?]*)/g)) seen.add(m[1]);
  }
  for (const u of seen) { const { s } = await get(u); if (s >= 400) { console.log('LINK', s, u); bad++; } }
  console.log(`${urls.length} pages, ${seen.size} internal links, ${bad} problems`);
  srv.close(); process.exit(bad ? 1 : 0);
});
