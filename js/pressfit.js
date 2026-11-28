// pressfit.js: an ISO 286 fit on a solid steel shaft in a steel hub, and what an interference does.
// Fit limits: holeH / shaftLimits / fit in formulas.js (ISO 286, sizes 6–50 mm). Pressure for the same
// material and a solid shaft: p = E·δ·(ro² − R²)/(2R·ro²), δ = radial interference (Shigley 10th ed. Eq. 3-57,
// pressFitPressure); hub bore stresses σt = p(ro² + R²)/(ro² − R²), σr = −p (Eq. 3-58); torque capacity
// T = 2π·f·p·R²·L (pressFitTorque). Heating the hub to assemble: ΔT = δd/(α·d) with α = 12·10⁻⁶ /K, a typical
// value for steel (the same value the app uses elsewhere). Units: mm, µm, MPa, N·m. Tests: tests/pressfit-cases.mjs.
import { holeH, shaftLimits, fit, pressFitPressure, pressFitTorque } from './formulas.js';

export const SRC_PF = "ISO 286; Shigley's Mechanical Engineering Design, 10th ed., סעיף 3-16";
export const FITS = [['f', 'H7/f6'], ['g', 'H7/g6'], ['h', 'H7/h6'], ['k', 'H7/k6'], ['n', 'H7/n6'], ['p', 'H7/p6'], ['s', 'H7/s6']];
export const ALPHA = 12e-6;

export function pressFit({ D, letter, Do, L, f, E = 207e3, Sy = 350 }) {
  const hole = holeH(D, 7), shaft = shaftLimits(D, letter, 6), c = fit(D, 7, letter, 6);
  const kind = c.minClearance >= 0 ? 'clearance' : c.maxClearance <= 0 ? 'interference' : 'transition';
  const R = D / 2, ro = Do / 2;
  const at = (iUm) => { // diametral interference in µm → pressure, torque, hub stresses
    const delta = Math.max(0, iUm) / 1000 / 2, p = pressFitPressure(E, delta, R, ro);
    const st = (p * (ro * ro + R * R)) / (ro * ro - R * R), vm = Math.sqrt(st * st + p * p + st * p); // σt and σr = −p
    return { p, T: pressFitTorque(f, p, R, L) / 1000, st, vm, n: vm > 0 ? Sy / vm : Infinity };
  };
  const iMax = -c.minClearance, iMin = -c.maxClearance; // interference = negative clearance
  return { hole, shaft, ...c, kind, iMax, iMin, lo: at(iMin), hi: at(iMax), dT: kind === 'clearance' ? 0 : (iMax / 1000) / (ALPHA * D) };
}
