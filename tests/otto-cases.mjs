// Otto and Diesel cycles: efficiencies, state points, energy balance, comparisons.
import { cycle, etaOtto, etaDiesel } from '../js/otto.js';
export function ottoChecks(check, near) {
  const o = cycle({ type: 'otto', r: 8, qin: 800 });
  check('otto: η = 1 − 1/r^(k−1) = 56.5% at r = 8, independent of the heat added', near(o.eta, etaOtto(8), 1e-9) && Math.abs(o.eta - 0.565) < 0.002 && near(cycle({ type: 'otto', r: 8, qin: 1500 }).eta, o.eta, 1e-9));
  check('otto: T2 = T1·r^(k−1) = 689 K and P2 = P1·r^k = 1838 kPa at r = 8', Math.abs(o.T2 - 689.2) < 1 && Math.abs(o.P2 - 1838) < 5);
  check('otto: energy balance: w = qin − qout', near(o.w, o.qin - o.qout, 1e-9));
  const d = cycle({ type: 'diesel', r: 18, rc: 2 });
  check('diesel: η matches the closed formula', near(d.eta, etaDiesel(18, 2), 1e-9));
  check('diesel: for the same compression ratio Diesel is less efficient than Otto, and equal as rc → 1', d.eta < etaOtto(18) && Math.abs(etaDiesel(18, 1.0001) - etaOtto(18)) < 1e-4);
  check('diesel: in practice it runs at a higher r and so beats a gasoline engine (r 18 vs 8)', d.eta > o.eta);
  check('cycles: constant-pressure heat addition: P3 = P2 (Diesel); constant volume: v3 = v2 (Otto)', near(d.P3, d.P2, 1e-9) && near(o.v3, o.v2, 1e-15));
  check('cycles: MEP = wnet/(v1 − v2) is positive and grows with heat added', o.mep > 0 && cycle({ type: 'otto', r: 8, qin: 1200 }).mep > o.mep);
}
