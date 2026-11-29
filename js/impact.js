// impact.js: a weight W dropped from height h onto an elastic member (energy method, member mass neglected).
// Energy: W·(h + δ) = ½·k·δ²  →  δmax = δst·(1 + √(1 + 2h/δst)),  δst = W/k.  h = 0 (sudden load) → factor 2.
// Members (round bar, diameter d): axial rod k = AE/L (σ = P/A); simply supported beam, load at mid-span
// k = 48EI/L³ (M = PL/4); cantilever, load at the tip k = 3EI/L³ (M = PL). An optional pad (spring kp) in series.
// Source: Hibbeler, Mechanics of Materials, Energy Methods (Impact Loading); beam stiffnesses: standard tables.
// Units: N, mm, MPa (N/mm²), N/mm. Tests: tests/impact-cases.mjs.
export const SRC_IM = 'Hibbeler, Mechanics of Materials, פרק Energy Methods (Impact Loading)';
export const MEMBERS = { rod: { name: 'מוט במתיחה/לחיצה' }, ss: { name: 'קורה פשוטה, באמצע' }, cant: { name: 'קורה זיזית, בקצה' } };

export function stiff({ member, d, L, E }) {
  const A = (Math.PI / 4) * d * d, I = (Math.PI / 64) * d ** 4, c = d / 2;
  if (member === 'rod') return { A, I, k: (A * E) / L, stress: (P) => P / A };
  if (member === 'ss') return { A, I, k: (48 * E * I) / L ** 3, stress: (P) => (P * L / 4) * c / I };
  return { A, I, k: (3 * E * I) / L ** 3, stress: (P) => (P * L) * c / I };
}
export const factor = (h, dst) => 1 + Math.sqrt(1 + (2 * h) / dst);

export function impact({ member, d, L, E, W, h, kp = 0 }) {
  const s = stiff({ member, d, L, E }), k = kp > 0 ? 1 / (1 / s.k + 1 / kp) : s.k;
  const dst = W / k, n = factor(h, dst), dmax = n * dst, P = k * dmax;
  return { k: s.k, keff: k, dst, n, dmax, P, dMember: P / s.k, sigma: s.stress(P), sigmaSt: s.stress(W) };
}
