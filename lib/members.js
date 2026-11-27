// Comptoir Motard – membres de la communauté (stockés dans Vercel Blob, dossier members/)
// Les fichiers ont un nom aléatoire et la liste n'est accessible qu'au serveur.
const crypto = require('crypto');

const BRANDS = ['Yamaha', 'Honda', 'Suzuki', 'Kawasaki', 'BMW', 'Ducati', 'KTM', 'Triumph', 'Harley-Davidson', 'Aprilia', 'Piaggio', 'Vespa', 'Peugeot', 'SYM', 'Kymco', 'Benelli', 'Royal Enfield', 'CFMoto', 'Voge', 'Docker', 'Husqvarna', 'MV Agusta', 'Moto Guzzi', 'Indian'];
const ALPHA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

let mod = null;
async function blob() { return mod || (mod = await import('@vercel/blob')); }
function configured() { return !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID); }

function text(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>"'`\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }
function norm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9؀-ۿ]/g, ''); }
function newCode() { const b = crypto.randomBytes(6); let c = ''; for (let i = 0; i < 6; i++) c += ALPHA[b[i] % ALPHA.length]; return 'CM-' + c; }
function validCode(c) { return /^CM-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/.test(String(c || '')); }

function sanitize(j) {
  if (!j || typeof j !== 'object' || !validCode(j.code)) return null;
  const first = text(j.first, 40), last = text(j.last, 40), brand = text(j.brand, 30);
  if (!first || !last || !brand) return null;
  return { code: j.code, first, last, brand, model: text(j.model, 40), since: Number(j.since) || 0 };
}

async function readJson(url) { try { const r = await fetch(url, { cache: 'no-store' }); return r.ok ? r.json() : null; } catch (e) { return null; } }

async function join(p) {
  const { put } = await blob();
  const m = sanitize({ code: newCode(), first: p.first, last: p.last, brand: p.brand, model: p.model, since: Date.now() });
  if (!m) throw new Error('fields');
  await put('members/' + m.code + '.json', JSON.stringify(m), { access: 'public', contentType: 'application/json', addRandomSuffix: true });
  cache = { t: 0, items: null };
  return m;
}

async function findByCode(code) {
  if (!validCode(code)) return null;
  const { list } = await blob();
  const page = await list({ prefix: 'members/' + code, limit: 5 });
  const b = page.blobs.find((x) => x.pathname.startsWith('members/' + code));
  return b ? sanitize(await readJson(b.url)) : null;
}

let cache = { t: 0, items: null };
async function listMembers(force) {
  if (!force && cache.items && Date.now() - cache.t < 60000) return cache.items;
  const { list } = await blob();
  const blobs = []; let cursor;
  do { const page = await list({ prefix: 'members/', cursor, limit: 1000 }); blobs.push(...page.blobs); cursor = page.hasMore ? page.cursor : undefined; } while (cursor && blobs.length < 5000);
  const items = [];
  for (let i = 0; i < blobs.length; i += 20) {
    const part = await Promise.all(blobs.slice(i, i + 20).map((b) => readJson(b.url).then(sanitize)));
    part.forEach((m) => { if (m) items.push(m); });
  }
  items.sort((a, b) => b.since - a.since);
  cache = { t: Date.now(), items };
  return items;
}

module.exports = { BRANDS, configured, text, norm, validCode, join, findByCode, listMembers };
