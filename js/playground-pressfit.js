// playground-pressfit.js: the playground's ISO fit and press-fit mode. The tolerance-zone diagram of the
// hole and the shaft, the fit type, and for an interference: pressure, torque capacity (at the smallest
// interference), hub stress (at the largest) and the heating temperature for assembly.
// Math: js/pressfit.js (tests/pressfit-cases.mjs).
import { pressFit, FITS, SRC_PF } from './pressfit.js';
import { ltr, num, text, slider, chips, COL } from './elec-ui.js';

const KEY = 'mh-pg-pressfit-v1';
const LIM = { D: [6, 50], ratio: [1.3, 4], L: [5, 100], f: [0.08, 0.25], Sy: [200, 900] };
const defaults = () => ({ D: 25, letter: 'p', ratio: 2, L: 30, f: 0.15, Sy: 350 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!FITS.some(([l]) => l === st.letter)) st.letter = 'p';
  for (const [k, [a, b]] of Object.entries(LIM)) st[k] = Math.min(b, Math.max(a, st[k]));
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const PF = () => pressFit({ D: st.D, letter: st.letter, Do: st.D * st.ratio, L: st.L, f: st.f, Sy: st.Sy });

function zones(r) {
  const W = 360, H = 200, y0 = 110, vals = [r.hole.lo, r.hole.hi, r.shaft.lo, r.shaft.hi, 0], mx = Math.max(...vals.map(Math.abs), 10), k = 75 / mx, Y = (u) => y0 - u * k;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="תרשים אזורי הטולרנס של החור והציר">`;
  s += `<line x1="20" y1="${y0}" x2="${W - 20}" y2="${y0}" stroke="var(--text)" stroke-width="1.5"/>` + text(W - 22, y0 - 5, `0 (Ø${num(st.D, 0)})`, '', 'end');
  s += `<rect x="90" y="${Y(r.hole.hi)}" width="70" height="${(r.hole.hi - r.hole.lo) * k}" fill="${COL.v}" fill-opacity="0.35" stroke="${COL.v}"/>` + text(125, Y(r.hole.hi) - 6, `חור H7`, COL.v);
  s += text(86, Y(r.hole.hi) + 4, `+${r.hole.hi}`, COL.v, 'end') + text(86, Y(r.hole.lo) + 4, `${r.hole.lo}`, COL.v, 'end');
  s += `<rect x="200" y="${Y(r.shaft.hi)}" width="70" height="${(r.shaft.hi - r.shaft.lo) * k}" fill="${COL.i}" fill-opacity="0.35" stroke="${COL.i}"/>` + text(235, Y(r.shaft.hi) - 6, `ציר ${FITS.find(([l]) => l === st.letter)[1].split('/')[1]}`, COL.i);
  s += text(274, Y(r.shaft.hi) + 4, `${r.shaft.hi > 0 ? '+' : ''}${r.shaft.hi}`, COL.i, 'start') + text(274, Y(r.shaft.lo) + 4, `${r.shaft.lo > 0 ? '+' : ''}${r.shaft.lo}`, COL.i, 'start');
  s += text(30, 18, 'סטיות במיקרון (µm)', 'var(--muted)', 'start') + text(W / 2, H - 6, r.kind === 'interference' ? 'הציר תמיד גדול מהחור: לחיצה' : r.kind === 'clearance' ? 'הציר תמיד קטן מהחור: מרווח' : 'חפיפה חלקית: מעבר', r.kind === 'interference' ? COL.s : r.kind === 'clearance' ? COL.p : COL.i);
  return s + '</svg>';
}

export function renderPressfit(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>⊙ התאמות ולחיצה</h2><p class="small muted">התאמה (fit) קובעת כמה הציר גדול או קטן מהחור. H7 הוא חור סטנדרטי, ואות הציר קובעת את ההתאמה: f ו-g במרווח (מסתובב), h עד k בערך מדויק, ו-p עד s בלחיצה (מעביר מומנט בלי שגם).</p></div>
    <div class="card pg-stage"><div id="pfZones" style="margin-top:22px"></div></div>
    <div class="card" id="pfEd"></div>
    <div class="card" id="pfRes"></div>`;
  const zv = root.querySelector('#pfZones'), ed = root.querySelector('#pfEd'), out = root.querySelector('#pfRes');
  const editor = () => `${chips(FITS.map(([l, n]) => [l, n]), st.letter, 'fit')}${slider('D', 'קוטר נומינלי d', ltr(`Ø${num(st.D, 0)} mm`), LIM.D, 1, st.D)}
    <h3 class="pg-h">הרכזת (לחישוב הלחיצה)</h3>${slider('ratio', 'קוטר חיצוני של הרכזת / d', ltr(`${num(st.ratio, 2)} (Ø${num(st.D * st.ratio, 0)} mm)`), LIM.ratio, 0.05, st.ratio)}${slider('L', 'אורך המגע L', ltr(`${num(st.L, 0)} mm`), LIM.L, 1, st.L)}
    ${slider('f', 'מקדם חיכוך f (הערכה)', ltr(num(st.f, 2)), LIM.f, 0.01, st.f)}${slider('Sy', 'חוזק כניעה של הרכזת Sy', ltr(`${num(st.Sy, 0)} MPa`), LIM.Sy, 10, st.Sy)}`;
  const results = (r) => {
    const name = FITS.find(([l]) => l === st.letter)[1];
    const head = `<div class="pg-max"><div><span>חור Ø${num(st.D, 0)} H7</span><b>${ltr(`${r.hole.lo} / +${r.hole.hi} µm`)}</b></div><div><span>ציר</span><b>${ltr(`${r.shaft.lo > 0 ? '+' : ''}${r.shaft.lo} / ${r.shaft.hi > 0 ? '+' : ''}${r.shaft.hi} µm`)}</b></div>
      <div><span>מרווח מקסימלי</span><b>${ltr(`${r.maxClearance} µm`)}</b></div><div><span>מרווח מינימלי</span><b>${ltr(`${r.minClearance} µm`)}</b></div></div>`;
    if (r.kind === 'clearance') return `<div class="pg-status good">${name}: התאמת מרווח. הציר מסתובב או מחליק בחור, ותמיד יש בין ${ltr(`${r.minClearance}`)} ל-${ltr(`${r.maxClearance} µm`)} מרווח.</div>${head}<p class="small">${st.letter === 'f' ? 'f מתאים למיסב החלקה עם שמן.' : st.letter === 'g' ? 'g מתאים לחלקים שזזים לאט או נשלפים בדיוק (פין מוביל).' : 'h נותן מרווח מינימלי אפס: מיקום מדויק שעדיין מורכב ביד.'}</p>${tail()}`;
    if (r.kind === 'transition') return `<div class="pg-status warn">${name}: התאמת מעבר. בין ${ltr(`${-r.minClearance}`)} µm לחיצה ל-${ltr(`${r.maxClearance}`)} µm מרווח, תלוי בחלקים. מרכיבים בפטיש קל או במכבש קטן, ומשתמשים כשצריך מיקום מדויק בלי להעביר מומנט (נדרש שגם).</div>${head}${tail()}`;
    return `<div class="pg-status ${r.hi.n < 1 ? 'bad' : 'good'}">${name}: התאמת לחיצה, בין ${ltr(`${r.iMin}`)} ל-${ltr(`${r.iMax} µm`)} (בקוטר).${r.hi.n < 1 ? ' בלחיצה המקסימלית הרכזת נכנעת.' : ''}</div>${head}
      <table class="pg-table"><thead><tr><th></th><th>לחיצה מינימלית</th><th>מקסימלית</th></tr></thead><tbody>
      <tr><td>לחץ במגע</td><td>${ltr(`${num(r.lo.p, 1)} MPa`)}</td><td>${ltr(`${num(r.hi.p, 1)} MPa`)}</td></tr>
      <tr><td>מומנט שמעבירים</td><td><b>${ltr(`${num(r.lo.T, 1)} N·m`)}</b></td><td>${ltr(`${num(r.hi.T, 1)} N·m`)}</td></tr>
      <tr><td>מאמץ היקפי ברכזת</td><td>${ltr(`${num(r.lo.st, 0)} MPa`)}</td><td><b>${ltr(`${num(r.hi.st, 0)} MPa`)}</b></td></tr>
      <tr><td>מקדם ביטחון ברכזת</td><td>${ltr(num(r.lo.n, 2))}</td><td><b>${ltr(num(r.hi.n, 2))}</b></td></tr></tbody></table>
      <div class="pg-max"><div><span>חימום הרכזת להרכבה</span><b>${ltr(`ΔT = δ/(α·d) ≈ ${num(r.dT, 0)} K`)}</b></div></div>
      <p class="small">שני מקרי קצה: את <b>המומנט</b> בודקים בלחיצה המינימלית (החלקים הכי רופפים), ואת <b>המאמץ ברכזת</b> בלחיצה המקסימלית. זה התכן לפי מקרה גרוע של טולרנסים. מחממים את הרכזת (או מקררים את הציר) כדי להרכיב בלי כוח, ומוסיפים מרווח קטן ומרווח ביטחון בטמפרטורה.</p>${tail()}`;
  };
  const tail = () => `<p class="small"><b>מה כדאי לנסות:</b> עבור מ-g ל-p ושים לב לתרשים: אזור הציר עובר מתחת לאזור החור אל מעליו. הקטן את עובי הרכזת: הלחץ יורד, אבל המאמץ ברכזת עולה. הגדל את d: הטולרנסים במיקרון גדלים, אבל הלחץ כמעט לא משתנה, כי הוא תלוי ביחס ${ltr('δ/d')}.</p>
    <p class="small muted">ציר מלא ורכזת מפלדה (${ltr('E = 207 GPa')}), מגע אורך מלא, בלי החלקת חספוס. החיכוך ו-${ltr('α = 12·10⁻⁶ /K')} הם ערכים טיפוסיים, ולא מנתוני חומר ספציפי. טבלאות ISO 286 באפליקציה לקטרים 6 עד 50 mm. המקורות: ${SRC_PF}.</p>`;
  const refresh = (full = true) => { const r = PF(); zv.innerHTML = zones(r); out.innerHTML = results(r); if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); } };
  refresh();
  root.addEventListener('click', (ev) => { const b = ev.target.closest('[data-act="fit"]'); if (!b) return; st.letter = b.dataset.v; save(); refresh(); });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!f || !(f in LIM)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = Math.min(LIM[f][1], Math.max(LIM[f][0], v)); save(); refresh(false);
  });
}
