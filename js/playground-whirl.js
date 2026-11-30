// playground-whirl.js: the playground's shaft-whirl mode. A shaft on two bearings with one disk, spinning: the
// bow grows as the speed nears the first critical speed and settles above it. Critical speed of the shaft alone,
// of the disk, and combined (Dunkerley), the unbalance response curve, and the operating point on it.
// Math: js/whirl.js (tests/whirl-cases.mjs).
import { crit, response, rpm, SRC_WH } from './whirl.js';
import { ltr, num, text, slider, chips, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-whirl-v1';
const MAT = { steel: { E: 207e9, rho: 7850, name: 'פלדה' }, al: { E: 71.7e9, rho: 2700, name: 'אלומיניום' } };
const defaults = () => ({ mat: 'steel', d: 25, L: 1000, M: 10, a: 0.5, n: 600, z: 0.05 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!MAT[st.mat]) st.mat = 'steel';
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const C = () => crit({ d: st.d / 1000, L: st.L / 1000, E: MAT[st.mat].E, rho: MAT[st.mat].rho, M: st.M, a: st.a * st.L / 1000 });

function drawing(c, th) {
  const W = 360, H = 170, x0 = 30, x1 = 330, yc = 80, nc = rpm(c.w), r = st.n / nc, X = response(r, st.z), amp = Math.min(46, 4 * X), hot = X > 2;
  const y = (u) => yc + amp * Math.sin(Math.PI * u) * Math.cos(th);
  let p = ''; for (let i = 0; i <= 40; i++) { const u = i / 40; p += `${(x0 + (x1 - x0) * u).toFixed(1)},${y(u).toFixed(1)} `; }
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="ציר מסתובב על שני מיסבים">`;
  s += `<line x1="${x0}" y1="${yc}" x2="${x1}" y2="${yc}" stroke="var(--muted)" stroke-dasharray="4 4"/>`;
  s += `<polyline points="${p}" fill="none" stroke="${hot ? COL.s : COL.v}" stroke-width="${Math.max(3, Math.min(10, st.d / 6))}" stroke-linecap="round"/>`;
  for (const xb of [x0, x1]) s += `<rect x="${xb - 9}" y="${yc - 12}" width="18" height="24" rx="3" fill="var(--muted)" opacity="0.6"/><rect x="${xb - 14}" y="${yc + 12}" width="28" height="8" fill="var(--muted)"/>`;
  if (st.M > 0) { const xd = x0 + (x1 - x0) * st.a, hd = 18 + Math.min(40, Math.sqrt(st.M) * 6); s += `<rect x="${xd - 6}" y="${(y(st.a) - hd).toFixed(1)}" width="12" height="${2 * hd}" rx="3" fill="${COL.i}" opacity="0.85"/>`; }
  s += text(x0, 156, `n = ${num(st.n, 0)} rpm`, '', 'start') + text(x1, 156, `ncr = ${num(nc, 0)} rpm`, hot ? COL.s : 'var(--muted)', 'end');
  return s + '</svg>';
}

export function renderWhirl(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>🌀 מהירות קריטית של ציר</h2><p class="small muted">לכל ציר יש תדירות טבעית בכיפוף. כשמהירות הסיבוב מגיעה אליה, אי-איזון קטן (מרכז המסה לא בדיוק על הציר) מייצר כיפוף ענק: הציר "מתנפח" ומסתחרר (whirling). זה מה שמפרק מיסבים ושובר צירים במשאבות, במאווררים ובצירים ארוכים.</p></div>
    <div class="card pg-stage"><div style="margin-top:22px">${chips(Object.entries(MAT).map(([k, v]) => [k, v.name]), st.mat, 'mat')}</div><div id="whDraw"></div>${slider('n', 'מהירות הסיבוב', '', [0, 6000], 10, st.n)}<div id="whPlot"></div></div>
    <div class="card" id="whEd"></div>
    <div class="card" id="whRes"></div>`;
  const dv = root.querySelector('#whDraw'), pv = root.querySelector('#whPlot'), ed = root.querySelector('#whEd'), out = root.querySelector('#whRes');
  const editor = () => `${slider('d', 'קוטר הציר d', ltr(`${num(st.d, 0)} mm`), [8, 100], 1, st.d)}${slider('L', 'מרחק בין המיסבים L', ltr(`${num(st.L, 0)} mm`), [200, 3000], 10, st.L)}${slider('M', 'מסת הדיסק (גלגל, מאוורר)', ltr(`${num(st.M, 1)} kg`), [0, 100], 0.5, st.M)}${slider('a', 'מיקום הדיסק', ltr(`${num(st.a * 100, 0)}% מהמיסב`), [0.05, 0.95], 0.01, st.a)}${slider('z', 'ריסון ζ (הנחה)', ltr(num(st.z, 2)), [0.01, 0.3], 0.01, st.z)}`;
  const results = (c) => {
    const nc = rpm(c.w), r = st.n / nc, X = response(r, st.z);
    const cls = X > 2 ? 'bad' : (r > 0.7 && r < 1.4) ? 'warn' : 'good';
    const msg = X > 2 ? `קרוב לתהודה: הכיפוף פי ${ltr(num(X, 1))} מהאי-איזון. מסוכן.` : r < 1 ? `מתחת לקריטית: ${ltr(`n/ncr = ${num(r, 2)}`)}.` : `מעל הקריטית: ${ltr(`n/ncr = ${num(r, 2)}`)}. הציר רץ "שקט" יחסית, אבל בכל התנעה ועצירה הוא עובר דרך התהודה, ולכן צריך לעבור אותה מהר.`;
    return `<div class="pg-status ${cls}">${msg}</div>
    <div class="pg-max"><div><span>הציר לבד</span><b>${ltr(`${num(rpm(c.ws), 0)} rpm`)}</b></div><div><span>הדיסק לבד (ציר בלי מסה)</span><b>${st.M > 0 ? ltr(`${num(rpm(c.wd), 0)} rpm`) : '—'}</b></div>
      <div><span>ביחד (Dunkerley)</span><b>${ltr(`ncr ≈ ${num(nc, 0)} rpm`)}</b></div><div><span>הגברה של האי-איזון</span><b>${ltr(`X/e = ${num(X, 2)}`)}</b></div></div>
    <p class="small">${ltr('ω = (π/L)²·√(EI/ρA)')}: המהירות הקריטית יורדת בריבוע האורך ועולה ליניארית עם הקוטר. לכן ציר ארוך ודק הוא הבעיה הקלסית. ${ltr('Dunkerley')} מחבר את הציר והדיסק: ${ltr('1/ω² = 1/ωs² + 1/ωd²')}, והתוצאה מעט נמוכה מהאמת (צד שמרני).</p>
    <p class="small"><b>מה כדאי לנסות:</b> גרור את המהירות לאט דרך הקריטית וראה את הציר מתנפח ונרגע. הזז את הדיסק לליד מיסב: הקריטית עולה מאוד. הכפל את האורך: הקריטית צונחת פי 4. הקטן את הריסון וראה את השיא בגרף מתחדד.</p>
    <p class="small muted">ציר עגול אחיד על שני מיסבים פשוטים (בלי מומנט בקצוות), דיסק אחד כמסה נקודתית, בלי השפעה ג'ירוסקופית. הריסון ${ltr('ζ')} הוא הנחה, ובציר אמיתי הוא קטן וקשה לדעת אותו מראש. ${ltr('E')} ו-${ltr('ρ')} טיפוסיים. המקור: ${SRC_WH}.</p>`;
  };
  const plotIt = (c) => {
    const nc = rpm(c.w), top = Math.max(6000, nc * 1.3), xs = [], ys = []; for (let i = 0; i <= 200; i++) { const n = (top * i) / 200; xs.push(n); ys.push(Math.min(12, response(n / nc, st.z))); }
    pv.innerHTML = plot({ xs, series: [{ ys, col: COL.s, label: 'X/e' }], units: { x: 'rpm', l: 'הגברה' }, marks: [{ x: st.n, label: Math.abs(st.n - nc) < top * 0.08 ? '' : 'עכשיו', col: COL.i }, { x: nc, label: 'ncr', col: COL.p }], H: 120 });
  };
  let th = 0, last = performance.now(), c = C();
  const tick = (now) => {
    if (!root.isConnected) return;
    th += Math.min(0.05, (now - last) / 1000) * (st.n / 60) * 2 * Math.PI * 0.25; last = now; // shown at a quarter speed
    dv.innerHTML = drawing(c, th); requestAnimationFrame(tick);
  };
  const refresh = (full = true) => {
    c = C(); plotIt(c); out.innerHTML = results(c);
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  refresh(); requestAnimationFrame(tick);
  root.addEventListener('click', (ev) => { const b = ev.target.closest('[data-act="mat"]'); if (!b) return; st.mat = b.dataset.v; root.querySelectorAll('[data-act="mat"]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.v === st.mat))); save(); refresh(); });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['d', 'L', 'M', 'a', 'z', 'n'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
