// Hertz contact: contact size and pressure, surface stresses, the subsurface shear peak.
import { contact, stressAt, maxShear } from '../js/hertz.js';
export function hertzChecks(check, near) {
  const steel = { E1: 207e3, nu1: 0.3, E2: 207e3, nu2: 0.3 };
  const c = contact({ shape: 'cyl', F: 1000, d1: 20, d2: 40, l: 10, ...steel });
  check('hertz: cylinders: b = √(2F/(πl)·Σ(1−ν²)/E / (1/d1 + 1/d2)) and pmax = 2F/(πbl)', near(c.b, Math.sqrt(((2000 / (Math.PI * 10)) * (2 * 0.91 / 207e3)) / (1 / 20 + 1 / 40)), 1e-12) && near(c.pmax, 2000 / (Math.PI * c.b * 10), 1e-9));
  const s = contact({ shape: 'sph', F: 500, d1: 10, d2: Infinity, ...steel });
  check('hertz: ball on a flat: pmax = 3F/(2πa²)', near(s.pmax, 1500 / (2 * Math.PI * s.a * s.a), 1e-9));
  check('hertz: pmax grows only as F^(1/3) for spheres and F^(1/2) for cylinders', near(contact({ shape: 'sph', F: 4000, d1: 10, d2: Infinity, ...steel }).pmax / s.pmax, 2, 1e-9) && near(contact({ shape: 'cyl', F: 4000, d1: 20, d2: 40, l: 10, ...steel }).pmax / c.pmax, 2, 1e-9));
  check('hertz: at the surface σz = −pmax', near(stressAt('cyl', 1000, 0.1, 0.3, 0).sz, -1000, 1e-9) && near(stressAt('sph', 1000, 0.1, 0.3, 0).sz, -1000, 1e-9));
  const mc = maxShear('cyl', 1000, 0.1, 0.3), ms = maxShear('sph', 1000, 0.1, 0.3);
  check('hertz: cylinders: τmax ≈ 0.30·pmax at z ≈ 0.786·b (below the surface)', Math.abs(mc.tau / 1000 - 0.3) < 0.003 && Math.abs(mc.z / 0.1 - 0.786) < 0.01, `${mc.tau} ${mc.z}`);
  check('hertz: spheres: τmax ≈ 0.31·pmax at z ≈ 0.48·a', Math.abs(ms.tau / 1000 - 0.31) < 0.005 && Math.abs(ms.z / 0.1 - 0.48) < 0.02, `${ms.tau} ${ms.z}`);
  check('hertz: a concave seat (ball in a groove) spreads the load: lower pmax than on a flat', contact({ shape: 'sph', F: 500, d1: 10, d2: -11, ...steel }).pmax < s.pmax);
  check('hertz: an outer body not bigger than the inner one has no contact solution', contact({ shape: 'sph', F: 500, d1: 10, d2: -9, ...steel }) === null);
}
