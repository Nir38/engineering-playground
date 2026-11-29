// Thin-walled torsion: Bredt for closed sections, strips for open ones, the slit-tube penalty.
import { twist, section } from '../js/twist.js';
export function twistChecks(check, near) {
  const base = { shape: 'tube', dims: { dm: 50 }, t: 2, T: 100e3, L: 1000, G: 80e3 };
  const c = twist({ ...base, open: false }), o = twist({ ...base, open: true });
  check('twist: closed thin tube J = 4Am²t/s = 2π·r³·t (thin-wall polar moment)', near(c.J, 2 * Math.PI * 25 ** 3 * 2, 1e-6));
  check('twist: Bredt τ = T/(2·Am·t)', near(c.tau, 100e3 / (2 * Math.PI * 625 * 2), 1e-9));
  check('twist: slit tube J = s·t³/3, and the closed tube is 3(r/t)² = 469× stiffer', near(o.J, (Math.PI * 50 * 8) / 3, 1e-9) && near(c.J / o.J, 3 * (25 / 2) ** 2, 1e-9));
  check('twist: the slit tube twists much more and its stress is much higher (τ = T·t/J)', o.deg > 100 * c.deg && near(o.tau, (100e3 * 2) / o.J, 1e-9) && o.tau > 10 * c.tau);
  check('twist: θ = T·L/(G·J)', near(c.theta, (100e3 * 1000) / (80e3 * c.J), 1e-15));
  check('twist: a square box of side a: Am = a², s = 4a, J = a³·t', near(section('box', { b: 40, h: 40 }, 2, false).J, 40 ** 3 * 2, 1e-9));
  check('twist: same material and wall area: a circular tube beats a square box (larger Am for the same perimeter)', (() => { const tube = section('tube', { dm: 160 / Math.PI }, 2, false), box = section('box', { b: 40, h: 40 }, 2, false); return near(tube.s, box.s, 1e-9) && tube.J > box.J; })());
}
