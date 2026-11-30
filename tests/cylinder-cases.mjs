// Hydraulic cylinder: force and speed per mode, power balance, regenerative circuit.
import { cyl } from '../js/cylinder.js';
export function cylinderChecks(check, near) {
  const g = { D: 50, d: 28, p: 100, Q: 20 };
  const e = cyl({ ...g, mode: 'ext' }), r = cyl({ ...g, mode: 'ret' }), x = cyl({ ...g, mode: 'regen' });
  check('cylinder: extend force p·A: 100 bar on Ø50 → 19.6 kN', Math.abs(e.F - 19635) < 1);
  check('cylinder: F·v = p·Q (hydraulic power) in every mode', [e, r, x].every((c) => near((c.F * c.v) / 1000, c.P, 1e-9)));
  check('cylinder: retract is faster and weaker than extend by the area ratio', near(r.v / e.v, e.A / e.Aa, 1e-12) && r.F < e.F);
  check('cylinder: regenerative extend: the rod area only, F_regen + F_retract = F_extend', near(x.v / e.v, e.A / e.Ar, 1e-12) && near(x.F + r.F, e.F, 1e-9));
  check('cylinder: hydraulic power kW = p[bar]·Q[L/min]/600', near(e.P, 100 * 20 / 600, 1e-12));
}
