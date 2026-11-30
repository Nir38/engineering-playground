// crack.js: linear-elastic fracture mechanics for a through crack in a wide plate.
//   stress intensity  K = Y·σ·√(π·a)   (Y = 1 centre crack of half-length a; Y ≈ 1.12 single edge crack, depth a)
//   fracture when K reaches the toughness K_Ic → critical size a_c = (1/π)·(K_Ic/(Y·σmax))²
//   Paris law  da/dN = C·(ΔK)^m, ΔK = Y·Δσ·√(π·a) → with constant Y and m ≠ 2:
//   N = (a_f^(1 − m/2) − a_i^(1 − m/2)) / (C·(Y·Δσ·√π)^m·(1 − m/2))
// Sources: Shigley's Mechanical Engineering Design, chapter 5 (fracture mechanics) and
// chapter 6 (fatigue crack growth); Dowling, Mechanical Behavior of Materials.
// Units: MPa, m (crack size), MPa·√m, cycles. C in m/cycle with ΔK in MPa·√m. Tests: tests/crack-cases.mjs.
export const SRC_CK = 'Shigley\'s Mechanical Engineering Design, פרק 5 (מכניקת שבר) ופרק 6 (גידול סדק בעייפות); Dowling, Mechanical Behavior of Materials';
export const kI = (Y, s, a) => Y * s * Math.sqrt(Math.PI * a);
export const aCrit = (Y, sMax, KIc) => (1 / Math.PI) * (KIc / (Y * sMax)) ** 2;
export function cycles({ Y, ds, ai, af, C, m }) {
  if (af <= ai) return 0;
  const q = 1 - m / 2, k = C * (Y * ds * Math.sqrt(Math.PI)) ** m;
  return Math.abs(q) < 1e-9 ? Math.log(af / ai) / k : (af ** q - ai ** q) / (k * q);
}
// crack length after N cycles (inverse of cycles), capped at af
export function sizeAt({ Y, ds, ai, af, C, m, N }) {
  const q = 1 - m / 2, k = C * (Y * ds * Math.sqrt(Math.PI)) ** m;
  const a = Math.abs(q) < 1e-9 ? ai * Math.exp(k * N) : (ai ** q + k * q * N) ** (1 / q);
  return Number.isFinite(a) && a > 0 ? Math.min(a, af) : af;
}
