/* domorobot - indices et graphiques SVG, partagés entre le build (Node) et le navigateur */
(function (g) {
  /* Barème : chaque caractéristique est placée sur une échelle à trois repères, choisis d'après les robots vendus en France :
     4 = bas du marché, 7 = modèle courant, 10 = ce qui se fait de mieux. Repères fixes : ajouter un robot ne change pas les autres. */
  const AXES = [
    { k: 'asp', l: 'Aspiration', d: 'puissance annoncée. 8 000 Pa = 4, 22 000 Pa = 7, 36 000 Pa ou plus = 10.' },
    { k: 'lav', l: 'Lavage', d: 'rouleau 9, patins extensibles 8, patins 7, lingette 4,5. S\'y ajoutent 0,5 si la serpillière se relève de 5 mm, 1 à partir de 10 mm.' },
    { k: 'aut', l: 'Autonomie', d: 'durée maximale annoncée. 120 min = 4, 200 min = 7, 290 min ou plus = 10.' },
    { k: 'obs', l: 'Obstacles', d: 'hauteur de seuil franchissable annoncée. 15 mm = 4, 40 mm = 7, 85 mm ou plus = 10.' },
    { k: 'sta', l: 'Station', d: 'simple base de charge 3. Vidage automatique +2,5, lavage des serpillières à 60 °C ou plus +2 (1,5 à plus basse température), séchage +1, détergent automatique +1, raccord à l\'eau +0,5.' },
    { k: 'cmp', l: 'Compacité', d: 'hauteur du robot. 11 cm = 4, 9,7 cm = 7, 8 cm ou moins = 10.' }
  ];
  const clamp = v => Math.max(0, Math.min(10, v));
  const r1 = v => Math.round(v * 10) / 10;
  /* interpolation entre repères [valeur, note], dans l'ordre des notes croissantes ; f = échelle (log ou linéaire) */
  const ech = (v, pts, f = x => x) => {
    const P = pts.map(([x, n]) => [f(x), n]), x = f(v), up = P[P.length - 1][0] > P[0][0];
    if (up ? x <= P[0][0] : x >= P[0][0]) return P[0][1];
    for (let i = 1; i < P.length; i++) if (up ? x <= P[i][0] : x >= P[i][0]) return r1(P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (x - P[i - 1][0]) / (P[i][0] - P[i - 1][0]));
    return P[P.length - 1][1];
  };
  const NEUTRE = 6; // donnée non communiquée : un peu sous un modèle courant, et axe grisé sur le graphique
  const fin = (o, AX) => { const v = AX.map(a => o[a.k] == null ? NEUTRE : o[a.k]); o.missing = AX.filter(a => o[a.k] == null).map(a => a.l); o.global = r1(v.reduce((a, b) => a + b, 0) / v.length); return o; };
  /* niveau d'équipement affiché à la place d'une note sur 10 */
  const NIVEAUX = [[8, 'Très complet'], [7, 'Complet'], [6, 'Équilibré'], [0, 'Essentiel']];
  const level = v => NIVEAUX.find(([m]) => v >= m)[1];
  function scores(p) {
    const s = p.specs || {}, o = {};
    o.asp = s.suction_pa ? ech(s.suction_pa, [[8000, 4], [22000, 7], [36000, 10]]) : null;
    const mop = { 'rouleau': 9, 'patins extensibles': 8, 'patins': 7, 'lingette': 4.5 }[s.mop_type];
    o.lav = s.mop_type === undefined ? null : r1(clamp((mop || 0) + (s.mop_lift_mm >= 10 ? 1 : s.mop_lift_mm >= 5 ? .5 : 0)));
    o.aut = s.battery_min ? ech(s.battery_min, [[120, 4], [200, 7], [290, 10]]) : null;
    o.obs = s.obstacle_mm ? ech(s.obstacle_mm, [[15, 4], [40, 7], [85, 10]]) : null;
    o.sta = r1(clamp(3 + (s.station_empty ? 2.5 : 0) + (s.station_wash_temp_c >= 60 ? 2 : s.station_wash_temp_c ? 1.5 : 0) + (s.station_dry ? 1 : 0) + (s.station_auto_detergent ? 1 : 0) + (s.water_plumbing_option ? .5 : 0)));
    o.cmp = s.height_cm ? ech(s.height_cm, [[11, 4], [9.7, 7], [8, 10]]) : null;
    return fin(o, AXES);
  }
  /* robots lave-vitres */
  const AXES_V = [
    { k: 'adh', l: 'Adhérence', d: 'aspiration annoncée, en fonctionnement quand la marque la distingue du pic. 2 500 Pa = 4, 3 300 Pa = 7, 6 000 Pa = 10.' },
    { k: 'sec', l: 'Sécurité', d: 'base 3, corde de sécurité +3, batterie de secours en cas de coupure +2,5 (+0,5 si elle tient 30 min), vitres sans cadre gérées +1. Un équipement que la marque ne mentionne pas ne rapporte rien.' },
    { k: 'lib', l: 'Liberté', d: 'sans fil, 8 à 10 selon l\'autonomie (60 min = 8, 130 min = 10). Sur secteur, 4 à 7 selon le câble (4 m = 4, 7 m = 7).' },
    { k: 'vit', l: 'Vitesse', d: 'temps annoncé pour 1 m². 3,2 min = 4, 1,75 min = 7, 1,25 min = 10.' },
    { k: 'sil', l: 'Silence', d: 'bruit annoncé. 72 dB = 4, 66 dB = 7, 60 dB = 10.' },
    { k: 'cnf', l: 'Confort', d: 'base 4, application +2, station +2 (+3 si elle lave la lingette), télécommande +0,5, réservoir de 80 ml ou plus +0,5.' }
  ];
  function scoresV(p) {
    const s = p.specs || {}, o = {}, pa = s.suction_constant_pa || s.suction_pa;
    o.adh = pa ? ech(pa, [[2500, 4], [3300, 7], [6000, 10]]) : null;
    o.sec = (s.safety_rope == null && s.ups == null && s.frameless == null) ? null : r1(clamp(3 + (s.safety_rope ? 3 : 0) + (s.ups ? 2.5 + (s.ups_min >= 30 ? .5 : 0) : 0) + (s.frameless ? 1 : 0)));
    o.lib = s.cordless ? (s.battery_min ? ech(s.battery_min, [[60, 8], [130, 10]]) : 8) : s.cable_m ? ech(s.cable_m, [[4, 4], [7, 7]]) : null;
    o.vit = s.speed_min_m2 ? ech(s.speed_min_m2, [[3.2, 4], [1.75, 7], [1.25, 10]]) : null;
    o.sil = s.noise_db ? ech(s.noise_db, [[72, 4], [66, 7], [60, 10]]) : null;
    o.cnf = r1(clamp(4 + (s.station ? (/lav/i.test(s.station) ? 3 : 2) : 0) + (s.app ? 2 : 0) + (s.remote ? .5 : 0) + (s.tank_ml >= 80 ? .5 : 0)));
    return fin(o, AXES_V);
  }
  /* robots tondeuses */
  const AXES_T = [
    { k: 'sur', l: 'Surface', d: 'surface maximale annoncée, échelle logarithmique. 200 m² = 4, 1 000 m² = 7, 4 000 m² ou plus = 10.' },
    { k: 'pen', l: 'Pente', d: 'pente maximale annoncée. 30 % = 4, 45 % = 7, 80 % ou plus = 10. Une pente donnée seulement en degrés n\'est pas convertie.' },
    { k: 'nav', l: 'Navigation', d: 'fil périphérique seul 4. Sans fil 6, plus 2 pour le LiDAR, 1,5 pour le RTK (GPS de précision), 1 pour la caméra.' },
    { k: 'cou', l: 'Coupe', d: 'largeur de coupe : 18 cm = 4, 22 cm = 6, 40 cm = 8,5. Plus 0,75 si la hauteur se règle depuis l\'application, 0,75 si elle monte à 70 mm ou plus.' },
    { k: 'pil', l: 'Pilotage', d: 'base 4, plusieurs zones +2 (+2,5 à partir de 10 zones), zones interdites virtuelles +2, connexion 4G +1,5.' },
    { k: 'sil', l: 'Silence', d: 'bruit annoncé. 70 dB = 4, 59 dB = 7, 55 dB = 10.' }
  ];
  function scoresT(p) {
    const s = p.specs || {}, o = {}, nav = s.nav || [];
    o.sur = s.area_m2 ? ech(s.area_m2, [[200, 4], [1000, 7], [4000, 10]], Math.log) : null;
    o.pen = s.slope_pct ? ech(s.slope_pct, [[30, 4], [45, 7], [80, 10]]) : null;
    o.nav = !nav.length ? null : nav.length === 1 && nav[0] === 'fil' ? 4 : r1(clamp(6 + (nav.includes('rtk') ? 1.5 : 0) + (nav.includes('lidar') ? 2 : 0) + (nav.includes('vision') ? 1 : 0)));
    o.cou = s.cut_width_cm ? r1(clamp(ech(s.cut_width_cm, [[18, 4], [22, 6], [40, 8.5]]) + (s.cut_height_electric ? .75 : 0) + (s.cut_height_max_mm >= 70 ? .75 : 0))) : null;
    o.pil = r1(clamp(4 + (s.multi_zone ? (typeof s.multi_zone === 'number' && s.multi_zone >= 10 ? 2.5 : 2) : 0) + (s.no_go_zones ? 2 : 0) + (s.cellular_4g ? 1.5 : 0)));
    o.sil = s.noise_db ? ech(s.noise_db, [[70, 4], [59, 7], [55, 10]]) : null;
    return fin(o, AXES_T);
  }
  /* robots piscine */
  const AXES_P = [
    { k: 'cov', l: 'Couverture', d: 'fond 4, parois +2, ligne d\'eau +2, surface de l\'eau +2.' },
    { k: 'aut', l: 'Autonomie', d: 'sans fil : 90 min = 4, 180 min = 7, 300 min ou plus = 10. Filaire : pas de batterie à recharger, le câble fixe la portée. 10 m = 6, 20 m = 8.' },
    { k: 'fil', l: 'Filtration', d: 'filtre le plus fin annoncé, échelle logarithmique. 250 µm = 4, 100 µm = 7, 10 µm ou moins = 10.' },
    { k: 'nav', l: 'Navigation', d: 'base 5, gyroscope +1, capteurs +1,5, caméra +2, cartographie +1. Navigation non décrite par la marque : non communiqué.' },
    { k: 'pra', l: 'Praticité', d: 'base 4, remontée automatique +2, application +1,5, station ou charge sans fil +1,25, robot de 10 kg ou moins +0,75, crochet de récupération +0,5.' },
    { k: 'pol', l: 'Polyvalence', d: 'base 4, compatible hors sol +2, revêtements annoncés +0,5 chacun (2 au plus), surface de bassin jusqu\'à +2 (300 m²).' }
  ];
  function scoresP(p) {
    const s = p.specs || {}, o = {}, z = s.zones || {}, nav = s.nav || [];
    o.cov = r1(clamp((z.floor ? 4 : 0) + (z.walls ? 2 : 0) + (z.waterline ? 2 : 0) + (z.surface ? 2 : 0)));
    o.aut = s.power === 'batterie' ? (s.battery_min ? ech(s.battery_min, [[90, 4], [180, 7], [300, 10]]) : null) : s.cable_m ? ech(s.cable_m, [[10, 6], [20, 8]]) : null;
    o.fil = s.filter_um ? ech(s.filter_um, [[250, 4], [100, 7], [10, 10]], Math.log) : null;
    o.nav = !nav.length ? null : r1(clamp(5 + (nav.includes('gyroscope') ? 1 : 0) + (nav.includes('capteurs') ? 1.5 : 0) + (nav.includes('camera') ? 2 : 0) + (nav.includes('cartographie') ? 1 : 0)));
    o.pra = r1(clamp(4 + (s.app ? 1.5 : 0) + (s.auto_surface ? 2 : 0) + (s.station || s.wireless_charging ? 1.25 : 0) + (s.hook ? .5 : 0) + (s.weight_kg && s.weight_kg <= 10 ? .75 : 0)));
    const pt = s.pool_types || [], sf = new Set((s.surfaces || []).map(x => x === 'mosaique' ? 'carrelage' : x));
    o.pol = !pt.length && !sf.size && !s.pool_area_m2 ? null : r1(clamp(4 + (pt.includes('hors-sol') ? 2 : 0) + Math.min(2, sf.size * .5) + (s.pool_area_m2 ? ech(s.pool_area_m2, [[30, 0], [300, 2]], Math.log) : 0)));
    return fin(o, AXES_P);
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
    o += `<desc>${series.map(s => esc(s.name || '') + ' : ' + AXES.map(a => a.l + ' ' + (s.sc[a.k] ?? 'non communiqué')).join(', ')).join(' ; ')}</desc>`;
    for (const lv of [2.5, 5, 7.5, 10]) o += `<polygon class="rg" points="${AXES.map((_, i) => pt(i, lv).join(',')).join(' ')}"/>`;
    o += `<polygon class="rm" points="${AXES.map((_, i) => pt(i, 7).join(',')).join(' ')}"/>`;
    AXES.forEach((a, i) => {
      const nc = series.every(s => s.sc[a.k] == null);
      const [x, y] = pt(i, 10); o += `<line class="ra${nc ? ' nc' : ''}" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}"/>`;
      const [lx, ly] = pt(i, W < 400 ? 11.6 : 11.2), c = Math.cos(ang(i));
      const anchor = Math.abs(c) < .2 ? 'middle' : c > 0 ? 'start' : 'end';
      const vals = series.length === 1 ? `<tspan x="${lx}" dy="18" class="rv${nc ? ' nc' : ''}">${nc ? 'non communiqué' : String(series[0].sc[a.k]).replace('.', ',')}</tspan>` : '';
      o += `<text class="rl${nc ? ' nc' : ''}" x="${lx}" y="${ly + (vals ? i === 3 ? 13 : -4 : 5)}" text-anchor="${anchor}">${a.l}${vals}</text>`;
    });
    series.forEach((s, si) => {
      const col = opt.colors ? opt.colors[si] : COLORS[si % 3];
      const pts = AXES.map((a, i) => s.sc[a.k] == null ? '' : pt(i, s.sc[a.k]).join(',')).filter(Boolean).join(' ');
      o += `<polygon class="rs" stroke-dasharray="${['none', '9 4', '3 4'][COLORS.indexOf(col)] || 'none'}" points="${pts}" style="fill:${col};stroke:${col}"/>`;
      AXES.forEach((a, i) => { if (s.sc[a.k] != null) { const [x, y] = pt(i, s.sc[a.k]); o += `<circle cx="${x}" cy="${y}" r="4.2" stroke="white" stroke-width="1.5" style="fill:${col}"/>`; } });
    });
    return o + '</svg>';
  }
  /* nuage prix / indice global */
  function scatter(list, opt = {}) {
    if (opt.small == null) return scatter(list, { ...opt, small: false }) + scatter(list, { small: true });
    const small = opt.small, W = small ? 344 : opt.w || 760, H = small ? 680 : opt.h || 440;
    const L = small ? 25 : 96, B = 38, T = 36, Rr = small ? 23 : 32;
    const xs = list.map(p => p.price_eur), x0 = 0, xm = Math.max(...xs);
    const step = [250, 500, 1000].find(s => xm / s <= (small ? 4 : 8)) || 1000, x1 = Math.ceil(xm / step) * step;
    const y0 = Math.min(...list.map(p => p.sc.global)) - .4, y1 = Math.min(10, Math.max(...list.map(p => p.sc.global)) + .5), bandes = [];
    const X = v => L + (v - x0) / (x1 - x0) * (W - L - Rr), Y = v => H - B - (v - y0) / (y1 - y0) * (H - B - T);
    let o = `<svg class="scatter ${small ? 'compact' : 'wide'}" viewBox="0 0 ${W} ${H}" role="group" aria-label="Prix et niveau d'équipement de chaque modèle">`;
    for (let v = x0; v <= x1; v += small ? Math.max(500, step) : step) o += `<line class="gx" x1="${X(v)}" x2="${X(v)}" y1="${T}" y2="${H - B}"/><text class="tx" x="${X(v)}" y="${H - B + 22}" text-anchor="middle">${v.toLocaleString('fr-FR')} €</text>`;
    for (const [m, n] of NIVEAUX) { const v = Math.max(m, y0), top = Math.min(y1, m === 8 ? 10 : m ? m + 1 : 6); if (top <= v) continue; o += `<line class="gx" x1="${L}" x2="${W - Rr}" y1="${Y(v)}" y2="${Y(v)}"/>` + (small ? `<text class="tx nv" x="${L + 4}" y="${Y(top) + 15}">${n}</text>` : `<text class="tx nv" x="${L - 12}" y="${(Y(top) + Y(v)) / 2 + 4}" text-anchor="end">${n}</text>`); if (small) bandes.push([L, Y(top) + 3, L + 86, Y(top) + 19]); }
    o += `<text class="ttl" x="${small ? L : 4}" y="${T - 17}">Niveau d'équipement</text>`;
    // Réserver d'abord les disques, puis placer chaque nom dans un espace libre.
    const points = list.map(p => ({ p, x: X(p.price_eur), y: Y(p.sc.global) }));
    const occupied = [...bandes, ...points.map(({ x, y }) => [x - 8, y - 8, x + 8, y + 8])];
    const labels = points.map(({ p, x, y }) => {
      const width = [...p.short].reduce((w, c) => w + (/[ilrt. ]/.test(c) ? .34 : /[mwMWO]/.test(c) ? .92 : .61), 0) * (small ? 12 : 13) + 3;
      const positions = Array.from({ length: 101 }, (_, i) => (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 8).flatMap(dy =>
        [x + 11, x - width - 11, x - width / 2, x + 40, x - width - 40].map(left => [Math.max(L, Math.min(W - width - 3, left)), y + dy]));
      const [tx, ty] = positions.find(([l, t]) => t >= T + 10 && t <= H - B - 10 &&
        occupied.every(([a, b, c, d]) => l >= c || l + width <= a || t - 9 >= d || t + 9 <= b)) || positions[0];
      occupied.push([tx, ty - 9, tx + width, ty + 9]);
      if (ty !== y) o += `<line class="leader" x1="${x}" y1="${y}" x2="${Math.min(tx + width - 8, Math.max(x, tx + 4))}" y2="${ty}"/>`;
      const label = `${esc(p.short)} : ${p.price_eur.toLocaleString('fr-FR')} €, ${level(p.sc.global).toLowerCase()}`;
      return `<a href="${p.url}" aria-label="${label}"><title>${label}</title><g class="dot"><circle cx="${x}" cy="${y}" r="7"/><text x="${tx}" y="${ty + 4}">${esc(p.short)}</text></g></a>`;
    });
    return o + labels.join('') + '</svg>';
  }
  g.DR = { AXES, AXES_V, AXES_T, AXES_P, scores, scoresV, scoresT, scoresP, level, radar, scatter, COLORS };
  if (typeof module !== 'undefined') module.exports = g.DR;
})(typeof window !== 'undefined' ? window : globalThis);
