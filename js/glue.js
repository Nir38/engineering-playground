// glue.js: single lap joint with two identical adherends (Volkersen shear-lag, adhesive shear only).
// Overlap L, width b, adherend thickness t and modulus E, adhesive thickness h and shear modulus G, load P.
//   ω = √(2G/(h·E·t));  τ(x) = (P·ω/(2b))·cosh(ω·x)/sinh(ω·L/2),  −L/2 ≤ x ≤ L/2 (x from the overlap centre)
//   τ_avg = P/(b·L);  τ_max = (P·ω/(2b))·coth(ω·L/2)  (at the overlap ends).
// Load that brings the end to the adhesive strength τa: P = 2·b·τa·tanh(ω·L/2)/ω → 2·b·τa/ω for a long overlap.
// Source: Shigley's Mechanical Engineering Design, section 9-9 (Adhesive Bonding, Volkersen's shear-lag model).
// Units: N, mm, MPa. Tests: tests/glue-cases.mjs.
export const SRC_GL = 'Shigley\'s Mechanical Engineering Design, סעיף 9-9 (Adhesive Bonding, מודל Volkersen)';
export function lap({ P, L, b, t, E, h, G }) {
  const w = Math.sqrt((2 * G) / (h * E * t)), k = (P * w) / (2 * b), s = Math.sinh((w * L) / 2);
  const tau = (x) => (k * Math.cosh(w * x)) / s;
  return { w, tau, avg: P / (b * L), max: k / Math.tanh((w * L) / 2) };
}
export const capacity = ({ L, b, t, E, h, G, ta }) => { const w = Math.sqrt((2 * G) / (h * E * t)); return (2 * b * ta * Math.tanh((w * L) / 2)) / w; };
