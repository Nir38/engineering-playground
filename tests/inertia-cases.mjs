// Inertia matching: profile kinematics, reflected inertia, optimum ratio.
import { profile, torque, nOpt, nBest } from '../js/inertia.js';
export function inertiaChecks(check, near) {
  const p = profile(Math.PI, 0.5);
  check('inertia: triangular profile: accelerate half the time, then decelerate: ½·α·(t/2)²·2 = θ', near(0.5 * p.alpha * 0.25 ** 2 * 2, Math.PI, 1e-12) && near(p.wPeak, p.alpha * 0.25, 1e-12));
  const g = { JM: 1e-4, JL: 1e-2, TL: 0, alpha: p.alpha };
  check('inertia: optimum ratio n* = √(JL/JM) = 10, where the reflected load inertia equals the motor inertia', near(nOpt(g.JM, g.JL), 10, 1e-12) && near(g.JL / 10 ** 2, g.JM, 1e-12));
  check('inertia: minimum torque = 2·√(JL·JM)·α, and any other ratio needs more', near(torque({ ...g, n: 10 }), 2 * Math.sqrt(1e-6) * p.alpha, 1e-12) && torque({ ...g, n: 5 }) > torque({ ...g, n: 10 }) && torque({ ...g, n: 20 }) > torque({ ...g, n: 10 }));
  check('inertia: the numerical search finds n* when there is no load torque', Math.abs(nBest(g) / 10 - 1) < 1e-4);
  check('inertia: a load torque pushes the best ratio higher', nBest({ ...g, TL: 5 }) > 10);
}
