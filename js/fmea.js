// fmea.js: a design FMEA worksheet for the playground. RPN = S × O × D (rpn in formulas.js), each on a 1–10
// scale. Ranking by RPN, but a failure with severity 9–10 (safety) is acted on whatever its RPN — the AIAG &
// VDA FMEA Handbook also replaced the RPN ranking with an "Action Priority" that puts severity first. An
// action lowers O (prevention) or D (detection); severity changes only with a design change.
// The example rows are an illustration written for the app, not data from a real product.
// Tests: tests/fmea-cases.mjs.
import { rpn } from './formulas.js';

export const SRC_FM = 'AIAG & VDA FMEA Handbook';
export const EXAMPLE = [
  { id: 'loose', item: 'ברגי התושבת', mode: 'הברגים משתחררים', effect: 'החיישן זז ומודד לא נכון', cause: 'כוח הידוק נמוך ורעידות', S: 7, O: 5, D: 6, act: { text: 'דבק הברגה ובדיקת מומנט בקו', O: 3, D: 4 } },
  { id: 'weld', item: 'ריתוך הזרוע', mode: 'סדק עייפות בשולי הריתוך', effect: 'הזרוע נשברת ונופלת', cause: 'ריכוז מאמץ בריתוך במקום העמוס', S: 9, O: 3, D: 7, act: { text: 'העברת הריתוך מהאזור העמוס ובדיקת חלקיקים מגנטיים', O: 2, D: 3 } },
  { id: 'galv', item: 'תושבת אלומיניום ובורג פלדה', mode: 'קורוזיה גלוונית', effect: 'החיבור נחלש עם הזמן', cause: 'מגע בין מתכות שונות בלחות', S: 5, O: 4, D: 5, act: { text: 'דסקיות מבודדות וציפוי', O: 2, D: 5 } },
  { id: 'orient', item: 'הרכבת החיישן', mode: 'הרכבה הפוכה', effect: 'החיישן מודד בכיוון הלא נכון', cause: 'חלק כמעט סימטרי', S: 6, O: 4, D: 3, act: { text: 'פין מנחה שמונע הרכבה הפוכה (poka-yoke)', O: 1, D: 3 } },
  { id: 'cable', item: 'כבל החיישן', mode: 'שחיקת בידוד הכבל', effect: 'קצר ואובדן אות', cause: 'הכבל משתפשף בפינה חדה', S: 8, O: 3, D: 6, act: { text: 'גומייה מגינה ועיגול הפינה', O: 1, D: 6 } },
];

// rows with their current S/O/D (after the action if done); returns rows with rpn, sorted high → low
export function evaluate(rows, done = {}, threshold = 100) {
  return rows.map((r) => {
    const O = done[r.id] ? r.act.O : r.O, D = done[r.id] ? r.act.D : r.D, R = rpn(r.S, O, D);
    return { ...r, O, D, R, before: rpn(r.S, r.O, r.D), safety: r.S >= 9, act_needed: r.S >= 9 || R >= threshold };
  }).sort((a, b) => b.R - a.R);
}
