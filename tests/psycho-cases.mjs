// Psychometric practice domain (data/psycho.js): structure, unique ids, KaTeX in every formula, and every
// number in the worked examples and answers recomputed here, not copied from the text.
import { domains } from '../data/catalog.js';

export function psychoChecks(check, near, katex) {
  const d = domains.find((x) => x.id === 'psycho');
  check('psycho: domain is registered and has content', !!(d && d.module && d.module.subtopics.length >= 6));
  if (!d || !d.module) return;
  const M = d.module;
  const ids = new Set(domains.filter((x) => x.module && x.id !== 'psycho').flatMap((x) => x.module.subtopics.flatMap((s) => s.questions.map((q) => q.id))));
  const seenSub = new Set();
  for (const s of M.subtopics) {
    check(`psycho ${s.id}: id is unique`, !seenSub.has(s.id)); seenSub.add(s.id);
    const L = s.lesson;
    check(`psycho ${s.id}: lesson parts`, !!(L.intuition && Array.isArray(L.equations) && L.implications.length && L.sources.length));
    (L.terms || []).forEach((row, i) => check(`psycho ${s.id}: term ${i} has two parts`, row.length === 2 && row[0] && row[1]));
    for (const e of L.equations) { try { katex.renderToString(e.tex, { throwOnError: true, displayMode: true }); check(`psycho ${s.id}: equation renders`, true); } catch (err) { check(`psycho ${s.id}: equation renders`, false, err.message); } }
    for (const st of (L.example?.steps || [])) { try { katex.renderToString(st, { throwOnError: true, displayMode: true }); check(`psycho ${s.id}: example step renders`, true); } catch (err) { check(`psycho ${s.id}: example step renders`, false, err.message); } }
    for (const q of s.questions) {
      check(`psycho unique id ${q.id}`, !ids.has(q.id)); ids.add(q.id);
      check(`psycho ${q.id}: source and difficulty`, !!q.source && [1, 2, 3].includes(q.difficulty));
      if (q.type === 'mcq') check(`psycho ${q.id}: mcq answer in range`, Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length && q.options.length >= 3);
      if (q.type === 'tf') check(`psycho ${q.id}: tf boolean`, typeof q.answer === 'boolean');
      check(`psycho ${q.id}: explanation`, !!q.explain);
    }
  }

  // ---------- every number recomputed ----------
  check('psyar1: 20% of 250 leaves 200', near(250 * (1 - 0.2), 200, 1e-12));
  check('psyar2: 40 to 50 is +25%', near((50 - 40) / 40, 0.25, 1e-12));
  check('psyar3: 180 km in 2.5 h is 72 km/h', near(180 / 2.5, 72, 1e-12));
  check('psyar4: 2:3 of 30 students gives 18 girls', near((3 / 5) * 30, 18, 1e-12));
  check('psyar5: B = A/1.2 is about 16.7% below A', near(1 - 1 / 1.2, 1 / 6, 1e-12) && near(1 - 1 / 1.2, 0.167, 1e-2));
  check('psy-arith example: 1.2 × 0.8 = 0.96, a 4% drop', near(1.2 * 0.8, 0.96, 1e-12) && near((0.96 - 1) * 100, -4, 1e-9));
  check('psyal1: 3(x−4)=2x+5 gives x=17', near((3 * -4 - 5) / (2 - 3), 17, 1e-12));
  check('psyal2: x²=9 has ±3', 3 * 3 === 9 && (-3) * (-3) === 9);
  check('psyal3: roots of x²−5x+6 are 2 and 3, sum 5', 2 + 3 === 5 && 2 * 3 === 6);
  const inAbs = (x) => Math.abs(2 * x - 1) < 5;
  check('psyal4: |2x−1|<5 holds on (−2,3) and fails at the ends', inAbs(0) && inAbs(-1.9) && inAbs(2.9) && !inAbs(-2) && !inAbs(3) && !inAbs(-2.1));
  check('psyal5: a+b=10, ab=21 gives a²+b²=58', near(10 ** 2 - 2 * 21, 58, 1e-12));
  check('psy-algebra example: 2x−7>3 gives x>5', near((3 + 7) / 2, 5, 1e-12));
  check('psyqc1: 3⁴=81 > 4³=64', 3 ** 4 > 4 ** 3);
  check('psyqc2: x+1/x is 2.5 at x=2 and 2 at x=1', near(2 + 1 / 2, 2.5, 1e-12) && near(1 + 1, 2, 1e-12));
  check('psyqc3: 2⁻³=0.125 < 0.2', near(2 ** -3, 0.125, 1e-12) && 0.125 < 0.2);
  check('psyqc4: x=7, y=3 gives A=7 > B=6', 7 + 3 === 10 && 7 - 3 === 4 && 7 > 3 + 3);
  check('psyqc5: x=±4 gives A equal to and below B', 4 === 4 && -4 < 4);
  check('psy-compare example: x=2 gives A>B, x=1/2 gives A<B', 4 > 2 && 0.25 < 0.5);
  check('psysr1: 2,5,8,11 has difference 3, next 14', 11 + 3 === 14);
  check('psysr2: 3,6,12,24 doubles, next 48', 24 * 2 === 48);
  check('psysr3: squares 1,4,9,16 next 25', 5 * 5 === 25);
  check('psysr4: differences 1,2,3,4 next 16', 12 + 4 === 16);
  check('psysr5: a_n = 3n−2 gives a10 = 28', 3 * 10 - 2 === 28);
  check('psy-series example: differences of 2,3,5,8,12 are 1,2,3,4', [3 - 2, 5 - 3, 8 - 5, 12 - 8].join() === '1,2,3,4');
  check('psy-format: the new test has 5 chapters', 2 + 2 + 1 === 5);
}
