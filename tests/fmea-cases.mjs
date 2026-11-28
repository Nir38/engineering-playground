// FMEA: RPN, ranking, actions and the severity rule.
import { evaluate, EXAMPLE } from '../js/fmea.js';
export function fmeaChecks(check) {
  const e = evaluate(EXAMPLE);
  check('fmea: RPN = S·O·D, loosening bolts 7·5·6 = 210', e.find((r) => r.id === 'loose').R === 210);
  check('fmea: rows are ranked from the highest RPN', e.every((r, i) => i === 0 || r.R <= e[i - 1].R) && e[0].id === 'loose');
  check('fmea: severity 9 is flagged for action even with an RPN below the threshold', (() => { const w = e.find((r) => r.id === 'weld'); return w.R < 200 && w.safety && w.act_needed; })());
  const d = evaluate(EXAMPLE, { loose: true });
  check('fmea: an action lowers O and D but not S: 7·3·4 = 84', d.find((r) => r.id === 'loose').R === 84 && d.find((r) => r.id === 'loose').S === 7);
  check('fmea: every example action lowers its RPN', EXAMPLE.every((r) => evaluate([r], { [r.id]: true })[0].R < evaluate([r])[0].R));
  check('fmea: every value is on the 1–10 scale', EXAMPLE.every((r) => [r.S, r.O, r.D, r.act.O, r.act.D].every((v) => Number.isInteger(v) && v >= 1 && v <= 10)));
}
