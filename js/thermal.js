// thermal.js: thermal expansion for the playground.
// 1. A shaft in a hub of other materials: the diametral fit at temperature T, starting from the fit at 20 °C:
//    fit(T) = fit20 + (α_hub − α_shaft)·d·(T − 20) (clearance positive). Uses thermalMismatch's idea.
// 2. A bar between two walls with an initial gap g: free growth δ = α·L·ΔT; once it exceeds g the bar is
//    compressed: σ = −E·(δ − g)/L (fully restrained when g = 0: σ = −E·α·ΔT).
// α [10⁻⁶/K] and E [GPa]: steel, aluminium and stainless 304 as the app uses elsewhere (12, 23, 17);
// the others are typical room-temperature values from Callister, Tables 19.1 and 6.1.
// Tests: tests/thermal-cases.mjs.
export const SRC_TH = 'Callister, Materials Science and Engineering, טבלאות 6.1 ו-19.1';
export const TMATS = {
  steel: { a: 12, E: 207, name: 'פלדה' }, al: { a: 23, E: 69, name: 'אלומיניום' }, ss: { a: 17, E: 193, name: 'נירוסטה 304' },
  cu: { a: 17, E: 110, name: 'נחושת' }, brass: { a: 20, E: 97, name: 'פליז' }, ti: { a: 8.6, E: 107, name: 'טיטניום' }, invar: { a: 1.6, E: 141, name: 'אינבר' },
};
// shaft diameter d [mm], fit20 [µm] (clearance +, interference −), T [°C]
export const fitAt = (shaft, hub, d, fit20, T) => fit20 + (TMATS[hub].a - TMATS[shaft].a) * d * (T - 20) * 1e-3; // µm
// temperature at which the fit reaches 0 (null if the materials have the same α)
export function tZero(shaft, hub, d, fit20) { const k = (TMATS[hub].a - TMATS[shaft].a) * d * 1e-3; return Math.abs(k) < 1e-12 ? null : 20 - fit20 / k; }
// bar of length L [mm] with gap g [mm], heated by dT [K]
export function bar(mat, L, g, dT) {
  const m = TMATS[mat], free = m.a * 1e-6 * L * dT, touch = free > g, sigma = touch ? (-m.E * 1e3 * (free - g)) / L : 0;
  return { free, touch, sigma, dTtouch: g / (m.a * 1e-6 * L) };
}
