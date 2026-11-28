// Heat transfer: wall in series, interface temperatures, the lesson's example, critical radius.
import { wall, pipe } from '../js/heat.js';
export function heatChecks(check, near) {
  // the lesson's example: 200 mm brick (0.72) + 50 mm insulation (0.04), ΔT 20 K, conduction only (h very large)
  const a = wall({ layers: [{ mat: 'brick', L: 0.2 }, { mat: 'ins', L: 0.05 }], hin: 1e9, hout: 1e9, Tin: 20, Tout: 0 });
  const b = wall({ layers: [{ mat: 'brick', L: 0.2 }], hin: 1e9, hout: 1e9, Tin: 20, Tout: 0 });
  check('heat: brick + insulation: q = 20/(0.278 + 1.25) = 13.1 W/m²', Math.abs(a.q - 20 / (0.2 / 0.72 + 0.05 / 0.04)) < 1e-6 && Math.abs(a.q - 13.09) < 0.01);
  check('heat: 5 cm of insulation saves 82% (the lesson\'s example)', Math.abs((1 - a.q / b.q) * 100 - 82) < 0.5);
  check('heat: most of the temperature drop is in the insulation', a.parts[2].dT > a.parts[1].dT * 4);
  const w = wall({ layers: [{ mat: 'steel', L: 0.01 }, { mat: 'ins', L: 0.05 }], hin: 10, hout: 25, Tin: 80, Tout: 20 });
  check('heat: temperatures fall from Tin to Tout through every resistance', near(w.temps[0], 80, 1e-12) && near(w.temps[w.temps.length - 1], 20, 1e-9) && w.temps.every((t, i) => i === 0 || t <= w.temps[i - 1]));
  check('heat: resistance shares add to 100%', near(w.parts.reduce((s, p) => s + p.pct, 0), 100, 1e-9));
  const rcr = 0.04 / 10;
  check('heat: critical radius r = k/h = 4 mm for insulation in still air', near(pipe({ r1: 0.002, r2: 0.003, k: 0.04, h: 10, Ti: 100, To: 20 }).rcr, rcr, 1e-12));
  check('heat: on a thin wire (r < r_cr) a little insulation increases the loss, on a big pipe it decreases it', pipe({ r1: 0.002, r2: 0.003, k: 0.04, h: 10, Ti: 100, To: 20 }).Q > pipe({ r1: 0.002, r2: 0.002, k: 0.04, h: 10, Ti: 100, To: 20 }).Q && pipe({ r1: 0.05, r2: 0.06, k: 0.04, h: 10, Ti: 100, To: 20 }).Q < pipe({ r1: 0.05, r2: 0.05, k: 0.04, h: 10, Ti: 100, To: 20 }).Q);
  check('heat: the loss is largest at the critical radius', (() => { const q = (r2) => pipe({ r1: 0.002, r2, k: 0.04, h: 10, Ti: 100, To: 20 }).Q; return q(rcr) > q(rcr * 0.8) && q(rcr) > q(rcr * 1.25); })());
}
