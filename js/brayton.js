// brayton.js: the air-standard Brayton cycle (gas turbine) with cold-air properties (cp, k constant,
// AIR_GAS in formulas.js). 1→2 compression, 2→3 heat addition at constant pressure, 3→4 expansion,
// 4→1 heat rejection. Isentropic: T2s = T1·rp^((k−1)/k), T4s = T3/rp^((k−1)/k); with component efficiencies
// T2 = T1 + (T2s − T1)/ηc, T4 = T3 − ηt·(T3 − T4s). Ideal efficiency 1 − 1/rp^((k−1)/k) (braytonEff);
// the pressure ratio for the most net work (ideal): rp = (T3/T1)^(k/(2(k−1))).
// Source: Çengel & Boles, Thermodynamics, chapter 9. Units: K, kPa, kJ/kg. Tests: tests/brayton-cases.mjs.
import { AIR_GAS, braytonEff } from './formulas.js';

export const SRC_BR2 = 'Çengel & Boles, Thermodynamics: An Engineering Approach, פרק 9';
const { k, cp } = AIR_GAS; // cp 1005 J/kg·K, R 287
export function brayton({ T1, P1 = 100, rp, T3, ec = 1, et = 1 }) {
  const e = (k - 1) / k, T2s = T1 * rp ** e, T4s = T3 / rp ** e;
  const T2 = T1 + (T2s - T1) / ec, T4 = T3 - et * (T3 - T4s);
  const wc = (cp * (T2 - T1)) / 1000, wt = (cp * (T3 - T4)) / 1000, qin = (cp * (T3 - T2)) / 1000, wnet = wt - wc;
  // entropy relative to state 1: s = cp·ln(T/T1) − R·ln(P/P1)
  // R taken as cp·(k − 1)/k so the cold-air model stays self-consistent (287.1 vs the table's 287)
  const Rk = (cp * (k - 1)) / k, P2 = P1 * rp, s = (T, P) => (cp * Math.log(T / T1) - Rk * Math.log(P / P1)) / 1000;
  return { T1, T2, T2s, T3, T4, T4s, P1, P2, wc, wt, qin, wnet, eta: wnet / qin, bwr: wc / wt, etaIdeal: braytonEff(rp, k),
    s: { 1: 0, 2: s(T2, P2), 3: s(T3, P2), 4: s(T4, P1) }, feasible: wnet > 0 };
}
export const rpBest = (T1, T3) => (T3 / T1) ** (k / (2 * (k - 1)));
export const K = k;
