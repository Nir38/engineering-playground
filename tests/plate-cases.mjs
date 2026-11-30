// Circular plate under pressure: closed-form maxima, boundary conditions, scaling.
import { plate } from '../js/plate.js';
export function plateChecks(check, near) {
  const g = { q: 0.1, a: 100, t: 3, E: 207e3, nu: 0.3 };
  const c = plate({ ...g, edge: 'clamped' }), s = plate({ ...g, edge: 'ss' });
  check('plate: clamped: w_max = qa⁴/(64D), σ_max = 3qa²/(4t²) = |σr| at the edge', near(c.wmax, (0.1 * 1e8) / (64 * c.D), 1e-12) && near(Math.abs(c.sr(100)), c.smax, 1e-12));
  check('plate: simply supported: σ_max = 3(3+ν)qa²/(8t²) at the centre, and Mr = 0 at the edge', near(s.sr(0), s.smax, 1e-12) && Math.abs(s.Mr(100)) < 1e-9);
  check('plate: edge conditions: w = 0 at r = a; clamped slope = 0 at the edge', Math.abs(c.w(100)) < 1e-12 && Math.abs(s.w(100)) < 1e-12 && Math.abs((c.w(100) - c.w(99.999)) / 0.001) < 1e-6);
  check('plate: a simply supported plate deflects (5+ν)/(1+ν) ≈ 4.08 times more', near(s.wmax / c.wmax, 5.3 / 1.3, 1e-12));
  const t2 = plate({ ...g, t: 6, edge: 'clamped' });
  check('plate: twice as thick → deflection ÷ 8, stress ÷ 4', near(c.wmax / t2.wmax, 8, 1e-12) && near(c.smax / t2.smax, 4, 1e-12));
  check('plate: at the centre σr = σt (symmetry)', near(c.sr(0), c.st(0), 1e-12) && near(s.sr(0), s.st(0), 1e-12));
}
