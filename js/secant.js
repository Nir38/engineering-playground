// secant.js: a column with an eccentric load (the load line is e off the centroid). Source: Shigley's
// Mechanical Engineering Design, 10th ed., section 4-13, the secant column formula:
//   σmax = P/A·[1 + (e·c/r²)·sec((Le/(2r))·√(P/(A·E)))], Le = K·L, r = √(I/A);
//   mid-length deflection y = e·[sec((Le/2)·√(P/(E·I))) − 1].
// The load that brings σmax to Sy is found by bisection (it is always below the Euler load).
// Uses section() from columns.js. Units: N, mm, MPa. Tests: tests/secant-cases.mjs.
import { section } from './columns.js';

export const SRC_SC = "Shigley's Mechanical Engineering Design, 10th ed., סעיף 4-13";
// sec in mm: sec = { kind, d, D, t, b, h } (mm), c = distance from the centroid to the outer fibre in the bending plane
export function props(sec) {
  const s = section({ kind: sec.kind, d: sec.d, D: sec.D, t: sec.t, b: sec.b, h: sec.h });
  const c = sec.kind === 'rect' ? Math.min(sec.b, sec.h) / 2 : sec.kind === 'tube' ? sec.D / 2 : sec.d / 2;
  return { A: s.A, I: s.I, r: Math.sqrt(s.I / s.A), c };
}
export function secant({ p, Le, E, e, P }) {
  const arg = (Le / (2 * p.r)) * Math.sqrt(P / (p.A * E));
  if (arg >= Math.PI / 2) return { sigma: Infinity, y: Infinity, arg };
  const sec = 1 / Math.cos(arg);
  return { sigma: (P / p.A) * (1 + ((e * p.c) / (p.r * p.r)) * sec), y: e * (sec - 1), arg };
}
export const euler = (p, Le, E) => (Math.PI ** 2 * E * p.I) / (Le * Le);
// the load at which σmax = Sy
export function loadAt(p, Le, E, e, Sy) {
  let lo = 0, hi = euler(p, Le, E) * 0.999999;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (secant({ p, Le, E, e, P: m }).sigma < Sy) lo = m; else hi = m; }
  return lo;
}
