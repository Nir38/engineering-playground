// Press fits: ISO fit limits, fit type, pressure, torque, hub stress and heating temperature.
import { pressFit } from '../js/pressfit.js';
export function pressfitChecks(check, near) {
  const base = { D: 25, Do: 50, L: 30, f: 0.15 };
  const p6 = pressFit({ ...base, letter: 'p' });
  check('press fit: Ø25 H7/p6: hole 0/+21, shaft +22/+35 µm → interference 1 to 35 µm', p6.hole.hi === 21 && p6.shaft.lo === 22 && p6.shaft.hi === 35 && p6.iMin === 1 && p6.iMax === 35 && p6.kind === 'interference');
  check('press fit: H7/g6 is a clearance fit, H7/k6 a transition fit', pressFit({ ...base, letter: 'g' }).kind === 'clearance' && pressFit({ ...base, letter: 'k' }).kind === 'transition');
  check('press fit: p = E·δ(ro² − R²)/(2R·ro²) with δ = 35/2 µm', near(p6.hi.p, (207e3 * 0.0175 * (625 - 156.25)) / (2 * 12.5 * 625), 1e-9));
  check('press fit: torque = 2π·f·p·R²·L, and it grows with the interference', near(p6.hi.T, (2 * Math.PI * 0.15 * p6.hi.p * 12.5 ** 2 * 30) / 1000, 1e-9) && p6.hi.T > p6.lo.T);
  check('press fit: hub bore hoop stress = p(ro² + R²)/(ro² − R²) (5/3·p for ro = 2R)', near(p6.hi.st, (p6.hi.p * 5) / 3, 1e-9));
  check('press fit: heating the hub by δ/(α·d) closes the largest interference: 35 µm on 25 mm → 117 K', Math.abs(p6.dT - 116.7) < 0.1);
  check('press fit: H7/s6 gives more pressure than H7/p6', pressFit({ ...base, letter: 's' }).hi.p > p6.hi.p);
  check('press fit: a thicker hub (larger Do) gives more pressure for the same interference', pressFit({ ...base, Do: 100, letter: 'p' }).hi.p > p6.hi.p);
}
