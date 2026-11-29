// otto.js: air-standard Otto and Diesel cycles with cold-air properties (AIR_GAS in formulas.js).
// 1→2 isentropic compression (ratio r), 2→3 heat addition (Otto: constant volume, qin given; Diesel: constant
// pressure up to cutoff ratio rc), 3→4 isentropic expansion, 4→1 constant-volume rejection.
//   Otto η = 1 − 1/r^(k−1);  Diesel η = 1 − (1/r^(k−1))·(rc^k − 1)/(k·(rc − 1)).
// Mean effective pressure MEP = wnet/(v1 − v2). Source: Çengel & Boles, Thermodynamics, chapter 9.
// Units: K, kPa, kJ/kg, m³/kg. Tests: tests/otto-cases.mjs.
import { AIR_GAS } from './formulas.js';

export const SRC_OT = 'Çengel & Boles, Thermodynamics: An Engineering Approach, פרק 9';
const { cp, cv } = AIR_GAS, k = cp / cv, R = (cp - cv) / 1000; // k and R taken from cp and cv so the model is self-consistent (k ≈ 1.4)
export const etaOtto = (r) => 1 - 1 / r ** (k - 1);
export const etaDiesel = (r, rc) => 1 - (1 / r ** (k - 1)) * ((rc ** k - 1) / (k * (rc - 1)));

// type 'otto' (qin kJ/kg) or 'diesel' (rc); T1 K, P1 kPa
export function cycle({ type, r, T1 = 300, P1 = 100, qin = 800, rc = 2 }) {
  const v1 = (R * T1) / P1, v2 = v1 / r, T2 = T1 * r ** (k - 1), P2 = P1 * r ** k;
  let T3, P3, v3, q;
  if (type === 'otto') { T3 = T2 + qin / (cv / 1000); v3 = v2; P3 = (R * T3) / v3; q = qin; }
  else { v3 = v2 * rc; T3 = T2 * rc; P3 = P2; q = (cp / 1000) * (T3 - T2); }
  const v4 = v1, T4 = T3 * (v3 / v4) ** (k - 1), P4 = (R * T4) / v4, qout = (cv / 1000) * (T4 - T1), w = q - qout;
  return { v1, v2, v3, v4, T1, T2, T3, T4, P1, P2, P3, P4, qin: q, qout, w, eta: w / q, mep: w / (v1 - v2) };
}
export const K = k;
