/* domorobot - indices et graphiques SVG, partagés entre le build (Node) et le navigateur */
(function (g) {
  const AXES = [
    { k: 'asp', l: 'Aspiration', d: 'Puissance d\'aspiration annoncée (Pa), échelle logarithmique de 5 000 Pa (0) à 42 000 Pa (10).' },
    { k: 'lav', l: 'Lavage', d: 'Type de serpillière (rouleau, patins extensibles, patins, lingette) et relevage sur tapis.' },
    { k: 'aut', l: 'Autonomie', d: 'Durée maximale annoncée sur une charge, de 60 min (0) à 300 min (10).' },
    { k: 'obs', l: 'Obstacles', d: 'Hauteur de seuil franchissable annoncée (double marche si la marque la donne), de 10 mm (0) à 90 mm (10).' },
    { k: 'sta', l: 'Station', d: 'Vidage auto, lavage à l\'eau chaude, séchage, détergent auto, raccord à l\'eau.' },
    { k: 'cmp', l: 'Compacité', d: 'Hauteur du robot, de 11 cm (encombrant) à 7,5 cm (passe sous presque tout).' }
  ];
  const clamp = v => Math.max(0, Math.min(10, v));
  const r1 = v => Math.round(v * 10) / 10;
  function scores(p) {
    const s = p.specs || {}, o = {};
    o.asp = s.suction_pa ? r1(clamp(10 * (Math.log(s.suction_pa) - Math.log(5000)) / (Math.log(42000) - Math.log(5000)))) : null;
    const mop = { 'rouleau': 9, 'patins extensibles': 8, 'patins': 6.5, 'lingette': 3 }[s.mop_type];
    o.lav = s.mop_type === undefined ? null : r1(clamp((mop || 0) + (s.mop_lift_mm >= 10 ? 1 : s.mop_lift_mm >= 5 ? .5 : 0)));
    o.aut = s.battery_min ? r1(clamp((s.battery_min - 60) / 24)) : null;
    o.obs = s.obstacle_mm ? r1(clamp(10 * (s.obstacle_mm - 10) / 80)) : null;
    o.sta = r1(clamp((s.station_empty ? 2.5 : 0) + (s.station_wash_temp_c >= 60 ? 2.5 : s.station_wash_temp_c ? 1.5 : s.mop_type && s.station_dry ? 1 : 0) + (s.station_dry ? 2 : 0) + (s.station_auto_detergent ? 1.5 : 0) + (s.water_plumbing_option ? 1.5 : 0)));
    o.cmp = s.height_cm ? r1(clamp(10 * (11 - s.height_cm) / 3.5)) : null;
    const v = AXES.map(a => o[a.k] == null ? 5 : o[a.k]);
    o.missing = AXES.filter(a => o[a.k] == null).map(a => a.l);
    o.global = r1(v.reduce((a, b) => a + b, 0) / v.length);
    return o;
  }
  /* robots lave-vitres : axes propres, même principe (fiche technique -> 0 à 10) */
  const AXES_V = [
    { k: 'adh', l: 'Adhérence', d: 'Aspiration annoncée (Pa) : la valeur en fonctionnement quand la marque donne aussi un pic, sinon la seule valeur publiée. De 2 000 Pa (0) à 6 000 Pa (10).' },
    { k: 'sec', l: 'Sécurité', d: 'Corde de sécurité 4 points, batterie de secours en cas de coupure 3 points (+1 si 30 min ou plus), vitres sans cadre gérées 2 points. Un équipement que la marque ne mentionne pas ne rapporte rien.' },
    { k: 'lib', l: 'Liberté', d: 'Sans fil sur batterie : 6 points + jusqu\'à 4 selon l\'autonomie (150 min = 4). Sur secteur : selon la longueur de câble, de 3 m (0) à 6,3 m (5, plafond).' },
    { k: 'vit', l: 'Vitesse', d: 'Temps annoncé pour 1 m², de 3,5 min (0) à 1,25 min (10).' },
    { k: 'sil', l: 'Silence', d: 'Bruit annoncé, de 74 dB (0) à 60 dB (10).' },
    { k: 'cnf', l: 'Confort', d: 'Station 3 points (5 si elle lave la lingette), application 2,5, télécommande 1, réservoir de 80 ml ou plus 1,5.' }
  ];
  function scoresV(p) {
    const s = p.specs || {}, o = {};
    const pa = s.suction_constant_pa || s.suction_pa;
    o.adh = pa ? r1(clamp(10 * (pa - 2000) / 4000)) : null;
    o.sec = (s.safety_rope == null && s.ups == null && s.frameless == null) ? null : r1(clamp((s.safety_rope ? 4 : 0) + (s.ups ? 3 + (s.ups_min >= 30 ? 1 : 0) : 0) + (s.frameless ? 2 : 0)));
    o.lib = s.cordless ? r1(clamp(6 + Math.min(4, (s.battery_min || 0) / 150 * 4))) : s.cable_m ? r1(clamp(Math.min(5, (s.cable_m - 3) / 3.3 * 5))) : null;
    o.vit = s.speed_min_m2 ? r1(clamp(10 * (3.5 - s.speed_min_m2) / 2.25)) : null;
    o.sil = s.noise_db ? r1(clamp(10 * (74 - s.noise_db) / 14)) : null;
    o.cnf = r1(clamp((s.station ? (/lav/i.test(s.station) ? 5 : 3) : 0) + (s.app ? 2.5 : 0) + (s.remote ? 1 : 0) + (s.tank_ml >= 80 ? 1.5 : 0)));
    const v = AXES_V.map(a => o[a.k] == null ? 5 : o[a.k]);
    o.missing = AXES_V.filter(a => o[a.k] == null).map(a => a.l);
    o.global = r1(v.reduce((a, b) => a + b, 0) / v.length);
    return o;
  }
  /* robots tondeuses : axes propres, même principe (fiche technique -> 0 à 10) */
  const AXES_T = [
    { k: 'sur', l: 'Surface', d: 'Surface maximale annoncée, échelle logarithmique de 300 m² (0) à 5 000 m² (10).' },
    { k: 'pen', l: 'Pente', d: 'Pente maximale annoncée en %, de 20 % (0) à 80 % (10). Une pente donnée seulement en degrés n\'est pas convertie : l\'indice reste n.c.' },
    { k: 'nav', l: 'Navigation', d: 'Fil périphérique seul : 2. Sans fil : 5, plus 2 pour le RTK (GNSS centimétrique), 2 pour le LiDAR, 1 pour la vision par caméra.' },
    { k: 'cou', l: 'Coupe', d: 'Largeur de coupe de 18 cm (0) à 40 cm (7), plus 1,5 si la hauteur se règle depuis l\'application et 1,5 si elle monte à 70 mm ou plus.' },
    { k: 'pil', l: 'Pilotage', d: 'Multi-zones 3 points (4 si 10 zones ou plus annoncées), zones d\'exclusion virtuelles 3, connexion 4G (incluse ou en option) 3.' },
    { k: 'sil', l: 'Silence', d: 'Bruit annoncé, de 70 dB (0) à 55 dB (10).' }
  ];
  function scoresT(p) {
    const s = p.specs || {}, o = {}, nav = s.nav || [];
    o.sur = s.area_m2 ? r1(clamp(10 * (Math.log(s.area_m2) - Math.log(300)) / (Math.log(5000) - Math.log(300)))) : null;
    o.pen = s.slope_pct ? r1(clamp(10 * (s.slope_pct - 20) / 60)) : null;
    o.nav = !nav.length ? null : nav.length === 1 && nav[0] === 'fil' ? 2 : r1(clamp(5 + (nav.includes('rtk') ? 2 : 0) + (nav.includes('lidar') ? 2 : 0) + (nav.includes('vision') ? 1 : 0)));
    o.cou = s.cut_width_cm ? r1(clamp(Math.min(7, 7 * (s.cut_width_cm - 18) / 22) + (s.cut_height_electric ? 1.5 : 0) + (s.cut_height_max_mm >= 70 ? 1.5 : 0))) : null;
    o.pil = r1(clamp((s.multi_zone ? (typeof s.multi_zone === 'number' && s.multi_zone >= 10 ? 4 : 3) : 0) + (s.no_go_zones ? 3 : 0) + (s.cellular_4g ? 3 : 0)));
    o.sil = s.noise_db ? r1(clamp(10 * (70 - s.noise_db) / 15)) : null;
    const v = AXES_T.map(a => o[a.k] == null ? 5 : o[a.k]);
    o.missing = AXES_T.filter(a => o[a.k] == null).map(a => a.l);
    o.global = r1(v.reduce((a, b) => a + b, 0) / v.length);
    return o;
  }
  /* robots piscine : axes propres, même principe (fiche technique -> 0 à 10) */
  const AXES_P = [
    { k: 'cov', l: 'Couverture', d: 'Zones nettoyées annoncées : fond 3, parois 3, ligne d\'eau 2,5, surface de l\'eau 1,5.' },
    { k: 'aut', l: 'Autonomie', d: 'Sans fil : 5 + 5 x (minutes - 60) / 180, soit 60 min = 5 et 240 min ou plus = 10. Filaire : longueur de câble, de 10 m (1) à 30 m (5) ; le cycle n\'est pas limité par une batterie, mais le câble limite la taille du bassin.' },
    { k: 'fil', l: 'Filtration', d: 'Finesse de filtration la plus fine annoncée, échelle logarithmique de 250 µm (0) à 3 µm (10).' },
    { k: 'nav', l: 'Navigation', d: '2 de base, gyroscope 2, capteurs (ultrasons, infrarouge) 2, caméra ou IA de vision 2,5, cartographie ou planification 1,5. Navigation non décrite par la marque : n.c.' },
    { k: 'pra', l: 'Praticité', d: 'Application 2, remontée automatique en fin de cycle 3, station ou charge sans fil 2,5, crochet de récupération 1, robot de 10 kg ou moins 1,5.' },
    { k: 'pol', l: 'Polyvalence', d: 'Compatible hors sol 3, revêtements annoncés 1 point chacun (4 au plus), surface de bassin de 30 m² (0) à 300 m² (3, logarithmique).' }
  ];
  function scoresP(p) {
    const s = p.specs || {}, o = {}, z = s.zones || {}, nav = s.nav || [];
    o.cov = r1(clamp((z.floor ? 3 : 0) + (z.walls ? 3 : 0) + (z.waterline ? 2.5 : 0) + (z.surface ? 1.5 : 0)));
    o.aut = s.power === 'batterie' ? (s.battery_min ? r1(clamp(5 + 5 * (s.battery_min - 60) / 180)) : null) : s.cable_m ? r1(clamp(1 + 4 * (Math.min(30, s.cable_m) - 10) / 20)) : null;
    o.fil = s.filter_um ? r1(clamp(10 * (Math.log(250) - Math.log(s.filter_um)) / (Math.log(250) - Math.log(3)))) : null;
    o.nav = !nav.length ? null : r1(clamp(2 + (nav.includes('gyroscope') ? 2 : 0) + (nav.includes('capteurs') ? 2 : 0) + (nav.includes('camera') ? 2.5 : 0) + (nav.includes('cartographie') ? 1.5 : 0)));
    o.pra = r1(clamp((s.app ? 2 : 0) + (s.auto_surface ? 3 : 0) + (s.station || s.wireless_charging ? 2.5 : 0) + (s.hook ? 1 : 0) + (s.weight_kg && s.weight_kg <= 10 ? 1.5 : 0)));
    const pt = s.pool_types || [], sf = new Set((s.surfaces || []).map(x => x === 'mosaique' ? 'carrelage' : x));
    o.pol = !pt.length && !sf.size && !s.pool_area_m2 ? null : r1(clamp((pt.includes('hors-sol') ? 3 : 0) + Math.min(4, sf.size) + (s.pool_area_m2 ? Math.max(0, Math.min(3, 3 * (Math.log(s.pool_area_m2) - Math.log(30)) / (Math.log(300) - Math.log(30)))) : 0)));
    const v = AXES_P.map(a => o[a.k] == null ? 5 : o[a.k]);
    o.missing = AXES_P.filter(a => o[a.k] == null).map(a => a.l);
    o.global = r1(v.reduce((a, b) => a + b, 0) / v.length);
    return o;
  }
  const AX0 = AXES;
  const COLORS = ['var(--acc)', 'var(--blue)', 'var(--teal)'];
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  /* radar : series = [{name, sc}] ; size en px (viewBox carré) */
  function radar(series, opt = {}) {
    const W = opt.w || 500, H = opt.h || 380, cx = W / 2, cy = H / 2, R = H / 2 - 57;
    const AXES = opt.axes || AX0, n = AXES.length, ang = i => -Math.PI / 2 + i * 2 * Math.PI / n;
    const pt = (i, v) => [cx + Math.cos(ang(i)) * R * v / 10, cy + Math.sin(ang(i)) * R * v / 10];
    let o = `<svg class="radar" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opt.label || 'Graphique radar des indices')}">`;
    o += `<desc>${series.map(s => esc(s.name || '') + ' : ' + AXES.map(a => a.l + ' ' + (s.sc[a.k] ?? 'n.c.')).join(', ')).join(' ; ')}</desc>`;
    for (const lv of [2.5, 5, 7.5, 10]) o += `<polygon class="rg" points="${AXES.map((_, i) => pt(i, lv).join(',')).join(' ')}"/>`;
    AXES.forEach((a, i) => {
      const [x, y] = pt(i, 10); o += `<line class="ra" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}"/>`;
      const [lx, ly] = pt(i, W < 400 ? 11.6 : 11.2), c = Math.cos(ang(i));
      const anchor = Math.abs(c) < .2 ? 'middle' : c > 0 ? 'start' : 'end';
      const vals = series.length === 1 ? `<tspan x="${lx}" dy="18" class="rv">${series[0].sc[a.k] == null ? 'n.c.' : String(series[0].sc[a.k]).replace('.', ',')}</tspan>` : '';
      o += `<text class="rl" x="${lx}" y="${ly + (vals ? i === 3 ? 13 : -4 : 5)}" text-anchor="${anchor}">${a.l}${vals}</text>`;
    });
    series.forEach((s, si) => {
      const col = opt.colors ? opt.colors[si] : COLORS[si % 3];
      const pts = AXES.map((a, i) => pt(i, s.sc[a.k] == null ? 0 : s.sc[a.k]).join(',')).join(' ');
      o += `<polygon class="rs" stroke-dasharray="${['none', '9 4', '3 4'][COLORS.indexOf(col)] || 'none'}" points="${pts}" style="fill:${col};stroke:${col}"/>`;
      AXES.forEach((a, i) => { if (s.sc[a.k] != null) { const [x, y] = pt(i, s.sc[a.k]); o += `<circle cx="${x}" cy="${y}" r="4.2" stroke="white" stroke-width="1.5" style="fill:${col}"/>`; } });
    });
    return o + '</svg>';
  }
  /* nuage prix / indice global */
  function scatter(list, opt = {}) {
    if (opt.small == null) return scatter(list, { ...opt, small: false }) + scatter(list, { small: true });
    const small = opt.small, W = small ? 344 : opt.w || 760, H = small ? 478 : opt.h || 440;
    const L = small ? 25 : 46, B = 38, T = 36, Rr = small ? 23 : 32;
    const xs = list.map(p => p.price_eur), x0 = 0, xm = Math.max(...xs);
    const step = [250, 500, 1000].find(s => xm / s <= (small ? 4 : 8)) || 1000, x1 = Math.ceil(xm / step) * step;
    const y0 = Math.floor(Math.min(...list.map(p => p.sc.global)) - 1), y1 = 10;
    const X = v => L + (v - x0) / (x1 - x0) * (W - L - Rr), Y = v => H - B - (v - y0) / (y1 - y0) * (H - B - T);
    let o = `<svg class="scatter ${small ? 'compact' : 'wide'}" viewBox="0 0 ${W} ${H}" role="group" aria-label="Prix et indice global de chaque modèle">`;
    for (let v = x0; v <= x1; v += small ? Math.max(500, step) : step) o += `<line class="gx" x1="${X(v)}" x2="${X(v)}" y1="${T}" y2="${H - B}"/><text class="tx" x="${X(v)}" y="${H - B + 22}" text-anchor="middle">${v.toLocaleString('fr-FR')} €</text>`;
    for (let v = y0; v <= y1; v++) o += `<line class="gx" x1="${L}" x2="${W - Rr}" y1="${Y(v)}" y2="${Y(v)}"/><text class="tx" x="${L - 10}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`;
    o += `<text class="ttl" x="${L}" y="${T - 17}">Indice global /10</text>`;
    // Réserver d'abord les disques, puis placer chaque nom dans un espace libre.
    const points = list.map(p => ({ p, x: X(p.price_eur), y: Y(p.sc.global) }));
    const occupied = points.map(({ x, y }) => [x - 8, y - 8, x + 8, y + 8]);
    const labels = points.map(({ p, x, y }) => {
      const width = [...p.short].reduce((w, c) => w + (/[ilrt. ]/.test(c) ? .34 : /[mwMWO]/.test(c) ? .92 : .61), 0) * (small ? 12 : 13) + 3;
      const positions = Array.from({ length: 41 }, (_, i) => (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 20).flatMap(dy =>
        [x + 11, x - width - 11, x - width / 2, x + 40, x - width - 40].map(left => [Math.max(L, Math.min(W - width - 3, left)), y + dy]));
      const [tx, ty] = positions.find(([l, t]) => t >= T + 10 && t <= H - B - 10 &&
        occupied.every(([a, b, c, d]) => l >= c || l + width <= a || t - 9 >= d || t + 9 <= b)) || positions[0];
      occupied.push([tx, ty - 9, tx + width, ty + 9]);
      if (ty !== y) o += `<line class="leader" x1="${x}" y1="${y}" x2="${Math.min(tx + width - 8, Math.max(x, tx + 4))}" y2="${ty}"/>`;
      const label = `${esc(p.short)} : ${p.price_eur.toLocaleString('fr-FR')} €, ${String(p.sc.global).replace('.', ',')}/10`;
      return `<a href="${p.url}" aria-label="${label}"><title>${label}</title><g class="dot"><circle cx="${x}" cy="${y}" r="7"/><text x="${tx}" y="${ty + 4}">${esc(p.short)}</text></g></a>`;
    });
    return o + labels.join('') + '</svg>';
  }
  g.DR = { AXES, AXES_V, AXES_T, AXES_P, scores, scoresV, scoresT, scoresP, radar, scatter, COLORS };
  if (typeof module !== 'undefined') module.exports = g.DR;
})(typeof window !== 'undefined' ? window : globalThis);
