// Cam follower laws: end conditions, peak acceleration factors, continuity, derivatives.
import { follower, LAWS, accelJump } from '../js/cam.js';
export function camChecks(check, near) {
  const laws = Object.keys(LAWS);
  check('cam: every law rises from 0 to h over β', laws.every((l) => near(LAWS[l].f(0, 1)[0], 0, 1e-12) && near(LAWS[l].f(1, 1)[0], 1, 1e-12)));
  check('cam: SHM, cycloidal and 3-4-5 start and end with zero velocity', ['shm', 'cyc', 'p345'].every((l) => Math.abs(LAWS[l].f(0, 1)[1]) < 1e-12 && Math.abs(LAWS[l].f(1, 1)[1]) < 1e-12));
  const peak = (l) => { let m = 0; for (let i = 0; i <= 2000; i++) m = Math.max(m, Math.abs(LAWS[l].f(i / 2000, 1)[2])); return m; };
  check('cam: peak acceleration factors (h/β²): SHM π²/2 = 4.93, cycloidal 2π = 6.28, 3-4-5 = 5.77', Math.abs(peak('shm') - 4.935) < 0.01 && Math.abs(peak('cyc') - 6.283) < 0.01 && Math.abs(peak('p345') - 5.774) < 0.01);
  check('cam: cycloidal and 3-4-5 have zero acceleration at the ends (no jump into a dwell)', ['cyc', 'p345'].every((l) => Math.abs(LAWS[l].f(0, 1)[2]) < 1e-12 && Math.abs(LAWS[l].f(1, 1)[2]) < 1e-12));
  check('cam: SHM jumps in acceleration at the start of the rise (infinite jerk) — breaks the fundamental law', accelJump('shm', 10, 90) > 0.1 && accelJump('cyc', 10, 90) < 1e-6);
  check('cam: velocity is the derivative of displacement (numerical check, cycloidal)', (() => { const d = 1e-4, x = 0.3, b = 1.2; return Math.abs((LAWS.cyc.f(x + d, b)[0] - LAWS.cyc.f(x - d, b)[0]) / (2 * d * b) - LAWS.cyc.f(x, b)[1]) < 1e-6; })());
  check('cam: a full RDFD cycle: top dwell at h, fall back to 0, bottom dwell at 0', near(follower('cyc', 10, 90, 90, 90, 135).s, 10, 1e-12) && near(follower('cyc', 10, 90, 90, 90, 270).s, 0, 1e-9) && near(follower('cyc', 10, 90, 90, 90, 315).s, 0, 1e-12));
}
