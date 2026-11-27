/* Comptoir Motard – communauté : inscription, badge motard, aperçu en grand, téléchargement */
(function () {
  var box = document.getElementById('cm-club'); if (!box) return;
  var NS = 'http://www.w3.org/2000/svg';
  var BRANDS = ['Yamaha', 'Honda', 'Suzuki', 'Kawasaki', 'BMW', 'Ducati', 'KTM', 'Triumph', 'Harley-Davidson', 'Aprilia', 'Piaggio', 'Vespa', 'Peugeot', 'SYM', 'Kymco', 'Benelli', 'Royal Enfield', 'CFMoto', 'Voge', 'Docker', 'Husqvarna', 'MV Agusta', 'Moto Guzzi', 'Indian'];
  var COLORS = { yamaha: '#2f5fd0', honda: '#d4141c', suzuki: '#2a6fd6', kawasaki: '#5bb631', bmw: '#2b7de0', ducati: '#d10f19', ktm: '#ff6a00', triumph: '#a9b2bc', 'harley-davidson': '#f26f21', aprilia: '#c8102e', piaggio: '#2a63b0', vespa: '#4fb3a6', peugeot: '#3d5fc4', sym: '#e0242e', kymco: '#1b74d1', benelli: '#13a14e', 'royal enfield': '#c9a227', cfmoto: '#13a9e3', voge: '#d4141c', docker: '#e30613', husqvarna: '#3e6fb8', 'mv agusta': '#c8102e', 'moto guzzi': '#c22a2a', indian: '#a3191c' };
  var KEY = 'cm-member', logoData = null;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function sv(tag, attrs, txt) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (txt != null) e.textContent = txt; return e; }
  function load() { try { var m = JSON.parse(localStorage.getItem(KEY) || 'null'); return m && /^CM-[A-Z0-9]{6}$/.test(m.code) ? m : null; } catch (e) { return null; } }
  function save(m) { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) {} }
  function post(data) {
    return fetch('api/community', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.status = r.status; return j; }); })
      .catch(function () { return { status: 0 }; });
  }
  function getLogo() {
    if (logoData) return Promise.resolve(logoData);
    return fetch('img/logo.webp').then(function (r) { return r.blob(); }).then(function (b) {
      return new Promise(function (ok) { var f = new FileReader(); f.onload = function () { logoData = f.result; ok(logoData); }; f.onerror = function () { ok(null); }; f.readAsDataURL(b); });
    }).catch(function () { return null; });
  }
  function since(t) { try { return new Date(t).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' }).toUpperCase(); } catch (e) { return ''; } }

  // ---------- le badge (écusson motard) ----------
  function badge(m) {
    var c = COLORS[String(m.brand).toLowerCase()] || '#d8201f';
    var s = sv('svg', { viewBox: '0 0 640 640', width: '640', height: '640', role: 'img', 'aria-label': 'Badge membre ' + m.first + ' ' + m.last });
    var d = sv('defs');
    d.appendChild(sv('path', { id: 'cmTop', d: 'M 90 320 A 230 230 0 0 1 550 320' }));
    d.appendChild(sv('path', { id: 'cmBot', d: 'M 78 320 A 242 242 0 0 0 562 320' }));
    var g = sv('radialGradient', { id: 'cmBg', cx: '50%', cy: '40%', r: '65%' });
    g.appendChild(sv('stop', { offset: '0', 'stop-color': '#2a2a30' })); g.appendChild(sv('stop', { offset: '1', 'stop-color': '#0b0b0d' }));
    d.appendChild(g); s.appendChild(d);
    s.appendChild(sv('circle', { cx: 320, cy: 320, r: 312, fill: '#0b0b0d' }));
    s.appendChild(sv('circle', { cx: 320, cy: 320, r: 300, fill: 'url(#cmBg)', stroke: c, 'stroke-width': 16 }));
    s.appendChild(sv('circle', { cx: 320, cy: 320, r: 300, fill: 'none', stroke: '#fff', 'stroke-width': 2, 'stroke-dasharray': '6 9', opacity: .55 }));
    s.appendChild(sv('circle', { cx: 320, cy: 320, r: 206, fill: 'none', stroke: c, 'stroke-width': 4 }));
    s.appendChild(sv('circle', { cx: 320, cy: 320, r: 196, fill: 'none', stroke: '#fff', 'stroke-width': 1.5, opacity: .35 }));
    var t1 = sv('text', { fill: '#fff', 'font-size': 38, 'font-weight': 800, 'letter-spacing': 6, 'font-family': 'Arial Black, Arial, sans-serif', 'text-anchor': 'middle' });
    t1.appendChild(sv('textPath', { href: '#cmTop', startOffset: '50%' }, 'COMPTOIR MOTARD')); s.appendChild(t1);
    var t2 = sv('text', { fill: c, 'font-size': 30, 'font-weight': 800, 'letter-spacing': 5, 'font-family': 'Arial Black, Arial, sans-serif', 'text-anchor': 'middle', 'dominant-baseline': 'hanging' });
    t2.appendChild(sv('textPath', { href: '#cmBot', startOffset: '50%' }, 'BIKER CLUB · TÉMARA')); s.appendChild(t2);
    [[96, 320]].forEach(function (p) { s.appendChild(sv('path', { d: 'M' + p[0] + ' ' + (p[1] - 14) + ' l5 10 11 2 -8 8 2 11 -10 -5 -10 5 2 -11 -8 -8 11 -2z', fill: c })); });
    if (logoData) {
      s.appendChild(sv('rect', { x: 228, y: 146, width: 184, height: 144, rx: 18, fill: '#fff' }));
      s.appendChild(sv('image', { href: logoData, x: 236, y: 150, width: 168, height: 136, preserveAspectRatio: 'xMidYMid meet' }));
    }
    // ailes
    [-1, 1].forEach(function (k) {
      var x0 = 320 + k * 98;
      for (var i = 0; i < 4; i++) s.appendChild(sv('path', { d: 'M' + x0 + ' ' + (232 + i * 13) + ' q' + k * 40 + ' -' + (18 - i * 3) + ' ' + k * (78 - i * 14) + ' -' + (6 - i) + ' q-' + k * 18 + ' 14 -' + k * (78 - i * 14) + ' ' + (14 - i * 2) + 'z', fill: i % 2 ? '#fff' : c, opacity: .92 }));
    });
    var name = (m.first + ' ' + m.last).toUpperCase(), nf = name.length > 20 ? 30 : name.length > 15 ? 36 : 44;
    var n = sv('text', { x: 320, y: 352, fill: '#fff', 'font-size': nf, 'font-weight': 900, 'font-family': 'Arial Black, Arial, sans-serif', 'text-anchor': 'middle' }, name);
    if (name.length > 24) { n.setAttribute('textLength', 380); n.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
    s.appendChild(n);
    s.appendChild(sv('rect', { x: 170, y: 372, width: 300, height: 46, rx: 8, fill: c }));
    var rider = ('RIDER ' + m.brand + (m.model ? ' ' + m.model : '')).toUpperCase();
    var r = sv('text', { x: 320, y: 404, fill: '#fff', 'font-size': 24, 'font-weight': 800, 'letter-spacing': 2, 'font-family': 'Arial, sans-serif', 'text-anchor': 'middle' }, rider);
    if (rider.length > 20) { r.setAttribute('textLength', 280); r.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
    s.appendChild(r);
    s.appendChild(sv('text', { x: 320, y: 452, fill: '#fff', 'font-size': 22, 'font-weight': 700, 'letter-spacing': 3, 'font-family': 'Courier New, monospace', 'text-anchor': 'middle' }, 'N° ' + m.code));
    s.appendChild(sv('text', { x: 320, y: 478, fill: '#bbb', 'font-size': 15, 'letter-spacing': 2, 'font-family': 'Arial, sans-serif', 'text-anchor': 'middle' }, 'DEPUIS ' + since(m.since)));
    // sceau −10 %
    var seal = sv('g', { transform: 'rotate(14 566 320)' });
    seal.appendChild(sv('circle', { cx: 566, cy: 320, r: 62, fill: '#d8201f', stroke: '#fff', 'stroke-width': 5 }));
    seal.appendChild(sv('circle', { cx: 566, cy: 320, r: 52, fill: 'none', stroke: '#fff', 'stroke-width': 1.5, 'stroke-dasharray': '4 5' }));
    seal.appendChild(sv('text', { x: 566, y: 326, fill: '#fff', 'font-size': 36, 'font-weight': 900, 'font-family': 'Arial Black, Arial, sans-serif', 'text-anchor': 'middle' }, '−10%'));
    seal.appendChild(sv('text', { x: 566, y: 350, fill: '#fff', 'font-size': 13, 'font-weight': 800, 'letter-spacing': 1.5, 'font-family': 'Arial, sans-serif', 'text-anchor': 'middle' }, 'MEMBRE'));
    s.appendChild(seal);
    return s;
  }

  function toPng(m) {
    return getLogo().then(function () {
      var svg = badge(m); svg.setAttribute('xmlns', NS);
      var url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
      return new Promise(function (ok, ko) {
        var im = new Image(); im.onload = function () { var cv = document.createElement('canvas'); cv.width = cv.height = 1280; var g = cv.getContext('2d'); g.drawImage(im, 0, 0, 1280, 1280); try { ok(cv.toDataURL('image/png')); } catch (e) { ko(e); } };
        im.onerror = ko; im.src = url;
      });
    });
  }

  // ---------- aperçu en grand ----------
  var ov = null;
  function preview(m) {
    if (!ov) {
      ov = el('div', 'club-ov'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Badge membre');
      ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
      document.body.appendChild(ov);
    }
    ov.textContent = '';
    var x = el('button', 'club-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Fermer'); x.addEventListener('click', close);
    var wrap = el('div', 'club-big'); wrap.appendChild(badge(m));
    var info = el('p', 'club-tip', 'Montrez ce badge en magasin et donnez votre nom et prénom : −10 % sur vos achats.');
    var dl = el('button', 'btn', 'Enregistrer le badge'); dl.type = 'button'; dl.addEventListener('click', function () { download(m, dl); });
    ov.appendChild(x); ov.appendChild(wrap); ov.appendChild(info); ov.appendChild(dl);
    ov.hidden = false; document.documentElement.classList.add('club-lock'); x.focus();
  }
  function close() { if (ov) { ov.hidden = true; document.documentElement.classList.remove('club-lock'); } }
  function download(m, btn) {
    btn.disabled = true;
    toPng(m).then(function (png) {
      var a = document.createElement('a'); a.href = png; a.download = 'badge-comptoir-motard-' + m.code + '.png'; document.body.appendChild(a); a.click(); a.remove();
    }).catch(function () { alertMsg(btn, 'Impossible d’enregistrer l’image. Faites une capture d’écran du badge.'); })
      .then(function () { btn.disabled = false; });
  }
  function alertMsg(after, t) { var p = el('p', 'club-err', t); after.parentNode.insertBefore(p, after.nextSibling); setTimeout(function () { p.remove(); }, 6000); }

  // ---------- écrans ----------
  function showBadge(m) {
    box.textContent = '';
    box.appendChild(el('p', 'club-hello', 'Bienvenue dans le club, ' + m.first + ' !'));
    var card = el('button', 'club-card'); card.type = 'button'; card.setAttribute('aria-label', 'Voir mon badge en grand');
    getLogo().then(function () { card.textContent = ''; card.appendChild(badge(m)); });
    card.appendChild(badge(m));
    card.addEventListener('click', function () { preview(m); });
    box.appendChild(card);
    box.appendChild(el('p', 'club-tip', 'Touchez le badge pour l’ouvrir en grand. En magasin, montrez-le et donnez votre nom et prénom : vous profitez de −10 % sur vos achats.'));
    var row = el('div', 'club-row');
    var big = el('button', 'btn', 'Voir en grand'); big.type = 'button'; big.addEventListener('click', function () { preview(m); });
    var dl = el('button', 'btn club-sec', 'Enregistrer le badge'); dl.type = 'button'; dl.addEventListener('click', function () { download(m, dl); });
    row.appendChild(big); row.appendChild(dl); box.appendChild(row);
    var out = el('button', 'club-link', 'Ce n’est pas moi / changer de badge'); out.type = 'button';
    out.addEventListener('click', function () { if (confirmOut(out)) { try { localStorage.removeItem(KEY); } catch (e) {} showForm(); } });
    box.appendChild(out);
  }
  function confirmOut(b) { if (b.dataset.armed) return true; b.dataset.armed = '1'; b.textContent = 'Touchez encore pour confirmer (notez d’abord votre n° ' + (load() || {}).code + ')'; return false; }

  function field(label, input) { var w = el('label', 'club-f'); w.appendChild(el('span', null, label)); w.appendChild(input); return w; }
  function showForm() {
    box.textContent = '';
    var f = el('form', 'club-form'); f.noValidate = true;
    var first = el('input'), last = el('input'), brand = el('select'), other = el('input'), model = el('input'), ok = el('input'), msg = el('p', 'club-err');
    first.autocomplete = 'given-name'; last.autocomplete = 'family-name'; [first, last].forEach(function (i) { i.maxLength = 40; i.required = true; });
    model.maxLength = 30; model.placeholder = 'ex. MT-07, TMAX, Africa Twin… (facultatif)'; other.maxLength = 30; other.placeholder = 'Marque de votre moto';
    var o0 = el('option', null, 'Choisissez la marque'); o0.value = ''; brand.appendChild(o0);
    BRANDS.concat(['Autre marque']).forEach(function (b) { var o = el('option', null, b); o.value = b; brand.appendChild(o); });
    var otherF = field('Quelle marque ?', other); otherF.hidden = true;
    brand.addEventListener('change', function () { otherF.hidden = brand.value !== 'Autre marque'; });
    ok.type = 'checkbox';
    var cons = el('label', 'club-c'); cons.appendChild(ok); cons.appendChild(el('span', null, 'J’accepte que Comptoir Motard garde mon nom et la marque de ma moto pour ma carte de membre.'));
    f.appendChild(field('Prénom', first)); f.appendChild(field('Nom', last)); f.appendChild(field('Marque de la moto', brand)); f.appendChild(otherF); f.appendChild(field('Modèle', model)); f.appendChild(cons); f.appendChild(msg);
    var go = el('button', 'btn', 'Rejoindre le club et recevoir mon badge'); go.type = 'submit'; f.appendChild(go);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var b = brand.value === 'Autre marque' ? other.value.trim() : brand.value;
      if (!first.value.trim() || !last.value.trim()) return (msg.textContent = 'Écrivez votre prénom et votre nom.');
      if (!b || b.length < 2) return (msg.textContent = 'Choisissez la marque de votre moto.');
      if (!ok.checked) return (msg.textContent = 'Cochez la case d’accord pour recevoir votre badge.');
      go.disabled = true; msg.textContent = 'Création de votre badge…';
      post({ action: 'join', first: first.value, last: last.value, brand: b, model: model.value, consent: true }).then(function (j) {
        go.disabled = false;
        if (j.status === 200 && j.member) { save(j.member); showBadge(j.member); getLogo().then(function () { preview(j.member); }); }
        else msg.textContent = j.error === 'fields' ? 'Vérifiez le prénom et le nom (lettres uniquement).' : j.status === 429 ? 'Trop d’inscriptions depuis cet appareil. Réessayez plus tard.' : 'Inscription impossible pour le moment. Réessayez plus tard.';
      });
    });
    box.appendChild(f);
    // retrouver un badge
    var det = el('details', 'club-find'); det.appendChild(el('summary', null, 'Vous avez déjà un badge ? Retrouvez-le'));
    var ff = el('form', 'club-form'), code = el('input'), ln = el('input'), m2 = el('p', 'club-err');
    code.placeholder = 'CM-XXXXXX'; code.maxLength = 9; code.autocapitalize = 'characters'; ln.maxLength = 40;
    ff.appendChild(field('Numéro de membre', code)); ff.appendChild(field('Nom', ln)); ff.appendChild(m2);
    var g2 = el('button', 'btn club-sec', 'Retrouver mon badge'); g2.type = 'submit'; ff.appendChild(g2);
    ff.addEventListener('submit', function (e) {
      e.preventDefault(); g2.disabled = true; m2.textContent = '';
      post({ action: 'find', code: code.value.trim().toUpperCase(), last: ln.value }).then(function (j) {
        g2.disabled = false;
        if (j.status === 200 && j.member) { save(j.member); showBadge(j.member); }
        else m2.textContent = j.status === 429 ? 'Trop d’essais. Réessayez dans 15 minutes.' : 'Badge introuvable. Vérifiez le numéro et le nom.';
      });
    });
    det.appendChild(ff); box.appendChild(det);
  }

  var m = load(); if (m) showBadge(m); else showForm();
  getLogo();
})();
