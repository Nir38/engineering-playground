// Power screws: Shigley example 8-1 numbers, self-locking, efficiency limits.
import { screw } from '../js/screw.js';
export function screwChecks(check, near) {
  // Shigley Ex. 8-1: square thread d = 32 mm, p = 4 mm, double start, f = fc = 0.08, dc = 40 mm, F = 6.4 kN
  const s = screw({ F: 6400, d: 32, p: 4, starts: 2, f: 0.08, fc: 0.08, dc: 40 });
  check('screw: dm = d − p/2 = 30 mm, lead = 8 mm', near(s.dm, 30, 1e-12) && near(s.l, 8, 1e-12));
  check('screw: Shigley 8-1 raise torque of the thread 15.94 N·m, collar 10.24 N·m', Math.abs(s.TrT / 1000 - 15.94) < 0.01 && near(s.Tc / 1000, 10.24, 1e-9));
  check('screw: Shigley 8-1 lowering torque of the thread −0.466 N·m: not self-locking, the collar friction holds it', Math.abs(s.TlT / 1000 + 0.466) < 0.002 && !s.self && s.Tl > 0);
  check('screw: Shigley 8-1 overall efficiency ≈ 0.31', Math.abs(s.e - 0.311) < 0.002);
  const z = screw({ F: 1000, d: 20, p: 4, f: 0 });
  check('screw: no friction → efficiency 100% and torque = F·l/2π, not self-locking', near(z.e, 1, 1e-9) && near(z.Tr, 1000 * 4 / (2 * Math.PI), 1e-9) && !z.self);
  check('screw: ACME needs more torque than square for the same friction (f·sec α)', screw({ F: 1000, d: 20, p: 4, f: 0.15, thread: 'acme' }).Tr > screw({ F: 1000, d: 20, p: 4, f: 0.15 }).Tr);
  check('screw: self-locking boundary: π·f·dm = l', !screw({ F: 1000, d: 20, p: 4, starts: 3, f: 0.99 * 12 / (Math.PI * 18) }).self && screw({ F: 1000, d: 20, p: 4, starts: 3, f: 1.01 * 12 / (Math.PI * 18) }).self);
  check('screw: a collar bearing lowers the efficiency', s.e < s.e0);
}
