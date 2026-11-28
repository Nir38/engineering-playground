// GD&T position with material condition modifiers.
import { checkHole, vcHole, fastenerT, randomPart } from '../js/gdtpos.js';
export function gdtposChecks(check, near) {
  const call = { tol: 0.2, mod: 'M', dmin: 10.0, dmax: 10.2 };
  const h = { dx: 0.09, dy: 0.12, d: 10.1 }, r = checkHole(call, h);
  check('gdt: measured zone = 2·√(0.09² + 0.12²) = 0.30', near(r.meas, 0.3, 1e-12));
  check('gdt: at MMC a 10.1 hole gets a 0.1 bonus: allowed 0.3, so it passes', near(r.bonus, 0.1, 1e-12) && near(r.allowed, 0.3, 1e-12) && r.posOk && r.ok);
  check('gdt: the same hole at RFS (no bonus) fails position', !checkHole({ ...call, mod: 'S' }, h).posOk);
  check('gdt: at LMC the bonus is LMC − actual: 10.2 − 10.1 = 0.1', near(checkHole({ ...call, mod: 'L' }, h).bonus, 0.1, 1e-12));
  check('gdt: a hole at MMC size (10.0) gets no bonus', checkHole(call, { dx: 0, dy: 0, d: 10.0 }).bonus === 0);
  check('gdt: a hole out of size fails even if its position is perfect', !checkHole(call, { dx: 0, dy: 0, d: 10.25 }).ok && !checkHole(call, { dx: 0, dy: 0, d: 10.25 }).sizeOk);
  check('gdt: virtual condition of a hole = MMC − tolerance = 9.8', near(vcHole(call), 9.8, 1e-12));
  check('gdt: floating fastener T = H − F: hole 10.0, bolt 9.8 → 0.2', near(fastenerT(10.0, 9.8), 0.2, 1e-12));
  const p = randomPart(call, 5);
  check('gdt: the practice part has 4 holes near the size limits and repeats with the same seed', p.length === 4 && p.every((x) => x.d > 9.9 && x.d < 10.3) && JSON.stringify(randomPart(call, 5)) === JSON.stringify(p));
}
