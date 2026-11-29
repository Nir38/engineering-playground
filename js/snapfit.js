// snapfit.js: cantilever snap-fit (plastic latch) of constant rectangular section, length L, thickness h, width b.
// Beam theory for a tip deflection y:  strain at the root ε = 1.5·y·h/L²  (so allowed y = (2/3)·ε_allow·L²/h),
// deflection force P = 3·E·I·y/L³ = b·h²·E·ε/(6L) with E the secant modulus at that strain.
// Wedge (ramp angle α, friction μ): push force W = P·(μ + tan α)/(1 − μ·tan α); μ·tan α ≥ 1 → it locks.
// Source: snap-fit design guides for plastics (Bayer MaterialScience, Snap-Fit Joints for Plastics), beam theory.
// Units: mm, MPa, N. Tests: tests/snapfit-cases.mjs.
export const SRC_SF = 'Bayer MaterialScience, Snap-Fit Joints for Plastics: A Design Guide; תורת הקורות';
const rad = (a) => (a * Math.PI) / 180;
export const strain = (y, h, L) => (1.5 * y * h) / (L * L);
export const yAllow = (eps, h, L) => (2 / 3) * eps * L * L / h;
export const force = ({ b, h, L, E, y }) => (b * h * h * E * strain(y, h, L)) / (6 * L);
export function wedge(P, mu, aDeg) { const t = Math.tan(rad(aDeg)), den = 1 - mu * t; return den <= 0 ? Infinity : (P * (mu + t)) / den; }
export function snap({ L, h, b, y, E, eps, mu, aIn, aOut }) {
  const e = strain(y, h, L), P = force({ b, h, L, E, y });
  return { eps: e, sigma: E * e, P, Win: wedge(P, mu, aIn), Wout: wedge(P, mu, aOut), yMax: yAllow(eps, h, L), ok: e <= eps, locks: mu * Math.tan(rad(aOut)) >= 1 };
}
