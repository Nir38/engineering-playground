// belt.js: an open flat-belt drive. Source: Shigley's Mechanical Engineering Design, 10th ed., section 17-2:
//   wrap angles θd = π − 2·asin((D − d)/(2C)), θD = π + 2·asin(...), length L = √(4C² − (D − d)²) + (D·θD + d·θd)/2,
//   centrifugal tension Fc = m·V², belt equation (F1 − Fc)/(F2 − Fc) = e^(f·φ) on the small pulley,
//   initial tension Fi = (F1 + F2)/2, and the largest ΔF = F1 − F2 at a given Fi:
//   ΔFmax = 2(Fi − Fc)·(e^(fφ) − 1)/(e^(fφ) + 1). Uses beltSpeed / beltPower from formulas.js.
// Units: mm, N, W, rpm, kg/m. Tests: tests/belt-cases.mjs.
import { beltSpeed } from './formulas.js';

export const SRC_BT = "Shigley's Mechanical Engineering Design, 10th ed., סעיף 17-2";
export function geometry(d, D, C) {
  const s = Math.asin((D - d) / (2 * C)), td = Math.PI - 2 * s, tD = Math.PI + 2 * s;
  return { td, tD, L: Math.sqrt(4 * C * C - (D - d) ** 2) + (D * tD + d * td) / 2 };
}
// P [W] at n [rpm] on the small pulley d; f friction; m belt mass per length [kg/m]; Fi initial tension [N]
export function belt({ d, D, C, n, P, f, m, Fi }) {
  const g = geometry(d, D, C), V = beltSpeed(d, n), Fc = m * V * V, ef = Math.exp(f * g.td);
  const T = P / ((2 * Math.PI * n) / 60), dF = (2 * T) / (d / 1000);
  const dFmax = Math.max(0, (2 * (Fi - Fc) * (ef - 1)) / (ef + 1));
  const F1 = Fi + dF / 2, F2 = Fi - dF / 2, FiNeed = Fc + (dF / 2) * ((ef + 1) / (ef - 1));
  return { ...g, V, Fc, ef, T, dF, dFmax, F1, F2, FiNeed, slip: dF > dFmax + 1e-9, ratio: D / d, nOut: (n * d) / D };
}
// power capacity against belt speed at a fixed Fi: P(V) = ΔFmax(V)·V, largest where Fc = Fi/3
export const capacity = (Fi, m, ef, V) => Math.max(0, (2 * (Fi - m * V * V) * (ef - 1)) / (ef + 1)) * V;
export const bestSpeed = (Fi, m) => Math.sqrt(Fi / (3 * m));
