// bearing.js: rolling-bearing life. Source: Shigley's Mechanical Engineering Design, 10th ed., chapter 11:
//   L10 = (C/P)^a · 10⁶ revolutions, a = 3 ball, 10/3 roller (Eq. 11-1, 11-3); hours = L/(60·n);
//   life at another reliability with the three-parameter Weibull fitted to bearing data: x = L/L10,
//   R = exp(−((x − x0)/(θ − x0))^b), x0 = 0.02, θ − x0 = 4.439, b = 1.483 (Shigley's worked examples);
//   required catalogue rating C10 = af·FD·[xD/(x0 + (θ − x0)·ln(1/RD)^(1/b))]^(1/a) (Eq. 11-9 with the
//   ln form). af = load application factor. Uses bearingL10Rev / bearingL10Hours from formulas.js.
// Tests: tests/bearing-cases.mjs.
import { bearingL10Rev, bearingL10Hours } from './formulas.js';

export const SRC_BR = "Shigley's Mechanical Engineering Design, 10th ed., פרק 11";
export const WB = { x0: 0.02, th: 4.439, b: 1.483 };
export const TYPES = { ball: { a: 3, name: 'כדורים' }, roller: { a: 10 / 3, name: 'גלילים' } };
// life multiple (of L10) at reliability R
export const xAtR = (R) => WB.x0 + WB.th * Math.log(1 / R) ** (1 / WB.b);
export const rAtX = (x) => (x <= WB.x0 ? 1 : Math.exp(-(((x - WB.x0) / WB.th) ** WB.b)));

// C, F in kN, n in rpm, LD in hours
export function bearing({ type, C, F, n, R = 0.9, af = 1, LD = 20000 }) {
  const a = TYPES[type].a, P = af * F;
  const L10 = bearingL10Rev(C, P, a), H10 = bearingL10Hours(C, P, n, a), x = xAtR(R), HR = H10 * x;
  const xD = (LD * 60 * n) / 1e6; // design life in millions of revolutions (multiple of the rating life 10⁶)
  const Creq = P * (xD / x) ** (1 / a);
  return { a, P, L10, H10, x, HR, xD, Creq, ok: C >= Creq };
}
