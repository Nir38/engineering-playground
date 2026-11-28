// playground-bearing.js: the playground's rolling-bearing life mode. A turning bearing under radial load,
// the load-life line on log axes with the current point and the target life, the reliability curve, and
// the catalogue rating needed. Math: js/bearing.js (tests/bearing-cases.mjs).
import { bearing, rAtX, TYPES, SRC_BR } from './bearing.js';
import { ltr, num, si, text, arrow, slider, chips, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-bearing-v1';
const LIM = { C: [5, 200], F: [0.5, 50], n: [50, 6000], lLD: [3, 5], af: [1, 1.5] };
const defaults = () => ({ type: 'ball', C: 30, F: 3, n: 1000, lLD: Math.log10(20000), af: 1, R: 0.9, run: true });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!TYPES[st.type]) st.type = 'ball'; if (![0.9, 0.95, 0.99].includes(st.R)) st.R = 0.9;
  for (const [k, [a, b]] of Object.entries(LIM)) st[k] = Math.min(b, Math.max(a, st[k]));
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const B = () => bearing({ ...st, LD: 10 ** st.lLD });

function drawing() {
  const W = 360, H = 150, cx = 120, cy = 78, Ro = 58, Ri = 30, rb = 12, Rm = (Ro + Ri) / 2, N = 8, roller = st.type === 'roller';
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="מיסב מתגלגל תחת עומס">`;
  s += `<circle cx="${cx}" cy="${cy}" r="${Ro}" fill="var(--surface-2)" stroke="var(--text)" stroke-width="1.5"/><circle cx="${cx}" cy="${cy}" r="${Ro - 8}" fill="var(--surface)" stroke="var(--text)"/>`;
  s += `<g id="brCage">`;
  for (let i = 0; i < N; i++) { const a = (2 * Math.PI * i) / N, x = cx + Rm * Math.cos(a), y = cy + Rm * Math.sin(a); s += roller ? `<rect x="${(x - rb * 0.8).toFixed(1)}" y="${(y - rb * 0.8).toFixed(1)}" width="${(rb * 1.6).toFixed(1)}" height="${(rb * 1.6).toFixed(1)}" rx="2" fill="${COL.i}" fill-opacity="0.5" stroke="${COL.i}" transform="rotate(${((a * 180) / Math.PI).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"/>` : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rb}" fill="${COL.i}" fill-opacity="0.5" stroke="${COL.i}"/>`; }
  s += `</g><circle cx="${cx}" cy="${cy}" r="${Ri + 8}" fill="var(--surface-2)" stroke="var(--text)"/><circle cx="${cx}" cy="${cy}" r="${Ri - 6}" fill="var(--surface)" stroke="var(--text)" stroke-width="1.5"/>`;
  s += arrow(cx, cy - 4, cx, cy + Ri + 26, COL.s, 3, 8) + text(cx + 8, cy + Ri + 16, `F = ${num(st.F, 1)} kN`, COL.s, 'start');
  s += text(250, 40, `${TYPES[st.type].name}, C = ${num(st.C, 1)} kN`, '', 'middle') + text(250, 62, `${num(st.n, 0)} rpm`, 'var(--muted)', 'middle');
  s += text(250, 100, 'העומס נשען על הגופים', 'var(--muted)', 'middle') + text(250, 116, 'בחצי התחתון', 'var(--muted)', 'middle');
  return s + '</svg>';
}

