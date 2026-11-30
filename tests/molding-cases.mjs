// Injection moulding: cooling time, the series temperature profile, clamp force.
import { coolTime, temp, clampTonnes } from '../js/molding.js';
export function moldingChecks(check, near) {
  const g = { s: 2, a: 0.1, Tm: 240, Tw: 50, Te: 90 };
  const t = coolTime(g);
  check('molding: cooling time grows with the square of the wall (twice the wall → 4×)', near(coolTime({ ...g, s: 4 }) / t, 4, 1e-12));
  check('molding: the full series puts the mid-plane at ≈ Te at the cooling time', Math.abs(temp({ ...g, x: 0, t }) - 90) < 0.5);
  check('molding: at t = 0 the converged series gives the melt temperature at the mid-plane', Math.abs(temp({ ...g, x: 0, t: 0, terms: 2000 }) - 240) < 0.5);
  check('molding: the surface stays at the mould temperature', Math.abs(temp({ ...g, x: 1, t: 1 }) - 50) < 1e-9);
  check('molding: colder mould or hotter eject → shorter cycle', coolTime({ ...g, Tw: 30 }) < t && coolTime({ ...g, Te: 110 }) < t);
  check('molding: clamp force F = p·A: 300 bar on 100 cm² ≈ 30.6 tf', Math.abs(clampTonnes(300, 100) - 30.59) < 0.01);
}
