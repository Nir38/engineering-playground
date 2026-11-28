// Electronics cooling: resistance chain, required Rsa, fin efficiency, heat-sink resistance.
import { finEff, sinkR, chain } from '../js/cooling.js';
export function coolingChecks(check, near) {
  const c = chain({ P: 20, Ta: 40, TjMax: 125, Rjc: 0.5, Rcs: 0.3, Rsa: 2 });
  check('cooling: Tj = Ta + P·ΣR = 40 + 20·2.8 = 96 °C, margin 29 K', near(c.Tj, 96, 1e-12) && near(c.margin, 29, 1e-12));
  check('cooling: case and sink temperatures are on the way down from Tj to Ta', c.Tj > c.Tc && c.Tc > c.Ts && c.Ts > 40);
  check('cooling: required Rsa = (Tjmax − Ta)/P − Rjc − Rcs = 3.45 K/W', near(c.Rreq, (125 - 40) / 20 - 0.8, 1e-12));
  check('cooling: fin efficiency → 1 for a short, thick, conductive fin and falls for a long thin one', finEff(10, 200, 0.003, 1e-6) > 0.9999 && finEff(10, 200, 0.001, 0.1) < finEff(10, 200, 0.003, 0.02));
  check('cooling: η = tanh(mL)/(mL), m = √(2h/kt)', near(finEff(25, 200, 0.002, 0.03), Math.tanh(Math.sqrt(50 / 0.4) * 0.03) / (Math.sqrt(50 / 0.4) * 0.03), 1e-12));
  const s = sinkR({ h: 10, k: 200, W: 0.1, D: 0.1, N: 10, L: 0.03, t: 0.002 });
  check('cooling: more fins → lower Rsa; forced air (higher h) → lower Rsa', sinkR({ h: 10, k: 200, W: 0.1, D: 0.1, N: 20, L: 0.03, t: 0.002 }).R < s.R && sinkR({ h: 50, k: 200, W: 0.1, D: 0.1, N: 10, L: 0.03, t: 0.002 }).R < s.R);
  check('cooling: Rsa = 1/(h·(A_base + N·η·A_fin))', near(s.R, 1 / (10 * (s.Abase + s.eta * s.Afin)), 1e-12));
}
