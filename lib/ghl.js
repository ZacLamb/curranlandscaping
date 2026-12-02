// GoHighLevel (LeadConnector) API v2 lead delivery.
// Env: GHL_API_KEY (private integration token), GHL_LOCATION_ID, GHL_ASSIGN_USER_ID (optional), GHL_NOTIFY_EMAIL (optional BCC)
const BASE = 'https://services.leadconnectorhq.com';

// Custom fields created for the website form (contact model)
const FIELDS = {
  services: 'YoWLEsgASL6E3fjopByW',   // Website Services Requested (checkbox)
  town: 'MLYney2egVGqo806LgdW',       // Project Town
  timeline: 'hopP6KfUre5VOb2C5LSu',   // Project Timeline
  budget: 'K1gmuMKpLsYFc673Y1bT',     // Project Budget
  details: 'fb4Lce2WKWlBCYjD8RrU',    // Project Details
  address: 'HDUiAN3X2qoOBQ0iobOr',    // Project Address
  page: 'ThhbvgwSXG7rS1ZnbWGX'        // Lead Source Page
};

function headers() {
  return { Authorization: `Bearer ${process.env.GHL_API_KEY}`, Version: '2021-07-28', 'Content-Type': 'application/json', Accept: 'application/json' };
}
async function call(method, path, body) {
  const r = await fetch(BASE + path, { method, headers: headers(), body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(10000) });
  const text = await r.text();
  let json; try { json = JSON.parse(text); } catch { json = { raw: text }; }
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status} ${text.slice(0, 300)}`);
  return json;
}
const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function sendLead(lead) {
  if (!process.env.GHL_API_KEY || !process.env.GHL_LOCATION_ID) throw new Error('GHL env not configured');
  const locationId = process.env.GHL_LOCATION_ID;
  const [firstName, ...rest] = lead.name.trim().split(/\s+/);
  const customFields = [
    lead.services.length && { id: FIELDS.services, field_value: lead.services },
    lead.town && { id: FIELDS.town, field_value: lead.town },
    lead.timeline && { id: FIELDS.timeline, field_value: lead.timeline },
    lead.budget && { id: FIELDS.budget, field_value: lead.budget },
    lead.message && { id: FIELDS.details, field_value: lead.message },
    lead.address && { id: FIELDS.address, field_value: lead.address },
    { id: FIELDS.page, field_value: lead.page || '/' }
  ].filter(Boolean);
  const tags = ['website lead', 'new website lead', ...lead.services.map(s => 'svc: ' + s.toLowerCase())];
  if (lead.test) tags.push('test lead');

  const up = await call('POST', '/contacts/upsert', {
    locationId, firstName, lastName: rest.join(' ') || undefined, name: lead.name,
    email: lead.email || undefined, phone: lead.phone || undefined,
    address1: lead.address || undefined, city: lead.town || undefined, state: 'MA',
    source: 'Website – curranlandscapingllc.com', tags, customFields
  });
  const contactId = up.contact && up.contact.id;
  const results = { contactId, isNew: up.new };
  if (!contactId) return results;

  const summary = [
    `New website request${lead.test ? ' (TEST)' : ''}`,
    `Name: ${lead.name}`, `Phone: ${lead.phone || '—'}`, `Email: ${lead.email || '—'}`,
    `Services: ${lead.services.join(', ') || '—'}`, `Town: ${lead.town || '—'}`, `Address: ${lead.address || '—'}`,
    `Timeline: ${lead.timeline || '—'}`, `Budget: ${lead.budget || '—'}`,
    `Details: ${lead.message || '—'}`, `Page: ${lead.page}`
  ].join('\n');

  const assignedTo = process.env.GHL_ASSIGN_USER_ID || undefined;
  const jobs = [
    call('POST', `/contacts/${contactId}/notes`, { body: summary, userId: assignedTo }).then(() => 'note'),
    // A task assigned to the owner triggers GHL's task-assigned notification
    call('POST', `/contacts/${contactId}/tasks`, {
      title: `Call back new website lead: ${lead.name}${lead.town ? ' (' + lead.town + ')' : ''}`,
      body: summary, dueDate: new Date(Date.now() + 2 * 3600e3).toISOString(), completed: false, assignedTo
    }).then(() => 'task')
  ];
  // Confirmation email to the lead, BCC to the owner so he gets the full request in his inbox
  if (lead.email && process.env.GHL_SEND_CONFIRMATION !== '0') {
    const rows = [['Services', lead.services.join(', ')], ['Town', lead.town], ['Address', lead.address], ['Timeline', lead.timeline], ['Budget', lead.budget], ['Details', lead.message], ['Phone', lead.phone]]
      .filter(r => r[1]).map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#6b7280;vertical-align:top">${k}</td><td style="padding:6px 0;color:#111">${esc(v)}</td></tr>`).join('');
    const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#111;max-width:560px">
<p>Hi ${esc(firstName)},</p>
<p>Thanks for reaching out to Curran Landscaping. We received your request and David will get back to you shortly — usually the same business day.</p>
<p style="margin-top:22px;font-weight:bold">Here’s what you sent us:</p><table>${rows}</table>
<p style="margin-top:22px">Need us sooner? Call or text <a href="tel:+15083170362">(508) 317-0362</a>.</p>
<p>— Curran Landscaping LLC<br>Bourne, MA</p></div>`;
    const msg = { type: 'Email', contactId, subject: `We got your request${lead.test ? ' (TEST)' : ''} – Curran Landscaping`, html };
    if (process.env.GHL_NOTIFY_EMAIL) msg.emailBcc = process.env.GHL_NOTIFY_EMAIL.split(',').map(s => s.trim());
    jobs.push(call('POST', '/conversations/messages', msg).then(() => 'email'));
  }
  const settled = await Promise.allSettled(jobs);
  results.steps = settled.map(s => s.status === 'fulfilled' ? s.value + ':ok' : 'fail:' + s.reason.message);
  return results;
}

module.exports = { sendLead, FIELDS };
