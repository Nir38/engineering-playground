// SPC and capability: constants, σ estimate, limits, signals, and the lesson's Cpk example.
import { simulate, xbarR, capability, CONST } from '../js/spc.js';
export function spcChecks(check, near) {
  check('spc: n = 5 constants A2 0.577, D4 2.114, d2 2.326', CONST[5].A2 === 0.577 && CONST[5].D4 === 2.114 && CONST[5].d2 === 2.326);
  const s = xbarR(simulate({ mu: 10, sigma: 0.01, n: 5, k: 400, seed: 3 }));
  check('spc: σ = R̄/d2 estimates the true σ (within 5% on 400 subgroups)', Math.abs(s.sigma / 0.01 - 1) < 0.05, String(s.sigma));
  check('spc: X̄ limits are X̿ ± A2·R̄, and they are about ±3σ/√n', near(s.UCLx - s.xbb, 0.577 * s.Rb, 1e-12) && Math.abs((s.UCLx - s.xbb) / ((3 * 0.01) / Math.sqrt(5)) - 1) < 0.06);
  const calm = xbarR(simulate({ mu: 10, sigma: 0.01, n: 5, seed: 1 })), shift = xbarR(simulate({ mu: 10, sigma: 0.01, n: 5, event: 'shift', seed: 1 }));
  check('spc: a stable process (this seed) is in control; a 1.5σ shift is caught', calm.inControl && !shift.inControl);
  check('spc: a slow drift is caught by the run rule or the limits', !xbarR(simulate({ mu: 10, sigma: 0.01, n: 5, event: 'drift', seed: 1 })).inControl);
  const c = capability(10.05, 9.95, 10.02, 0.01);
  check('capability: the lesson\'s example 10 ± 0.05, σ 0.01, mean 10.02 → Cp 1.67, Cpk 1.0, about 1350 ppm', Math.abs(c.Cp - 1.667) < 0.001 && Math.abs(c.Cpk - 1) < 1e-9 && Math.abs(c.ppm - 1350) < 5);
  check('capability: a centred process has Cp = Cpk', near(capability(10.05, 9.95, 10, 0.01).Cp, capability(10.05, 9.95, 10, 0.01).Cpk, 1e-12));
}
