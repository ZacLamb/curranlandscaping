// Image registry. Local photos live in /public/img/work as -900 and -1800 webp.
// Older photos stay on the GHL media CDN and are resized through the LeadConnector image proxy.
const CDN = 'https://assets.cdn.filesafe.space/iZDShh5JbkW2Zv3Tva81/media/';
const proxy = (file, w) => `https://images.leadconnectorhq.com/image/f_webp/q_80/r_${w}/u_${CDN}${file}`;

function local(key, alt, w, h, tags) {
  return { key, alt, w, h, tags, src: `/img/work/${key}-1800.webp`, srcset: `/img/work/${key}-900.webp 900w, /img/work/${key}-1800.webp 1800w`, real: true };
}
function remote(key, file, alt, w, h, tags, real = true) {
  return { key, alt, w, h, tags, src: proxy(file, 1600), srcset: `${proxy(file, 800)} 800w, ${proxy(file, 1600)} 1600w`, real };
}

const list = [
  // ---- New project photos (fall 2025 / 2026 season) ----
  local('pea-stone-fire-pit-patio-cobblestone-border', 'Pea stone fire pit patio with granite cobblestone border and white Adirondack chairs under the pines', 2576, 1932, ['hardscape', 'firepit', 'edging']),
  local('curved-paver-walkway-fire-pit-patio', 'Curved charcoal paver walkway with soldier-course border leading to a paver fire pit patio', 1932, 2576, ['walkway', 'patio', 'firepit']),
  local('paver-patio-fire-pit-overhead-deck', 'Paver patio with a round block fire pit, seen from the deck above', 2576, 1932, ['patio', 'firepit']),
  local('paver-patio-round-fire-pit', 'Large tumbled paver patio with a built-in round fire pit', 2576, 1932, ['patio', 'firepit']),
  local('granite-steps-paver-patio-fire-pit', 'Solid granite steps leading down to a paver patio and fire pit in a wooded backyard', 1932, 2576, ['steps', 'patio', 'firepit']),
  local('half-round-paver-patio-graded-yard', 'Half-round paver patio off a deck with a freshly graded and loamed yard', 2576, 1932, ['patio', 'grading']),
  local('paver-patio-granite-steps-loam-grading', 'Grey paver patio with granite steps beside a cedar-shingle Cape, new loam graded around it', 2576, 1932, ['patio', 'steps', 'grading']),
  local('paver-patio-cape-cod-home-overhead', 'Overhead view of a new paver patio and granite steps behind a Cape Cod home with solar roof', 2576, 1932, ['patio', 'steps', 'grading']),
  local('charcoal-paver-patio-deck-steps', 'Charcoal and tan paver patio wrapping under a composite deck with a dark soldier border', 2576, 1932, ['patio']),
  local('charcoal-paver-patio-curved-border', 'Curved paver patio along the back of a home with fall foliage', 2576, 1932, ['patio']),
  local('granite-step-paver-landing-cobblestone-edging', 'New granite step and paver landing with granite cobblestone edging at a driveway', 2576, 1932, ['steps', 'edging', 'walkway']),
  local('outdoor-shower-paver-pad-pea-stone', 'Outdoor shower set on a slate-look paver pad with a pea stone drip edge and cobblestone border', 2576, 1932, ['hardscape', 'edging']),
  local('new-sod-lawn-backyard-installation', 'Freshly installed sod lawn across a large fenced backyard', 2576, 1932, ['sod', 'lawn']),
  local('sod-installation-backyard-skid-steer', 'Curran Landscaping compact track loader on a sod installation job', 1932, 2576, ['sod', 'lawn', 'crew']),
  local('front-lawn-sod-mulch-bed-cape-cod', 'New sod front lawn with crisp mulch bed edges and white marble stone garden', 2576, 1932, ['sod', 'lawn', 'beds']),
  local('cul-de-sac-island-mulch-bed-finished', 'Cul-de-sac island planted with ornamental grasses and finished with dark mulch', 2576, 1932, ['beds', 'planting']),
  local('cul-de-sac-island-planting-ornamental-grasses', 'Ornamental grasses laid out for planting on a regraded cul-de-sac island', 2576, 1932, ['beds', 'planting', 'grading']),
  local('cul-de-sac-island-planting-mulch-portrait', 'Mulched cul-de-sac island with ornamental grasses and an evergreen centerpiece', 1932, 2576, ['beds', 'planting']),
  local('curran-landscaping-fleet-bourne-ma', 'Curran Landscaping trucks, dump truck and trailers on a job in Bourne, MA', 2576, 1932, ['crew']),
  // ---- Existing photos from the current site ----
  remote('truck-trailer-lawn', '684493498c811941566cb3f6.jpeg', 'Curran Landscaping truck and trailer at a freshly striped lawn', 2048, 2048, ['crew', 'lawn']),
  remote('owner-david-curran', '684cde478a0afd185499b6ba.png', 'David Curran, owner of Curran Landscaping LLC', 1902, 1296, ['team']),
  remote('brick-walkway-landing', '6844934819da187a58bf9d40.jpeg', 'Brick paver landing with granite border at a cedar-shingle home', 2048, 1536, ['walkway', 'steps']),
  remote('foundation-planting-blue-house', '6844934919da18362fbf9d41.jpeg', 'Foundation planting with shrubs and fresh mulch along a blue clapboard home', 2048, 1536, ['beds', 'planting']),
  remote('foundation-shrub-bed', '684493488c8119eaba6cb3f4.jpeg', 'Layered foundation shrub bed with boxwood and hydrangea', 2048, 1536, ['beds', 'planting']),
  remote('dusk-sod-backyard-lights', '684493492c95c5365ec2569a.jpeg', 'New sod backyard at dusk with string lights along the fence', 2048, 1536, ['sod', 'lawn']),
  remote('lawn-mulch-beds-cape', '6844934a19da1805d7bf9d43.jpeg', 'Lawn and mulch bed renovation at a Cape-style home near the water', 2048, 1536, ['lawn', 'beds']),
  remote('circle-paver-patio-pea-stone', '684493480569103651ced797.jpeg', 'Circular paver patio surrounded by pea stone at a red Cape', 2048, 1536, ['patio', 'hardscape']),
  remote('bluestone-front-walkway', '684493492c95c503b5c25699.jpeg', 'Bluestone front walkway between new mulch beds', 2048, 1536, ['walkway', 'beds']),
  remote('paver-pad-fence-dusk', '6844934983044669c2f8a857.jpeg', 'Paver pad installed along a vinyl privacy fence', 2048, 1536, ['patio']),
  // Illustrative renderings carried over from the previous site (used sparingly)
  remote('render-curved-lawn-path', '68439580ae3bbd5978cb1107.png', 'Curved stone path through a lush lawn and planting beds', 1024, 1024, ['design', 'lawn'], false),
  remote('render-flagstone-path', '68439580fe76b2ace1a8bfc7.png', 'Natural flagstone walkway curving through a lawn', 1024, 1024, ['walkway'], false),
  remote('render-wall-planting', '6843958062007065aef621df.png', 'Block retaining wall with planting bed above', 1024, 1024, ['walls'], false),
  remote('render-perennials', '6843958031a75e82f1c3a5d9.png', 'Perennial bed with black-eyed Susans and fresh mulch', 1024, 1024, ['planting'], false),
  remote('render-sod-rows', '68439580fe76b20347a8bfc9.png', 'Rows of new turf being established', 1024, 1024, ['hydroseed'], false),
  remote('render-fire-pit', '6843952d39850554747e30ab.png', 'Stone fire pit with lounge chairs', 1024, 1024, ['firepit'], false),
  remote('render-flower-bed', '68439580fe76b20b6da8bfc8.png', 'Colorful flower bed beneath a shade tree', 1024, 1024, ['planting'], false),
  remote('render-lawn-edge', '6843958031a75e60f8c3a5da.png', 'Crisp spade-cut edge between lawn and mulch bed', 1024, 1024, ['beds', 'cleanup'], false),
  remote('render-curved-border', '68439580bce4b126fea8a981.png', 'Curved stone border separating lawn and garden bed', 1024, 1024, ['edging'], false),
  remote('render-stone-wall', '684395804cd9da025edfaadc.png', 'Natural stone retaining wall with layered plantings', 1024, 1024, ['walls'], false),
  remote('render-dry-stone-wall', '684395800baa55681abff931.png', 'Dry-laid fieldstone wall with flowering perennials', 1024, 1024, ['walls'], false)
];

const byKey = Object.fromEntries(list.map(i => [i.key, i]));
module.exports = { list, byKey, real: list.filter(i => i.real) };
