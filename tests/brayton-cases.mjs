// Brayton cycle: ideal efficiency, energy balance, optimum pressure ratio, component losses.
import { brayton, rpBest } from '../js/brayton.js';
export function braytonChecks(check, near) {
  const id = brayton({ T1: 300, rp: 8, T3: 1300 });
  check('brayton: ideal efficiency = 1 − 1/rp^((k−1)/k) = 44.8% at rp 8', near(id.eta, id.etaIdeal, 1e-12) && Math.abs(id.eta - 0.448) < 0.001);
  check('brayton: ideal: T2 = 300·8^0.2857 = 543 K, and T1·T3 = T2·T4', Math.abs(id.T2 - 543.4) < 0.2 && near(300 * 1300, id.T2 * id.T4, 1e-6));
  check('brayton: energy balance: wnet = qin − qout', near(id.wnet, id.qin - (1.005 * (id.T4 - 300)), 1e-9));
  check('brayton: isentropic processes keep the entropy (ideal 1→2 and 3→4)', Math.abs(id.s[2]) < 1e-9 && Math.abs(id.s[4] - id.s[3]) < 1e-9);
  const b = rpBest(300, 1300);
  check('brayton: the most net work at rp = (T3/T1)^(k/2(k−1)) ≈ 13', Math.abs(b - 13.06) < 0.05 && brayton({ T1: 300, rp: b, T3: 1300 }).wnet > brayton({ T1: 300, rp: b * 0.8, T3: 1300 }).wnet && brayton({ T1: 300, rp: b, T3: 1300 }).wnet > brayton({ T1: 300, rp: b * 1.25, T3: 1300 }).wnet);
  const real = brayton({ T1: 300, rp: 8, T3: 1300, ec: 0.8, et: 0.85 });
  check('brayton: component losses: T2 above T2s, T4 above T4s, entropy rises, efficiency drops', real.T2 > real.T2s && real.T4 > real.T4s && real.s[2] > 0 && real.eta < id.eta);
  check('brayton: back-work ratio = wc/wt is large (a big part of the turbine work drives the compressor)', id.bwr > 0.3 && real.bwr > id.bwr);
  check('brayton: with poor components and a high pressure ratio the net work can vanish', !brayton({ T1: 300, rp: 40, T3: 900, ec: 0.7, et: 0.7 }).feasible);
}
