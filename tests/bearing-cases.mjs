// Rolling-bearing life: L10, load-life exponent, Weibull reliability and required rating.
import { bearing, xAtR, rAtX } from '../js/bearing.js';
export function bearingChecks(check, near) {
  const b = bearing({ type: 'ball', C: 30, F: 3, n: 1000, R: 0.9, LD: 20000 });
  check('bearing: L10 = (C/P)³·10⁶ = 10⁹ rev for C/P = 10 (ball)', near(b.L10, 1e9, 1e-6));
  check('bearing: hours = L/(60n) = 16,667 h at 1000 rpm', near(b.H10, 1e9 / 60000, 1e-6));
  check('bearing: double the load → ⅛ of the life (ball), roller exponent 10/3', near(bearing({ type: 'ball', C: 30, F: 6, n: 1000 }).L10, b.L10 / 8, 1e-3) && near(bearing({ type: 'roller', C: 30, F: 3, n: 1000 }).L10, 10 ** (10 / 3) * 1e6, 1e-3));
  check('bearing: the Weibull fit gives ≈ 1 at 90% reliability (it is the L10)', Math.abs(xAtR(0.9) - 1) < 0.01);
  check('bearing: 99% reliability gives about 0.21 of L10', Math.abs(xAtR(0.99) - 0.21) < 0.01, String(xAtR(0.99)));
  check('bearing: reliability and life multiple are inverse', near(rAtX(xAtR(0.95)), 0.95, 1e-9));
  check('bearing: required C at 90% for 20,000 h at 1000 rpm and 3 kN = 3·(1200/0.993)^⅓ ≈ 32 kN', Math.abs(b.Creq - 3 * (1200 / xAtR(0.9)) ** (1 / 3)) < 1e-9 && Math.abs(b.Creq - 31.9) < 0.1);
  check('bearing: higher reliability or a load factor needs a larger bearing', bearing({ type: 'ball', C: 30, F: 3, n: 1000, R: 0.99 }).Creq > b.Creq && bearing({ type: 'ball', C: 30, F: 3, n: 1000, af: 1.3 }).Creq > b.Creq);
  check('bearing: the C = 30 kN bearing does not meet 20,000 h, a 35 kN one does', !b.ok && bearing({ type: 'ball', C: 35, F: 3, n: 1000, LD: 20000 }).ok);
}
