// Pressure vessels: thin wall against Lamé, hoop = 2 × axial, sphere, von Mises.
import { vessel, lame } from '../js/vessel.js';
export function vesselChecks(check, near) {
  const v = vessel({ p: 2, di: 500, t: 5, Sy: 250 });
  check('vessel: thin cylinder σt = p·d/2t = 100 MPa, σl = p·d/4t = 50 MPa (hoop = 2 × axial)', near(v.thinT, 100, 1e-12) && near(v.thinL, 50, 1e-12));
  check('vessel: for a thin wall, Lamé at the inner surface ≈ the thin-wall maximum p(d + t)/2t', Math.abs(v.thickT / v.thinTmax - 1) < 0.01, `${v.thickT} ${v.thinTmax}`);
  check('vessel: Lamé closed-end axial stress equals p·ri²/(ro² − ri²)', near(v.thickL, (2 * 250 ** 2) / (255 ** 2 - 250 ** 2), 1e-12));
  check('vessel: Lamé at the inner surface σr = −p, at the outer surface σr = 0', near(lame(2, 250, 255, 250).r, -2, 1e-12) && Math.abs(lame(2, 250, 255, 255).r) < 1e-12);
  check('vessel: Lamé hoop stress is highest at the inner surface', lame(10, 50, 80, 50).t > lame(10, 50, 80, 65).t && lame(10, 50, 80, 65).t > lame(10, 50, 80, 80).t);
  const thick = vessel({ p: 50, di: 100, t: 30, Sy: 600 });
  check('vessel: a thick wall (t/r = 0.6): the thin formula underestimates the peak a lot', thick.thickT > thick.thinT * 1.2);
  const sp = vessel({ shape: 'sph', p: 2, di: 500, t: 5, Sy: 250 });
  check('vessel: a sphere carries the same pressure with half the hoop stress: p·d/4t', near(sp.thinT, 50, 1e-12) && Math.abs(sp.thickT / 50 - 1) < 0.03);
  check('vessel: von Mises with the three principal stresses, n = Sy/σ′', near(v.n, 250 / v.vm, 1e-12) && v.vm > 80 && v.vm < 100);
}
