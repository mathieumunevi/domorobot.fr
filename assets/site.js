/* domorobot - interactions. Pas de dépendance. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const eur = n => n.toLocaleString('fr-FR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + '\u00a0€';
  const px = p => p.np ? 'Prix sur Amazon' : eur(p.price); // règle Amazon Partenaires : pas de prix hors API
  const f10 = v => v == null ? 'n.c.' : String(v).replace('.', ',');
  const press = el => { const g = el.closest('[role=group]'); if (g && !g.hasAttribute('data-multi')) $$('button', g).forEach(b => b.setAttribute('aria-pressed', b === el)); };
  const pdata = () => { const n = $('#pdata'); return n ? JSON.parse(n.textContent) : []; };

  /* tableaux triables */
  $$('table.sortable').forEach(t => {
    $$('th[data-t]', t).forEach(th => {
      th.tabIndex = 0;
      const go = () => {
        const idx = [...th.parentNode.children].indexOf(th), cur = th.getAttribute('aria-sort');
        const dir = cur === 'descending' ? 1 : cur === 'ascending' ? -1 : (/Prix/.test(th.textContent) ? 1 : -1);
        $$('th[data-t]', t).forEach(x => x.setAttribute('aria-sort', 'none'));
        th.setAttribute('aria-sort', dir > 0 ? 'ascending' : 'descending');
        const tb = t.tBodies[0];
        [...tb.rows].sort((a, b) => (parseFloat(a.children[idx].dataset.v) - parseFloat(b.children[idx].dataset.v)) * dir).forEach(r => tb.appendChild(r));
      };
      th.addEventListener('click', go); th.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
  });

  /* votre cas */
  const cj = $('#cases');
  if (cj) { const C = JSON.parse(cj.textContent); $$('.case .chips button').forEach(b => b.addEventListener('click', () => { press(b); const c = C[b.dataset.i]; $('#caseout').innerHTML = `<img src="${c.p.img}" alt="" width="56" height="56"><span><strong>${c.p.name}, ${c.p.price}</strong> : ${c.why}</span><a href="${c.p.url}">Voir la fiche</a>`; })); }

  /* sommaire actif */
  const menu = $('.menu');
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu?.open) { menu.open = false; $('summary', menu).focus(); }
  });
  document.addEventListener('click', e => { if (menu?.open && !menu.contains(e.target)) menu.open = false; });
  const toc = $$('.toc a,.jump a');
  if (toc.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) toc.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-30% 0px -60% 0px' });
    toc.forEach(a => { const s = document.getElementById(a.getAttribute('href').slice(1)); s && io.observe(s); });
  }

  /* hauteur sous meuble (fiche + outil) */
  const hin = $('#hc-in');
  if (hin) {
    const out = $('.hc-out'), base = out.textContent, inl = hin.closest('[data-h]'), bars = $$('.hbar');
    const run = () => {
      const v = parseFloat(String(hin.value).replace(',', '.'));
      if (!v) { out.textContent = base; out.className = 'hc-out'; bars.forEach(b => b.classList.remove('ok', 'tight', 'ko')); return; }
      if (inl) {
        const h = parseFloat(inl.dataset.h), m = (v - h) * 10;
        out.className = 'hc-out ' + (m >= 5 ? 'ok' : m >= 0 ? 'tight' : 'ko');
        out.textContent = m >= 5 ? `Ça passe, avec ${f10(Math.round(m))} mm de marge.` : m >= 0 ? `Ça passe tout juste (${f10(Math.round(m))} mm de marge) : il risque de se coincer sur un tapis.` : `Il ne passera pas : il lui manque ${f10(Math.round(-m))} mm.`;
      } else {
        let ok = 0; bars.forEach(b => { const m = (v - parseFloat(b.dataset.h)) * 10; b.classList.toggle('ok', m >= 5); b.classList.toggle('tight', m >= 0 && m < 5); b.classList.toggle('ko', m < 0); if (m >= 0) ok++; });
        out.className = 'hc-out ' + (ok ? 'ok' : 'ko');
        out.textContent = ok ? `${ok} modèle${ok > 1 ? 's passent' : ' passe'} sous ${f10(v)} cm (en vert : 5 mm de marge ou plus, en orange : tout juste).` : `Aucun modèle suivi ne passe sous ${f10(v)} cm.`;
      }
    };
    hin.addEventListener('input', run);
  }

  /* hub : filtres + panier de comparaison */
  const grid = $('#grid');
  if (grid) {
    const cards = $$('.card', grid), fb = $('#f-b'), fh = $('#f-h'), fa = $('#f-a'), fp = $('#f-p'), fs = $('#f-s'), on = new Set();
    const apply = () => {
      const b = +fb.value, h = fh ? +fh.value : 99;
      $('#f-bv').textContent = eur(b); if (fh) $('#f-hv').textContent = h >= 11 ? 'Toutes' : f10(h) + ' cm';
      const a = fa ? +fa.value : 0, sl = fp ? +fp.value : 0;
      if (fa) $('#f-av').textContent = a ? 'dès ' + a.toLocaleString('fr-FR').replace(/\u202f/g, ' ') + ' m²' : 'Toutes';
      if (fp) $('#f-pv').textContent = sl ? 'dès ' + sl + ' %' : 'Toutes';
      let n = 0;
      cards.forEach(c => { const ok = +c.dataset.price <= b && (!fh || h >= 11 || +c.dataset.h <= h) && (!a || +c.dataset.area >= a) && (!sl || +c.dataset.slope >= sl) && [...on].filter(f => !f.startsWith('t-')).every(f => c.dataset[f] === (f === 'mop' ? 'rouleau' : '1')) && (![...on].some(f => f.startsWith('t-')) || on.has('t-' + c.dataset.tech)); c.hidden = !ok; if (ok) n++; });
      const k = fs.value;
      cards.sort((a, c) => k === 'price' ? a.dataset.price - c.dataset.price : (JSON.parse(c.dataset.sc)[k] ?? -1) - (JSON.parse(a.dataset.sc)[k] ?? -1)).forEach(c => grid.appendChild(c));
      $('#empty').hidden = n !== 0;
      $('#fcount').textContent = `${n} modèle${n > 1 ? 's' : ''}`;
    };
    [fb, fh, fa, fp, fs].filter(Boolean).forEach(x => x.addEventListener('input', apply));
    $$('.filters .chips button').forEach(bt => { bt.closest('[role=group]').setAttribute('data-multi', ''); bt.addEventListener('click', () => { const p = bt.getAttribute('aria-pressed') !== 'true'; bt.setAttribute('aria-pressed', p); p ? on.add(bt.dataset.f) : on.delete(bt.dataset.f); apply(); }); });
    const bar = $('#cmpbar');
    const upd = () => {
      const checked = $$('.cmpchk input:checked'), go = $('#cmpgo');
      bar.hidden = !checked.length;
      $('#cmpn').textContent = checked.length < 2 ? 'Choisissez un autre modèle' : `${checked.length} modèles sur 3`;
      go.hidden = checked.length < 2;
      go.href = (grid.dataset.cmp || '/comparateur/') + '?m=' + checked.map(i => i.value).join(',');
      $$('.cmpchk input').forEach(i => { i.disabled = !i.checked && checked.length >= 3; });
    };
    $('#cmpclear').addEventListener('click', () => {
      $$('.cmpchk input:checked').forEach(i => { i.checked = false; }); upd();
    });
    $$('.cmpchk input').forEach(i => i.addEventListener('change', upd));
    $('#empty button').addEventListener('click', () => {
      fb.value = fb.max; if (fh) fh.value = fh.max; if (fa) fa.value = 0; if (fp) fp.value = 0; on.clear();
      $$('.filters button').forEach(b => b.setAttribute('aria-pressed', 'false'));
      apply(); fb.focus();
    });
    upd();
    apply();
  }

  /* comparateur */
  const ct = $('#cmptool');
  if (ct && window.DR) {
    const D = pdata(), by = Object.fromEntries(D.map(p => [p.slug, p])), sel = [0, 1, 2].map(i => $('#s' + i));
    const q = new URLSearchParams(location.search).get('m');
    const requested = [...new Set((q || '').split(',').filter(s => Object.hasOwn(by, s)))];
    if (requested.length) sel.forEach((s, i) => { s.value = requested[i] || ''; });
    const AXV = ct.dataset.cat === 'vitre' ? DR.AXES_V : ct.dataset.cat === 'tondeuse' ? DR.AXES_T : ct.dataset.cat === 'piscine' ? DR.AXES_P : DR.AXES;
    const ROWS = D[0] && D[0].rows ? D[0].rows.map((r, i) => [r[0], p => p.rows[i][1], r[3] ? p => p.rows[i][2] : null, r[3]]) : [['Prix', p => `<strong>${px(p)}</strong>`, p => p.np ? null : p.price, -1], ['Aspiration', p => p.specs.suction_pa ? p.specs.suction_pa.toLocaleString('fr-FR').replace(/\u202f/g, ' ') + ' Pa' : 'n.c.', p => p.specs.suction_pa, 1], ['Type de lavage', p => p.specs.mop_type ? p.specs.mop_type[0].toUpperCase() + p.specs.mop_type.slice(1) : 'Pas de lavage'], ['Relevage serpillière', p => p.specs.mop_lift_mm ? f10(p.specs.mop_lift_mm) + ' mm' : 'n.c.', p => p.specs.mop_lift_mm, 1], ['Autonomie max', p => p.specs.battery_min ? p.specs.battery_min + ' min' : 'n.c.', p => p.specs.battery_min, 1], ['Seuil franchissable', p => p.specs.obstacle_mm ? f10(p.specs.obstacle_mm) + ' mm' : 'n.c.', p => p.specs.obstacle_mm, 1], ['Hauteur du robot', p => p.specs.height_cm ? f10(p.specs.height_cm) + ' cm' : 'n.c.', p => p.specs.height_cm, -1], ['Navigation', p => p.specs.navigation || 'n.c.'], ['Évitement d\'obstacles', p => p.specs.ai_obstacle_avoidance || 'n.c.'], ['Vidage automatique', p => p.specs.station_empty ? 'Oui' : 'Non'], ['Lavage serpillière à chaud', p => p.specs.station_wash_temp_c ? p.specs.station_wash_temp_c + ' °C' : 'Non', p => p.specs.station_wash_temp_c, 1], ['Séchage à air chaud', p => p.specs.station_dry ? 'Oui' : 'Non'], ['Détergent automatique', p => p.specs.station_auto_detergent ? 'Oui' : 'Non'], ['Raccord à l\'eau possible', p => p.specs.water_plumbing_option ? 'Oui' : 'Non'], ['Sac de la station', p => p.specs.dustbag_l ? f10(p.specs.dustbag_l) + ' L' : 'n.c.', p => p.specs.dustbag_l, 1], ['Brosse anti-emmêlement', p => p.specs.anti_tangle ? 'Oui' : 'Non'], ['Bruit annoncé', p => p.specs.noise_db ? p.specs.noise_db + ' dB' : 'n.c.', p => p.specs.noise_db, -1], ['Poids du robot', p => p.specs.weight_kg ? f10(p.specs.weight_kg) + ' kg' : 'n.c.']];
    const draw = () => {
      const L = sel.map(s => by[s.value]).filter(Boolean);
      sel.forEach(s => [...s.options].forEach(o => {
        o.disabled = !!o.value && sel.some(t => t !== s && t.value === o.value);
      }));
      $('.cmp-tbl-h').hidden = !L.length;
      $('.sw').hidden = L.length < 2;
      $('#cmptable').hidden = !L.length;
      if (!L.length) {
        $('#cmpradar').innerHTML = '<p class="empty">Choisissez un modèle pour voir ses six critères, puis un deuxième pour les comparer.</p>';
        $('#cmpside').replaceChildren(); $('#cmptable').replaceChildren();
        history.replaceState(null, '', location.pathname); return;
      }
      const cols = DR.COLORS.slice(0, L.length);
      let series = 0;
      sel.forEach(s => s.closest('.slot').style.setProperty('--c', s.value ? cols[series++] : 'var(--edge)'));
      $('#cmpradar').innerHTML = DR.radar(L.map(p => ({ name: p.short, sc: p.sc })), { axes: AXV, colors: cols, label: L.length === 1 ? L[0].name : 'Profils superposés' }) + `<figcaption>${L.map((p, i) => `<span class="lg" style="--c:${cols[i]}">${p.short}</span>`).join('')}</figcaption>`;
      $('#cmpside').innerHTML = L.map((p, i) => `<div class="cs" style="--c:${cols[i]}"><img src="${p.img}" alt="" width="72" height="72"><div><a href="${p.url}"><strong>${p.name}</strong></a><span>${px(p)} · équipement ${DR.level(p.sc.global).toLowerCase()}</span></div><a class="btn sm${p.stock || p.amz ? '' : ' ghost sold'}" href="${p.stock || !p.amz ? p.official_url : p.amz}" rel="sponsored nofollow noopener" target="_blank">${p.np ? 'Voir le prix sur Amazon' : p.stock ? 'Voir chez ' + p.brand : p.amz ? 'Voir sur Amazon' : 'Rupture chez ' + p.brand}</a></div>`).join('') + (L.length > 1 ? `<ul class="axes duo">${AXV.map(a => { const v = L.map(p => p.sc[a.k] ?? -1), m = Math.max(...v), w = v.filter(x => x === m).length === 1 ? v.indexOf(m) : -1; return `<li><span>${a.l}</span><span>${w < 0 ? 'égalité' : `<b style="color:${cols[w]}">${L[w].short}</b>`}</span></li>`; }).join('')}</ul>` : '');
      const head = `<thead><tr><th scope="col"><span class="sr">Caractéristique</span></th>${L.map((p, i) => `<th scope="col" style="--c:${cols[i]}"><a href="${p.url}">${p.short}</a></th>`).join('')}</tr></thead>`;
      const body = ROWS.map(([l, f, v, d]) => { let w = -1; if (v && L.length > 1) { const vs = L.map(v), ok = vs.filter(x => x != null); if (ok.length > 1 && new Set(ok).size > 1) { const t = d > 0 ? Math.max(...ok) : Math.min(...ok); if (vs.filter(x => x === t).length === 1) w = vs.indexOf(t); } } const cells = L.map(f); const same = L.length > 1 && new Set(cells).size === 1; return `<tr${same ? ' data-same' : ''}><th scope="row">${l}</th>${cells.map((c, i) => `<td${i === w ? ' class="win"' : ''}>${c}</td>`).join('')}</tr>`; }).join('');
      $('#cmptable').innerHTML = `<div class="tscroll" tabindex="0" role="region" aria-label="Tableau comparatif"><table class="specs-t multi${$('#diffonly').checked ? ' diff' : ''}">${head}<tbody>${body}</tbody></table></div>`;
      history.replaceState(null, '', '?m=' + L.map(p => p.slug).join(','));
    };
    sel.forEach(s => s.addEventListener('change', draw)); $('#diffonly').addEventListener('change', draw); draw();
  }

  /* sélecteur */
  const so = $('#sel-out');
  if (so && !so.dataset.tool) {
    const D = pdata(), st = { sols: 'durs', poils: '0' };
    const rng = (id, f) => { const r = $('#' + id); r.addEventListener('input', () => { $('#' + id + 'v').textContent = f(+r.value); run(); }); return r; };
    const qm = rng('q-m', v => v + ' m²'), qh = rng('q-h', v => v >= 12 ? 'peu importe' : f10(v) + ' cm'), qb = rng('q-b', v => eur(v));
    $$('.sel-q .chips').forEach(g => { g.setAttribute('role', 'group'); $$('button', g).forEach(b => b.addEventListener('click', () => { press(b); st[g.dataset.k] = b.dataset.v; run(); })); });
    function run() {
      const w = { asp: 1, lav: 1, aut: 1, obs: .6, sta: 1, cmp: .4 };
      if (st.sols === 'durs') { w.lav = 2; w.asp = .8; } if (st.sols === 'mixte') { w.lav = 1.4; w.asp = 1.4; w.obs = 1; } if (st.sols === 'tapis') { w.asp = 2.2; w.lav = .6; w.obs = 1.2; }
      if (st.poils === '1') { w.asp += .8; w.sta += .5; }
      const m = +qm.value; if (m >= 120) w.aut = 2; if (m >= 180) w.aut = 2.6; if (m <= 50) w.aut = .5;
      const hmax = +qh.value; if (hmax < 12) w.cmp = 1.5;
      const why = { asp: 'aspiration', lav: 'lavage', aut: 'autonomie', obs: 'franchissement', sta: 'station', cmp: 'compacité' };
      const avg = {}; for (const k in w) { const v = D.map(p => p.sc[k]).filter(x => x != null); avg[k] = v.reduce((a, b) => a + b, 0) / v.length; }
      const res = D.map(p => { let s = 0, t = 0; for (const k in w) if (p.sc[k] != null) { s += p.sc[k] * w[k]; t += w[k]; } const sc = s / t; const top = Object.keys(w).filter(k => p.sc[k] != null).sort((a, b) => (p.sc[b] - avg[b]) * w[b] - (p.sc[a] - avg[a]) * w[a]).slice(0, 2); const out = !p.stock ? 'en rupture chez la marque' : p.price > +qb.value ? 'hors budget' : (hmax < 12 && p.specs.height_cm && p.specs.height_cm * 10 > hmax * 10 - 3) ? `trop haut (${f10(p.specs.height_cm)} cm)` : ''; return { p, sc, top, out }; }).sort((a, b) => (!!a.out - !!b.out) || b.sc - a.sc);
      const ok = res.filter(r => !r.out);
      so.innerHTML = (ok.length ? '' : '<li class="none">Aucun modèle ne coche toutes les cases : augmentez le budget ou la hauteur.</li>') + res.slice(0, Math.max(5, ok.length)).map((r, i) => `<li class="${r.out ? 'out' : ''}${!r.out && i === 0 ? ' first' : ''}"><img src="${r.p.img}" alt="" width="64" height="64"><div><a href="${r.p.url}"><strong>${r.p.name}</strong></a><span>${r.out ? 'Écarté : ' + r.out : 'Fort en ' + r.top.map(k => why[k]).join(' et ')}</span></div><div class="sr-r"><span class="m">${f10(Math.round(r.sc * 10) / 10)}<small>/10</small></span><span>${px(r.p)}</span></div></li>`).join('');
    }
    run();
  }

  // outil « quel robot tondeuse pour mon terrain »
  const to = $('#sel-out[data-tool="tondeuse"]');
  if (to) {
    const D = pdata(), st = { zones: '1', arbres: 'peu', etroit: '0' };
    const nb = v => v.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0');
    const rng = (id, f) => { const r = $('#' + id); r.addEventListener('input', () => { $('#' + id + 'v').textContent = f(+r.value); run(); }); return r; };
    const qa = rng('t-a', v => nb(v) + '\u00a0m²'), qp = rng('t-p', v => v ? v + '\u00a0%' : 'plat'), qb = rng('t-b', v => eur(v));
    $$('.sel-q .chips', to.closest('.sel')).forEach(g => { g.setAttribute('role', 'group'); $$('button', g).forEach(b => b.addEventListener('click', () => { press(b); st[g.dataset.k] = b.dataset.v; run(); })); });
    const TL = { fil: 'fil périphérique', rtk: 'RTK', lidar: 'LiDAR', vision: 'caméra' };
    function tech(area, slope, budget) {
      if (st.arbres === 'dense') return ['LiDAR ou caméra, ou fil', 'Sous beaucoup d\'arbres, le signal satellite (RTK) décroche. Un robot qui se repère au LiDAR ou à la caméra, ou un modèle à fil, reste fiable.'];
      if (budget < 700) return ['Fil périphérique', 'Sous 700 €, nos fiches ne comptent presque que des robots à fil : il faudra le poser autour de la pelouse, une fois.'];
      if (st.arbres === 'peu' && area >= 1500) return ['RTK, idéalement avec LiDAR ou caméra', 'Sur un grand terrain dégagé, le RTK (satellites) trace des bandes droites au centimètre. Une caméra ou un LiDAR en plus aide près des murs et des haies.'];
      return ['Sans fil : LiDAR, caméra ou RTK', 'Sur un jardin moyen, un robot sans fil évite la pose. Avec quelques arbres, préférez un modèle qui combine LiDAR ou caméra avec le RTK.'];
    }
    function run() {
      const area = +qa.value, slope = +qp.value, budget = +qb.value;
      const [tt, tx] = tech(area, slope, budget);
      $('#t-tech').innerHTML = `<strong>${tt}</strong><span>${tx}</span>`;
      const res = D.map(p => {
        const s = p.specs, nav = s.nav || [], why = [], warn = [];
        let out = '';
        if (s.area_m2 && s.area_m2 < area) out = `trop petit (${nb(s.area_m2)} m² annoncés)`;
        else if (slope && s.slope_pct == null) out = 'pente en % non communiquée';
        else if (slope && s.slope_pct < slope) out = `pente max ${s.slope_pct} %`;
        else if (st.zones === 'n' && !s.multi_zone) out = 'multi-zones non annoncé';
        else if (st.arbres === 'dense' && nav.includes('rtk') && !nav.includes('lidar') && !nav.includes('vision') && !nav.includes('fil')) out = 'RTK seul, fragile sous les arbres';
        else if (p.price > budget) out = p.np ? 'hors budget' : `hors budget (${eur(p.price)})`;
        else if (p.stock === false) out = 'en rupture ce jour';
        if (!out) {
          why.push(`${nb(s.area_m2)} m²`);
          if (slope) why.push(`pente ${s.slope_pct} %${s.awd ? ', 4x4' : ''}`);
          why.push(nav.map(n => TL[n] || n).join(' + '));
          if (st.etroit === '1') warn.push(s.narrow_passage_cm ? `passage mini ${s.narrow_passage_cm} cm` : 'passage mini n.c.');
          if (st.arbres !== 'peu' && nav.includes('rtk') && !nav.includes('lidar')) warn.push('RTK : vérifiez la couverture sous les arbres');
          if (s.boundary_wire) warn.push('fil à poser');
        }
        // marge de surface et de pente : un modèle juste passe après
        const fit = out ? 0 : (s.area_m2 >= area * 1.3 ? 1 : 0) + (st.arbres === 'peu' || nav.includes('lidar') || nav.includes('vision') || nav.includes('fil') ? 1 : 0);
        return { p, out, why, warn, fit };
      }).sort((a, b) => (!!a.out - !!b.out) || b.fit - a.fit || b.p.sc.global - a.p.sc.global);
      const ok = res.filter(r => !r.out);
      $('#t-n').textContent = ok.length ? `${ok.length} modèle${ok.length > 1 ? 's' : ''} éligible${ok.length > 1 ? 's' : ''} sur ${D.length}` : `Aucun modèle éligible sur ${D.length}`;
      to.innerHTML = (ok.length ? '' : '<li class="none">Aucun modèle de nos fiches ne coche toutes les cases. Augmentez le budget, ou découpez le terrain en zones.</li>') + res.slice(0, Math.max(5, ok.length)).map((r, i) => `<li class="${r.out ? 'out' : ''}${!r.out && i === 0 ? ' first' : ''}"><img src="${r.p.img}" alt="" width="64" height="64"><div><a href="${r.p.url}"><strong>${r.p.name}</strong></a><span>${r.out ? 'Écarté : ' + r.out : r.why.join(' · ') + (r.warn.length ? '<br>À vérifier : ' + r.warn.join(', ') : '')}</span></div><div class="sr-r"><span class="m">${px(r.p)}</span><span>indice ${f10(r.p.sc.global)}/10</span></div></li>`).join('');
    }
    run();
  }

  // outil « quel robot piscine pour mon bassin »
  const po = $('#sel-out[data-tool="piscine"]');
  if (po) {
    const D = pdata(), st = { type: 'enterree', forme: 'rect', rev: 'liner', zones: ['walls'], debris: 'peu', fil: 'egal' };
    const nb = v => v.toLocaleString('fr-FR', { maximumFractionDigits: 1 }).replace(/\u202f/g, '\u00a0');
    const rng = (id, f) => { const r = $('#' + id); r.addEventListener('input', () => { $('#' + id + 'v').textContent = f(+r.value); run(); }); return r; };
    const ql = rng('b-l', v => nb(v) + '\u00a0m'), qw = rng('b-w', v => nb(v) + '\u00a0m'), qb = rng('b-b', v => eur(v));
    $$('.sel-q .chips', po.closest('.sel')).forEach(g => {
      g.setAttribute('role', 'group');
      $$('button', g).forEach(b => b.addEventListener('click', () => {
        if (g.dataset.multi) { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); st[g.dataset.k] = $$('button[aria-pressed=true]', g).map(x => x.dataset.v); }
        else { press(b); st[g.dataset.k] = b.dataset.v; }
        run();
      }));
    });
    const ZL = { walls: 'parois', waterline: 'ligne d\'eau', surface: 'surface de l\'eau' };
    const RL = { liner: 'liner', beton: 'béton', carrelage: 'carrelage', coque: 'coque' };
    const revOk = (s, r) => (s.surfaces || []).some(x => x === r || (r === 'carrelage' && x === 'mosaique'));
    function run() {
      const ronde = st.forme === 'ronde', L = +ql.value, W = ronde ? L : +qw.value, budget = +qb.value;
      $('.b-w', po.closest('.sel')).hidden = ronde;
      const area = ronde ? Math.PI * L * L / 4 : L * W;
      const tip = st.debris === 'feuilles' ? 'Beaucoup de feuilles : un grand panier (4 L ou plus) se vide moins souvent. Les modèles qui l\'annoncent passent devant.'
        : st.debris === 'fins' ? 'Sable, pollen, poussière : un filtre fin (petit chiffre en µm) les retient, mais se colmate plus vite. Les filtres les plus fins passent devant.'
        : 'Peu de débris : tous les filtres conviennent, le classement suit le niveau d\'équipement.';
      $('#b-sum').innerHTML = `<strong>Bassin d'environ ${nb(Math.round(area))}\u00a0m²</strong><span>${tip}</span>`;
      const res = D.map(p => {
        const s = p.specs, z = s.zones || {}, pt = s.pool_types || [], why = [], warn = [];
        let out = '';
        if (pt.length && !pt.includes(st.type)) out = st.type === 'hors-sol' ? 'hors sol non annoncé' : 'piscine enterrée non annoncée';
        else if (s.pool_area_m2 && area > s.pool_area_m2) out = `bassin max ${nb(s.pool_area_m2)} m² annoncés`;
        else if (s.pool_length_m && L > s.pool_length_m) out = `longueur max ${nb(s.pool_length_m)} m annoncée`;
        else if (st.rev !== 'autre' && (s.surfaces || []).length && !revOk(s, st.rev)) out = `${RL[st.rev]} non cité par la marque`;
        else if (st.zones.some(k => !z[k])) out = `nettoyage non annoncé : ${st.zones.filter(k => !z[k]).map(k => ZL[k]).join(', ')}`;
        else if (st.fil === 'oui' && s.power !== 'batterie') out = 'filaire';
        else if (st.fil === 'non' && s.power !== 'cable') out = 'sans fil';
        else if (p.price > budget) out = p.np ? 'hors budget' : `hors budget (${eur(p.price)})`;
        else if (p.stock === false) out = 'en rupture ce jour';
        if (!out) {
          why.push(s.power === 'cable' ? `filaire, câble ${s.cable_m ? nb(s.cable_m) + ' m' : 'n.c.'}` : `sans fil, ${s.battery_min ? s.battery_min + ' min' : 'autonomie n.c.'}`);
          why.push(['fond', ...['walls', 'waterline', 'surface'].filter(k => z[k]).map(k => ZL[k])].join(', '));
          why.push(`filtre ${s.filter_um ? s.filter_um + ' µm' : 'n.c.'}${s.filter_l ? ', ' + nb(s.filter_l) + ' L' : ''}`);
          if (s.auto_surface) why.push('remonte seul');
          if (!pt.length) warn.push('types de piscine n.c.');
          if (!s.pool_area_m2 && !s.pool_length_m) warn.push('taille de bassin n.c.');
          if (st.rev !== 'autre' && !(s.surfaces || []).length) warn.push('revêtements n.c.');
          if (st.type === 'hors-sol' && s.hors_sol_note) warn.push(s.hors_sol_note.toLowerCase());
          if (st.debris === 'feuilles' && !(s.filter_l >= 4)) warn.push(s.filter_l ? `panier de ${nb(s.filter_l)} L, à vider souvent` : 'volume du panier n.c.');
        }
        const fit = out ? 0 : st.debris === 'feuilles' ? (s.filter_l || 0) : st.debris === 'fins' ? (s.filter_um ? -s.filter_um : -999) : 0;
        return { p, out, why, warn, fit, nc: warn.length };
      }).sort((a, b) => (!!a.out - !!b.out) || (a.out ? a.p.price - b.p.price : 0) || b.fit - a.fit || a.nc - b.nc || b.p.sc.global - a.p.sc.global);
      const ok = res.filter(r => !r.out);
      $('#b-n').textContent = ok.length ? `${ok.length} modèle${ok.length > 1 ? 's' : ''} éligible${ok.length > 1 ? 's' : ''} sur ${D.length}` : `Aucun modèle éligible sur ${D.length}`;
      po.innerHTML = (ok.length ? '' : '<li class="none">Aucun modèle de nos fiches ne coche toutes les cases. Augmentez le budget, ou retirez une zone à nettoyer.</li>') + res.slice(0, Math.max(5, ok.length)).map((r, i) => `<li class="${r.out ? 'out' : ''}${!r.out && i === 0 ? ' first' : ''}"><img src="${r.p.img}" alt="" width="64" height="64"><div><a href="${r.p.url}"><strong>${r.p.name}</strong></a><span>${r.out ? 'Écarté : ' + r.out : r.why.join(' · ') + (r.warn.length ? '<br>À vérifier : ' + r.warn.join(', ') : '')}</span></div><div class="sr-r"><span class="m">${px(r.p)}</span><span>indice ${f10(r.p.sc.global)}/10</span></div></li>`).join('');
    }
    run();
  }
})();
