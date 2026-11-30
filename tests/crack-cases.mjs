// Fracture mechanics: K, critical crack size, Paris-law life (closed form vs. step integration).
import { kI, aCrit, cycles, sizeAt } from '../js/crack.js';
export function crackChecks(check, near) {
  check('crack: K = Y·σ·√(πa): 100 MPa, a = 10 mm, centre crack → 17.7 MPa√m', Math.abs(kI(1, 100, 0.01) - 17.72) < 0.01);
  const ac = aCrit(1.12, 200, 50);
  check('crack: at the critical size K equals K_Ic', near(kI(1.12, 200, ac), 50, 1e-12));
  const g = { Y: 1.12, ds: 200, ai: 0.001, af: ac, C: 6.9e-12, m: 3 };
  let a = g.ai, N = 0; while (a < g.af) { const da = g.C * kI(g.Y, g.ds, a) ** g.m; const dN = Math.max(1, (0.0005 * a) / da); a += da * dN; N += dN; }
  check('crack: closed-form Paris life matches step-by-step integration (within 0.5%)', Math.abs(cycles(g) / N - 1) < 0.005);
  check('crack: sizeAt inverts cycles', near(sizeAt({ ...g, N: cycles({ ...g, af: 0.002 }) }), 0.002, 1e-9));
  check('crack: double the stress range → life ÷ 2^m (m = 3 → ÷ 8, same crack sizes)', near(cycles({ ...g, af: 0.005 }) / cycles({ ...g, ds: 400, af: 0.005 }), 8, 1e-9));
  check('crack: the crack spends its life small: growing 1→2 mm takes longer than 4 mm → failure', cycles({ ...g, af: 2 * g.ai }) > cycles({ ...g, ai: 4 * g.ai }));
}
