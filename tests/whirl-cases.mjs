// Shaft critical speed: closed forms, scaling, Dunkerley, unbalance response.
import { crit, response, rpm } from '../js/whirl.js';
export function whirlChecks(check, near) {
  const g = { d: 0.025, L: 1, E: 207e9, rho: 7850 };
  const c = crit(g);
  check('whirl: shaft alone ω = π²·(d/4)·√(E/ρ)/L² for a solid round shaft', near(c.ws, Math.PI ** 2 * (0.025 / 4) * Math.sqrt(207e9 / 7850), 1e-12));
  check('whirl: twice the span → a quarter of the critical speed; twice the diameter → double', near(crit({ ...g, L: 2 }).ws / c.ws, 0.25, 1e-12) && near(crit({ ...g, d: 0.05 }).ws / c.ws, 2, 1e-12));
  check('whirl: disk at mid-span: k = 48EI/L³', near(crit({ ...g, M: 10 }).k, 48 * 207e9 * c.I, 1e-6));
  const m = crit({ ...g, M: 10 });
  check('whirl: Dunkerley: the combined speed is below both parts', m.w < m.ws && m.w < m.wd);
  check('whirl: a disk near a bearing is far less critical than at mid-span', crit({ ...g, M: 10, a: 0.1 }).wd > 2 * m.wd);
  check('whirl: unbalance response: ≈ 0 far below, → 1 far above, peak ≈ 1/(2ζ) at resonance', response(0.05, 0.05) < 0.003 && Math.abs(response(30, 0.05) - 1) < 0.01 && near(response(1, 0.05), 10, 1e-12));
  check('whirl: rpm = ω·60/2π', near(rpm(2 * Math.PI), 60, 1e-12));
}
