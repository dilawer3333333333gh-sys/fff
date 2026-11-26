function cr(p0, p1, p2, p3, u) { const u2 = u * u, u3 = u2 * u; return 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3); }
const sm = (u) => u * u * (3 - 2 * u);
export function camAtK(K, t) {
  let i = 0; while (i < K.length - 2 && t >= K[i + 1].t) i++;
  const a = K[i], b = K[i + 1], p0 = K[Math.max(0, i - 1)], p3 = K[Math.min(K.length - 1, i + 2)];
  const u = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t)));
  const o = { pos: [0, 0, 0], look: [0, 0, 0] };
  for (let k = 0; k < 3; k++) { o.pos[k] = cr(p0.pos[k], a.pos[k], b.pos[k], p3.pos[k], u); o.look[k] = cr(p0.look[k], a.look[k], b.look[k], p3.look[k], u); }
  const sc = (n, d) => { const g = (x) => (x === undefined ? d : x); return cr(g(p0[n]), g(a[n]), g(b[n]), g(p3[n]), u); };
  o.fov = sc('fov', 45); o.roll = sc('roll', 0); o.focus = Math.max(0.4, sc('focus', 6)); o.ap = Math.max(0, sc('ap', 6));
  return o;
}
