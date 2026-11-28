// hardness.js: hardness tests and the cooling-rate picture of quenching, for the playground.
// - Brinell HB = 2P/(πD(D − √(D² − d²))), P in kgf, D and d in mm; valid when 0.24·D ≤ d ≤ 0.6·D (ASTM E10).
// - Vickers HV = 1.8544·F/d², F in kgf, d = mean diagonal in mm (ISO 6507 / ASTM E384).
// - Rockwell: HRC = 100 − h/0.002, HRB = 130 − h/0.002, h = permanent depth increase in mm (ISO 6508).
// - Tensile strength from Brinell for steels: TS ≈ 3.45·HB MPa (Callister, Eq. 6.20a).
// - Eutectoid steel, continuous cooling (Callister, Fig. 10.27 and text): faster than ≈ 140 °C/s gives all
//   martensite, slower than ≈ 35 °C/s all pearlite, in between pearlite and martensite. Martensite starts at
//   about 220 °C (read from Callister's TTT chart, approximate).
// Conversions between scales are by tables (ASTM E140 / ISO 18265), not by a formula. Tests: tests/hardness-cases.mjs.
import { brinell, vickers } from './formulas.js';

export const SRC_H = 'ASTM E10, ISO 6507, ISO 6508; Callister, Materials Science and Engineering, פרקים 6 ו-10';
export const hb = brinell, hv = vickers;
export const hrc = (h) => 100 - h / 0.002;
export const hrb = (h) => 130 - h / 0.002;
export const depthHRC = (H) => (100 - H) * 0.002;
export const depthHRB = (H) => (130 - H) * 0.002;
export const brinellOk = (d, D) => d >= 0.24 * D && d <= 0.6 * D;
export const tsFromHB = (HB) => 3.45 * HB;
export const RCRIT = 140, RPEARL = 35, MS = 220;
export function cctProduct(R) {
  if (R >= RCRIT) return { key: 'm', name: 'מרטנזיט', note: 'מהר מדי בשביל דיפוזיה: הפחמן נלכד, והסריג מתעוות למבנה קשה ושביר.' };
  if (R <= RPEARL) return { key: 'p', name: R < 5 ? 'פרליט גס' : 'פרליט עדין', note: 'קירור איטי מספיק כדי שהפחמן יתפזר ויצור שכבות פריט וצמנטיט. ככל שהקירור איטי יותר, השכבות גסות יותר והפלדה רכה יותר.' };
  return { key: 'pm', name: 'פרליט + מרטנזיט', note: 'חלק מהאוסטניט הספיק להפוך לפרליט, והשאר הפך למרטנזיט כשהגיע לטמפרטורת Ms.' };
}
