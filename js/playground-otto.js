// playground-otto.js: the playground's piston-engine mode. Otto (spark ignition) or Diesel (compression
// ignition): a moving piston, the P–v diagram of the cycle, the state temperatures and pressures, efficiency
// and mean effective pressure, and efficiency against compression ratio for both. Math: js/otto.js (tests/otto-cases.mjs).
import { cycle, etaOtto, etaDiesel, K, SRC_OT } from './otto.js';
import { ltr, num, text, slider, chips, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-otto-v1';
const defaults = () => ({ type: 'otto', r: 9, qin: 800, rc: 2, T1: 300 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!['otto', 'diesel'].includes(st.type)) st.type = 'otto';
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const C = () => cycle({ type: st.type, r: st.r, qin: st.qin, rc: st.rc, T1: st.T1 });

function pv(c) {
  const W = 360, H = 220, pl = 46, pr = 12, pt = 24, pb = 26, Pmax = Math.max(c.P3, c.P2) * 1.08;
  const X = (v) => pl + (v / (c.v1 * 1.04)) * (W - pl - pr), Y = (P) => H - pb - (P / Pmax) * (H - pt - pb);
  const poly = (va, Pa, vb) => { let p = ''; for (let i = 0; i <= 40; i++) { const v = va + ((vb - va) * i) / 40; p += `${X(v).toFixed(1)},${Y(Pa * (va / v) ** K).toFixed(1)} `; } return p; };
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="דיאגרמת P-v">`;
  s += `<line x1="${pl}" y1="${H - pb}" x2="${W - pr}" y2="${H - pb}" stroke="var(--muted)"/><line x1="${pl}" y1="${pt}" x2="${pl}" y2="${H - pb}" stroke="var(--muted)"/>`;
  s += `<polygon points="${poly(c.v1, c.P1, c.v2)}${poly(c.v3, c.P3, c.v4)}" fill="${COL.s}" opacity="0.12"/>`;
  s += `<polyline points="${poly(c.v1, c.P1, c.v2)}" fill="none" stroke="${COL.v}" stroke-width="2.5"/>`;
  s += `<line x1="${X(c.v2)}" y1="${Y(c.P2)}" x2="${X(c.v3)}" y2="${Y(c.P3)}" stroke="${COL.s}" stroke-width="2.5"/>`;
  s += `<polyline points="${poly(c.v3, c.P3, c.v4)}" fill="none" stroke="${COL.i}" stroke-width="2.5"/>`;
  s += `<line x1="${X(c.v4)}" y1="${Y(c.P4)}" x2="${X(c.v1)}" y2="${Y(c.P1)}" stroke="var(--muted)" stroke-width="2"/>`;
  for (const [n, v, P] of [[1, c.v1, c.P1], [2, c.v2, c.P2], [3, c.v3, c.P3], [4, c.v4, c.P4]]) s += `<circle cx="${X(v)}" cy="${Y(P)}" r="4" fill="var(--text)"/>` + text(X(v) + (n === 1 || n === 4 ? -6 : 6), Y(P) + (n === 1 ? 16 : -6), String(n), '', n === 1 || n === 4 ? 'end' : 'start');
  s += text((pl + W) / 2, H - 4, 'v [m³/kg]', '', 'middle') + text(pl + 70, pt - 8, 'P [kPa]', '', 'start') + text(pl - 4, Y(c.P3) + 4, num(c.P3, 0), 'var(--muted)', 'end');
  s += text(W - pr, pt + 30, 'העבודה = השטח הצבוע', 'var(--muted)', 'end');
  return s + '</svg>';
}

export function renderOtto(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>🚗 מנוע בוכנה: Otto ו-Diesel</h2><p class="small muted">הבוכנה דוחסת אוויר (1→2), מוסיפים חום מהשריפה (2→3), הגזים דוחפים את הבוכנה (3→4) ונפלטים (4→1). במנוע בנזין (Otto) השריפה מהירה, כמעט בנפח קבוע. בדיזל מרססים דלק לאוויר הדחוס החם, והשריפה בלחץ כמעט קבוע.</p></div>
    <div class="card pg-stage"><div style="margin-top:22px">${chips([['otto', 'Otto (בנזין)'], ['diesel', 'Diesel']], st.type, 'type')}</div><div id="otPv"></div><div id="otEta"></div></div>
    <div class="card" id="otEd"></div>
    <div class="card" id="otRes"></div>`;
  const pvv = root.querySelector('#otPv'), ev = root.querySelector('#otEta'), ed = root.querySelector('#otEd'), out = root.querySelector('#otRes');
  const editor = () => `${slider('r', 'יחס דחיסה r', ltr(num(st.r, 1)), [4, 24], 0.5, st.r)}${st.type === 'otto' ? slider('qin', 'חום שנוסף בשריפה qin', ltr(`${num(st.qin, 0)} kJ/kg`), [200, 2000], 10, st.qin) : slider('rc', 'יחס ניתוק rc', ltr(num(st.rc, 2)), [1.1, 4], 0.05, st.rc)}${slider('T1', 'טמפרטורת כניסה T1', ltr(`${num(st.T1, 0)} K`), [260, 340], 1, st.T1)}`;
  const results = (c) => `<div class="pg-status good">נצילות ${ltr(`η = ${num(c.eta * 100, 1)}%`)}, עבודה ${ltr(`${num(c.w, 0)} kJ/kg`)}, לחץ אפקטיבי ממוצע ${ltr(`MEP = ${num(c.mep, 0)} kPa`)}.</div>
    <table class="pg-table"><thead><tr><th>מצב</th><th>T [K]</th><th>P [kPa]</th></tr></thead><tbody>${[[1, c.T1, c.P1], [2, c.T2, c.P2], [3, c.T3, c.P3], [4, c.T4, c.P4]].map(([n, T, P]) => `<tr><td>${n}</td><td>${ltr(num(T, 0))}</td><td>${ltr(num(P, 0))}</td></tr>`).join('')}</tbody></table>
    <p class="small">${st.type === 'otto' ? `ב-Otto הנצילות תלויה רק ביחס הדחיסה: ${ltr('η = 1 − 1/r^(k−1)')}. למה לא דוחסים יותר? כי בבנזין, דחיסה גבוהה מחממת את התערובת עד שהיא מתלקחת לבד לפני הניצוץ (נקישה, knock). לכן מנועי בנזין עובדים ב-${ltr('r')} של בערך 8 עד 12.` : `ב-Diesel דוחסים רק אוויר, ולכן אין נקישה, ואפשר יחס דחיסה גבוה (בערך 14 עד 22). באותו ${ltr('r')} הדיזל פחות יעיל מ-Otto, אבל בגלל ה-${ltr('r')} הגבוה הוא יוצא יעיל יותר בפועל. ${ltr('rc')} הוא כמה הנפח גדל בזמן השריפה: יותר דלק, יותר עבודה, פחות נצילות.`}</p>
    <p class="small"><b>מה כדאי לנסות:</b> העלה את ${ltr('r')} וראה את הנצילות עולה אבל בקצב יורד. ב-Otto, שנה את החום שנוסף: הנצילות לא משתנה, רק העבודה והלחצים. השווה בגרף את שני המחזורים באותו יחס דחיסה.</p>
    <p class="small muted">מחזור אוויר אידיאלי עם תכונות קבועות (${ltr('k = cp/cv ≈ 1.4')}, כמו בשאר האפליקציה): בלי חיכוך, בלי איבודי חום ובלי זמן שריפה. במנוע אמיתי הנצילות נמוכה בהרבה. המקור: ${SRC_OT}.</p>`;
  const refresh = (full = true) => {
    const c = C(); pvv.innerHTML = pv(c);
    const xs = [], eo = [], edl = []; for (let i = 0; i <= 50; i++) { const r = 4 + (20 * i) / 50; xs.push(r); eo.push(etaOtto(r) * 100); edl.push(etaDiesel(r, st.type === 'diesel' ? st.rc : 2) * 100); }
    ev.innerHTML = plot({ xs, series: [{ ys: eo, col: COL.v, label: 'Otto' }, { ys: edl, col: COL.i, label: `Diesel (rc ${num(st.type === 'diesel' ? st.rc : 2, 1)})` }], units: { x: 'יחס דחיסה r', l: 'η [%]' }, marks: [{ x: st.r, label: 'עכשיו', col: COL.s }], H: 120, zero: false });
    out.innerHTML = results(c);
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  refresh();
  root.addEventListener('click', (ev2) => { const b = ev2.target.closest('[data-act="type"]'); if (!b) return; st.type = b.dataset.v; if (st.type === 'diesel' && st.r < 12) st.r = 18; if (st.type === 'otto' && st.r > 14) st.r = 9; root.querySelectorAll('[data-act="type"]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.v === st.type))); save(); refresh(); });
  root.addEventListener('input', (ev2) => {
    const f = ev2.target.dataset.f; if (!['r', 'qin', 'rc', 'T1'].includes(f)) return;
    const v = parseFloat(ev2.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
