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
  const COLORS = ['var(--acc)', 'var(--blue)', 'var(--teal)'];
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  /* radar : series = [{name, sc}] ; size en px (viewBox carré) */
  function radar(series, opt = {}) {
    const W = opt.w || 500, H = opt.h || 380, cx = W / 2, cy = H / 2, R = H / 2 - 57;
    const n = AXES.length, ang = i => -Math.PI / 2 + i * 2 * Math.PI / n;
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
    const xs = list.map(p => p.price_eur), x0 = 0, x1 = Math.ceil(Math.max(...xs) / 250) * 250;
    const y0 = Math.floor(Math.min(...list.map(p => p.sc.global)) - 1), y1 = 10;
    const X = v => L + (v - x0) / (x1 - x0) * (W - L - Rr), Y = v => H - B - (v - y0) / (y1 - y0) * (H - B - T);
    let o = `<svg class="scatter ${small ? 'compact' : 'wide'}" viewBox="0 0 ${W} ${H}" role="group" aria-label="Prix et indice global de chaque modèle">`;
    for (let v = x0; v <= x1; v += small ? 500 : 250) o += `<line class="gx" x1="${X(v)}" x2="${X(v)}" y1="${T}" y2="${H - B}"/><text class="tx" x="${X(v)}" y="${H - B + 22}" text-anchor="middle">${v.toLocaleString('fr-FR')} €</text>`;
    for (let v = y0; v <= y1; v++) o += `<line class="gx" x1="${L}" x2="${W - Rr}" y1="${Y(v)}" y2="${Y(v)}"/><text class="tx" x="${L - 10}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`;
    o += `<text class="ttl" x="${L}" y="${T - 17}">Indice global /10</text>`;
    // Réserver d'abord les disques, puis placer chaque nom dans un espace libre.
    const points = list.map(p => ({ p, x: X(p.price_eur), y: Y(p.sc.global) }));
    const occupied = points.map(({ x, y }) => [x - 8, y - 8, x + 8, y + 8]);
    const labels = points.map(({ p, x, y }) => {
      const width = [...p.short].reduce((w, c) => w + (/[ilrt. ]/.test(c) ? .34 : /[mwMWO]/.test(c) ? .92 : .61), 0) * (small ? 12 : 13) + 3;
      const positions = Array.from({ length: 19 }, (_, i) => (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 20).flatMap(dy =>
        [x + 11, x - width - 11, x - width / 2].map(left => [Math.max(L, Math.min(W - width - 3, left)), y + dy]));
      const [tx, ty] = positions.find(([l, t]) => t >= T + 10 && t <= H - B - 10 &&
        occupied.every(([a, b, c, d]) => l >= c || l + width <= a || t - 9 >= d || t + 9 <= b)) || positions[0];
      occupied.push([tx, ty - 9, tx + width, ty + 9]);
      if (ty !== y) o += `<line class="leader" x1="${x}" y1="${y}" x2="${Math.min(tx + width - 8, Math.max(x, tx + 4))}" y2="${ty}"/>`;
      const label = `${esc(p.short)} : ${p.price_eur.toLocaleString('fr-FR')} €, ${String(p.sc.global).replace('.', ',')}/10`;
      return `<a href="${p.url}" aria-label="${label}"><title>${label}</title><g class="dot"><circle cx="${x}" cy="${y}" r="7"/><text x="${tx}" y="${ty + 4}">${esc(p.short)}</text></g></a>`;
    });
    return o + labels.join('') + '</svg>';
  }
  g.DR = { AXES, scores, radar, scatter, COLORS };
  if (typeof module !== 'undefined') module.exports = g.DR;
})(typeof window !== 'undefined' ? window : globalThis);
