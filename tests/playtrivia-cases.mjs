// playtrivia-cases.mjs: the quick playground questions: structure, unique ids, the tool they open exists,
// and the same multiple-choice fairness rules as everywhere else.
import { readFileSync } from 'node:fs';
import { playSets } from '../data/playtrivia.js';
import { domains } from '../data/catalog.js';
import { tracks } from '../data/prep/index.js';

export function playTriviaChecks(check) {
  const src = readFileSync(new URL('../js/playground.js', import.meta.url), 'utf8');
  const cats = src.slice(src.indexOf('const CATS'), src.indexOf('const ALL_MODES'));
  const modes = new Set([...cats.matchAll(/\['(\w+)', '/g)].map((m) => m[1]));
  const catIds = new Set([...cats.matchAll(/id: '(\w+)'/g)].map((m) => m[1]));
  const ids = new Set();
  domains.filter((d) => d.module).forEach((d) => d.module.subtopics.forEach((s) => s.questions.forEach((q) => ids.add(q.id))));
  tracks.forEach((t) => t.subtopics.forEach((s) => s.questions.forEach((q) => ids.add(q.id))));
  check('playtrivia: one set per playground category', playSets.length === catIds.size && playSets.every((ps) => catIds.has(ps.id.slice(3))), playSets.map((p) => p.id).join(','));
  let mcq = 0, longest = 0, n = 0; const tooLong = [];
  for (const ps of playSets) {
    check(`playtrivia ${ps.id}: at least 8 questions`, ps.questions.length >= 8);
    for (const q of ps.questions) {
      n++;
      check(`playtrivia unique id ${q.id}`, !ids.has(q.id)); ids.add(q.id);
      check(`playtrivia ${q.id}: opens an existing playground tool (${q.play})`, modes.has(q.play));
      check(`playtrivia ${q.id}: text, explanation, source, difficulty`, !!(q.q && q.explain && q.source) && [1, 2, 3].includes(q.difficulty));
      check(`playtrivia ${q.id}: trivia type`, q.type === 'mcq' || q.type === 'tf');
      if (q.type === 'tf') check(`playtrivia ${q.id}: tf boolean`, typeof q.answer === 'boolean');
      if (q.type === 'mcq') {
        check(`playtrivia ${q.id}: mcq answer in range, distinct options`, Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length && q.options.length >= 3 && new Set(q.options).size === q.options.length);
        const Ls = q.options.map((x) => String(x).length), right = Ls[q.answer], others = Ls.filter((_, i) => i !== q.answer), avg = others.reduce((a, b) => a + b, 0) / others.length;
        mcq++; if (right > Math.max(...others)) longest++; if (right > 1.6 * avg && right - avg > 12) tooLong.push(q.id);
      }
      check(`playtrivia ${q.id}: no LaTeX (plain text for fast reading)`, ![q.q, q.explain, ...(q.options || [])].some((x) => String(x).includes('$')));
    }
  }
  check(`playtrivia: right option is the longest in at most 30% (${longest}/${mcq})`, longest / mcq <= 0.3);
  check('playtrivia: no right option far longer than the distractors', !tooLong.length, tooLong.join(', '));
  check(`playtrivia: about 90 questions (${n})`, n >= 80);
}
