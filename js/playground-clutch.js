// playground-clutch.js: the playground's disc clutch and brake mode. The friction face shaded by pressure,
// the pressure across the radius for a worn-in and a new disc, the torque against the diameter ratio (with the
// best ratio), the actuating force, and the time and energy to stop a load. Math: js/clutch.js (tests/clutch-cases.mjs).
import { disc, pressure, bestRatio, stop, SRC_CL2 } from './clutch.js';
import { ltr, num, si, text, slider, chips, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-clutch-v1';
const defaults = () => ({ model: 'wear', D: 200, k: 0.6, pa: 1, f: 0.3, N: 2, I: 0.5, n: 1500 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!['wear', 'pressure'].includes(st.model)) st.model = 'wear'; if (![1, 2, 4, 6, 8].includes(st.N)) st.N = 2; st.k = Math.min(0.9, Math.max(0.2, st.k));
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const R = () => disc({ D: st.D, d: st.k * st.D, pa: st.pa, f: st.f, N: st.N, model: st.model });

function faceSvg() {
  const W = 360, H = 160, cx = 90, cy = 80, Ro = 70, Ri = Ro * st.k, rings = 14;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="פני החיכוך של הדיסק">`;
  for (let i = rings - 1; i >= 0; i--) { const r1 = Ri + ((Ro - Ri) * (i + 1)) / rings, rm = Ri + ((Ro - Ri) * (i + 0.5)) / rings, p = pressure(st.model, 1, Ri * 2, rm * 1) / 1, f = Math.min(1, p); s += `<circle cx="${cx}" cy="${cy}" r="${r1.toFixed(1)}" fill="hsl(${Math.round(220 - 220 * f)}, 75%, ${45 + 10 * (1 - f)}%)"/>`; }
  s += `<circle cx="${cx}" cy="${cy}" r="${Ri.toFixed(1)}" fill="var(--surface)" stroke="var(--text)"/><circle cx="${cx}" cy="${cy}" r="${Ro}" fill="none" stroke="var(--text)"/>`;
  s += text(210, 40, st.model === 'wear' ? 'שחוק: p·r קבוע' : 'חדש: לחץ אחיד', '', 'start') + text(210, 62, st.model === 'wear' ? 'הלחץ הכי גבוה בפנים' : 'הלחץ שווה בכל מקום', 'var(--muted)', 'start');
  s += text(210, 96, `D = ${num(st.D, 0)} mm`, '', 'start') + text(210, 116, `d = ${num(st.k * st.D, 0)} mm`, '', 'start') + text(210, 136, `${st.N} משטחי חיכוך`, COL.i, 'start');
  return s + '</svg>';
}

export function renderClutch(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>◉ מצמדים ובלמים בדיסק</h2><p class="small muted">דיסקים נלחצים זה לזה בכוח צירי, והחיכוך מעביר מומנט (מצמד) או עוצר סיבוב (בלם). דיסק חדש לוחץ באחידות. אחרי שנשחק, הצד החיצוני, שזז מהר יותר, נשחק יותר, והלחץ עובר פנימה. לכן מתכננים לפי "שחיקה אחידה", שנותנת מומנט קצת נמוך יותר.</p></div>
    <div class="card pg-stage"><div style="margin-top:22px">${chips([['wear', 'שחיקה אחידה (שחוק)'], ['pressure', 'לחץ אחיד (חדש)']], st.model, 'model')}</div><div id="ckFace"></div><div id="ckPlot"></div></div>
    <div class="card" id="ckEd"></div>
    <div class="card" id="ckRes"></div>`;
  const fv = root.querySelector('#ckFace'), pv = root.querySelector('#ckPlot'), ed = root.querySelector('#ckEd'), out = root.querySelector('#ckRes');
  const editor = () => `${slider('D', 'קוטר חיצוני D', ltr(`${num(st.D, 0)} mm`), [50, 500], 5, st.D)}${slider('k', 'יחס פנימי לחיצוני d/D', ltr(num(st.k, 2)), [0.2, 0.9], 0.01, st.k)}
    ${slider('pa', 'לחץ מקסימלי מותר pa (מהיצרן)', ltr(`${num(st.pa, 2)} MPa`), [0.1, 3], 0.05, st.pa)}${slider('f', 'מקדם חיכוך f (הערכה)', ltr(num(st.f, 2)), [0.1, 0.6], 0.01, st.f)}
    <h3 class="pg-h">משטחי חיכוך</h3>${chips([1, 2, 4, 6, 8].map((n) => [n, String(n)]), st.N, 'N')}
    <h3 class="pg-h">עצירת עומס</h3>${slider('I', 'מומנט התמד I', ltr(`${num(st.I, 2)} kg·m²`), [0.01, 5], 0.01, st.I)}${slider('n', 'מהירות התחלתית', ltr(`${num(st.n, 0)} rpm`), [100, 6000], 50, st.n)}`;
  const results = () => {
    const r = R(), sp = stop(st.I, st.n, r.T), other = disc({ D: st.D, d: st.k * st.D, pa: st.pa, f: st.f, N: st.N, model: st.model === 'wear' ? 'pressure' : 'wear' });
    return `<div class="pg-max"><div><span>כוח צירי נדרש</span><b>${ltr(`F = ${si(r.F, 'N')}`)}</b></div><div><span>מומנט</span><b>${ltr(`T = ${num(r.T, 1)} N·m`)}</b></div>
      <div><span>במודל השני (${st.model === 'wear' ? 'חדש' : 'שחוק'})</span><b>${ltr(`F = ${si(other.F, 'N')}, T = ${num(other.T, 1)} N·m`)}</b></div><div><span>היחס הטוב ביותר (שחיקה)</span><b>${ltr(`d/D = 1/√3 = ${num(bestRatio, 3)}`)}</b></div>
      <div><span>זמן עצירה</span><b>${ltr(`t = Iω/T = ${num(sp.t, 2)} s`)}</b></div><div><span>אנרגיה שהופכת לחום</span><b>${ltr(`E = ½Iω² = ${si(sp.E, 'J')}`)}</b></div></div>
      <p class="small">${ltr('T = F·f·(D + d)/4')} בשחיקה אחידה: המומנט כמו כוח החיכוך ברדיוס הממוצע. כל משטח חיכוך נוסף (דיסקים מרובים, כמו במצמד של אופנוע) מכפיל את המומנט באותו כוח, ולכן מצמד רב-דיסקי קטן ממצמד חד-דיסקי באותו מומנט.</p>
      <p class="small"><b>מה כדאי לנסות:</b> הזז את ${ltr('d/D')} וחפש את השיא בגרף: ב-${ltr('0.577')} המומנט הכי גדול לקוטר חיצוני נתון. השווה "שחוק" ל"חדש": מצמד חדש מעביר קצת יותר, ולכן מתכננים לפי השחוק. בבלם, כל האנרגיה הקינטית הופכת לחום בדיסק, וזה מה שמגביל בלמים בעצירות חוזרות.</p>
      <p class="small muted">${ltr('pa')} ו-${ltr('f')} תלויים בחומר הרפידה ובאים מהיצרן; הערכים כאן לדוגמה. מומנט קבוע לאורך העצירה. המקור: ${SRC_CL2}.</p>`;
  };
  const refresh = (full = true) => {
    fv.innerHTML = faceSvg();
    const xs = [], tw = [], tp = []; for (let i = 0; i <= 50; i++) { const k = 0.1 + (0.85 * i) / 50; xs.push(k); tw.push(disc({ D: st.D, d: k * st.D, pa: st.pa, f: st.f, N: st.N }).T); tp.push(disc({ D: st.D, d: k * st.D, pa: st.pa, f: st.f, N: st.N, model: 'pressure' }).T); }
    pv.innerHTML = plot({ xs, series: [{ ys: tw, col: COL.s, label: 'שחוק' }, { ys: tp, col: COL.v, label: 'חדש', dash: '4 3', w: 1.4 }], units: { x: 'd/D', l: 'T [N·m]' }, marks: [{ x: st.k, label: 'עכשיו', col: COL.i }, { x: bestRatio, label: '1/√3' }], H: 130 });
    out.innerHTML = results();
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  refresh();
  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'model') { st.model = b.dataset.v; root.querySelectorAll('[data-act="model"]').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.v === st.model))); }
    else if (b.dataset.act === 'N') st.N = Number(b.dataset.v); else return;
    save(); refresh();
  });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['D', 'k', 'pa', 'f', 'I', 'n'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
