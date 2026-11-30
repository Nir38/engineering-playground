// Keys: force at the shaft surface, shear and crushing safety factors, required length.
import { key } from '../js/key.js';
export function keyChecks(check, near) {
  const g = { T: 200, d: 40, w: 12, h: 8, l: 40, SyKey: 350, SyHub: 250 };
  const k = key(g);
  check('key: F = 2T/d (200 N·m on Ø40 → 10 kN)', near(k.F, 10000, 1e-9));
  check('key: shear τ = F/(w·l) and n = 0.577·Sy/τ', near(k.tau, 10000 / 480, 1e-12) && near(k.ns, 0.577 * 350 / k.tau, 1e-12));
  check('key: crushing uses half the height and the weaker of key and hub', near(k.sc, 2 * 10000 / 320, 1e-12) && near(k.nc, 250 / k.sc, 1e-12) && k.weak === 'hub');
  const sq = key({ ...g, h: 12, SyHub: 350 });
  check('key: square key, same material: crushing governs (n_shear/n_crush = 2·0.577 > 1)', sq.mode === 'crush' && near(sq.ns / sq.nc, 2 * 0.577, 1e-12));
  check('key: required length for a target n gives exactly that n', near(key({ ...g, l: k.lShear(2) }).ns, 2, 1e-12) && near(key({ ...g, l: k.lCrush(2) }).nc, 2, 1e-12));
  check('key: twice as long → twice the safety factor; larger shaft → smaller force', near(key({ ...g, l: 80 }).n, 2 * k.n, 1e-12) && key({ ...g, d: 60 }).F < k.F);
}
