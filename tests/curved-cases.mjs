// Curved beams: neutral-axis shift, inner/outer stresses, the straight-beam limit, equilibrium.
import { geom, hook, bendAt } from '../js/curved.js';
export function curvedChecks(check, near) {
  const r = geom('rect', { ri: 50, h: 40, b: 20 });
  check('curved: rectangle rn = h/ln(ro/ri), and the neutral axis is inside the centroid (toward the centre)', near(r.rn, 40 / Math.log(90 / 50), 1e-12) && r.rn < r.rc);
  const c = geom('circ', { ri: 30, D: 40 });
  check('curved: circle rn = R²/(2(rc − √(rc² − R²)))', near(c.rn, 400 / (2 * (50 - Math.sqrt(2500 - 400))), 1e-12) && c.rn < c.rc);
  const h = hook('rect', { ri: 50, h: 40, b: 20 }, 10000);
  check('curved: σi = M·ci/(A·e·ri) at the inner fibre equals the general formula there', near(h.bi, bendAt(h, h.M, h.ri), 1e-9) && near(h.bo, bendAt(h, h.M, h.ro), 1e-9));
  check('curved: the inner fibre is more stressed than a straight beam predicts, the outer less', h.bi > h.M * h.c / h.I && -h.bo < h.M * h.c / h.I);
  check('curved: the bending stress integrates to zero force over the section (pure moment)', (() => { let f = 0; const n = 4000; for (let i = 0; i < n; i++) { const rr = 50 + 40 * (i + 0.5) / n; f += bendAt(h, h.M, rr) * 20 * (40 / n); } return Math.abs(f) < 1e-3 * h.M / 50; })());
  const flat = hook('rect', { ri: 5000, h: 40, b: 20 }, 10);
  check('curved: a very gently curved beam behaves like a straight one', Math.abs(flat.bi / (flat.M * flat.c / flat.I) - 1) < 0.01);
  check('curved: a sharper curve (small ri/h) raises the inner stress more', hook('rect', { ri: 20, h: 40, b: 20 }, 1000).si / hook('rect', { ri: 20, h: 40, b: 20 }, 1000).straightI > h.si / h.straightI);
}
