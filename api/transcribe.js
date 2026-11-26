// Comptoir Motard – micro de l'assistante : transcription de la voix (Vercel)
// Utilise la même clé OPENAI_API_KEY. Optionnel : OPENAI_STT_MODEL (modèle de transcription)
const MODEL = process.env.OPENAI_STT_MODEL || 'gpt-transcribe';
const TYPES = { 'audio/webm': 'webm', 'audio/mp4': 'mp4', 'audio/x-m4a': 'm4a', 'audio/m4a': 'm4a', 'audio/ogg': 'ogg', 'audio/mpeg': 'mp3', 'audio/wav': 'wav' };

const hits = new Map();
function limited(ip) {
  const now = Date.now(), win = 10 * 60 * 1000;
  const list = (hits.get(ip) || []).filter((t) => now - t < win);
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 25;
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const origin = req.headers.origin || '';
  if (origin) {
    let host = '';
    try { host = new URL(origin).host; } catch (e) {}
    if (host !== req.headers.host) return res.status(403).json({ error: 'origin' });
  }
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';
  if (limited(ip)) return res.status(429).json({ error: 'rate' });
  const key = process.env.OPENAI_API_KEY;
  if (!key) return res.status(503).json({ error: 'not_configured' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  const b64 = body && typeof body.audio === 'string' ? body.audio : '';
  const type = String((body && body.type) || '').split(';')[0].trim().toLowerCase();
  const ext = TYPES[type];
  if (!b64 || !ext || b64.length > 4000000) return res.status(400).json({ error: 'bad_request' });
  const buf = Buffer.from(b64, 'base64');
  if (buf.length < 1000) return res.status(400).json({ error: 'bad_request' });

  try {
    const fd = new FormData();
    fd.append('file', new Blob([buf], { type }), 'voix.' + ext);
    fd.append('model', MODEL);
    const r = await fetch('https://api.openai.com/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: 'Bearer ' + key }, body: fd });
    if (!r.ok) {
      console.error('openai stt', r.status, (await r.text()).slice(0, 300));
      return res.status(502).json({ error: 'upstream' });
    }
    const data = await r.json();
    const text = String((data && data.text) || '').replace(/\s+/g, ' ').trim().slice(0, 600);
    return res.status(200).json({ text });
  } catch (e) {
    console.error('transcribe', e && e.message);
    return res.status(502).json({ error: 'upstream' });
  }
};
