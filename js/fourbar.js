// fourbar.js: a planar four-bar linkage. L1 ground (O2 at the origin, O4 at (L1, 0)), L2 input crank,
// L3 coupler, L4 output rocker. Positions by intersecting two circles (open or crossed branch), the Grashof
// condition S + L ≤ P + Q and the Grashof class, the transmission angle between coupler and rocker
// (good practice: keep it between about 40° and 140°), and a point on the coupler for the coupler curve.
// Source: Norton, Design of Machinery, chapters 2 and 4. Tests: tests/fourbar-cases.mjs.
export const SRC_FB4 = 'Norton, Design of Machinery, פרקים 2 ו-4';
const rad = Math.PI / 180;

export function grashof(L1, L2, L3, L4) {
  const s = [L1, L2, L3, L4].slice().sort((a, b) => a - b), S = s[0], L = s[3], PQ = s[1] + s[2];
  const g = S + L < PQ - 1e-9, special = Math.abs(S + L - PQ) <= 1e-9;
  let kind;
  if (special) kind = 'change'; // change point: can fold flat
  else if (!g) kind = 'nongrashof'; // triple rocker: no link turns fully
  else if (S === L1) kind = 'dcrank'; // shortest is the ground: double crank (drag link)
  else if (S === L2 || S === L4) kind = 'crankrocker'; // shortest is a side link: crank-rocker
  else kind = 'drocker'; // shortest is the coupler: Grashof double rocker
  return { grashof: g || special, kind, S, L, PQ };
}
// joint positions for crank angle θ2 (deg); branch +1 open, −1 crossed; null if the loop cannot close
export function position(L1, L2, L3, L4, th2, branch = 1, cp = { r: 0.5, a: 30 }) {
  const A = [L2 * Math.cos(th2 * rad), L2 * Math.sin(th2 * rad)], O4 = [L1, 0];
  const dx = O4[0] - A[0], dy = O4[1] - A[1], d = Math.hypot(dx, dy);
  if (d > L3 + L4 || d < Math.abs(L3 - L4) || d === 0) return null;
  const a = (L3 * L3 - L4 * L4 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L3 * L3 - a * a));
  const mx = A[0] + (a * dx) / d, my = A[1] + (a * dy) / d, B = [mx - (branch * h * dy) / d, my + (branch * h * dx) / d];
  const th3 = Math.atan2(B[1] - A[1], B[0] - A[0]), th4 = Math.atan2(B[1] - O4[1], B[0] - O4[0]);
  const u = [A[0] - B[0], A[1] - B[1]], v = [O4[0] - B[0], O4[1] - B[1]];
  const mu = Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v))))) / rad;
  // coupler point: at r·L3 along AB, rotated by angle a from it
  const P = [A[0] + cp.r * L3 * Math.cos(th3 + cp.a * rad), A[1] + cp.r * L3 * Math.sin(th3 + cp.a * rad)];
  return { A, B, O4, th3: th3 / rad, th4: th4 / rad, mu, P };
}
// the range of θ2 where the loop closes (for a full-turning crank: all of it)
export function crankRange(L1, L2, L3, L4, step = 1) {
  const ok = []; for (let t = 0; t < 360; t += step) if (position(L1, L2, L3, L4, t)) ok.push(t);
  const full = ok.length === Math.round(360 / step);
  // the closing arc as [lo, hi] with hi possibly above 360 when it wraps past 0°
  let lo = ok[0], hi = ok[ok.length - 1];
  const gap = ok.findIndex((t, i) => i > 0 && t - ok[i - 1] > step + 1e-9);
  if (!full && gap > 0 && ok[0] === 0 && ok[ok.length - 1] >= 360 - step) { lo = ok[gap]; hi = ok[gap - 1] + 360; }
  return { full, ok, lo, hi };
}
