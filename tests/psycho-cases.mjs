// Psychotechnical practice domain (data/psycho.js): structure, unique ids, KaTeX, and every number recomputed.
import { domains } from '../data/catalog.js';

export function psychoChecks(check, near, katex) {
  const d = domains.find((x) => x.id === 'psycho');
  check('psycho: domain is registered and has content', !!(d && d.module && d.module.subtopics.length >= 8));
  if (!d || !d.module) return;
  const ids = new Set(domains.filter((x) => x.module && x.id !== 'psycho').flatMap((x) => x.module.subtopics.flatMap((s) => s.questions.map((q) => q.id))));
  const seenSub = new Set();
  for (const s of d.module.subtopics) {
    check(`psycho ${s.id}: id is unique`, !seenSub.has(s.id)); seenSub.add(s.id);
    const L = s.lesson;
    check(`psycho ${s.id}: lesson parts`, !!(L.intuition && L.equations.length && L.implications.length && L.sources.length));
    for (const e of L.equations) { try { katex.renderToString(e.tex, { throwOnError: true, displayMode: true }); check(`psycho ${s.id}: equation renders`, true); } catch (err) { check(`psycho ${s.id}: equation renders`, false, err.message); } }
    for (const st of (L.example?.steps || [])) { try { katex.renderToString(st, { throwOnError: true, displayMode: true }); check(`psycho ${s.id}: example step renders`, true); } catch (err) { check(`psycho ${s.id}: example step renders`, false, err.message); } }
    for (const q of s.questions) {
      check(`psycho unique id ${q.id}`, !ids.has(q.id)); ids.add(q.id);
      if (q.type === 'mcq') check(`psycho ${q.id}: mcq answer in range`, Number.isInteger(q.answer) && q.answer < q.options.length);
    }
  }
  const correct = (id, text) => { const q = d.module.subtopics.flatMap((s) => s.questions).find((x) => x.id === id); return !!q && q.options[q.answer].includes(text); };

  // intro
  check('psxi1: 45 min over 60 questions is 45 s', near(45 * 60 / 60, 45, 1e-12) && correct('psxi1', '45'));
  check('intro example: 30 min over 40 questions is 45 s', near(1800 / 40, 45, 1e-12));
  // series
  check('psxs1', 13 + 3 === 16 && correct('psxs1', '16'));
  check('psxs2', 54 * 3 === 162 && correct('psxs2', '162'));
  check('psxs3 fibonacci', 5 + 8 === 13 && correct('psxs3', '13'));
  check('psxs4 / example: differences 1,2,3,4', [4 - 3, 6 - 4, 9 - 6, 13 - 9].join() === '1,2,3,4' && 13 + 5 === 18 && correct('psxs4', '18'));
  check('psxs5: differences −9,−8,−7 then −6', [91 - 100, 83 - 91, 76 - 83].join() === '-9,-8,-7' && 76 - 6 === 70 && correct('psxs5', '70'));
  const s6 = [5]; for (let i = 0; i < 6; i++) s6.push(i % 2 === 0 ? s6[i] * 2 : s6[i] - 2);
  check('psxs6: ×2 then −2 gives 5,10,8,16,14,28,26', s6.join() === '5,10,8,16,14,28,26' && correct('psxs6', '26'));
  // shapes
  const arrows = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
  check('psxh1: 4 quarter turns return to up', arrows[((4 * 90) % 360) / 45] === '↑' && correct('psxh1', '↑'));
  check('psxh2: doubling gives 16', 8 * 2 === 16 && correct('psxh2', '16'));
  check('psxh3: 3×45° is ↘', arrows[((3 * 45) % 360) / 45] === '↘' && correct('psxh3', '↘'));
  check('shape example: 7×90° mod 360 = 270°, points left', (7 * 90) % 360 === 270 && arrows[270 / 45] === '←');
  check('psxh5: 7×120° mod 360 = 120°', (7 * 120) % 360 === 120 && correct('psxh5', '120°'));
  // domino
  check('psxd1', 3 + 1 === 4 && 9 - 3 === 6 && correct('psxd1', '[4|6]'));
  check('psxd2: totals are 7', 3 + 4 === 7 && 5 + 2 === 7 && 1 + 6 === 7 && 7 - 2 === 5 && correct('psxd2', '5'));
  check('psxd3: top +2 gives 7, bottom doubles to 8', 5 + 2 === 7 && 4 * 2 === 8 && correct('psxd3', '[7|8]'));
  // gears
  check('psxg2 / example: 1200·20/60 = 400', near(1200 * 20 / 60, 400, 1e-12));
  check('psxg5: 900·12/36·10/40 = 75', near(900 * (12 / 36) * (10 / 40), 75, 1e-12) && correct('psxg5', '75'));
  // levers, pulleys, hydraulics
  check('psxl1 / example: 600·0.5/2 = 150', near(600 * 0.5 / 2, 150, 1e-12) && correct('psxl1', '150'));
  check('psxl2: 800/4 = 200', 800 / 4 === 200 && correct('psxl2', '200'));
  check('psxl4: 50·200/10 = 1000', 50 * 200 / 10 === 1000 && correct('psxl4', '1000'));
  check('psxl5: 5·20/100 = 1', 5 * 20 / 100 === 1 && correct('psxl5', '1 '));
  check('psxl6: 30·2/1.5 = 40', near(30 * 2 / 1.5, 40, 1e-12) && correct('psxl6', '40'));
  // spatial
  const n3 = 3, n4 = 4;
  check('psxp1: edges of 3×3×3 = 12', 12 * (n3 - 2) === 12 && correct('psxp1', '12'));
  check('psxp2 / example: interior of 4×4×4 = 8', (n4 - 2) ** 3 === 8 && correct('psxp2', '8'));
  check('4×4×4 splits as 8+24+24+8 = 64', 8 + 12 * (n4 - 2) + 6 * (n4 - 2) ** 2 + (n4 - 2) ** 3 === n4 ** 3);
  check('3×3×3 splits as 8+12+6+1 = 27', 8 + 12 * (n3 - 2) + 6 * (n3 - 2) ** 2 + (n3 - 2) ** 3 === n3 ** 3);
  check('psxp3: opposite of 2 is 5', 7 - 2 === 5 && correct('psxp3', '5'));
  check('psxp4: 2·3·4 = 24', 2 * 3 * 4 === 24 && correct('psxp4', '24'));
  check('psxp5: surface of 3×3×3 = 54', 6 * 3 * 3 === 54 && correct('psxp5', '54'));
  // work
  check('psxw1: 120/8 = 15 per hour, 300 takes 20 h', 300 / (120 / 8) === 20 && correct('psxw1', '20'));
  check('psxw2 / example: 1/6+1/3 = 1/2, 2 h', near(1 / (1 / 6 + 1 / 3), 2, 1e-12) && correct('psxw2', '2 '));
  check('psxw3: 90 km/h = 25 m/s', near(90 / 3.6, 25, 1e-12) && correct('psxw3', '25'));
  check('psxw5: 120 km in 3 h = 40', near(120 / (60 / 30 + 60 / 60), 40, 1e-12) && correct('psxw5', '40'));
  check('psxw6: 600/(40−10) = 20', 600 / (40 - 10) === 20 && correct('psxw6', '20'));
}
