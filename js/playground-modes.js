// playground-modes.js: the playground's beam-modes mode. A beam vibrating in one of its first four bending
// modes (animated, nodes marked), the natural frequencies for the chosen supports, section and length, and the
// mode nearest to a machine's running frequency. Math: js/modes.js (tests/modes-cases.mjs).
import { betaL, shape, omega, SRC_MO } from './modes.js';
import { ltr, num, text, slider, chips, COL } from './elec-ui.js';

const KEY = 'mh-pg-modes-v1';
const BC = { cant: 'זיזית', ss: 'פשוטה', ff: 'קבועה משני הצדדים' };
const MAT = { steel: { E: 207e9, rho: 7850, name: 'פלדה' }, al: { E: 71.7e9, rho: 2700, name: 'אלומיניום' } };
const defaults = () => ({ bc: 'cant', mode: 1, mat: 'steel', L: 500, b: 30, h: 5, fx: 50 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!BC[st.bc]) st.bc = 'cant'; if (!MAT[st.mat]) st.mat = 'steel'; if (![1, 2, 3, 4].includes(st.mode)) st.mode = 1;
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const freqs = () => { const m = MAT[st.mat], b = st.b / 1000, h = st.h / 1000, p = { E: m.E, rho: m.rho, A: b * h, I: (b * h ** 3) / 12, L: st.L / 1000 }; return [1, 2, 3, 4].map((n) => { const bl = betaL(st.bc, n); return { n, bl, f: omega(bl, p) / (2 * Math.PI) }; }); };

function drawing(bl, ph) {
  const W = 360, H = 150, x0 = 30, x1 = 330, yc = 75, amp = 42, phi = shape(st.bc, bl), N = 120;
  const us = Array.from({ length: N + 1 }, (_, i) => i / N), vals = us.map(phi), mx = Math.max(...vals.map(Math.abs)) || 1;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="צורת אופן רטט של קורה">`;
  s += `<line x1="${x0}" y1="${yc}" x2="${x1}" y2="${yc}" stroke="var(--muted)" stroke-dasharray="4 4"/>`;
  for (const sg of [1, -1]) s += `<polyline points="${us.map((u, i) => `${(x0 + (x1 - x0) * u).toFixed(1)},${(yc - (sg * amp * vals[i]) / mx).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--muted)" stroke-width="1" opacity="0.4"/>`;
  s += `<polyline points="${us.map((u, i) => `${(x0 + (x1 - x0) * u).toFixed(1)},${(yc - (amp * vals[i] * Math.sin(ph)) / mx).toFixed(1)}`).join(' ')}" fill="none" stroke="${COL.v}" stroke-width="5" stroke-linecap="round"/>`;
  for (let i = 2; i < N - 1; i++) if (Math.sign(vals[i]) !== Math.sign(vals[i + 1]) && Math.abs(vals[i]) / mx < 0.2) { const u = (us[i] + us[i + 1]) / 2; s += `<circle cx="${(x0 + (x1 - x0) * u).toFixed(1)}" cy="${yc}" r="5" fill="${COL.s}"/>`; }
  const clamp = (x, dir) => `<rect x="${dir < 0 ? x - 12 : x}" y="${yc - 28}" width="12" height="56" fill="var(--muted)" opacity="0.6"/>`, pin = (x) => `<polygon points="${x},${yc + 3} ${x - 9},${yc + 17} ${x + 9},${yc + 17}" fill="none" stroke="var(--muted)" stroke-width="2"/>`;
  s += st.bc === 'ss' ? pin(x0) + pin(x1) : clamp(x0, -1) + (st.bc === 'ff' ? clamp(x1, 1) : '');
  s += text(x0, H - 6, 'נקודה אדומה = צומת (לא זזה)', 'var(--muted)', 'start');
  return s + '</svg>';
}

export function renderModes(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>〰 אופני רטט של קורה</h2><p class="small muted">לקורה אין תדירות טבעית אחת אלא סדרה שלמה, ולכל אחת צורה משלה: באופן הראשון כל הקורה זזה לאותו צד, בשני יש נקודה אחת שלא זזה (צומת), וכן הלאה. אם מכונה מרעידה את הקורה בתדירות קרובה לאחת מהן, הקורה נכנסת לתהודה.</p></div>
    <div class="card pg-stage"><div style="margin-top:22px">${chips(Object.entries(BC), st.bc, 'bc')}${chips([[1, 'אופן 1'], [2, 'אופן 2'], [3, 'אופן 3'], [4, 'אופן 4']], st.mode, 'mode')}</div><div id="moDraw"></div></div>
    <div class="card" id="moEd"></div>
    <div class="card" id="moRes"></div>`;
  const dv = root.querySelector('#moDraw'), ed = root.querySelector('#moEd'), out = root.querySelector('#moRes');
  const editor = () => `${chips(Object.entries(MAT).map(([k, v]) => [k, v.name]), st.mat, 'mat')}${slider('L', 'אורך L', ltr(`${num(st.L, 0)} mm`), [50, 3000], 10, st.L)}${slider('b', 'רוחב b', ltr(`${num(st.b, 0)} mm`), [5, 200], 1, st.b)}${slider('h', 'עובי h (בכיוון הרטט)', ltr(`${num(st.h, 1)} mm`), [1, 100], 0.5, st.h)}${slider('fx', 'תדירות של מכונה ליד', ltr(`${num(st.fx, 0)} Hz (${num(st.fx * 60, 0)} rpm)`), [1, 500], 1, st.fx)}`;
  const results = (F) => {
    const near = F.reduce((a, x) => (Math.abs(Math.log(x.f / st.fx)) < Math.abs(Math.log(a.f / st.fx)) ? x : a), F[0]), r = st.fx / near.f, close = r > 0.8 && r < 1.25;
    return `<div class="pg-status ${close ? 'bad' : 'good'}">${close ? `סכנת תהודה: המכונה (${ltr(`${num(st.fx, 0)} Hz`)}) קרובה לאופן ${near.n} (${ltr(`${num(near.f, 1)} Hz`)}).` : `האופן הקרוב ביותר למכונה הוא ${near.n} (${ltr(`${num(near.f, 1)} Hz`)}), יחס ${ltr(num(r, 2))}.`}</div>
    <table class="pg-table"><thead><tr><th>אופן</th><th>βL</th><th>f [Hz]</th><th>יחס ל-f1</th></tr></thead><tbody>${F.map((x) => `<tr${x.n === st.mode ? ' style="font-weight:700"' : ''}><td>${x.n}</td><td>${ltr(num(x.bl, 4))}</td><td>${ltr(num(x.f, 1))}</td><td>${ltr(num(x.f / F[0].f, 2))}</td></tr>`).join('')}</tbody></table>
    <p class="small">${ltr('ω = (βL)²·√(EI/(ρAL⁴))')}: התדירות יורדת בריבוע האורך ועולה ליניארית עם העובי (בכיוון הרטט). שים לב שהאופנים לא באים בכפולות פשוטות כמו במיתר: בקורה זיזית השני פי 6.27 מהראשון. זה גם מה ש-FEA מחשב ב"ניתוח מודלי".</p>
    <p class="small"><b>מה כדאי לנסות:</b> קבע את תדירות המכונה וגרור את האורך עד שהקורה בתהודה. החלף לקורה קבועה משני הצדדים: הכל קופץ למעלה. סובב את הפס (החלף רוחב ועובי): בכיוון הדק הקורה רכה בהרבה.</p>
    <p class="small muted">קורה אחידה, דקה (Euler–Bernoulli), בלי ריסון ובלי מסות נוספות. התמיכות אידיאליות: בפועל ריתוך או ברגים אף פעם לא קבועים לגמרי, והתדירות יוצאת נמוכה יותר. המקור: ${SRC_MO}.</p>`;
  };
  let F = freqs(), t0 = performance.now();
  const tick = (now) => { if (!root.isConnected) return; const k = F[st.mode - 1]; dv.innerHTML = drawing(k.bl, ((now - t0) / 1000) * 2 * Math.PI * (0.6 + 0.35 * st.mode)); requestAnimationFrame(tick); };
  const refresh = (full = true) => {
    F = freqs(); out.innerHTML = results(F);
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  refresh(); requestAnimationFrame(tick);
  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act]'); if (!b || !['bc', 'mode', 'mat'].includes(b.dataset.act)) return;
    st[b.dataset.act] = b.dataset.act === 'mode' ? Number(b.dataset.v) : b.dataset.v;
    root.querySelectorAll(`[data-act="${b.dataset.act}"]`).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.v === String(st[b.dataset.act]))));
    save(); refresh(b.dataset.act === 'mat');
  });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['L', 'b', 'h', 'fx'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
