// Four-bar linkage: Grashof classes, loop closure, transmission angle, crank range.
import { grashof, position, crankRange } from '../js/fourbar.js';
export function fourbarChecks(check, near) {
  check('fourbar: Grashof crank-rocker when the shortest link is the crank (L1 7, L2 2, L3 6, L4 5)', grashof(7, 2, 6, 5).kind === 'crankrocker' && grashof(7, 2, 6, 5).grashof);
  check('fourbar: shortest link as ground → double crank; as coupler → double rocker', grashof(2, 7, 6, 5).kind === 'dcrank' && grashof(7, 6, 2, 5).kind === 'drocker');
  check('fourbar: S + L > P + Q → non-Grashof (no link turns fully)', grashof(7, 4, 3, 5.5).kind === 'nongrashof' && !grashof(7, 4, 3, 5.5).grashof);
  check('fourbar: S + L = P + Q → change point', grashof(6, 2, 6, 2).kind === 'change');
  const p = position(7, 2, 6, 5, 40);
  check('fourbar: the loop closes: |AB| = L3, |O4B| = L4', near(Math.hypot(p.B[0] - p.A[0], p.B[1] - p.A[1]), 6, 1e-9) && near(Math.hypot(p.B[0] - 7, p.B[1]), 5, 1e-9));
  check('fourbar: transmission angle by the law of cosines: cos μ = (L3² + L4² − |AO4|²)/(2·L3·L4)', (() => { const AO4 = Math.hypot(7 - p.A[0], p.A[1]); return near(Math.cos((p.mu * Math.PI) / 180), (36 + 25 - AO4 * AO4) / 60, 1e-9); })());
  check('fourbar: a crank-rocker crank turns all the way; a non-Grashof one does not', crankRange(7, 2, 6, 5).full && !crankRange(7, 4, 3, 5.5).full);
  check('fourbar: a range that wraps past 0° is reported as one arc (lo < hi, no closing gap inside)', (() => { const r = crankRange(7, 4, 3, 5.5); return r.hi > r.lo && r.hi - r.lo < 360; })());
  check('fourbar: the open and crossed branches are mirror images about A–O4', (() => { const o = position(7, 2, 6, 5, 40, 1), c = position(7, 2, 6, 5, 40, -1); return Math.abs(o.mu - c.mu) < 1e-9 && Math.abs(o.B[1] - c.B[1]) > 0.1; })());
}
