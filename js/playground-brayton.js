// playground-brayton.js: the playground's gas-turbine (Brayton) mode. A compressor–combustor–turbine sketch,
// the T–s diagram of the cycle (ideal processes dashed), and efficiency and net work against the pressure
// ratio with the best ratio marked. Math: js/brayton.js (tests/brayton-cases.mjs).
import { brayton, rpBest, SRC_BR2 } from './brayton.js';
import { AIR_GAS } from './formulas.js';
import { ltr, num, text, slider, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-brayton-v1';
const LIM = { T1: [250, 320], T3: [900, 1800], rp: [2, 40], ec: [0.6, 1], et: [0.6, 1] };
const defaults = () => ({ T1: 300, T3: 1300, rp: 8, ec: 0.85, et: 0.88 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (Number.isFinite(s[k])) st[k] = s[k]; } catch (e) { /* ignore */ }
  for (const [k, [a, b]] of Object.entries(LIM)) st[k] = Math.min(b, Math.max(a, st[k]));
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const C = (o = {}) => brayton({ ...st, ...o });

function engine() {
  const W = 360, H = 90;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="מנוע טורבינת גז">`;
  s += `<polygon points="30,20 110,35 110,55 30,70" fill="${COL.v}" fill-opacity="0.3" stroke="${COL.v}"/>` + text(70, 84, 'מדחס', COL.v);
  s += `<rect x="130" y="30" width="80" height="30" rx="8" fill="${COL.s}" fill-opacity="0.3" stroke="${COL.s}"/>` + text(170, 84, 'תא שריפה', COL.s);
  s += `<polygon points="230,35 310,20 310,70 230,55" fill="${COL.i}" fill-opacity="0.3" stroke="${COL.i}"/>` + text(270, 84, 'טורבינה', COL.i);
  s += `<line x1="30" y1="45" x2="330" y2="45" stroke="var(--muted)" stroke-dasharray="6 3"/>`;
  for (const [x, n] of [[22, 1], [120, 2], [220, 3], [320, 4]]) s += `<circle cx="${x}" cy="14" r="8" fill="var(--surface)" stroke="var(--text)"/>` + text(x, 18, String(n), '', 'middle');
  return s + '</svg>';
}
function tsSvg(c) {
  const W = 360, H = 220, pl = 40, pr = 12, pt = 24, pb = 26, cp = AIR_GAS.cp / 1000;
  const smin = Math.min(0, c.s[2]) - 0.05, smax = Math.max(c.s[3], c.s[4]) + 0.08, Tmin = 250, Tmax = st.T3 + 80;
  const X = (s) => pl + ((s - smin) / (smax - smin)) * (W - pl - pr), Y = (T) => H - pb - ((T - Tmin) / (Tmax - Tmin)) * (H - pt - pb);
  const isobar = (Ta, Tb, sa) => { let p = ''; for (let i = 0; i <= 30; i++) { const T = Ta + ((Tb - Ta) * i) / 30; p += `${X(sa + cp * Math.log(T / Ta)).toFixed(1)},${Y(T).toFixed(1)} `; } return p; };
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="דיאגרמת T-s של המחזור">`;
  s += `<line x1="${pl}" y1="${H - pb}" x2="${W - pr}" y2="${H - pb}" stroke="var(--muted)"/><line x1="${pl}" y1="${pt}" x2="${pl}" y2="${H - pb}" stroke="var(--muted)"/>`;
  // ideal compression/expansion dashed
  s += `<line x1="${X(0)}" y1="${Y(st.T1)}" x2="${X(0)}" y2="${Y(c.T2s)}" stroke="var(--muted)" stroke-dasharray="3 3"/><line x1="${X(c.s[3])}" y1="${Y(st.T3)}" x2="${X(c.s[3])}" y2="${Y(c.T4s)}" stroke="var(--muted)" stroke-dasharray="3 3"/>`;
  s += `<line x1="${X(0)}" y1="${Y(st.T1)}" x2="${X(c.s[2])}" y2="${Y(c.T2)}" stroke="${COL.v}" stroke-width="2.5"/>`;
  s += `<polyline points="${isobar(c.T2, st.T3, c.s[2])}" fill="none" stroke="${COL.s}" stroke-width="2.5"/>`;
  s += `<line x1="${X(c.s[3])}" y1="${Y(st.T3)}" x2="${X(c.s[4])}" y2="${Y(c.T4)}" stroke="${COL.i}" stroke-width="2.5"/>`;
  s += `<polyline points="${isobar(st.T1, c.T4, 0)}" fill="none" stroke="var(--muted)" stroke-width="2"/>`;
  for (const [n, sv, T] of [[1, 0, st.T1], [2, c.s[2], c.T2], [3, c.s[3], st.T3], [4, c.s[4], c.T4]]) s += `<circle cx="${X(sv)}" cy="${Y(T)}" r="4" fill="var(--text)"/>` + (n >= 3 ? text(X(sv) - 6, Y(T) - 6, `${n}: ${num(T, 0)} K`, '', 'end') : text(X(sv) + 6, Y(T) + 4, `${n}: ${num(T, 0)} K`, '', 'start'));
  s += text(W - pr, H - 4, 's [kJ/kg·K]', '', 'end') + text(pl + 70, pt - 8, 'T [K]', '', 'start');
  return s + '</svg>';
}

export function renderBrayton(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>✈ טורבינת גז (Brayton)</h2><p class="small muted">אוויר נדחס (1→2), מחומם בשריפה בלחץ קבוע (2→3), ומתפשט בטורבינה (3→4). הטורבינה מפיקה יותר עבודה ממה שהמדחס צורך, וההפרש הוא העבודה נטו: מדחף, גנרטור, או סילון במנוע מטוס.</p></div>
    <div class="card pg-stage"><div id="brEng" style="margin-top:22px"></div><div id="brTs"></div><div id="brPl"></div></div>
    <div class="card" id="brEd"></div>
    <div class="card" id="brRes"></div>`;
  const ev = root.querySelector('#brEng'), tv = root.querySelector('#brTs'), pv = root.querySelector('#brPl'), ed = root.querySelector('#brEd'), out = root.querySelector('#brRes');
  const editor = () => `${slider('rp', 'יחס לחצים rp', ltr(num(st.rp, 1)), LIM.rp, 0.5, st.rp)}${slider('T3', 'טמפרטורה בכניסה לטורבינה T3', ltr(`${num(st.T3, 0)} K`), LIM.T3, 10, st.T3)}${slider('T1', 'טמפרטורת אוויר T1', ltr(`${num(st.T1, 0)} K`), LIM.T1, 1, st.T1)}
    ${slider('ec', 'נצילות המדחס ηc', ltr(`${num(st.ec * 100, 0)}%`), LIM.ec, 0.01, st.ec)}${slider('et', 'נצילות הטורבינה ηt', ltr(`${num(st.et * 100, 0)}%`), LIM.et, 0.01, st.et)}`;
  const results = (c) => {
    const b = rpBest(st.T1, st.T3);
    return `<div class="pg-status ${c.feasible ? 'good' : 'bad'}">${c.feasible ? `נצילות המחזור ${ltr(`${num(c.eta * 100, 1)}%`)} (אידיאלי באותו rp: ${ltr(`${num(c.etaIdeal * 100, 1)}%`)}).` : 'המדחס צורך יותר ממה שהטורבינה מפיקה: אין עבודה נטו. המנוע לא יעבוד.'}</div>
      <div class="pg-max"><div><span>עבודת מדחס</span><b>${ltr(`wc = ${num(c.wc, 0)} kJ/kg`)}</b></div><div><span>עבודת טורבינה</span><b>${ltr(`wt = ${num(c.wt, 0)} kJ/kg`)}</b></div>
        <div><span>עבודה נטו</span><b>${ltr(`wnet = ${num(c.wnet, 0)} kJ/kg`)}</b></div><div><span>יחס עבודה חוזרת</span><b>${ltr(`bwr = wc/wt = ${num(c.bwr * 100, 0)}%`)}</b></div>
        <div><span>rp לעבודה מקסימלית (אידיאלי)</span><b>${ltr(`(T3/T1)^(k/2(k−1)) = ${num(b, 1)}`)}</b></div><div><span>טמפרטורת פליטה</span><b>${ltr(`T4 = ${num(c.T4, 0)} K`)}</b></div></div>
      <p class="small">הנצילות האידיאלית תלויה רק ביחס הלחצים: ${ltr('η = 1 − 1/rp^((k−1)/k)')}. אבל העבודה נטו מגיעה לשיא ב-rp מסוים ואז יורדת. ככל שהטורבינה עמידה לחום (T3 גבוה), שניהם עולים, ולכן פיתוח חומרים וקירור להבים הוא מרכזי במנועי סילון.</p>
      <p class="small"><b>מה כדאי לנסות:</b> הורד את נצילות המדחס ל-70%: רואים בדיאגרמה ש-2 זז ימינה ולמעלה (אנטרופיה נוצרת), והעבודה נטו יורדת מהר. בטורבינת גז כ-40 עד 80 אחוז מעבודת הטורבינה הולכים למדחס, ולכן הנצילות של רכיבים חשובה כל כך. העלה מאוד את rp עם רכיבים בינוניים: המנוע מפסיק לייצר עבודה.</p>
      <p class="small muted">מודל אוויר קר: ${ltr(`cp = ${AIR_GAS.cp} J/kg·K, k = ${AIR_GAS.k}`)} קבועים (כמו בשאר האפליקציה), בלי הפסדי לחץ ובלי שינוי בהרכב הגזים. המקור: ${SRC_BR2}.</p>`;
  };
  const refresh = (full = true) => {
    const c = C(); ev.innerHTML = engine(); tv.innerHTML = tsSvg(c);
    const xs = [], eta = [], w = []; for (let i = 0; i <= 60; i++) { const rp = 1.5 + (38.5 * i) / 60, q = C({ rp }); xs.push(rp); eta.push(Math.max(0, q.eta * 100)); w.push(Math.max(0, q.wnet)); }
    pv.innerHTML = plot({ xs, series: [{ ys: eta, col: COL.p, label: 'η [%]' }, { ys: w, col: COL.i, label: 'wnet [kJ/kg]', axis: 'r' }], units: { x: 'rp', l: '%', r: 'kJ/kg' }, marks: [{ x: st.rp, label: 'עכשיו', col: COL.v }], H: 130 });
    out.innerHTML = results(c);
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  refresh();
  root.addEventListener('input', (e) => {
    const f = e.target.dataset.f; if (!f || !(f in LIM)) return;
    const v = parseFloat(e.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
