// playground-galv.js: the playground's galvanic-corrosion mode. Pick two metals in contact, their area ratio
// and the environment: their places in the galvanic series, which one corrodes, how bad it is (rough guide),
// and what to do about it. Logic: js/galvanic.js (tests/galvanic-cases.mjs).
import { couple, SERIES, idx, nameOf, SRC_GV } from './galvanic.js';
import { ltr, num, text, slider, chips, COL } from './elec-ui.js';

const KEY = 'mh-pg-galv-v1';
const LV = { none: ['אין', 'good'], low: ['נמוך', 'good'], medium: ['בינוני', 'warn'], high: ['גבוה', 'bad'], severe: ['חמור', 'bad'] };
const defaults = () => ({ a: 'al', b: 'ss_p', lr: Math.log10(50), env: 'humid' });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (idx(st.a) < 0) st.a = 'al'; if (idx(st.b) < 0) st.b = 'ss_p'; if (!['dry', 'humid', 'sea'].includes(st.env)) st.env = 'humid'; st.lr = Math.min(2, Math.max(-2, st.lr));
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
// area of B relative to A
const C = () => couple(st.a, st.b, 1, 10 ** st.lr, st.env);

function seriesSvg(c) {
  const W = 360, n = SERIES.length, rowH = 17, H = 30 + n * rowH;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="הסדרה הגלוונית במי ים">`;
  s += `<defs><linearGradient id="gvg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${COL.v}"/><stop offset="1" stop-color="${COL.s}"/></linearGradient></defs>`;
  s += `<rect x="296" y="20" width="10" height="${n * rowH}" rx="5" fill="url(#gvg)" opacity="0.7"/>` + text(301, 14, 'אצילי', COL.v) + text(301, H - 2, 'פעיל', COL.s);
  SERIES.slice().reverse().forEach(([id, name], i) => {
    const y = 24 + i * rowH, isA = id === st.a, isB = id === st.b, role = c.anode === id ? 'אנודה: מתאכל' : c.cathode === id ? 'קתודה: מוגן' : '';
    if (isA || isB) s += `<rect x="40" y="${y - 2}" width="250" height="${rowH - 2}" rx="5" fill="${c.anode === id ? COL.s : COL.p}" fill-opacity="0.2"/>`;
    s += text(286, y + 10, name, isA || isB ? '' : 'var(--muted)', 'end');
    if (role) s += text(46, y + 10, role, c.anode === id ? COL.s : COL.p, 'start');
  });
  return s + '</svg>';
}
function cellSvg(c) {
  const W = 360, H = 120, ratio = 10 ** st.lr, wA = Math.max(30, Math.min(220, 120 / Math.sqrt(ratio))), wB = Math.max(30, Math.min(220, 120 * Math.sqrt(ratio)));
  const pits = c.level === 'none' ? 0 : { low: 2, medium: 5, high: 9, severe: 14 }[c.level];
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="שתי המתכות במגע">`;
  const x0 = W / 2 - (wA + wB) / 2, aIsAnode = c.anode === st.a;
  s += `<rect x="${x0}" y="50" width="${wA}" height="30" fill="${aIsAnode ? COL.s : COL.p}" fill-opacity="0.35" stroke="var(--text)"/><rect x="${x0 + wA}" y="50" width="${wB}" height="30" fill="${aIsAnode ? COL.p : COL.s}" fill-opacity="0.35" stroke="var(--text)"/>`;
  s += text(x0 + wA / 2, 96, nameOf(st.a), '', 'middle') + text(x0 + wA + wB / 2, 96, nameOf(st.b), '', 'middle');
  if (st.env !== 'dry') s += `<path d="M${x0 - 6},50 Q${W / 2},${20} ${x0 + wA + wB + 6},50" fill="${COL.v}" fill-opacity="0.15" stroke="${COL.v}" stroke-dasharray="3 2"/>` + text(W / 2, 30, st.env === 'sea' ? 'מי ים' : 'לחות', COL.v);
  const ax = aIsAnode ? x0 : x0 + wA, aw = aIsAnode ? wA : wB;
  for (let i = 0; i < pits; i++) s += `<circle cx="${(ax + 6 + ((i * 37) % Math.max(1, aw - 12))).toFixed(1)}" cy="${52 + ((i * 7) % 8)}" r="${2 + (i % 3)}" fill="var(--surface)" stroke="${COL.s}"/>`;
  return s + '</svg>';
}

