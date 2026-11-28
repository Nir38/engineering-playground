// heat.js: steady one-dimensional conduction with convection, for the playground.
// - Plane wall of layers in series per square metre: R = 1/h_in + Σ L/k + 1/h_out, q = ΔT/R, linear T in each layer.
// - Insulated pipe per metre: R = ln(r2/r1)/(2πk) + 1/(h·2π·r2); critical radius r_cr = k/h (below it,
//   adding insulation increases the heat loss).
// Formulas: Rwall, Rcyl, Rconv in formulas.js (Incropera, Fundamentals of Heat and Mass Transfer, ch. 3).
// k values as in the app's conduction lesson (Incropera Table A.1/A.3), h ranges: Incropera Table 1.1.
// Tests: tests/heat-cases.mjs.
import { Rwall, Rcyl, Rconv } from './formulas.js';

export const SRC_HT = 'Incropera, Fundamentals of Heat and Mass Transfer, פרקים 1 ו-3';
export const KMAT = { cu: { k: 401, name: 'נחושת' }, al: { k: 237, name: 'אלומיניום' }, steel: { k: 60.5, name: 'פלדה' }, ss: { k: 14.9, name: 'נירוסטה 304' }, brick: { k: 0.72, name: 'לבנה' }, ins: { k: 0.04, name: 'בידוד' } };
// typical h ranges [W/m²K] (Incropera Table 1.1)
export const HRANGE = { freeGas: [2, 25, 'הסעה חופשית, אוויר'], forcedGas: [25, 250, 'הסעה מאולצת, אוויר'], forcedLiq: [100, 20000, 'הסעה מאולצת, נוזל'] };

// layers: [{ mat, L (m) }], per 1 m²
export function wall({ layers, hin, hout, Tin, Tout }) {
  const parts = [{ name: 'הסעה פנימית', R: Rconv(hin, 1), conv: true }, ...layers.map((l) => ({ name: KMAT[l.mat].name, R: Rwall(l.L, KMAT[l.mat].k, 1), L: l.L, mat: l.mat })), { name: 'הסעה חיצונית', R: Rconv(hout, 1), conv: true }];
  const Rt = parts.reduce((s, p) => s + p.R, 0), q = (Tin - Tout) / Rt;
  let T = Tin; const temps = [Tin];
  for (const p of parts) { T -= q * p.R; temps.push(T); }
  return { parts: parts.map((p) => ({ ...p, pct: (100 * p.R) / Rt, dT: q * p.R })), Rt, q, temps };
}
// insulated pipe, per metre length; r1 = pipe outer radius, r2 = insulation outer radius (m)
export function pipe({ r1, r2, k, h, Ti, To }) {
  const R = (r2 > r1 ? Rcyl(r1, r2, k, 1) : 0) + Rconv(h, 2 * Math.PI * r2);
  return { R, Q: (Ti - To) / R, rcr: k / h };
}
