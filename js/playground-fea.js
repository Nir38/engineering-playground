// playground-fea.js: the playground's FEA mesh-convergence mode. A tapered bar meshed with N bar elements,
// coloured by element stress, the element stress against the exact stress, the convergence of the tip
// displacement on log axes, and Richardson extrapolation. Math: js/feabar.js (tests/feabar-cases.mjs).
import { feaBar, extrapolate, SRC_FB } from './feabar.js';
import { ltr, num, text, arrow, slider, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-fea-v1';
const defaults = () => ({ N: 4, ratio: 0.25, P: 10 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (Number.isFinite(s[k])) st[k] = s[k]; } catch (e) { /* ignore */ }
  st.N = Math.round(Math.min(64, Math.max(1, st.N))); st.ratio = Math.min(1, Math.max(0.1, st.ratio)); st.P = Math.min(100, Math.max(1, st.P));
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const O = () => ({ N: st.N, P: st.P * 1000, L: 500, E: 200e3, A1: 400, A2: 400 * st.ratio });
// stress colour from blue (low) to red (high)
const heat = (f) => `hsl(${Math.round(220 - 220 * Math.min(1, Math.max(0, f)))}, 75%, 50%)`;

function barSvg(r, o) {
  const W = 360, H = 120, x0 = 30, x1 = 300, cy = 58, h1 = 40, h2 = h1 * Math.sqrt(st.ratio), X = (x) => x0 + (x / o.L) * (x1 - x0);
  const hAt = (x) => h1 + ((h2 - h1) * x) / o.L, smin = o.P / o.A1, smax = o.P / o.A2;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="מוט משתנה מחולק לאלמנטים">`;
  s += `<rect x="${x0 - 14}" y="${cy - h1 / 2 - 14}" width="14" height="${h1 + 28}" fill="var(--muted)" opacity="0.5"/>`;
  r.els.forEach((e) => { const a = hAt(e.x0) / 2, b = hAt(e.x1) / 2; s += `<polygon points="${X(e.x0)},${cy - a} ${X(e.x1)},${cy - b} ${X(e.x1)},${cy + b} ${X(e.x0)},${cy + a}" fill="${heat((e.s - smin) / Math.max(smax - smin, 1e-9))}" stroke="var(--surface)" stroke-width="${st.N > 32 ? 0.3 : 1}"/>`; });
  if (st.N <= 32) r.els.forEach((e) => { s += `<circle cx="${X(e.x0)}" cy="${cy}" r="2" fill="var(--text)"/>`; });
  s += `<circle cx="${X(o.L)}" cy="${cy}" r="2" fill="var(--text)"/>` + arrow(X(o.L) + 2, cy, X(o.L) + 40, cy, COL.i, 3, 8) + text(X(o.L) + 20, cy - 10, `P = ${num(st.P, 0)} kN`, COL.i);
  s += text(x0, H - 8, `A1 = ${o.A1} mm²`, 'var(--muted)', 'start') + text(x1, H - 8, `A2 = ${num(o.A2, 0)} mm²`, 'var(--muted)', 'end') + text(W / 2, 14, `${st.N} אלמנטים, L = ${o.L} mm`, '', 'middle');
  return s + '</svg>';
}

export function renderFea(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>▦ FEA: התכנסות רשת</h2><p class="small muted">FEA מחלק את החלק לאלמנטים, ובכל אלמנט מניח צורה פשוטה. התוצאה מקורבת, ומשתפרת כשמעדנים את הרשת. כאן מוט מתחדד: אפשר לחשב אותו גם בדיוק, ולראות כמה ה-FEA רחוק ואיך הוא מתכנס.</p></div>
    <div class="card pg-stage"><div id="feBar" style="margin-top:22px"></div><div id="feStress"></div><div id="feConv"></div></div>
    <div class="card" id="feEd"></div>
    <div class="card" id="feRes"></div>`;
  const bv = root.querySelector('#feBar'), sv = root.querySelector('#feStress'), cv = root.querySelector('#feConv'), ed = root.querySelector('#feEd'), out = root.querySelector('#feRes');
  const editor = () => `${slider('N', 'מספר אלמנטים N', ltr(String(st.N)), [1, 64], 1, st.N)}<div class="chips">${[1, 2, 4, 8, 16, 32].map((n) => `<button class="chip" data-act="N" data-v="${n}" aria-pressed="${st.N === n}">${n}</button>`).join('')}</div>
    ${slider('ratio', 'יחס השטחים A2/A1 (התחדדות)', ltr(num(st.ratio, 2)), [0.1, 1], 0.01, st.ratio)}${slider('P', 'כוח P', ltr(`${num(st.P, 0)} kN`), [1, 100], 1, st.P)}`;
  const results = (r, o) => {
    const ri = st.N >= 2 ? extrapolate(o) : NaN, riErr = (100 * (ri - r.ex)) / r.ex;
    return `<div class="pg-max">
      <div><span>תזוזת הקצה, FEA</span><b>${ltr(`${num(r.u * 1000, 2)} µm`)}</b></div><div><span>מדויק</span><b>${ltr(`${num(r.ex * 1000, 2)} µm`)}</b></div>
      <div><span>שגיאה</span><b>${ltr(`${num(r.err, 3)}%`)}</b></div><div><span>Richardson (N ו-N/2)</span><b>${st.N >= 2 ? ltr(`${num(ri * 1000, 2)} µm (${num(riErr, 4)}%)`) : '—'}</b></div>
      <div><span>מאמץ מרבי, FEA</span><b>${ltr(`${num(r.sMaxFE, 1)} MPa`)}</b></div><div><span>מאמץ מרבי, מדויק</span><b>${ltr(`${num(r.sMaxEx, 1)} MPa`)}</b></div></div>
      <p class="small">בכל אלמנט המאמץ קבוע (מדרגה), אבל במציאות הוא משתנה ברציפות. ברשת גסה השיא בקצה הדק <b>מוערך בחסר</b> (${ltr(`${num((1 - r.sMaxFE / r.sMaxEx) * 100, 0)}%`)} כאן), ולכן אסור לסמוך על מאמצים מרשת גסה. התזוזה מתכנסת מהר יותר מהמאמץ.</p>
      <p class="small"><b>איך יודעים שהתוצאה נכונה (שאלת ראיון):</b> מריצים לפחות שלוש רשתות, כל אחת עדינה פי 2, ובודקים שהשינוי קטן (התכנסות). בגרף הלוגריתמי השיפוע כאן ${ltr('−2')}: חצי מגודל האלמנט, רבע מהשגיאה. Richardson משתמש בזה ומעריך את התוצאה "ברשת אינסופית" משתי רשתות. בנוסף משווים לחישוב ידני, בודקים שסכום הריאקציות שווה לעומס, ובודקים שהתזוזות הגיוניות.</p>
      <p class="small"><b>זהירות, סינגולריות:</b> בפינה פנימית חדה (רדיוס 0) המאמץ התאורטי אינסופי. שם עידון הרשת רק מגדיל את המאמץ בלי סוף, וזה סימן שצריך לשים רדיוס אמיתי או להסתכל במאמץ רחוק מהפינה.</p>
      <p class="small muted">מוט באורך 500 mm, ${ltr('E = 200 GPa')}, שטח משתנה לינארית, אלמנטי מוט עם שטח בממוצע האלמנט. המקורות: ${SRC_FB}.</p>`;
  };
  const refresh = (full = true) => {
    const o = O(), r = feaBar(o); bv.innerHTML = barSvg(r, o);
    const xs = [], ex = [], fe = []; for (let i = 0; i <= 200; i++) { const x = (o.L * i) / 200; xs.push(x); ex.push(o.P / (o.A1 + ((o.A2 - o.A1) * x) / o.L)); const e = r.els[Math.min(st.N - 1, Math.floor((x / o.L) * st.N))]; fe.push(e.s); }
    sv.innerHTML = plot({ xs, series: [{ ys: ex, col: COL.s, label: 'מדויק' }, { ys: fe, col: COL.v, label: 'FEA' }], units: { x: 'x [mm]', l: 'σ [MPa]' }, H: 130 });
    const nx = [], ny = []; for (const n of [1, 2, 4, 8, 16, 32, 64]) { nx.push(Math.log10(n)); ny.push(Math.log10(Math.max(1e-9, Math.abs(feaBar({ ...o, N: n }).err)))); }
    cv.innerHTML = st.ratio > 0.999 ? '<p class="small muted">במוט אחיד אלמנט אחד כבר מדויק, ואין מה להתכנס.</p>' : plot({ xs: nx, series: [{ ys: ny, col: COL.p, label: 'log₁₀ |שגיאה %|' }], units: { x: 'log₁₀ N', l: 'log err' }, marks: [{ x: Math.log10(st.N), label: `N = ${st.N}`, col: COL.i }], H: 120, zero: false });
    out.innerHTML = results(r, o);
    if (full) ed.innerHTML = editor();
    else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); ed.querySelectorAll('[data-act="N"]').forEach((c) => c.setAttribute('aria-pressed', String(Number(c.dataset.v) === st.N))); }
  };
  refresh();
  root.addEventListener('click', (ev) => { const b = ev.target.closest('[data-act="N"]'); if (!b) return; st.N = Number(b.dataset.v); save(); refresh(); });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['N', 'ratio', 'P'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = f === 'N' ? Math.round(v) : v; save(); refresh(false);
  });
}
