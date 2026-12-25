/* Comptoir Motard – bouton « Télécharger l'application » (installation de l'app sur le téléphone ou l'ordinateur) */
(function () {
  var btn = document.getElementById('dl-app'); if (!btn) return;
  var deferred = window.__bip || null, ov = null, waiting = null;
  var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  if (standalone) { btn.hidden = true; return; } // déjà ouvert comme application
  var ua = navigator.userAgent || '';
  var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var android = /Android/.test(ua);
  var inApp = /FBAN|FBAV|Instagram|Snapchat|TikTok|Line\//.test(ua);

  function gotPrompt(e) { deferred = e; if (waiting) waiting(); }
  document.addEventListener('cm-bip', function () { gotPrompt(window.__bip); });
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); gotPrompt(e); });
  window.addEventListener('appinstalled', function () { deferred = null; btn.hidden = true; close(); });

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function close() { waiting = null; if (ov) { ov.hidden = true; document.documentElement.classList.remove('club-lock'); } }
  function steps(list) { var ol = el('ol', 'dl-steps'); list.forEach(function (t) { ol.appendChild(el('li', null, t)); }); return ol; }
  function open() {
    if (!ov) {
      ov = el('div', 'dl-ov'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Installer l’application');
      ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
      document.body.appendChild(ov);
    }
    ov.textContent = '';
    var card = el('div', 'dl-card'), x = el('button', 'dl-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Fermer'); x.addEventListener('click', close);
    var ic = el('img', 'dl-icon'); ic.src = 'icons/icon-192.png'; ic.alt = ''; ic.width = 72; ic.height = 72;
    card.appendChild(x); card.appendChild(ic); ov.appendChild(card);
    ov.hidden = false; document.documentElement.classList.add('club-lock'); x.focus();
  }
  function instructions(card) {
    if (inApp) {
      card.appendChild(el('p', null, 'Vous êtes dans une application (Instagram, Facebook, TikTok…). Ouvrez d’abord ce site dans votre navigateur :'));
      card.appendChild(steps(['Touchez les trois points ⋯ en haut de l’écran.', 'Choisissez « Ouvrir dans le navigateur » (Chrome ou Safari).', 'Touchez à nouveau « Télécharger l’application ».']));
    } else if (ios) {
      card.appendChild(el('p', null, 'Sur iPhone et iPad, avec Safari :'));
      card.appendChild(steps(['Touchez le bouton Partager (le carré avec une flèche vers le haut), en bas ou en haut de l’écran.', 'Faites défiler et choisissez « Sur l’écran d’accueil ».', 'Touchez « Ajouter » : l’icône Comptoir Motard apparaît sur votre écran.']));
    } else if (android) {
      card.appendChild(steps(['Touchez les trois points ⋮ de Chrome.', 'Choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil ».', 'Confirmez : l’icône Comptoir Motard apparaît sur votre écran.']));
    } else {
      card.appendChild(steps(['Cliquez sur l’icône d’installation à droite de la barre d’adresse.', 'Ou ouvrez le menu ⋮ et choisissez « Installer Comptoir Motard ».', 'Confirmez : l’application s’ouvre dans sa propre fenêtre.']));
    }
  }
  function help() {
    open(); var card = ov.firstChild;
    card.appendChild(el('h3', null, 'Installer l’application Comptoir Motard'));
    instructions(card);
    card.appendChild(el('p', 'dl-note', 'Gratuit, sans inscription, et toujours à jour.'));
  }
  function install() {
    var e = deferred; deferred = null; window.__bip = null;
    try { e.prompt(); } catch (x) { return help(true); }
    if (e.userChoice) e.userChoice.then(function (c) { if (c && c.outcome === 'accepted') { btn.hidden = true; close(); } }).catch(function () {});
  }
  // Android / ordinateur : Chrome ne permet l'installation directe qu'après quelques secondes sur le site.
  function prepare() {
    open();
    var card = ov.firstChild;
    card.appendChild(el('h3', null, 'Installation de l’application'));
    var st = el('p', 'dl-wait', 'Préparation… quelques secondes');
    var bar = el('div', 'dl-bar'); bar.appendChild(el('i'));
    var go = el('button', 'btn dl-go', 'Installer maintenant'); go.type = 'button'; go.hidden = true;
    go.addEventListener('click', install);
    card.appendChild(st); card.appendChild(bar); card.appendChild(go);
    var more = el('details', 'dl-more'); more.appendChild(el('summary', null, 'Ça ne marche pas ? Installer à la main'));
    card.appendChild(more);
    instructions(more);
    waiting = function () { waiting = null; st.textContent = 'C’est prêt !'; bar.remove(); go.hidden = false; go.focus(); };
    if (deferred) waiting();
    setTimeout(function () { if (waiting) { st.textContent = 'Votre navigateur ne propose pas l’installation directe. Suivez les étapes ci-dessous.'; bar.remove(); more.open = true; waiting = null; } }, 45000);
  }
  btn.addEventListener('click', function () {
    if (deferred) return install();
    if (ios || inApp) return help();
    prepare();
  });
})();
