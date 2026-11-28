// vessel.js: pressure vessels under internal pressure. Units: MPa, mm.
// Source: Shigley's Mechanical Engineering Design, 10th ed., section 3-13/3-14:
//   thick wall (Lamé), internal pressure only: σt = A(1 + ro²/r²), σr = A(1 − ro²/r²), σl = A (closed ends),
//   A = p·ri²/(ro² − ri²) (Eq. 3-50, 3-51); thin wall cylinder: σt,av = p·di/(2t), σt,max = p(di + t)/(2t),
//   σl = p·di/(4t) (Eq. 3-53 to 3-55); thin sphere σ = p·di/(4t). Thin-wall theory is used for t/r ≲ 0.1.
// Tests: tests/vessel-cases.mjs.
export const SRC_V = "Shigley's Mechanical Engineering Design, 10th ed., סעיפים 3-13 ו-3-14";

export function lame(p, ri, ro, r) {
  const A = (p * ri * ri) / (ro * ro - ri * ri);
  return { t: A * (1 + (ro * ro) / (r * r)), r: A * (1 - (ro * ro) / (r * r)), l: A };
}
const vonMises = (a, b, c) => Math.sqrt(((a - b) ** 2 + (b - c) ** 2 + (c - a) ** 2) / 2);

// shape: 'cyl' (closed ends) | 'sph'; p internal pressure, di inner diameter, t wall, Sy yield
export function vessel({ shape = 'cyl', p, di, t, Sy }) {
  const ri = di / 2, ro = ri + t, ratio = t / ri;
  if (shape === 'sph') {
    const thin = (p * di) / (4 * t);
    // thick sphere (Lamé for a sphere): σt = p·ri³(ro³ + 2r³)/(2r³(ro³ − ri³)) at r = ri
    const tIn = (p * ri ** 3 * (ro ** 3 + 2 * ri ** 3)) / (2 * ri ** 3 * (ro ** 3 - ri ** 3));
    const vm = vonMises(tIn, tIn, -p);
    return { shape, ri, ro, ratio, thinT: thin, thinL: thin, thickT: tIn, thickR: -p, thickL: tIn, vm, n: Sy / vm, tau: (tIn + p) / 2 };
  }
  const thinT = (p * di) / (2 * t), thinTmax = (p * (di + t)) / (2 * t), thinL = (p * di) / (4 * t);
  const s = lame(p, ri, ro, ri), vm = vonMises(s.t, s.l, s.r);
  return { shape, ri, ro, ratio, thinT, thinTmax, thinL, thickT: s.t, thickR: s.r, thickL: s.l, vm, n: Sy / vm, tau: (s.t - s.r) / 2 };
}
