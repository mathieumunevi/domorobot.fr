/* Mesure d'audience maison : aucun cookie, aucun identifiant sur l'appareil, aucun texte saisi. Réglage : page de confidentialité. */
(() => {
  'use strict';
  const URL_M = 'https://mt-mesure.mathieutretica.workers.dev/m', OFF = 'mesure-off', d = document, w = window;
  const hotes = ['domorobot.fr', 'mathieutretica.fr'];
  let coupe = false;
  try {
    const q = new URLSearchParams(location.search).get('mesure');
    if (q === 'off') localStorage.setItem(OFF, '1'); else if (q === 'on') localStorage.removeItem(OFF);
    coupe = localStorage.getItem(OFF) === '1';
  } catch { /* stockage bloqué */ }
  const signal = navigator.globalPrivacyControl === true;

  /* bouton d'opposition */
  d.querySelectorAll('[data-mesure]').forEach(b => {
    const etat = d.querySelector('[data-mesure-etat]');
    const dire = () => {
      b.textContent = coupe ? 'Réactiver la mesure' : 'Ne plus mesurer mes visites';
      if (etat) etat.textContent = signal ? 'Votre navigateur demande à ne pas être suivi : vos visites ne sont pas mesurées.' : coupe ? 'La mesure est coupée sur cet appareil.' : 'La mesure est active sur cet appareil.';
    };
    b.hidden = signal; dire();
    b.addEventListener('click', () => { coupe = !coupe; try { coupe ? localStorage.setItem(OFF, '1') : localStorage.removeItem(OFF); } catch { /* */ } dire(); });
  });
  if (coupe || signal || !hotes.includes(location.hostname) || !navigator.sendBeacon) return;

  const net = (s, n = 90) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
  const arr = Math.round;
  let id, debut, actif, defil, clics, sec, ev, nEv, dernierGeste, envoye, vit, vus, morts, erreurs;

  const envoie = o => { if (!coupe) navigator.sendBeacon(URL_M, JSON.stringify(o)); };

  /* titres visibles de la page : servent de repères pour le temps passé par partie */
  const titres = () => [...d.querySelectorAll('main h1, main h2')].filter(h => h.getClientRects().length);
  const nomTitre = h => h ? net(h.textContent, 80) : 'Haut de page';
  const partieLue = () => {
    let k = null, i = 0, r = 0;
    for (const h of titres()) { i++; if (h.getBoundingClientRect().top <= innerHeight * .5) { k = h; r = i; } }
    const pied = d.querySelector('footer');
    if (pied && pied.getBoundingClientRect().top <= innerHeight * .5) return ['Pied de page', 99];
    return [nomTitre(k), r];
  };
  const zone = el => {
    if (el.closest('header.top, .bar, .topbar')) return 'En-tête';
    if (el.closest('footer, nav[aria-label="Pied de page"]')) return 'Pied de page';
    if (el.closest('.toc, .toc-m, .jump')) return 'Sommaire';
    let k = null;
    for (const h of titres()) if (h === el || h.compareDocumentPosition(el) & 4) k = h;
    return nomTitre(k);
  };
  /* texte affiché seulement, jamais dans une zone alimentée par la saisie du visiteur */
  const libelle = el => el.closest('#plan, form, [contenteditable]') && !el.matches('a, button, summary') ? el.tagName.toLowerCase() : net(el.getAttribute('aria-label') || el.textContent || (el.querySelector('img') || el).alt);

  const note = (n, o = {}, vite) => {
    if (nEv >= 300) return;
    ev.push({ i: nEv++, n, at: arr(performance.now() - debut), ...o });
    if (vite) flush();
  };

  const marchand = a => {
    let u; try { u = new URL(a.href); } catch { return null; }
    let hote = u.hostname, paye = 'non affilié';
    if (hote.endsWith('awin1.com')) { paye = 'awin'; try { hote = new URL(u.searchParams.get('ued')).hostname; } catch { /* */ } }
    else if (/amazon\./.test(hote) && u.searchParams.get('tag')) paye = 'amazon';
    const carte = a.closest('article, li, tr, .card, .pbar, .cs, .rb, .duel, .fr, .rs, .pick');
    const nom = carte && carte.querySelector('h2, h3, h4, strong, th');
    const fiche = d.querySelector('.scoreline') && d.querySelector('main h1');
    return { l: net((nom || fiche || a).textContent), g: hote.replace(/^www\./, ''), z: zone(a), v: paye };
  };
  const envoiPrevu = a => a.matches('a[rel~=sponsored]');

  function flush() {
    if (!id) return;
    const s = JSON.stringify([arr(actif / 1000), defil, clics, nEv]);
    if (s === envoye && !ev.length) return;
    envoye = s;
    envoie({ k: 'e', id, a: arr(actif), d: arr(performance.now() - debut), s: defil, c: clics, x: partieLue()[0], ...vit, cls: arr(vit.cls * 1000),
      sec: [...sec].map(([n, [ms, r]]) => [n, arr(ms), r]), ev: ev.splice(0, 60) });
  }

  function vue() {
    id = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
    debut = performance.now(); dernierGeste = debut; actif = 0; defil = 0; clics = 0; sec = new Map(); ev = []; nEv = 0; envoye = ''; vus = new Set(); morts = 0; erreurs = 0;
    vit = { lcp: 0, cls: 0, inp: 0, ttfb: 0 };
    let ref = ''; try { ref = new URL(d.referrer).hostname.replace(/^www\./, ''); } catch { /* accès direct */ }
    const canon = d.querySelector('link[rel=canonical]');
    envoie({ k: 'v', id, p: location.pathname, nf: canon && /\/404\.html$/.test(canon.href) ? 1 : 0, r: ref, w: innerWidth < 768 ? 'mobile' : innerWidth < 1200 && navigator.maxTouchPoints > 1 ? 'tablette' : 'ordinateur', t: navigator.webdriver ? 1 : 0 });
    mesureDefil();
  }

  const mesureDefil = () => { const h = d.documentElement.scrollHeight; defil = Math.max(defil, Math.min(100, arr((scrollY + innerHeight) / h * 100))); };

  function demarre() {
    vue();
    const n = performance.getEntriesByType('navigation')[0];
    if (n) vit.ttfb = arr(n.responseStart);
    const obs = (type, f, o) => { try { new PerformanceObserver(l => l.getEntries().forEach(f)).observe({ type, buffered: true, ...o }); } catch { /* non géré */ } };
    obs('largest-contentful-paint', e => { vit.lcp = arr(e.startTime); });
    obs('layout-shift', e => { if (!e.hadRecentInput) vit.cls += e.value; });
    obs('event', e => { if (e.interactionId) vit.inp = Math.max(vit.inp, arr(e.duration)); }, { durationThreshold: 40 });

    const geste = () => { dernierGeste = performance.now(); };
    ['pointerdown', 'pointermove', 'keydown', 'touchstart', 'wheel'].forEach(t => addEventListener(t, geste, { passive: true }));
    addEventListener('scroll', () => { geste(); mesureDefil(); }, { passive: true });

    /* temps actif : onglet visible et un geste dans les 30 dernières secondes */
    let avant = performance.now(), s = 0;
    setInterval(() => {
      const t = performance.now(), dt = Math.min(t - avant, 2000); avant = t;
      if (d.visibilityState !== 'visible' || t - dernierGeste > 30000) return;
      actif += dt;
      const [nom, r] = partieLue(), x = sec.get(nom) || [0, r];
      x[0] += dt; sec.set(nom, x);
      if (++s === 10 || s === 30 || s % 60 === 0) flush();
    }, 1000);
    addEventListener('visibilitychange', () => { if (d.visibilityState === 'hidden') flush(); else avant = performance.now(); });
    addEventListener('pagehide', flush);
    addEventListener('pageshow', e => { if (e.persisted) vue(); });

    /* boutons réellement vus (au moins à moitié, une seconde) */
    if ('IntersectionObserver' in w) {
      const min = new WeakMap();
      const io = new IntersectionObserver(es => es.forEach(e => {
        clearTimeout(min.get(e.target));
        if (e.isIntersecting) min.set(e.target, setTimeout(() => {
          const a = e.target, m = envoiPrevu(a) ? marchand(a) : { l: a.matches('.form-submit') ? 'Formulaire de contact' : libelle(a), z: zone(a) };
          if (!m) return;
          const cle = [m.l, m.g, m.z].join('|'); io.unobserve(a);
          if (vus.size < 60 && !vus.has(cle)) { vus.add(cle); note(envoiPrevu(a) ? 'vu_marchand' : 'vu_cta', m); }
        }, 1000));
      }), { threshold: .5 });
      const suit = r => r.querySelectorAll('main a[rel~=sponsored], main a.btn:not([rel~=sponsored]), #project-form .form-submit').forEach(a => io.observe(a));
      suit(d);
      const cmp = d.querySelector('#cmpside'); if (cmp) new MutationObserver(() => suit(d)).observe(cmp, { childList: true });
    }

    /* clics */
    let serie = [];
    d.addEventListener('click', e => {
      clics++;
      const t = performance.now(), el = e.target.closest('a[href], button, summary, label, input, select, textarea, [role=button], th[data-t]');
      serie = serie.filter(c => t - c.t < 800 && Math.hypot(c.x - e.clientX, c.y - e.clientY) < 30); serie.push({ t, x: e.clientX, y: e.clientY });
      if (serie.length === 4 && !(el && el.matches('input, select, textarea, label'))) note('clic_rage', { l: libelle(e.target), z: zone(e.target) });
      if (!el) {
        const c = e.target.closest('img, h2, h3, td, figure, article, .card');
        if (c && morts < 10 && !String(w.getSelection())) { morts++; note('clic_mort', { l: libelle(c), g: c.tagName.toLowerCase(), z: zone(c) }); }
        return;
      }
      if (el.matches('a')) {
        if (envoiPrevu(el)) return note('clic_marchand', marchand(el), true);
        if (el.protocol === 'mailto:') return note('clic_email', { z: zone(el) }, true);
        if (el.protocol === 'tel:') return note('clic_tel', { z: zone(el) }, true);
        const ici = el.hostname === location.hostname, o = { l: libelle(el), z: zone(el) };
        if (!ici) return note('clic_externe', { ...o, g: net(el.hostname + el.pathname, 150) }, true);
        if (/\.(json|csv|zip|pdf|xlsx?)$/i.test(el.pathname)) return note('telechargement', { ...o, g: el.pathname }, true);
        const ancre = el.hash && el.pathname === location.pathname;
        return note(el.matches('.btn, .topcta, .top__cta') ? 'clic_cta' : ancre ? 'clic_ancre' : 'clic_interne', { ...o, g: ancre ? el.hash : el.pathname + el.hash });
      }
      if (el.matches('.copy-email')) return note('email_copie', { z: zone(el) }, true);
      if (el.matches('summary')) { if (!el.parentNode.open) note('ouvre', { l: net(el.getAttribute('aria-label') || el.textContent), z: zone(el) }); return; }
      if (el.matches('th')) return note('tri', { l: libelle(el), z: zone(el) });
      if (el.matches('button') && !el.closest('form')) note('bouton', { l: libelle(el), z: zone(el) });
    }, true);
    /* clic molette sur un lien marchand */
    d.addEventListener('auxclick', e => { const a = e.button === 1 && e.target.closest('a[rel~=sponsored]'); if (a) note('clic_marchand', marchand(a), true); }, true);

    /* réglages des outils : listes, curseurs et cases seulement, hors formulaire de contact */
    d.addEventListener('change', e => {
      const x = e.target;
      if (x.closest('#project-form') || !x.matches('select, input[type=range], input[type=checkbox], input[type=radio]')) return;
      note('reglage', { l: net(x.id || x.name || x.getAttribute('aria-label'), 60), v: x.matches('[type=checkbox]') ? (x.checked ? 'oui ' : 'non ') + net(x.value, 50) : net(x.value, 60) });
    }, true);

    /* formulaire de contact : étapes franchies, jamais le contenu */
    const f = d.querySelector('#project-form');
    if (f) {
      const faits = new Set();
      f.addEventListener('input', e => {
        const c = e.target.name; if (!c || c === 'website' || faits.has(c)) return;
        if (!faits.size) note('form_debut'); faits.add(c); note('form_champ', { l: c });
      });
      f.addEventListener('submit', () => note('form_envoi'), true);
      d.addEventListener('mt:contact-sent', () => note('form_ok', {}, true));
      const err = f.querySelector('.form-error[role=alert]');
      if (err) new MutationObserver(() => { if (!err.hidden) note('form_erreur', {}, true); }).observe(err, { attributes: true, attributeFilter: ['hidden'] });
    }
    const ask = d.querySelector('#ask'); if (ask) {
      const plan = d.querySelector('#plan-steps');
      if (plan) new MutationObserver(() => { if (plan.children.length) note('plan_affiche', { v: plan.children.length > 1 ? 'plan' : 'sans plan' }); }).observe(plan, { childList: true });
    }

    /* erreurs de nos propres scripts */
    addEventListener('error', e => { if (e.filename && e.filename.startsWith(location.origin) && erreurs++ < 5) note('erreur_js', { l: net(e.message), g: net(e.filename.split('/').pop().split('?')[0] + ':' + e.lineno) }); });
    addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'IMG' && erreurs++ < 5) note('image_cassee', { g: net(t.currentSrc || t.src, 150).replace(location.origin, '') }); }, true);
  }

  const visible = () => { if (d.visibilityState === 'visible') { d.removeEventListener('visibilitychange', visible); demarre(); } };
  if (d.prerendering) d.addEventListener('prerenderingchange', () => (d.visibilityState === 'visible' ? demarre() : d.addEventListener('visibilitychange', visible)), { once: true });
  else if (d.visibilityState === 'visible') demarre(); else d.addEventListener('visibilitychange', visible);
})();
