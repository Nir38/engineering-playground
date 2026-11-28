// Flat belts: geometry, belt equation, initial tension, slip, centrifugal effect.
import { geometry, belt, capacity, bestSpeed } from '../js/belt.js';
import { beltPower } from '../js/formulas.js';
export function beltChecks(check, near) {
  const g = geometry(100, 100, 500);
  check('belt: equal pulleys: both wrap angles = π, L = 2C + π·d', near(g.td, Math.PI, 1e-12) && near(g.L, 1000 + Math.PI * 100, 1e-9));
  check('belt: θd + θD = 2π, and the small pulley has the smaller wrap', (() => { const q = geometry(100, 300, 500); return near(q.td + q.tD, 2 * Math.PI, 1e-12) && q.td < Math.PI; })());
  const o = { d: 100, D: 300, C: 500, n: 1500, P: 3000, f: 0.3, m: 0.2, Fi: 400 };
  const b = belt(o);
  check('belt: ΔF = 2T/d and the power check ΔF·V = P', near(b.dF * b.V, 3000, 1e-6) && near(beltPower(b.F1, b.F2, b.V), 3000, 1e-6));
  check('belt: Fi = (F1 + F2)/2', near((b.F1 + b.F2) / 2, 400, 1e-9));
  check('belt: at the required Fi the belt equation holds exactly', (() => { const q = belt({ ...o, Fi: b.FiNeed }); return near((q.F1 - q.Fc) / (q.F2 - q.Fc), q.ef, 1e-9) && !q.slip; })());
  check('belt: below the required initial tension the belt slips', belt({ ...o, Fi: b.FiNeed * 0.9 }).slip && !belt({ ...o, Fi: b.FiNeed * 1.1 }).slip);
  check('belt: centrifugal tension Fc = m·V² eats capacity: capacity is largest at V where Fc = Fi/3', (() => { const Vb = bestSpeed(400, 0.2), ef = Math.exp(0.9); return capacity(400, 0.2, ef, Vb) > capacity(400, 0.2, ef, Vb * 0.8) && capacity(400, 0.2, ef, Vb) > capacity(400, 0.2, ef, Vb * 1.2) && near(0.2 * Vb * Vb, 400 / 3, 1e-9); })());
  check('belt: speed ratio D/d', near(b.ratio, 3, 1e-12) && near(b.nOut, 500, 1e-12));
}
