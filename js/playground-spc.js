// playground-spc.js: the playground's SPC and capability mode. Simulated measurements of a 10 ± 0.05 mm
// dimension in subgroups: the X̄ and R control charts with their limits and signals, the histogram against
// the tolerance, and Cp / Cpk / ppm. Math: js/spc.js (tests/spc-cases.mjs).
import { simulate, xbarR, capability, SRC_SPC } from './spc.js';
import { ltr, num, text, slider, chips, COL } from './elec-ui.js';

const KEY = 'mh-pg-spc-v1';
const NOM = 10, TOL = 0.05, USL = NOM + TOL, LSL = NOM - TOL;
const defaults = () => ({ off: 0.01, sig: 0.01, n: 5, event: 'none', seed: 1 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (![2, 3, 4, 5].includes(st.n)) st.n = 5; if (!['none', 'shift', 'drift'].includes(st.event)) st.event = 'none';
  st.off = Math.min(0.04, Math.max(-0.04, st.off)); st.sig = Math.min(0.03, Math.max(0.002, st.sig));
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };

function chart(vals, cl, ucl, lcl, flags, label, H = 130) {
  const W = 360, pl = 74, pr = 10, pt = 16, pb = 16, lo = Math.min(lcl, ...vals), hi = Math.max(ucl, ...vals), pad = (hi - lo) * 0.12 || 0.001;
  const X = (i) => pl + (i / (vals.length - 1)) * (W - pl - pr), Y = (v) => H - pb - ((v - (lo - pad)) / (hi - lo + 2 * pad)) * (H - pt - pb);
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="${label}">`;
  for (const [v, col, name, dash] of [[ucl, COL.s, 'UCL', '5 3'], [cl, 'var(--muted)', 'CL', ''], [lcl, COL.s, 'LCL', '5 3']]) s += `<line x1="${pl}" y1="${Y(v).toFixed(1)}" x2="${W - pr}" y2="${Y(v).toFixed(1)}" stroke="${col}" ${dash ? `stroke-dasharray="${dash}"` : ''}/>` + text(pl - 3, Y(v) + 3, `${name} ${num(v, 4)}`, col, 'end');
  s += `<polyline points="${vals.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}" fill="none" stroke="${COL.v}" stroke-width="1.5"/>`;
  vals.forEach((v, i) => { s += `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="${flags[i] ? 4.5 : 3}" fill="${flags[i] ? COL.s : COL.v}"/>`; });
  s += text(pl + 4, 11, label, '', 'start');
  return s + '</svg>';
}
function histo(all, sigma, mean) {
  const W = 360, H = 130, pl = 10, pr = 10, pb = 22, pt = 14, a = NOM - TOL * 1.6, b = NOM + TOL * 1.6, nb = 32, bins = new Array(nb).fill(0);
  for (const v of all) { const j = Math.floor(((v - a) / (b - a)) * nb); if (j >= 0 && j < nb) bins[j]++; }
  const mx = Math.max(...bins, 1), X = (v) => pl + ((v - a) / (b - a)) * (W - pl - pr), bw = (W - pl - pr) / nb;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="היסטוגרמה מול הטולרנס">`;
  bins.forEach((c, j) => { const v = a + ((j + 0.5) / nb) * (b - a), h = (c / mx) * (H - pt - pb); if (c) s += `<rect x="${(pl + j * bw + 0.5).toFixed(1)}" y="${(H - pb - h).toFixed(1)}" width="${(bw - 1).toFixed(1)}" height="${h.toFixed(1)}" fill="${v < LSL || v > USL ? COL.s : COL.v}" opacity="0.7"/>`; });
  // normal curve scaled to the bins
  let p = ''; const scale = (all.length * ((b - a) / nb)) / (sigma * Math.sqrt(2 * Math.PI)); for (let i = 0; i <= 80; i++) { const v = a + ((b - a) * i) / 80, y = scale * Math.exp(-0.5 * ((v - mean) / sigma) ** 2); p += `${X(v).toFixed(1)},${(H - pb - (y / mx) * (H - pt - pb)).toFixed(1)} `; }
  s += `<polyline points="${p}" fill="none" stroke="${COL.p}" stroke-width="1.8"/>`;
  for (const [v, l] of [[LSL, 'LSL'], [USL, 'USL'], [NOM, '10.00']]) s += `<line x1="${X(v)}" y1="${pt}" x2="${X(v)}" y2="${H - pb}" stroke="${l === '10.00' ? 'var(--muted)' : COL.s}" ${l === '10.00' ? 'stroke-dasharray="3 3"' : ''}/>` + text(X(v), H - 6, l === '10.00' ? l : `${l} ${num(v, 2)}`, l === '10.00' ? 'var(--muted)' : COL.s);
  return s + '</svg>';
}

export function renderSpc(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>📊 בקרת תהליך ו-Cpk</h2><p class="small muted">מודדים בכל שעה תת-קבוצה של חלקים (למשל 5). כרטיס X̄ עוקב אחרי הממוצע, וכרטיס R אחרי הפיזור. נקודה אדומה היא סימן ל"סיבה מיוחדת" שצריך לחקור. אחר כך בודקים אם התהליך מסוגל לטולרנס: ${ltr('10 ± 0.05 mm')}.</p></div>
    <div class="card pg-stage"><div id="spX" style="margin-top:22px"></div><div id="spR"></div><div id="spH"></div></div>
    <div class="card" id="spEd"></div>
    <div class="card" id="spRes"></div>`;
  const xv = root.querySelector('#spX'), rv = root.querySelector('#spR'), hv = root.querySelector('#spH'), ed = root.querySelector('#spEd'), out = root.querySelector('#spRes');
  const editor = () => `${slider('off', 'מרכז התהליך (סטייה מ-10.00)', ltr(`${st.off >= 0 ? '+' : ''}${num(st.off, 3)} mm`), [-0.04, 0.04], 0.001, st.off)}${slider('sig', 'פיזור התהליך σ', ltr(`${num(st.sig, 3)} mm`), [0.002, 0.03], 0.0005, st.sig)}
    <h3 class="pg-h">גודל תת-קבוצה</h3>${chips([2, 3, 4, 5].map((n) => [n, `n = ${n}`]), st.n, 'n')}
    <h3 class="pg-h">מה קורה בייצור</h3>${chips([['none', 'יציב'], ['shift', 'קפיצה (כלי הוחלף)'], ['drift', 'סחיפה (שחיקת כלי)']], st.event, 'event')}<div class="chips"><button class="chip" data-act="seed">↻ מדידות חדשות</button></div>`;
  const results = (s) => {
    const c = capability(USL, LSL, s.xbb, s.sigma), tag = c.Cpk >= 1.67 ? 'מצוין (מתאים גם למידה קריטית)' : c.Cpk >= 1.33 ? 'מסוגל (הדרישה הנפוצה)' : c.Cpk >= 1 ? 'גבולי' : 'לא מסוגל';
    const why = !s.inControl ? `<div class="pg-status bad">התהליך <b>לא בשליטה</b>: ${s.out.some(Boolean) ? 'יש נקודות מחוץ לגבולות הבקרה' : ''}${s.out.some(Boolean) && s.run.some(Boolean) ? ', וגם ' : ''}${s.run.some(Boolean) ? '8 נקודות ברצף באותו צד של הקו המרכזי' : ''}. קודם מוצאים ומתקנים את הסיבה המיוחדת, ורק אז מחשבים Cpk.</div>` : '<div class="pg-status good">התהליך בשליטה: רק פיזור טבעי, בלי סיבות מיוחדות.</div>';
    return `${why}<div class="pg-max">
      <div><span>ממוצע כולל</span><b>${ltr(`X̿ = ${num(s.xbb, 4)} mm`)}</b></div><div><span>פיזור משוער</span><b>${ltr(`σ = R̄/d2 = ${num(s.sigma, 4)} mm`)}</b></div>
      <div><span>Cp (פוטנציאל)</span><b>${ltr(`(USL − LSL)/6σ = ${num(c.Cp, 2)}`)}</b></div><div><span>Cpk (בפועל)</span><b>${ltr(`${num(c.Cpk, 2)}`)}, ${tag}</b></div>
      <div><span>פסולים צפויים</span><b>${ltr(`${c.ppm < 1 ? '< 1' : num(c.ppm, 0)} ppm`)}</b></div></div>
      <p class="small">${ltr('Cp')} משווה את רוחב הטולרנס לרוחב הפיזור. ${ltr('Cpk')} לוקח גם את מיקום הממוצע: תהליך צר שזז לצד אחד מקבל ${ltr('Cpk')} נמוך. אם ${ltr('Cp')} טוב ו-${ltr('Cpk')} רע, מרכזים את התהליך. אם שניהם רעים, התהליך רחב מדי לטולרנס.</p>
      <p class="small"><b>מה כדאי לנסות:</b> בחר "קפיצה": ממוצעי תת-הקבוצות קופצים אחרי הנקודה ה-15, והכרטיס מסמן אותם. "סחיפה" מדמה שחיקת כלי: הממוצע עולה לאט, וכלל 8 הנקודות תופס את זה לפני שיש פסולים. הזז את המרכז לקצה: ${ltr('Cp')} לא משתנה, ${ltr('Cpk')} יורד.</p>
      <p class="small muted">הנתונים מדומים: מספרים אקראיים מהתפלגות נורמלית. הקבועים ${ltr('A2, D3, D4, d2')}, כללי האיתות והמשמעות של ${ltr('Cpk')} לפי ${SRC_SPC}. סף 1.33 ו-1.67 כמו בשיעור האיכות באפליקציה.</p>`;
  };
  const refresh = (full = true) => {
    const g = simulate({ mu: NOM + st.off, sigma: st.sig, n: st.n, event: st.event, seed: st.seed }), s = xbarR(g);
    const fx = s.xb.map((_, i) => s.out[i] || s.run[i]);
    xv.innerHTML = chart(s.xb, s.xbb, s.UCLx, s.LCLx, fx, 'X̄ (ממוצע תת-קבוצה)');
    rv.innerHTML = chart(s.R, s.Rb, s.UCLr, s.LCLr, s.R.map((r) => r > s.UCLr || r < s.LCLr), 'R (טווח בתת-קבוצה)', 110);
    hv.innerHTML = histo(g.flat(), s.sigma, s.xbb);
    out.innerHTML = results(s);
    if (full) ed.innerHTML = editor();
    else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  refresh();
  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'n') st.n = Number(b.dataset.v); else if (b.dataset.act === 'event') st.event = b.dataset.v; else if (b.dataset.act === 'seed') st.seed = (st.seed * 7 + 3) % 9973; else return;
    save(); refresh();
  });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['off', 'sig'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
