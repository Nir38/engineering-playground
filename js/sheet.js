// sheet.js: one bend in sheet metal (an L bracket): flat-pattern length and springback.
// Neutral axis at K·T from the inside surface. Bend allowance BA = θ·(R + K·T) (θ in rad), outside setback
// OSSB = (R + T)·tan(θ/2), bend deduction BD = 2·OSSB − BA, flat length = A + B − BD with A, B the outside
// flange lengths to the virtual sharp. Sources: the K-factor / bend-allowance definitions used in CAD sheet-metal
// tools (e.g. SOLIDWORKS help); springback: Kalpakjian & Schmid, Manufacturing Engineering and Technology:
//   Ri/Rf = 4·(Ri·Y/(E·T))³ − 3·(Ri·Y/(E·T)) + 1,  Ks = αf/αi = (2Ri/T + 1)/(2Rf/T + 1).
// Units: mm, degrees, MPa. Tests: tests/sheet-cases.mjs.
export const SRC_SH = 'Kalpakjian & Schmid, Manufacturing Engineering and Technology (springback); הגדרות K-factor ו-Bend Allowance בכלי CAD (למשל עזרת SOLIDWORKS)';
const rad = (a) => (a * Math.PI) / 180;
export function bend({ A, B, T, R, K, ang }) {
  const th = rad(ang), BA = th * (R + K * T), OSSB = (R + T) * Math.tan(th / 2), BD = 2 * OSSB - BA;
  return { BA, OSSB, BD, flat: A + B - BD };
}
export function springback({ R, T, Y, E }) {
  const x = (R * Y) / (E * T), ratio = 4 * x ** 3 - 3 * x + 1, Rf = R / ratio, Ks = (2 * R / T + 1) / (2 * Rf / T + 1);
  return { Rf, Ks, valid: ratio > 0 };
}
