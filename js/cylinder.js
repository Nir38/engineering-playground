// cylinder.js: a double-acting hydraulic cylinder fed by a pump.
// Bore D, rod d, supply pressure p, pump flow Q. Areas: cap A = πD²/4, annulus Aa = π(D² − d²)/4, rod Ar = πd²/4.
//   extend:   F = p·A,  v = Q/A
//   retract:  F = p·Aa, v = Q/Aa
//   regenerative extend (rod-side oil routed to the cap side): F = p·Ar, v = Q/Ar
// In every mode F·v = p·Q (hydraulic power, losses neglected); input power = p·Q/η.
// Source: Esposito, Fluid Power with Applications (cylinder force, speed, power; regenerative circuit).
// Units: mm, bar, L/min → N, m/s, kW. Tests: tests/cylinder-cases.mjs.
export const SRC_CY = 'Esposito, Fluid Power with Applications (צילינדרים, מעגל רגנרטיבי)';
export function cyl({ D, d, p, Q, mode = 'ext' }) {
  const A = (Math.PI / 4) * D * D, Aa = (Math.PI / 4) * (D * D - d * d), Ar = (Math.PI / 4) * d * d;
  const Aw = mode === 'ext' ? A : mode === 'ret' ? Aa : Ar;
  const F = p * 0.1 * Aw, v = (Q / 60000) / (Aw * 1e-6), P = (p * Q) / 600;
  return { A, Aa, Ar, Aw, F, v, P };
}
