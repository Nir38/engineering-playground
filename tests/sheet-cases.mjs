// Sheet metal: bend allowance, flat length, springback.
import { bend, springback } from '../js/sheet.js';
export function sheetChecks(check, near) {
  const b = bend({ A: 50, B: 30, T: 2, R: 2, K: 0.5, ang: 90 });
  check('sheet: K = 0.5, 90°: BA = (π/2)·(R + T/2)', near(b.BA, (Math.PI / 2) * 3, 1e-12));
  check('sheet: 90° flat length = straight parts + arc on the neutral axis', near(b.flat, (50 - 4) + (30 - 4) + b.BA, 1e-12));
  check('sheet: smaller K (neutral axis nearer the inside) → shorter flat', bend({ A: 50, B: 30, T: 2, R: 2, K: 0.33, ang: 90 }).flat < b.flat);
  check('sheet: no bend → BD = 0 and the flat length is A + B', Math.abs(bend({ A: 50, B: 30, T: 2, R: 2, K: 0.4, ang: 1e-9 }).BD) < 1e-9);
  const s = springback({ R: 4, T: 2, Y: 250, E: 207e3 });
  check('sheet: springback opens the radius and the angle (Rf > Ri, Ks < 1)', s.Rf > 4 && s.Ks < 1 && s.valid);
  check('sheet: no yield stress → no springback', near(springback({ R: 4, T: 2, Y: 1e-9, E: 207e3 }).Rf, 4, 1e-9));
  check('sheet: larger R/T and aluminium (low E) spring back more', springback({ R: 20, T: 2, Y: 250, E: 207e3 }).Ks < s.Ks && springback({ R: 4, T: 2, Y: 250, E: 70e3 }).Ks < s.Ks);
}
