// inertia.js: sizing a motor and gear ratio for a point-to-point move of a rotating load.
// Gear ratio n (motor turns n times per load turn), ideal gearbox. Load move θ in time t, triangular speed
// profile: α_L = 4θ/t², ω_L,peak = 2θ/t. Reflected to the motor:
//   J_total = J_M + J_L/n²,  T_M = J_total·(n·α_L) + T_L/n = (J_M·n + J_L/n)·α_L + T_L/n,  ω_M,peak = n·ω_L,peak.
// With no load torque, T_M is smallest at n* = √(J_L/J_M) (inertia match: reflected load inertia = motor inertia),
// T_M,min = 2·√(J_L·J_M)·α_L. Source: Hughes & Drury, Electric Motors and Drives (inertia matching, optimum
// gear ratio); kinematics of a triangular profile. SI units: kg·m², N·m, rad, s. Tests: tests/inertia-cases.mjs.
export const SRC_IN = 'Hughes & Drury, Electric Motors and Drives (התאמת אינרציה ויחס תמסורת אופטימלי)';
export const profile = (theta, t) => ({ alpha: (4 * theta) / (t * t), wPeak: (2 * theta) / t });
export const torque = ({ JM, JL, TL, n, alpha }) => (JM * n + JL / n) * alpha + TL / n;
export const nOpt = (JM, JL) => Math.sqrt(JL / JM);
export function nBest({ JM, JL, TL, alpha }, lo = 0.2, hi = 200) { // golden-section search on log n
  let a = Math.log(lo), b = Math.log(hi); const g = (Math.sqrt(5) - 1) / 2, f = (x) => torque({ JM, JL, TL, alpha, n: Math.exp(x) });
  for (let i = 0; i < 120; i++) { const c = b - g * (b - a), d = a + g * (b - a); if (f(c) < f(d)) b = d; else a = c; }
  return Math.exp((a + b) / 2);
}
