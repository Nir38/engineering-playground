// Pin joint (clevis): each failure mode's stress, the governing mode, design trends.
import { clevis } from '../js/clevis.js';
export function clevisChecks(check, near) {
  const g = { F: 20000, d: 16, t: 12, t2: 8, w: 40, e: 30, SyPin: 600, SyLug: 250 };
  const c = clevis(g);
  check('clevis: pin in double shear τ = F/(2·πd²/4)', near(c.s.pin, 20000 / (2 * Math.PI * 64), 1e-12));
  check('clevis: lug bearing F/(d·t), net tension F/((w − d)·t)', near(c.s.bl, 20000 / 192, 1e-12) && near(c.s.net, 20000 / 288, 1e-12));
  check('clevis: tear-out on two planes of length e − d/2', near(c.s.tear, 20000 / (2 * 22 * 12), 1e-12));
  check('clevis: governing mode has the smallest safety factor', Object.values(c.n).every((v) => v >= c.nmin));
  check('clevis: a hole too near the end → tear-out governs', clevis({ ...g, e: 12 }).gov === 'tear');
  check('clevis: a weak pin → pin shear governs; a bigger pin helps it with d²', clevis({ ...g, SyPin: 100 }).gov === 'pin' && near(clevis({ ...g, d: 32 }).n.pin / c.n.pin, 4, 1e-12));
}
