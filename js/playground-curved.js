// playground-curved.js: the playground's curved-beam mode. A crane hook (C shape) loaded through its centre
// of curvature, the critical section with the hyperbolic stress across it, and curved against straight-beam
// stresses. Math: js/curved.js (tests/curved-cases.mjs).
import { hook, bendAt, SRC_CB } from './curved.js';
import { ltr, num, si, text, arrow, slider, chips, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-curved-v1';
const defaults = () => ({ shape: 'rect', ri: 50, h: 40, b: 20, D: 40, F: 10, Sy: 350 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!['rect', 'circ'].includes(st.shape)) st.shape = 'rect';
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const H = () => hook(st.shape, st.shape === 'rect' ? { ri: st.ri, h: st.h, b: st.b } : { ri: st.ri, D: st.D }, st.F * 1000);

function drawing(h) {
  const W = 360, Hh = 220, cx = 120, cy = 110, k = 80 / h.ro, ri = h.ri * k, ro = h.ro * k;
  // C shape open on the right (from 40° round the left to 320°); the critical section A-A is on the left (180°)
  const pts = [];
  for (let i = 0; i <= 40; i++) { const a = ((40 + (280 * i) / 40) * Math.PI) / 180; pts.push(`${(cx + ro * Math.cos(a)).toFixed(1)},${(cy - ro * Math.sin(a)).toFixed(1)}`); }
  for (let i = 40; i >= 0; i--) { const a = ((40 + (280 * i) / 40) * Math.PI) / 180; pts.push(`${(cx + ri * Math.cos(a)).toFixed(1)},${(cy - ri * Math.sin(a)).toFixed(1)}`); }
  let s = `<svg viewBox="0 0 ${W} ${Hh}" class="pg-svg" role="img" aria-label="וו מנוף וחתך קריטי">`;
  s += `<polygon points="${pts.join(' ')}" fill="var(--surface-2)" stroke="var(--text)" stroke-width="1.5"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="3" fill="var(--text)"/>` + arrow(cx, cy, cx, cy + 60, COL.i, 3, 8) + text(cx + 8, cy + 50, `F = ${num(st.F, 1)} kN`, COL.i, 'start');
  // section A-A on the left: stress bars from the hyperbolic distribution
  const sx0 = cx - ro, sx1 = cx - ri, mx = Math.max(Math.abs(h.si), Math.abs(h.so));
  s += `<line x1="${sx0}" y1="${cy}" x2="${sx1}" y2="${cy}" stroke="${COL.s}" stroke-dasharray="3 2"/>` + text((sx0 + sx1) / 2, cy + 14, 'A-A', COL.s);
  let p = `${sx1},${cy - 40}`; for (let i = 0; i <= 20; i++) { const r = h.ri + ((h.ro - h.ri) * i) / 20, sg = h.direct + bendAt(h, h.M, r), x = cx - r * k; p += ` ${x.toFixed(1)},${(cy - 40 - (sg / mx) * 34).toFixed(1)}`; } p += ` ${sx0},${cy - 40}`;
  s += `<line x1="${sx0}" y1="${cy - 40}" x2="${sx1}" y2="${cy - 40}" stroke="var(--muted)"/><polyline points="${p}" fill="${COL.s}" fill-opacity="0.2" stroke="${COL.s}" stroke-width="1.5"/>`;
  s += text(sx1 + 4, cy - 82, `σi ${num(h.si, 0)}`, COL.s, 'start') + text(sx0 - 2, cy - 40 + 14, `σo ${num(h.so, 0)}`, COL.v, 'end');
  s += text(270, 40, `rn = ${num(h.rn, 2)} mm`, '', 'middle') + text(270, 60, `rc = ${num(h.rc, 2)} mm`, 'var(--muted)', 'middle') + text(270, 80, `e = ${num(h.e, 2)} mm`, COL.q, 'middle');
  return s + '</svg>';
}

export function renderCurved(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>⊂ קורות מעוקלות (וו מנוף)</h2><p class="small muted">בקורה מעוקלת הסיבים הפנימיים קצרים מהחיצוניים, ולכן אותו סיבוב גורם להם לעיבור גדול יותר. הציר הנייטרלי זז לכיוון מרכז העקמומיות, והמאמץ בצד הפנימי גבוה ממה שנוסחת הקורה הישרה (${ltr('Mc/I')}) נותנת.</p></div>
    <div class="card pg-stage"><div id="cvDraw" style="margin-top:22px"></div><div id="cvPlot"></div></div>
    <div class="card" id="cvEd"></div>
    <div class="card" id="cvRes"></div>`;
  const dv = root.querySelector('#cvDraw'), pv = root.querySelector('#cvPlot'), ed = root.querySelector('#cvEd'), out = root.querySelector('#cvRes');
  const editor = () => `${chips([['rect', 'חתך מלבני'], ['circ', 'חתך עגול']], st.shape, 'shape')}${slider('ri', 'רדיוס פנימי ri', ltr(`${num(st.ri, 0)} mm`), [10, 200], 1, st.ri)}
    ${st.shape === 'rect' ? slider('h', 'עומק החתך h', ltr(`${num(st.h, 0)} mm`), [10, 120], 1, st.h) + slider('b', 'רוחב החתך b', ltr(`${num(st.b, 0)} mm`), [5, 80], 1, st.b) : slider('D', 'קוטר החתך', ltr(`${num(st.D, 0)} mm`), [10, 120], 1, st.D)}
    ${slider('F', 'עומס F', ltr(`${num(st.F, 1)} kN`), [0.5, 100], 0.5, st.F)}${slider('Sy', 'חוזק כניעה Sy', ltr(`${num(st.Sy, 0)} MPa`), [150, 1000], 10, st.Sy)}`;
  const results = (h) => `<div class="pg-status ${h.si > st.Sy ? 'bad' : 'good'}">מאמץ מקסימלי בצד הפנימי ${ltr(`σi = ${num(h.si, 1)} MPa`)}: מקדם ביטחון ${ltr(`n = ${num(st.Sy / h.si, 2)}`)}. נוסחת קורה ישרה הייתה נותנת ${ltr(`${num(h.straightI, 1)} MPa`)}, ${ltr(`${num((h.si / h.straightI - 1) * 100, 0)}%`)} פחות.</div>
    <div class="pg-max"><div><span>מומנט בחתך</span><b>${ltr(`M = F·rc = ${num(h.M / 1000, 1)} N·m`)}</b></div><div><span>הזזת הציר הנייטרלי</span><b>${ltr(`e = rc − rn = ${num(h.e, 2)} mm`)}</b></div>
      <div><span>מתיחה ישירה</span><b>${ltr(`F/A = ${num(h.direct, 1)} MPa`)}</b></div><div><span>צד חיצוני</span><b>${ltr(`σo = ${num(h.so, 1)} MPa`)}</b></div></div>
    <p class="small">${ltr('σ = M·y/(A·e·(rn − y))')}: ההתפלגות היפרבולית ולא לינארית. ככל שהעקמומיות חדה יותר (${ltr('ri')} קטן ביחס לעומק), ההבדל מהקורה הישרה גדל. לכן ווים אמיתיים עבים בצד הפנימי ודקים בחיצוני (חתך טרפז או "טיפה").</p>
    <p class="small"><b>מה כדאי לנסות:</b> הקטן את ${ltr('ri')} וראה את הפער מהקורה הישרה גדל. הגדל אותו מאוד: הקורה כמעט ישרה והנוסחאות מתלכדות.</p>
    <p class="small muted">חתך קריטי במישור האופקי דרך מרכז העקמומיות, עומס שעובר דרך המרכז, חומר אלסטי. המקור: ${SRC_CB}.</p>`;
  const refresh = (full = true) => {
    const h = H(); dv.innerHTML = drawing(h);
    const xs = [], cur = [], str = []; for (let i = 0; i <= 40; i++) { const r = h.ri + ((h.ro - h.ri) * i) / 40; xs.push(r); cur.push(h.direct + bendAt(h, h.M, r)); str.push(h.direct + (h.M * (h.rc - r) * 1) / h.I); }
    pv.innerHTML = plot({ xs, series: [{ ys: cur, col: COL.s, label: 'מעוקלת' }, { ys: str, col: COL.v, label: 'ישרה', dash: '4 3', w: 1.4 }], units: { x: 'r [mm]', l: 'σ [MPa]' }, H: 130 });
    out.innerHTML = results(h);
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  refresh();
  root.addEventListener('click', (ev) => { const b = ev.target.closest('[data-act="shape"]'); if (!b) return; st.shape = b.dataset.v; save(); refresh(); });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['ri', 'h', 'b', 'D', 'F', 'Sy'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
