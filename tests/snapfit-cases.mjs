// Snap-fit: beam-theory consistency, allowed deflection, wedge forces, locking.
import { snap, strain, yAllow, force, wedge } from '../js/snapfit.js';
export function snapfitChecks(check, near) {
  const g = { L: 20, h: 2, b: 6, y: 1.5, E: 2300, eps: 0.02, mu: 0.5, aIn: 30, aOut: 80 };
  const s = snap(g);
  check('snap: ε = 1.5·y·h/L² and the allowed deflection inverts it', near(s.eps, 1.5 * 1.5 * 2 / 400, 1e-12) && near(strain(yAllow(0.02, 2, 20), 2, 20), 0.02, 1e-12));
  check('snap: deflection force equals 3EIy/L³ from beam theory', near(s.P, 3 * 2300 * (6 * 8 / 12) * 1.5 / 8000, 1e-9));
  check('snap: twice as long → a quarter of the strain and an eighth of the force', near(strain(1.5, 2, 40) / s.eps, 0.25, 1e-12) && near(force({ ...g, L: 40 }) / s.P, 0.125, 1e-12));
  check('snap: no friction → W = P·tan α', near(wedge(10, 0, 30), 10 * Math.tan(Math.PI / 6), 1e-12));
  check('snap: friction makes pushing harder than the frictionless wedge', s.Win > s.P * Math.tan(Math.PI / 6));
  check('snap: steep retention face with friction locks (μ·tan α ≥ 1), a 45° face does not', s.locks && s.Wout === Infinity && !snap({ ...g, aOut: 45 }).locks);
  check('snap: within the allowed strain the check passes, beyond it fails', s.ok === (s.eps <= 0.02) && !snap({ ...g, y: 3 }).ok);
}