export function renderBearing(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>◎ אורך חיים של מיסב</h2><p class="small muted">מיסב מתגלגל לא נכשל בבת אחת: אחרי מיליוני סיבובים מופיעה עייפות במשטחי המגע (פיטינג). ${ltr('L10')} הוא מספר הסיבובים ש-90% מהמיסבים שורדים. ${ltr('C')} מהקטלוג הוא העומס שנותן מיליון סיבובים.</p></div>
    <div class="card pg-stage"><div id="brDraw" style="margin-top:22px"></div><div id="brPlot"></div><div id="brRel"></div></div>
    <div class="card" id="brEd"></div>
    <div class="card" id="brRes"></div>`;
  const dv = root.querySelector('#brDraw'), pv = root.querySelector('#brPlot'), rv = root.querySelector('#brRel'), ed = root.querySelector('#brEd'), out = root.querySelector('#brRes');
  const editor = () => `${chips(Object.entries(TYPES).map(([k, v]) => [k, `${v.name} (a = ${k === 'ball' ? '3' : '10/3'})`]), st.type, 'type')}
    ${slider('C', 'דירוג דינמי מהקטלוג C', ltr(`${num(st.C, 1)} kN`), LIM.C, 0.5, st.C)}${slider('F', 'עומס רדיאלי F', ltr(`${num(st.F, 1)} kN`), LIM.F, 0.1, st.F)}${slider('n', 'מהירות n', ltr(`${num(st.n, 0)} rpm`), LIM.n, 10, st.n)}
    ${slider('af', 'מקדם עומס (זעזועים) af', ltr(num(st.af, 2)), LIM.af, 0.05, st.af)}${slider('lLD', 'אורך חיים נדרש', ltr(`${num(10 ** st.lLD, 0)} h`), LIM.lLD, 0.01, st.lLD)}
    <h3 class="pg-h">אמינות נדרשת</h3>${chips([[0.9, '90% (L10)'], [0.95, '95%'], [0.99, '99%']], st.R, 'R')}`;
  const results = (b) => `<div class="pg-status ${b.ok ? 'good' : 'bad'}">${b.ok ? `המיסב מתאים: צריך ${ltr(`C ≥ ${num(b.Creq, 1)} kN`)} ויש ${ltr(`${num(st.C, 1)} kN`)}.` : `המיסב קטן מדי: צריך ${ltr(`C ≥ ${num(b.Creq, 1)} kN`)} ל-${ltr(`${num(10 ** st.lLD, 0)} h`)} באמינות ${ltr(`${st.R * 100}%`)}.`}</div>
    <div class="pg-max"><div><span>עומס תכן</span><b>${ltr(`P = af·F = ${num(b.P, 2)} kN`)}</b></div><div><span>אורך חיים L10</span><b>${ltr(`(C/P)^${st.type === 'ball' ? '3' : '10/3'}·10⁶ = ${si(b.L10, 'rev')}`)}</b></div>
      <div><span>בשעות</span><b>${ltr(`L10h = ${num(b.H10, 0)} h`)}</b></div><div><span>באמינות ${ltr(`${st.R * 100}%`)}</span><b>${ltr(`${num(b.x, 3)}·L10 = ${num(b.HR, 0)} h`)}</b></div></div>
    <p class="small">הקשר בין עומס לחיים חזק מאוד: הכפלת העומס מקצרת את החיים פי 8 במיסב כדורים (${ltr('2³')}) ופי 10 בערך במיסב גלילים (${ltr('2^(10/3)')}). לכן גם מקדם עומס קטן (זעזועים, חוסר איזון) משנה הרבה.</p>
    <p class="small"><b>מה כדאי לנסות:</b> העלה את האמינות ל-99%: אותו מיסב "חי" רק כחמישית מ-L10, וצריך מיסב גדול יותר. העלה את המהירות: מספר הסיבובים זהה, אבל השעות יורדות. ב-${ltr('af')} של 1.3 העומס האפקטיבי גדל ב-30%, והחיים יורדים לכמעט חצי.</p>
    <p class="small muted">העומס כאן רדיאלי בלבד (${ltr('P = F')}). עם עומס צירי מחשבים ${ltr('P = X·Fr + Y·Fa')} לפי טבלאות היצרן. האמינות לפי התפלגות Weibull שמתאימה לנתוני מיסבים, וחיי המיסב בפועל תלויים גם בשימון, בניקיון ובטמפרטורה (מקדמי ${ltr('a_ISO')} בקטלוג). המקור: ${SRC_BR}.</p>`;
  const refresh = (full = true) => {
    const b = B(); dv.innerHTML = drawing(); spin(0);
    const xs = [], ys = [], yt = []; for (let i = 0; i <= 50; i++) { const F = 10 ** (Math.log10(0.5) + ((Math.log10(50) - Math.log10(0.5)) * i) / 50); xs.push(Math.log10(F)); ys.push(Math.log10(bearing({ ...st, F, LD: 10 ** st.lLD }).HR)); yt.push(st.lLD); }
    pv.innerHTML = plot({ xs, series: [{ ys, col: COL.v, label: `log₁₀ שעות (${st.R * 100}%)` }, { ys: yt, col: COL.s, label: 'נדרש', dash: '4 3', w: 1.2 }], units: { x: 'log₁₀ F [kN]', l: 'log h' }, marks: [{ x: Math.log10(st.F), label: `${num(b.HR, 0)} h`, col: COL.i }], H: 140, zero: false });
    const xr = [], yr = []; for (let i = 0; i <= 60; i++) { const x = (5 * i) / 60; xr.push(x); yr.push(rAtX(x) * 100); }
    rv.innerHTML = plot({ xs: xr, series: [{ ys: yr, col: COL.p, label: 'אחוז שורדים' }], units: { x: 'L / L10', l: '%' }, marks: [{ x: 1, label: '90%' }, { x: b.x, label: `${st.R * 100}%`, col: COL.i }], H: 110 });
    out.innerHTML = results(b);
    if (full) ed.innerHTML = editor();
    else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  let th = 0, last = 0;
  const spin = (dt) => { th += dt * 40; const g = dv.querySelector('#brCage'); if (g) g.setAttribute('transform', `rotate(${th.toFixed(1)} 120 78)`); };
  const tick = (t) => { if (!root.isConnected) return; if (last) spin(Math.min(0.05, (t - last) / 1000)); last = t; requestAnimationFrame(tick); };
  refresh(); requestAnimationFrame(tick);
  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'type') st.type = b.dataset.v; else if (b.dataset.act === 'R') st.R = Number(b.dataset.v); else return;
    save(); refresh();
  });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!f || !(f in LIM)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = Math.min(LIM[f][1], Math.max(LIM[f][0], v)); save(); refresh(false);
  });
}
