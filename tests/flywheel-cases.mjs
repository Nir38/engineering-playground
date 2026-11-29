// Flywheel and rotating disc: inertia, energy, stresses, the hole doubling, speed limit, fluctuation.
import { disc, speedFor, inertiaFor } from '../js/flywheel.js';
export function flywheelChecks(check, near) {
  const base = { ri: 0, ro: 0.25, t: 0.05, rho: 7850, nu: 0.3, rpm: 3000 };
  const s = disc(base);
  check('flywheel: solid disc I = ½·m·r², E = ½·I·ω²', near(s.I, 0.5 * s.m * 0.0625, 1e-12) && near(s.E, 0.5 * s.I * s.w * s.w, 1e-9));
  check('flywheel: solid disc peak σ = ρω²(3+ν)/8·ro² at the centre (σt = σr there)', near(s.peak, (7850 * s.w * s.w * 3.3 * 0.0625) / 8, 1e-6));
  check('flywheel: at the rim of a disc σr = 0', Math.abs(s.sr(0.25)) < 1e-6 && Math.abs(disc({ ...base, ri: 0.05 }).sr(0.25)) < 1e-6);
  const h = disc({ ...base, ri: 0.005 });
  check('flywheel: a small central hole about doubles the peak stress (σt at the bore)', Math.abs(h.peak / s.peak - 2) < 0.01, String(h.peak / s.peak));
  check('flywheel: at the bore σr = 0', Math.abs(h.sr(0.005)) < 1e-6 * h.peak);
  check('flywheel: stress grows with ω² (double speed → 4× stress)', near(disc({ ...base, rpm: 6000 }).peak, 4 * s.peak, 1e-6));
  check('flywheel: speed for a given stress: back to the same speed when S = peak', near(speedFor(s, s.peak), 3000, 1e-9));
  check('flywheel: I needed for an energy swing ΔE at Cs: ΔE/(Cs·ω²)', near(inertiaFor(1000, 0.05, 100), 1000 / (0.05 * 1e4), 1e-12));
}
