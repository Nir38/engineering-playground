// molding.js: cooling of an injection-moulded wall and the clamp force.
// Wall of thickness s, melt at Tm injected into a mould held at Tw (surface fixed at Tw, 1-D conduction).
// Temperature (x from the mid-plane, |x| ≤ s/2):
//   (T − Tw)/(Tm − Tw) = Σ (4/π)·((−1)ⁿ/(2n+1))·cos((2n+1)·π·x/s)·exp(−(2n+1)²·π²·α·t/s²)
// Keeping the first term at the mid-plane gives the usual cooling-time estimate (time until the centre reaches
// the ejection temperature Te):  t = (s²/(π²·α))·ln((4/π)·(Tm − Tw)/(Te − Tw)).
// Clamp force F = p·A (cavity pressure × projected area). Source: Menges, Michaeli & Mohren, How to Make
// Injection Molds (cooling time); the series: Incropera, plane wall with fixed surface temperature.
// Units: mm, s, mm²/s, °C, bar, cm². Tests: tests/molding-cases.mjs.
export const SRC_MD = 'Menges, Michaeli & Mohren, How to Make Injection Molds; Incropera (קיר מישורי, טמפרטורת שפה קבועה)';
export const coolTime = ({ s, a, Tm, Tw, Te }) => ((s * s) / (Math.PI ** 2 * a)) * Math.log((4 / Math.PI) * (Tm - Tw) / (Te - Tw));
export function temp({ s, a, Tm, Tw, x, t, terms = 200 }) {
  let sum = 0;
  for (let n = 0; n < terms; n++) { const m = 2 * n + 1; sum += (4 / Math.PI) * ((n % 2 ? -1 : 1) / m) * Math.cos((m * Math.PI * x) / s) * Math.exp(-(m * m * Math.PI ** 2 * a * t) / (s * s)); }
  return Tw + (Tm - Tw) * sum;
}
export const clampTonnes = (pBar, Acm2) => (pBar * 0.1 * Acm2 * 100) / 9806.65; // N → tonne-force
