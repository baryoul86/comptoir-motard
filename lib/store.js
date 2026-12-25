// Comptoir Motard – produits ajoutés depuis le mode administrateur (stockés dans Vercel Blob)
const crypto = require('crypto');

const CATS = { casques: 'Casques', gants: 'Gants', cagoules: 'Cagoules', disques: 'Disques de frein', protections: 'Protections', interphones: 'Interphones', entretien: 'Entretien', blousons: 'Blousons & vestes', pantalons: 'Pantalons', bottes: 'Bottes & chaussures', pneus: 'Pneus', huiles: 'Huiles & lubrifiants', batteries: 'Batteries', eclairage: 'Éclairage', antivols: 'Antivols', bagagerie: 'Bagagerie', accessoires: 'Accessoires', autres: 'Autres' };
const MAX_PRODUCTS = 200;
const BLOB_HOST = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i;

let mod = null;
async function blob() { return mod || (mod = await import('@vercel/blob')); }
function configured() { return !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID); }

function text(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }
function sanitize(j) {
  if (!j || typeof j !== 'object' || !/^[a-z0-9]{6,24}$/.test(j.id || '') || !CATS[j.cat]) return null;
  const images = (Array.isArray(j.images) ? j.images : []).filter((u) => typeof u === 'string' && BLOB_HOST.test(u)).slice(0, 12);
  const name = text(j.name, 80);
  if (!name || !images.length) return null;
  const capIn = Array.isArray(j.captions) ? j.captions : [];
  const captions = images.map((u, i) => text(capIn[i], 140));
  return { id: j.id, name, cat: j.cat, price: text(j.price, 30), desc: text(j.desc, 400), images, captions, created: Number(j.created) || 0, updated: Number(j.updated) || 0 };
}

let cache = { t: 0, items: null };
async function listProducts(force) {
  if (!configured()) return [];
  if (!force && cache.items && Date.now() - cache.t < 30000) return cache.items;
  const { list } = await blob();
  const blobs = [];
  let cursor;
  do {
    const page = await list({ prefix: 'products/', cursor, limit: 1000 });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  const metas = blobs.filter((b) => b.pathname.endsWith('.json'));
  const items = (await Promise.all(metas.map(async (b) => {
    try { const r = await fetch(b.url + '?v=' + new Date(b.uploadedAt || Date.now()).getTime(), { cache: 'no-store' }); return r.ok ? sanitize(await r.json()) : null; } catch (e) { return null; }
  }))).filter(Boolean).sort((a, b) => b.created - a.created);
  cache = { t: Date.now(), items };
  return items;
}

const MAX_PHOTOS = 12;
const PID = /^[a-z0-9]{6,24}$/;

// Les photos sont envoyées une par une (limite de taille des requêtes), puis le produit est créé.
async function uploadImage(pid, buf, existing) {
  if (!PID.test(pid || '')) throw new Error('invalid');
  const { list, put } = await blob();
  const page = await list({ prefix: 'products/' + pid, limit: 50 });
  const hasMeta = page.blobs.some((b) => b.pathname === 'products/' + pid + '.json');
  if (hasMeta !== !!existing) throw new Error('invalid');
  const n = page.blobs.filter((b) => b.pathname.startsWith('products/' + pid + '-')).length;
  if (n >= MAX_PHOTOS) throw new Error('toomany');
  await put('products/' + pid + '-' + String(n).padStart(2, '0') + '.jpg', buf, { access: 'public', contentType: 'image/jpeg', addRandomSuffix: true });
  return n + 1;
}

async function addProduct(p, pid) {
  if (!PID.test(pid || '')) throw new Error('invalid');
  const current = await listProducts(true);
  if (current.length >= MAX_PRODUCTS) throw new Error('full');
  const { list, put } = await blob();
  const page = await list({ prefix: 'products/' + pid, limit: 50 });
  if (page.blobs.some((b) => b.pathname === 'products/' + pid + '.json')) throw new Error('invalid');
  const urls = page.blobs.filter((b) => b.pathname.startsWith('products/' + pid + '-')).sort((x, y) => (x.pathname < y.pathname ? -1 : 1)).map((b) => b.url).slice(0, MAX_PHOTOS);
  const meta = sanitize({ id: pid, name: p.name, cat: p.cat, price: p.price, desc: p.desc, images: urls, captions: p.captions, created: Date.now() });
  if (!meta) throw new Error('noimage');
  await put('products/' + pid + '.json', JSON.stringify(meta), { access: 'public', contentType: 'application/json', addRandomSuffix: false });
  cache = { t: 0, items: null };
  return meta;
}

// Modifier un produit : textes, description de chaque photo, photos retirées ou ajoutées.
async function updateProduct(id, p) {
  if (!PID.test(id || '')) throw new Error('invalid');
  const { list, put, del } = await blob();
  const page = await list({ prefix: 'products/' + id, limit: 50 });
  const metaBlob = page.blobs.find((b) => b.pathname === 'products/' + id + '.json');
  if (!metaBlob) throw new Error('invalid');
  const r = await fetch(metaBlob.url + '?v=' + Date.now(), { cache: 'no-store' });
  const cur = r.ok ? sanitize(await r.json()) : null;
  if (!cur) throw new Error('invalid');
  // photos gardées, dans l'ordre, avec leur nouvelle description
  const capBy = (p.captions && typeof p.captions === 'object') ? p.captions : {};
  const remove = new Set(Array.isArray(p.remove) ? p.remove.map(String) : []);
  let images = [], captions = [];
  cur.images.forEach((u, i) => { if (!remove.has(u)) { images.push(u); captions.push(capBy[u] != null ? capBy[u] : cur.captions[i]); } });
  // nouvelles photos envoyées avant (même dossier, pas encore dans la fiche)
  const known = new Set(cur.images);
  const fresh = page.blobs.filter((b) => b.pathname.startsWith('products/' + id + '-') && !known.has(b.url)).sort((x, y) => (x.uploadedAt < y.uploadedAt ? -1 : 1));
  const newCaps = Array.isArray(p.newCaptions) ? p.newCaptions : [];
  fresh.forEach((b, i) => { images.push(b.url); captions.push(newCaps[i] || ''); });
  images = images.slice(0, MAX_PHOTOS); captions = captions.slice(0, MAX_PHOTOS);
  if (!images.length) throw new Error('noimage');
  const meta = sanitize({ id, name: p.name != null ? p.name : cur.name, cat: CATS[p.cat] ? p.cat : cur.cat, price: p.price != null ? p.price : cur.price, desc: p.desc != null ? p.desc : cur.desc, images, captions, created: cur.created, updated: Date.now() });
  if (!meta) throw new Error('invalid');
  await put('products/' + id + '.json', JSON.stringify(meta), { access: 'public', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60 });
  const gone = page.blobs.filter((b) => b.pathname.startsWith('products/' + id + '-') && !images.includes(b.url)).map((b) => b.url);
  if (gone.length) await del(gone);
  cache = { t: 0, items: null };
  return meta;
}

async function deleteProduct(id) {
  if (!/^[a-z0-9]{6,24}$/.test(id || '')) throw new Error('invalid');
  const { list, del } = await blob();
  const page = await list({ prefix: 'products/' + id, limit: 50 });
  const urls = page.blobs.filter((b) => b.pathname === 'products/' + id + '.json' || b.pathname.startsWith('products/' + id + '-')).map((b) => b.url);
  if (urls.length) await del(urls);
  cache = { t: 0, items: null };
  return urls.length > 0;
}

module.exports = { CATS, configured, listProducts, uploadImage, addProduct, updateProduct, deleteProduct, text };
