// clevis.js: a pin joint: a lug (width w, thickness t) held by a pin of diameter d between the two plates of a
// fork (each t2 thick, same width w), axial load F. The failure modes of a joint loaded in shear, one check each:
//   pin double shear     τ = F/(2·πd²/4),          n = 0.577·Sy_pin/τ
//   bearing, lug         σ = F/(d·t),              n = Sy_lug/σ
//   bearing, fork        σ = F/(2·d·t2),           n = Sy_lug/σ
//   net tension, lug     σ = F/((w − d)·t),        n = Sy_lug/σ
//   shear tear-out, lug  τ = F/(2·(e − d/2)·t),    n = 0.577·Sy_lug/τ  (e = hole centre to the lug end)
// Source: Shigley's Mechanical Engineering Design, section 8-12 (Bolted and Riveted Joints Loaded in Shear:
// shear, bearing, member tension and tear-out). Simple average-stress checks, no Kt and no pin bending.
// Units: N, mm, MPa. Tests: tests/clevis-cases.mjs.
export const SRC_CV = 'Shigley\'s Mechanical Engineering Design, סעיף 8-12 (חיבורים בגזירה)';
export const MODES = { pin: 'גזירה כפולה של הפין', bl: 'מעיכה בעין', bf: 'מעיכה במזלג', net: 'מתיחה בחתך נטו', tear: 'קריעה לקצה' };
export function clevis({ F, d, t, t2, w, e, SyPin, SyLug }) {
  const Ap = (Math.PI / 4) * d * d;
  const s = { pin: F / (2 * Ap), bl: F / (d * t), bf: F / (2 * d * t2), net: F / ((w - d) * t), tear: F / (2 * (e - d / 2) * t) };
  const n = { pin: (0.577 * SyPin) / s.pin, bl: SyLug / s.bl, bf: SyLug / s.bf, net: SyLug / s.net, tear: (0.577 * SyLug) / s.tear };
  const gov = Object.keys(n).reduce((a, k) => (n[k] < n[a] ? k : a), 'pin');
  return { s, n, gov, nmin: n[gov] };
}
