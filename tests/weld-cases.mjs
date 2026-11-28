// Weld groups: Table 9-1 properties, primary and secondary shear, critical point and allowables.
import { weldGroup, PATTERNS } from '../js/weld.js';
import { filletShear } from '../js/formulas.js';
export function weldChecks(check, near) {
  const b = 60, d = 100;
  check('weld: box Ju = vertical pair + horizontal pair = (b + d)³/6', near(PATTERNS.box.Ju(b, d), PATTERNS.v2.Ju(b, d) + PATTERNS.h2.Ju(b, d), 1e-9));
  check('weld: two vertical lines with b = 0 behave like one line of twice the length (A)', near(PATTERNS.v2.A(0, d), 2 * PATTERNS.v1.A(0, d), 1e-12));
  const c = weldGroup({ pat: 'v2', b, d, h: 6, F: 20000, e: 0 });
  check('weld: no eccentricity: pure shear τ = F/(1.414·h·d), same as F/(0.707·h·L) with L = 2d', near(c.tau, 20000 / (1.414 * 6 * 100), 1e-9) && near(c.tau, filletShear(20000, 6, 200), 1e-9));
  const w = weldGroup({ pat: 'v2', b, d, h: 6, F: 20000, e: 150 });
  check('weld: J = 0.707·h·Ju and M = F·e', near(w.J, 0.707 * 6 * ((100 * (3 * 3600 + 10000)) / 6), 1e-9) && near(w.M, 3e6, 1e-9));
  check('weld: secondary shear at the corner = M·r/J', near(w.t2, (3e6 * Math.hypot(30, 50)) / w.J, 1e-9));
  check('weld: the critical point is on the side nearer the load', w.x > 0);
  check('weld: the resultant is the vector sum of τ\' and τ\'\'', near(w.tau, Math.hypot(w.t2x, -w.t1 + w.t2y), 1e-12) && w.tau > w.t1 && w.tau > w.t2);
  check('weld: a box weld is stronger than two vertical lines (lower τ)', weldGroup({ pat: 'box', b, d, h: 6, F: 20000, e: 150 }).tau < w.tau);
  check('weld: n = 0.577·Sy/τ for E70 (Sy 393), AISC allows 0.30·Sut = 144.6 MPa', near(w.n, (0.577 * 393) / w.tau, 1e-12) && near(w.allowAISC, 144.6, 1e-9));
  check('weld: doubling the leg size halves the stress', near(weldGroup({ pat: 'v2', b, d, h: 12, F: 20000, e: 150 }).tau, w.tau / 2, 1e-9));
}
