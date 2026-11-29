// flywheel.js: a rotating disc of uniform thickness with a central hole (ri may be 0) as a flywheel.
// Stresses (Shigley 10th ed., section 3-15, Eq. 3-55), with ρ in kg/m³, ω in rad/s, radii in m → Pa:
//   σt = ρω²·(3+ν)/8·(ri² + ro² + ri²ro²/r² − (1+3ν)/(3+ν)·r²),  σr = ρω²·(3+ν)/8·(ri² + ro² − ri²ro²/r² − r²)
//   (solid disc: drop the ri terms; the largest stress is σt at the bore, or at the centre for a solid disc).
// Inertia of an annular disc I = ½·m·(ri² + ro²); energy E = ½·I·ω². Speed fluctuation: coefficient
// Cs = (ωmax − ωmin)/ω and the energy swing ΔE = Cs·I·ω² (Shigley section 16-12). Tests: tests/flywheel-cases.mjs.
export const SRC_FW = "Shigley's Mechanical Engineering Design, 10th ed., סעיפים 3-15 ו-16-12";
export function disc({ ri, ro, t, rho, nu, rpm }) {
  const w = (2 * Math.PI * rpm) / 60, m = rho * Math.PI * (ro * ro - ri * ri) * t, I = 0.5 * m * (ri * ri + ro * ro);
  const k = (rho * w * w * (3 + nu)) / 8;
  const st = (r) => (r <= 0 ? k * (ro * ro) * (1 - (1 + 3 * nu) / (3 + nu) * 0) : k * (ri * ri + ro * ro + (ri * ri * ro * ro) / (r * r) - ((1 + 3 * nu) / (3 + nu)) * r * r));
  const sr = (r) => (r <= 0 ? k * ro * ro : k * (ri * ri + ro * ro - (ri * ri * ro * ro) / (r * r) - r * r));
  const peak = ri > 0 ? st(ri) : k * ro * ro; // solid: σt = σr = ρω²(3+ν)/8·ro² at the centre
  return { w, m, I, E: 0.5 * I * w * w, st, sr, peak, k };
}
// the speed at which the peak stress reaches S (rpm): stress ∝ ω²
export const speedFor = (d, S) => (60 / (2 * Math.PI)) * d.w * Math.sqrt(S / d.peak);
export const inertiaFor = (dE, Cs, w) => dE / (Cs * w * w);
