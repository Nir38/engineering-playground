// Impact loading: energy balance, sudden load factor 2, high drops, pads, beam stiffness.
import { impact, stiff, factor } from '../js/impact.js';
export function impactChecks(check, near) {
  const base = { member: 'ss', d: 30, L: 1000, E: 207e3, W: 200 };
  check('impact: sudden load (h = 0) doubles deflection and stress', near(factor(0, 1), 2, 1e-12) && near(impact({ ...base, h: 0 }).sigma, 2 * impact({ ...base, h: 0 }).sigmaSt, 1e-9));
  const r = impact({ ...base, h: 50 });
  check('impact: energy balance W·(h + δ) = ½·k·δ²', near(base.W * (50 + r.dmax), 0.5 * r.k * r.dmax ** 2, 1e-9));
  check('impact: high drop → n ≈ √(2h/δst)', Math.abs(factor(1e4, 1) / Math.sqrt(2e4) - 1) < 0.01);
  check('impact: simply supported mid-span k = 48EI/L³, cantilever tip k = 3EI/L³ (16 times softer)', near(stiff(base).k, 48 * 207e3 * stiff(base).I / 1e9, 1e-12) && near(stiff(base).k / stiff({ ...base, member: 'cant' }).k, 16, 1e-12));
  check('impact: a soft pad in series lowers the peak force and stress', impact({ ...base, h: 50, kp: 100 }).sigma < r.sigma * 0.5);
  check('impact: a stiffer member (axial rod) gets a much larger impact factor than the softer beam', impact({ ...base, member: 'rod', h: 50 }).n > r.n);
  check('impact: rod: longer rod (same W, h) → lower stress (more volume stores the energy)', impact({ ...base, member: 'rod', L: 2000, h: 50 }).sigma < impact({ ...base, member: 'rod', L: 1000, h: 50 }).sigma);
}
