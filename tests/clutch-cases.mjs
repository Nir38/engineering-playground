// Disc clutch: wear vs pressure models, optimum ratio, surfaces, stopping.
import { disc, pressure, bestRatio, stop } from '../js/clutch.js';
export function clutchChecks(check, near) {
  const w = disc({ D: 200, d: 120, pa: 1, f: 0.3 }), p = disc({ D: 200, d: 120, pa: 1, f: 0.3, model: 'pressure' });
  check('clutch: uniform wear T = F·f·(D + d)/4', near(w.Tsurf * 1000, (w.F * 0.3 * 320) / 4, 1e-6));
  check('clutch: uniform pressure T = F·f·(D³ − d³)/(3(D² − d²))', near(p.Tsurf * 1000, (p.F * 0.3 * (200 ** 3 - 120 ** 3)) / (3 * (200 ** 2 - 120 ** 2)), 1e-6));
  check('clutch: at the same pmax the new (uniform pressure) disc needs more force and gives more torque', p.F > w.F && p.Tsurf > w.Tsurf);
  check('clutch: for the same actuating force, the worn-in model gives slightly less torque (conservative)', (() => { const Tw = (w.F * 0.3 * 320) / 4, Tp = (w.F * 0.3 * (200 ** 3 - 120 ** 3)) / (3 * (200 ** 2 - 120 ** 2)); return Tw < Tp; })());
  check('clutch: the best inner diameter for torque (uniform wear) is D/√3', (() => { const T = (d) => disc({ D: 200, d, pa: 1, f: 0.3 }).Tsurf, b = 200 * bestRatio; return T(b) > T(b * 0.9) && T(b) > T(b * 1.1); })());
  check('clutch: N friction surfaces multiply the torque', near(disc({ D: 200, d: 120, pa: 1, f: 0.3, N: 4 }).T, 4 * w.T, 1e-9));
  check('clutch: uniform wear: the pressure is highest at the inner radius, p·r constant', near(pressure('wear', 1, 120, 60), 1, 1e-12) && near(pressure('wear', 1, 120, 100) * 100, 60, 1e-9));
  check('clutch: stopping: t = Iω/T and E = ½Iω²', (() => { const s = stop(0.5, 1500, 50), wv = (2 * Math.PI * 1500) / 60; return near(s.t, (0.5 * wv) / 50, 1e-12) && near(s.E, 0.25 * wv * wv, 1e-9); })());
}
