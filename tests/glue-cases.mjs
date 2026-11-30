// Adhesive lap joint (Volkersen): equilibrium, peaks at the ends, saturation of capacity with overlap.
import { lap, capacity } from '../js/glue.js';
export function glueChecks(check, near) {
  const g = { P: 5000, L: 25, b: 25, t: 2, E: 71.7e3, h: 0.2, G: 1000 };
  const r = lap(g);
  let sum = 0; const n = 4000; for (let i = 0; i < n; i++) { const x = -g.L / 2 + (g.L * (i + 0.5)) / n; sum += r.tau(x) * (g.L / n) * g.b; }
  check('glue: the shear stress integrates back to the load P', Math.abs(sum / g.P - 1) < 1e-6);
  check('glue: the peak is at the ends and above the average', near(r.tau(g.L / 2), r.max, 1e-9) && r.max > r.avg && r.tau(0) < r.avg);
  check('glue: very stiff adherends → nearly uniform shear (peak → average)', Math.abs(lap({ ...g, E: 1e9 }).max / lap({ ...g, E: 1e9 }).avg - 1) < 0.01);
  const c = (L) => capacity({ ...g, L, ta: 20 });
  check('glue: capacity saturates: doubling a long overlap adds almost nothing, a short one nearly doubles', c(200) / c(100) < 1.01 && c(4) / c(2) > 1.8);
  check('glue: the capacity load brings the end stress exactly to τa', near(lap({ ...g, P: c(25) }).max, 20, 1e-9));
  check('glue: a thicker bond line or stiffer adherend lowers the end peak', lap({ ...g, h: 0.5 }).max < r.max && lap({ ...g, E: 207e3 }).max < r.max);
}
