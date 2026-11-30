// whirl.js: first critical (whirling) speed of a simply supported round shaft carrying one disk.
// Uniform shaft alone: ω_s = (π/L)²·√(EI/(ρA))  (Shigley Eq. 7-22). Disk of mass M at distance a from a bearing on
// a massless shaft: k = 3EIL/(a²·b²), b = L − a, ω_d = √(k/M). Combined by Dunkerley: 1/ω² = 1/ω_s² + 1/ω_d²
// (a lower estimate). Unbalance response (single degree of freedom): X/e = r²/√((1 − r²)² + (2ζr)²), r = ω/ω_n.
// Sources: Shigley's Mechanical Engineering Design, section 7-6 (Critical Speeds for Shafts); unbalance response:
// Rao, Mechanical Vibrations (rotating unbalance). SI units inside: m, kg, Pa, rad/s. Tests: tests/whirl-cases.mjs.
export const SRC_WH = 'Shigley\'s Mechanical Engineering Design, סעיף 7-6 (Critical Speeds); Rao, Mechanical Vibrations';
export const rpm = (w) => (w * 60) / (2 * Math.PI);
export function crit({ d, L, E, rho, M = 0, a = L / 2 }) {
  const A = (Math.PI / 4) * d * d, I = (Math.PI / 64) * d ** 4, b = L - a;
  const ws = (Math.PI / L) ** 2 * Math.sqrt((E * I) / (rho * A));
  const k = (3 * E * I * L) / (a * a * b * b), wd = M > 0 ? Math.sqrt(k / M) : Infinity;
  const w = 1 / Math.sqrt(1 / ws ** 2 + (M > 0 ? 1 / wd ** 2 : 0));
  return { A, I, k, ws, wd, w };
}
export const response = (r, z) => (r * r) / Math.sqrt((1 - r * r) ** 2 + (2 * z * r) ** 2);
