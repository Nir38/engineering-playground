// cooling.js: cooling a power component with a finned heat sink.
// - Resistance chain: Tj = Ta + P·(Rjc + Rcs + Rsa) (junctionTemp in formulas.js); the largest Rsa that keeps
//   Tj ≤ Tjmax: requiredRsa.
// - Straight rectangular fins, adiabatic tip: m = √(2h/(k·t)), η = tanh(mL)/(mL); heat-sink resistance
//   Rsa = 1/(h·(A_base,exposed + N·η·A_fin)), A_fin = 2·L·D per fin (Incropera, ch. 3, Eq. 3.89 and the
//   fin-array relation). h is uniform over the sink (a simplification); typical ranges: Incropera Table 1.1.
// Units: W, K, m. Tests: tests/cooling-cases.mjs.
import { junctionTemp, requiredRsa } from './formulas.js';

export const SRC_CL = 'Incropera, Fundamentals of Heat and Mass Transfer, פרקים 1 ו-3';
export const finEff = (h, k, t, L) => { const mL = Math.sqrt((2 * h) / (k * t)) * L; return mL < 1e-9 ? 1 : Math.tanh(mL) / mL; };
// sink: base width W, depth D, N fins of height L and thickness t (all m), conductivity k
export function sinkR({ h, k, W, D, N, L, t }) {
  const eta = finEff(h, k, t, L), Afin = 2 * L * D, Abase = Math.max(0, W - N * t) * D;
  return { eta, Afin: N * Afin, Abase, R: 1 / (h * (Abase + N * eta * Afin)) };
}
export function chain({ P, Ta, TjMax, Rjc, Rcs, Rsa }) {
  const Tj = junctionTemp(Ta, P, [Rjc, Rcs, Rsa]), Tc = Ta + P * (Rcs + Rsa), Ts = Ta + P * Rsa;
  return { Tj, Tc, Ts, margin: TjMax - Tj, Rreq: requiredRsa(TjMax, Ta, P, Rjc, Rcs) };
}
