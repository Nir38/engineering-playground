// Heat exchanger: ε-NTU against LMTD, counter vs parallel, limits, energy balance.
import { hx, effectiveness, profile } from '../js/hx.js';
export function hxChecks(check, near) {
  const base = { Thi: 90, Tci: 20, mh: 0.5, cph: 4180, mc: 0.3, cpc: 4180, UA: 1500 };
  for (const type of ['parallel', 'counter']) {
    const r = hx({ ...base, type });
    check(`hx ${type}: energy balance: hot loses what cold gains`, near(r.Ch * (90 - r.Tho), r.Cc * (r.Tco - 20), 1e-6));
    check(`hx ${type}: ε-NTU gives the same q as UA·ΔTlm`, Math.abs(r.q / (1500 * r.dTlm) - 1) < 1e-9, `${r.q} ${1500 * r.dTlm}`);
  }
  const p = hx({ ...base, type: 'parallel' }), c = hx({ ...base, type: 'counter' });
  check('hx: counterflow transfers more heat than parallel flow for the same UA', c.q > p.q);
  check('hx: in parallel flow the cold outlet stays below the hot outlet; in counterflow it can pass it', p.Tco < p.Tho && hx({ ...base, type: 'counter', UA: 6000 }).Tco > hx({ ...base, type: 'counter', UA: 6000 }).Tho);
  check('hx: Cr = 1 counterflow: ε = NTU/(1 + NTU); Cr → 0 (boiling/condensing): ε = 1 − e^(−NTU) for both', near(effectiveness('counter', 2, 1), 2 / 3, 1e-12) && near(effectiveness('counter', 2, 1e-12), 1 - Math.exp(-2), 1e-9) && near(effectiveness('parallel', 2, 0), 1 - Math.exp(-2), 1e-12));
  check('hx: parallel flow can never exceed ε = 1/(1 + Cr)', effectiveness('parallel', 50, 0.6) <= 1 / 1.6 + 1e-12);
  const pr = profile({ ...base, type: 'counter' }, 400);
  check('hx: the marched profile ends at the ε-NTU outlet temperatures (counterflow)', Math.abs(pr.th[pr.th.length - 1] - pr.r.Tho) < 0.3 && Math.abs(pr.tc[pr.tc.length - 1] - 20) < 0.3);
}
