# Curran Landscaping — curranlandscapingllc.com

Node/Express + EJS site for Curran Landscaping LLC (Bourne, MA). Deployed on Railway (Bolt Sites project) from `main`.

- Service pages: `data/services.js` → `/services/:slug`
- Town pages: `data/towns.js` → `/service-areas/:slug` and `/service-areas/:town/:service`
- Images: `data/images.js` (local photos in `public/img/work`, older photos via the GHL media CDN)
- Leads: `POST /api/lead` → GHL API (`lib/ghl.js`): upsert contact + custom fields + tags, note, task assigned to David, confirmation email

Env vars: `GHL_API_KEY`, `GHL_LOCATION_ID`, `GHL_ASSIGN_USER_ID`, `GHL_NOTIFY_EMAIL`, `SITE_URL`, `NODE_ENV`, `TEST_KEY`.

`npm run check` renders every page and checks internal links.
