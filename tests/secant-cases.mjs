// Secant formula: limits, deflection growth near Euler, allowable load below Euler.
import { props, secant, euler, loadAt } from '../js/secant.js';
export function secantChecks(check, near) {
  const p = props({ kind: 'rod', d: 20 }), E = 207e3, Le = 1500;
  check('secant: rod r = d/4 and c = d/2', near(p.r, 5, 1e-12) && near(p.c, 10, 1e-12));
  check('secant: no eccentricity → σ = P/A and no deflection', near(secant({ p, Le, E, e: 0, P: 3000 }).sigma, 3000 / p.A, 1e-9) && secant({ p, Le, E, e: 0, P: 3000 }).y === 0);
  check('secant: a tiny load → σ ≈ P/A·(1 + e·c/r²) (short-column eccentric formula)', near(secant({ p, Le, E, e: 1, P: 1e-6 }).sigma / (1e-6 / p.A), 1 + 10 / 25, 1e-6));
  const Pe = euler(p, Le, E);
  check('secant: the deflection grows without limit as P approaches the Euler load', secant({ p, Le, E, e: 1, P: 0.99 * Pe }).y > 50 * secant({ p, Le, E, e: 1, P: 0.3 * Pe }).y);
  const Pa = loadAt(p, Le, E, 1, 250);
  check('secant: the load that reaches Sy is below the Euler load, and σ = Sy there', Pa < Pe && Math.abs(secant({ p, Le, E, e: 1, P: Pa }).sigma - 250) < 0.01);
  check('secant: more eccentricity → lower allowable load', loadAt(p, Le, E, 3, 250) < Pa);
}
