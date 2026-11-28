// playground-weld.js: the playground's welded-bracket mode. A plate welded to a column with an eccentric
// load: the weld pattern, the centroid, the critical point with the primary and secondary shear vectors and
// their resultant, and the factor of safety. Math: js/weld.js (tests/weld-cases.mjs).
import { weldGroup, PATTERNS, ELECTRODES, SRC_W } from './weld.js';
import { ltr, num, text, arrow, slider, chips, COL } from './elec-ui.js';

const KEY = 'mh-pg-weld-v1';
const LIM = { b: [20, 200], d: [30, 250], h: [3, 15], F: [1, 100], e: [0, 400] };
const defaults = () => ({ pat: 'v2', b: 60, d: 100, h: 6, F: 20, e: 150, el: 'E70' });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!PATTERNS[st.pat]) st.pat = 'v2'; if (!ELECTRODES[st.el]) st.el = 'E70';
  for (const [k, [a, b]] of Object.entries(LIM)) st[k] = Math.min(b, Math.max(a, st[k]));
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const G = () => weldGroup({ pat: st.pat, b: st.b, d: st.d, h: st.h, F: st.F * 1000, e: st.e, electrode: st.el });

function drawing(w) {
  const W = 360, H = 230, span = st.b / 2 + st.e + 30, k = Math.min(250 / (st.b / 2 + span), 170 / st.d), cx = 40 + (st.b / 2) * k + 14, cy = 120;
  const X = (x) => cx + x * k, Y = (y) => cy - y * k;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="תושבת מרותכת עם עומס אקסצנטרי">`;
  s += `<rect x="${X(-st.b / 2) - 22}" y="14" width="14" height="${H - 28}" fill="var(--muted)" opacity="0.5"/>` + text(X(-st.b / 2) - 15, H - 4, 'עמוד', 'var(--muted)');
  // bracket plate, reaching out to the load
  s += `<rect x="${X(-st.b / 2)}" y="${Y(st.d / 2)}" width="${(st.b / 2 + st.e + 12) * k}" height="${st.d * k}" fill="var(--surface-2)" stroke="var(--text)" stroke-width="1.2" opacity="0.9"/>`;
  for (const [[x1, y1], [x2, y2]] of PATTERNS[st.pat].segs(st.b, st.d)) s += `<line x1="${X(x1)}" y1="${Y(y1)}" x2="${X(x2)}" y2="${Y(y2)}" stroke="${COL.i}" stroke-width="5" stroke-linecap="round"/>`;
  s += `<circle cx="${X(0)}" cy="${Y(0)}" r="4" fill="none" stroke="var(--text)"/><line x1="${X(0) - 6}" y1="${Y(0)}" x2="${X(0) + 6}" y2="${Y(0)}" stroke="var(--text)"/><line x1="${X(0)}" y1="${Y(0) - 6}" x2="${X(0)}" y2="${Y(0) + 6}" stroke="var(--text)"/>`;
  // load
  s += arrow(X(st.e), Y(st.d / 2) - 34, X(st.e), Y(st.d / 2) - 2, COL.s, 3, 8) + text(X(st.e) + 5, Y(st.d / 2) - 22, `F = ${num(st.F, 1)} kN`, COL.s, 'start');
  if (st.e > 0) s += `<line x1="${X(0)}" y1="${Y(-st.d / 2) + 14}" x2="${X(st.e)}" y2="${Y(-st.d / 2) + 14}" stroke="var(--muted)"/>` + text((X(0) + X(st.e)) / 2, Y(-st.d / 2) + 26, `e = ${num(st.e, 0)} mm`, 'var(--muted)');
  // vectors at the critical point (scaled to the largest)
  const px = X(w.x), py = Y(w.y), sc = 58 / w.tau;
  s += arrow(px, py, px, py + w.t1 * sc, COL.v, 2.2, 6) + arrow(px, py, px + w.t2x * sc, py - w.t2y * sc, COL.q, 2.2, 6) + arrow(px, py, px + w.sx * sc, py - w.sy * sc, COL.s, 3, 7);
  s += `<circle cx="${px}" cy="${py}" r="5" fill="${COL.s}"/>` + text(W - 6, 20, "ישיר ⁦τ'⁩", COL.v, 'end') + text(W - 6, 34, "מהמומנט ⁦τ''⁩", COL.q, 'end') + text(W - 6, 48, 'שקול ⁦τ⁩', COL.s, 'end');
  return s + '</svg>';
}

export function renderWeld(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>🔥 ריתוך: תושבת עם עומס אקסצנטרי</h2><p class="small muted">כוח שלא עובר דרך מרכז הריתוכים גורם גם לגזירה ישירה וגם למומנט שמסובב את הריתוך. בנקודה הרחוקה ביותר, בצד הקרוב לעומס, שני המאמצים מצטרפים, ושם הריתוך ייכשל ראשון.</p></div>
    <div class="card pg-stage"><div id="wdDraw" style="margin-top:22px"></div></div>
    <div class="card" id="wdEd"></div>
    <div class="card" id="wdRes"></div>`;
  const dv = root.querySelector('#wdDraw'), ed = root.querySelector('#wdEd'), out = root.querySelector('#wdRes');
  const editor = () => `${chips(Object.entries(PATTERNS).map(([k, p]) => [k, p.name]), st.pat, 'pat')}
    ${slider('b', 'רוחב b', ltr(`${num(st.b, 0)} mm`), LIM.b, 1, st.b)}${slider('d', 'גובה d', ltr(`${num(st.d, 0)} mm`), LIM.d, 1, st.d)}${slider('h', 'רגל הריתוך h', ltr(`${num(st.h, 1)} mm`), LIM.h, 0.5, st.h)}
    ${slider('F', 'כוח F', ltr(`${num(st.F, 1)} kN`), LIM.F, 0.5, st.F)}${slider('e', 'מרחק העומס מהמרכז e', ltr(`${num(st.e, 0)} mm`), LIM.e, 1, st.e)}
    <h3 class="pg-h">אלקטרודה</h3>${chips(Object.keys(ELECTRODES).map((k) => [k, `${k}xx`]), st.el, 'el')}`;
  const results = (w) => `<div class="pg-status ${w.n < 1 ? 'bad' : w.n < 2 ? 'warn' : 'good'}">מאמץ מקסימלי בגרון ${ltr(`τ = ${num(w.tau, 1)} MPa`)}: מקדם ביטחון ${ltr(`n = 0.577·Sy/τ = ${num(w.n, 2)}`)}. ${w.okAISC ? `עומד בדרישת AISC (${ltr(`≤ 0.30·Sut = ${num(w.allowAISC, 1)} MPa`)}).` : `<b>חורג</b> מדרישת AISC (${ltr(`0.30·Sut = ${num(w.allowAISC, 1)} MPa`)}).`}</div>
    <div class="pg-max">
      <div><span>שטח גרון</span><b>${ltr(`A = ${num(w.A, 0)} mm²`)}</b></div><div><span>מומנט פיתול קוטבי</span><b>${ltr(`J = 0.707·h·Ju = ${num(w.J, 0)} mm⁴`)}</b></div>
      <div><span>מומנט</span><b>${ltr(`M = F·e = ${num(w.M / 1000, 1)} N·m`)}</b></div><div><span>גזירה ישירה</span><b>${ltr(`τ' = F/A = ${num(w.t1, 1)} MPa`)}</b></div>
      <div><span>גזירה מהמומנט</span><b>${ltr(`τ'' = M·r/J = ${num(w.t2, 1)} MPa`)}</b></div><div><span>שקול (וקטורי)</span><b>${ltr(`τ = ${num(w.tau, 1)} MPa`)}</b></div></div>
    <p class="small">הריתוך נכשל בגרון, החתך הצר ביותר, שעוביו ${ltr('0.707·h')}. ${ltr("τ'")} פונה כמו הכוח, ו-${ltr("τ''")} ניצב לקו מהמרכז לנקודה. בנקודה הקרובה לעומס הם מצטרפים ומקבלים את המאמץ הגדול ביותר.</p>
    <p class="small"><b>מה כדאי לנסות:</b> הגדל את ${ltr('e')}: המומנט שולט מהר מאוד. החלף ל"מסביב": ${ltr('J')} גדל והמאמץ יורד. הגדל את ${ltr('d')} (ריתוך גבוה יותר): הכי יעיל נגד מומנט, כי ${ltr('J')} גדל בחזקה שלישית. הכפלת הרגל ${ltr('h')} רק מחלקת את המאמץ ב-2, ומוסיפה הרבה חום ועיוות.</p>
    <p class="small muted">ההנחה: הפלטה והעמוד קשיחים, והמאמץ בריתוך פרופורציונלי למרחק מהמרכז (שיטה אלסטית). חוזק האלקטרודות: ערכי מינימום. בבדיקה מלאה בודקים גם את חומר הבסיס ואת העייפות. המקור: ${SRC_W}.</p>`;
  const refresh = (full = true) => { const w = G(); dv.innerHTML = drawing(w); out.innerHTML = results(w); if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); } };
  refresh();
  root.addEventListener('click', (ev) => { const b = ev.target.closest('[data-act]'); if (!b || !['pat', 'el'].includes(b.dataset.act)) return; st[b.dataset.act] = b.dataset.v; save(); refresh(); });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!f || !(f in LIM)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = Math.min(LIM[f][1], Math.max(LIM[f][0], v)); save(); refresh(false);
  });
}
