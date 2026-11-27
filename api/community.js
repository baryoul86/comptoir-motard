// Comptoir Motard – communauté : inscription et récupération du badge membre
const { configured, text, norm, validCode, join, findByCode } = require('../lib/members');

const hits = new Map();
function limited(ip, action) {
  const now = Date.now(), k = action + ':' + ip;
  const win = action === 'join' ? 60 * 60 * 1000 : 15 * 60 * 1000, max = action === 'join' ? 3 : 10;
  const list = (hits.get(k) || []).filter((t) => now - t < win);
  list.push(now); hits.set(k, list);
  if (hits.size > 5000) hits.clear();
  return list.length > max;
}
const NAME = /^[\p{L}][\p{L}\p{M} .'’-]{0,39}$/u;

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  let host = '';
  try { host = new URL(req.headers.origin || '').host; } catch (e) {}
  if (!host || host !== req.headers.host) return res.status(403).json({ error: 'origin' });
  if (!configured()) return res.status(503).json({ error: 'no_storage' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ error: 'bad_request' });
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';
  const action = body.action === 'find' ? 'find' : body.action === 'join' ? 'join' : '';
  if (!action) return res.status(400).json({ error: 'bad_request' });
  if (limited(ip, action)) return res.status(429).json({ error: 'rate' });

  try {
    if (action === 'join') {
      const first = text(body.first, 40), last = text(body.last, 40), brand = text(body.brand, 30), model = text(body.model, 40);
      if (!NAME.test(first) || !NAME.test(last) || brand.length < 2) return res.status(400).json({ error: 'fields' });
      if (body.consent !== true) return res.status(400).json({ error: 'consent' });
      const member = await join({ first, last, brand, model });
      return res.status(200).json({ member });
    }
    const code = String(body.code || '').trim().toUpperCase();
    if (!validCode(code)) return res.status(404).json({ error: 'not_found' });
    const m = await findByCode(code);
    if (!m || norm(m.last) !== norm(body.last)) return res.status(404).json({ error: 'not_found' });
    return res.status(200).json({ member: m });
  } catch (e) {
    console.error('community', e && e.message);
    return res.status(502).json({ error: 'storage' });
  }
};
