// Bolt group in eccentric shear: equilibrium, the textbook square case, worst bolt.
import { pattern, group } from '../js/bgroup.js';
export function bgroupChecks(check, near) {
  const sq = pattern('sq4', 100), g = group(sq, 10000, 0);
  check('bgroup: no eccentricity → every bolt takes P/n', g.bolts.every((b) => near(b.F, 2500, 1e-9)));
  const h = group(sq, 10000, 200);
  const Fx = h.bolts.reduce((a, b) => a + b.R[0], 0), Fy = h.bolts.reduce((a, b) => a + b.R[1], 0), Mz = h.bolts.reduce((a, b) => a + (b.x * b.R[1] - b.y * b.R[0]), 0);
  check('bgroup: the bolt forces balance P (ΣFx = 0, ΣFy = −P)', Math.abs(Fx) < 1e-6 && near(Fy, -10000, 1e-9));
  check('bgroup: and balance the moment about the centroid (Σ r×F = −P·e)', near(Mz, -10000 * 200, 1e-9));
  const r = Math.hypot(50, 50);
  check('bgroup: square: secondary force = M·r/(4r²) = P·e/(4r)', h.bolts.every((b) => near(Math.hypot(b.p2[0], b.p2[1]), (10000 * 200) / (4 * r), 1e-9)));
  check('bgroup: the worst bolt is on the side of the load', h.bolts[h.worst].x > 0);
  check('bgroup: spreading the bolts wider lowers the worst force', group(pattern('sq4', 200), 10000, 200).Fmax < h.Fmax);
}
