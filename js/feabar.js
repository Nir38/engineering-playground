// feabar.js: a tapered bar fixed at x = 0 with an axial load P at the free end, meshed with N two-node bar
// elements (k = E·A/l, A taken at each element's mid-length, as in Logan's tapered-bar examples). The
// elements are springs in series, so the tip displacement is Σ P/k_i and each element's stress is P/A_i
// (constant in the element). Exact: δ = P·L·ln(A2/A1)/(E·(A2 − A1)), σ(x) = P/A(x).
// The mid-area rule makes the error fall as 1/N² (order p = 2), which is what Richardson extrapolation uses.
// Units: N, mm, MPa. Uses barElementK and richardson from formulas.js. Tests: tests/feabar-cases.mjs.
import { barElementK, richardson } from './formulas.js';

export const SRC_FB = 'Logan, A First Course in the Finite Element Method, פרק 3; NAFEMS';
export const area = (x, L, A1, A2) => A1 + ((A2 - A1) * x) / L;
export function exactTip(P, L, E, A1, A2) {
  return Math.abs(A2 - A1) < 1e-12 ? (P * L) / (E * A1) : (P * L * Math.log(A2 / A1)) / (E * (A2 - A1));
}
export function feaBar({ N, P, L, E, A1, A2 }) {
  const l = L / N, els = [];
  let u = 0; const nodes = [0];
  for (let i = 0; i < N; i++) { const A = area((i + 0.5) * l, L, A1, A2), k = barElementK(E, A, l); u += P / k; nodes.push(u); els.push({ x0: i * l, x1: (i + 1) * l, A, s: P / A }); }
  const ex = exactTip(P, L, E, A1, A2);
  return { u: nodes[N], nodes, els, ex, err: (100 * (nodes[N] - ex)) / ex, sMaxFE: Math.max(...els.map((e) => e.s)), sMaxEx: P / Math.min(A1, A2) };
}
export const extrapolate = (o) => richardson(feaBar({ ...o }).u, feaBar({ ...o, N: Math.max(1, Math.floor(o.N / 2)) }).u, 2, 2);