export function renderGalv(root) {
  load();
  const sel = (f, cur) => `<select class="pg-select" data-f="${f}">${SERIES.map(([id, n]) => `<option value="${id}" ${id === cur ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  root.innerHTML = `
    <div class="card pg-intro"><h2>⚡ קורוזיה גלוונית</h2><p class="small muted">שתי מתכות שונות במגע, עם אלקטרוליט (לחות, מי מלח), הן סוללה קטנה: המתכת הפעילה יותר (אנודה) נאכלת, והאצילית (קתודה) מוגנת. כמה מהר, תלוי במרחק ביניהן בסדרה, ביחס השטחים ובסביבה.</p></div>
    <div class="card pg-stage"><div id="gvCell" style="margin-top:22px"></div><div id="gvSer"></div></div>
    <div class="card"><div class="pg-form"><label><span>מתכת א'</span>${sel('a', st.a)}</label><label><span>מתכת ב'</span>${sel('b', st.b)}</label></div><div id="gvEd"></div></div>
    <div class="card" id="gvRes"></div>`;
  const cv = root.querySelector('#gvCell'), sv = root.querySelector('#gvSer'), ed = root.querySelector('#gvEd'), out = root.querySelector('#gvRes');
  const editor = () => `${slider('lr', "שטח ב' יחסית לא'", ltr(`× ${num(10 ** st.lr, 10 ** st.lr < 1 ? 2 : 0)}`), [-2, 2], 0.01, st.lr)}${chips([['dry', 'יבש'], ['humid', 'לחות ואוויר'], ['sea', 'מי ים']], st.env, 'env')}`;
  const results = (c) => {
    if (!c.anode) return '<div class="pg-status good">אותה מתכת: אין תא גלווני.</div>';
    const [lvName, cls] = LV[c.level], small = c.ratio >= 10;
    return `<div class="pg-status ${cls}">האנודה, שנאכלת: <b>${nameOf(c.anode)}</b>. הקתודה, המוגנת: ${nameOf(c.cathode)}. סיכון: <b>${lvName}</b>.</div>
      <div class="pg-max"><div><span>מרחק בסדרה</span><b>${c.gap} מקומות</b></div><div><span>שטח קתודה / אנודה</span><b>${ltr(`× ${num(c.ratio, c.ratio < 1 ? 2 : 0)}`)}</b></div></div>
      <p class="small">${st.env === 'dry' ? 'בלי אלקטרוליט התא לא נסגר, ואין קורוזיה גלוונית. הבעיה מתחילה כשיש עיבוי או גשם.' : small ? '<b>אנודה קטנה בקתודה גדולה:</b> כל הזרם מתרכז בשטח הקטן, והוא נאכל מהר. בורג אלומיניום בפלטת נירוסטה הוא המקרה הקלאסי.' : c.ratio <= 0.1 ? 'אנודה גדולה וקתודה קטנה: הזרם מתפזר על שטח גדול, והקצב איטי. בורג נירוסטה בגוף אלומיניום גדול בדרך כלל מקובל.' : 'שטחים דומים: הקצב תלוי בעיקר במרחק בסדרה ובסביבה.'}</p>
      <p class="small"><b>מה עושים:</b> בוחרים מתכות קרובות בסדרה. מבודדים ביניהן (דסקיות ותותבים מפלסטיק, משחה אנטי-גלוונית) כדי לשבור את המגע. מונעים מים (אטימה, ניקוז). אם מצפים, מצפים את <b>הקתודה</b>: ציפוי על האנודה עם שריטה קטנה יוצר אנודה קטנה מאוד. ובהגנה קתודית מוסיפים אנודה מקריבה (אבץ על פלדה, כמו בגלוון).</p>
      <p class="small muted">הסדר לפי ${SRC_GV}, במי ים. רמת הסיכון כאן היא הערכה גסה לפי המרחק בסדרה, יחס השטחים והסביבה. בתכן משתמשים בהפרשי פוטנציאל מטבלאות תקן (למשל MIL-STD-889) ובבדיקות.</p>`;
  };
  const refresh = (full = true) => { const c = C(); cv.innerHTML = cellSvg(c); sv.innerHTML = seriesSvg(c); out.innerHTML = results(c); if (full) ed.innerHTML = editor(); else { const b = ed.querySelector('.pg-range b'); if (b) b.innerHTML = ltr(`× ${num(10 ** st.lr, 10 ** st.lr < 1 ? 2 : 0)}`); } };
  refresh();
  root.addEventListener('click', (ev) => { const b = ev.target.closest('[data-act="env"]'); if (!b) return; st.env = b.dataset.v; save(); refresh(); });
  root.addEventListener('input', (ev) => { if (ev.target.dataset.f !== 'lr') return; const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return; st.lr = v; save(); refresh(false); });
  root.addEventListener('change', (ev) => { const f = ev.target.dataset.f; if (f !== 'a' && f !== 'b') return; st[f] = ev.target.value; save(); refresh(); });
}
