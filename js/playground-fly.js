// playground-fly.js: the playground's flywheel mode. A spinning disc coloured by hoop stress, the hoop and
// radial stresses across the radius, stored energy, the speed at which the disc yields, and the inertia needed
// to keep a speed fluctuation small. Math: js/flywheel.js (tests/flywheel-cases.mjs).
import { disc, speedFor, inertiaFor, SRC_FW } from './flywheel.js';
import { ltr, num, si, text, slider, chips, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-fly-v1';
const MAT = { steel: { rho: 7850, nu: 0.3, name: 'פלדה' }, al: { rho: 2700, nu: 0.33, name: 'אלומיניום' } };
const defaults = () => ({ mat: 'steel', ri: 0, ro: 250, t: 50, rpm: 3000, Sy: 400, dE: 2000, Cs: 0.05 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!MAT[st.mat]) st.mat = 'steel'; st.ri = Math.min(st.ri, st.ro - 10);
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const D = () => disc({ ri: st.ri / 1000, ro: st.ro / 1000, t: st.t / 1000, rho: MAT[st.mat].rho, nu: MAT[st.mat].nu, rpm: st.rpm });

function drawing(d) {
  const W = 360, H = 180, cx = 100, cy = 90, R = 80, Ri = (st.ri / st.ro) * R, rings = 16, mx = d.peak;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="דיסק מסתובב צבוע לפי מאמץ">`;
  for (let i = rings - 1; i >= 0; i--) { const r1 = Ri + ((R - Ri) * (i + 1)) / rings, rm = st.ri / 1000 + ((st.ro - st.ri) / 1000) * ((i + 0.5) / rings), f = Math.max(0, Math.min(1, d.st(rm) / mx)); s += `<circle cx="${cx}" cy="${cy}" r="${r1.toFixed(1)}" fill="hsl(${Math.round(220 - 220 * f)}, 75%, 50%)"/>`; }
  if (Ri > 0) s += `<circle cx="${cx}" cy="${cy}" r="${Ri.toFixed(1)}" fill="var(--surface)" stroke="var(--text)"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="var(--text)"/><g id="flySpin"><line x1="${cx}" y1="${cy}" x2="${cx + R}" y2="${cy}" stroke="#fff" stroke-width="2" opacity="0.7"/></g>`;
  s += text(230, 50, `${num(st.rpm, 0)} rpm`, '', 'start') + text(230, 74, `E = ${si(d.E, 'J')}`, COL.i, 'start') + text(230, 98, `σ מקס׳ = ${num(d.peak / 1e6, 0)} MPa`, COL.s, 'start') + text(230, 122, st.ri > 0 ? 'בקדח (היקפי)' : 'במרכז', 'var(--muted)', 'start');
  return s + '</svg>';
}

export function renderFly(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>◍ גלגל תנופה ודיסק מסתובב</h2><p class="small muted">גלגל תנופה אוגר אנרגיה קינטית (${ltr('E = ½Iω²')}) ומחליק שינויי מהירות, למשל במנוע בוכנה או במכבש. הכוח הצנטריפוגלי מותח אותו מבפנים, והמאמץ גדל עם ריבוע המהירות: במהירות גבוהה מדי הדיסק מתפוצץ.</p></div>
    <div class="card pg-stage"><div id="flDraw" style="margin-top:22px"></div><div id="flPlot"></div></div>
    <div class="card" id="flEd"></div>
    <div class="card" id="flRes"></div>`;
  const dv = root.querySelector('#flDraw'), pv = root.querySelector('#flPlot'), ed = root.querySelector('#flEd'), out = root.querySelector('#flRes');
  const editor = () => `${chips(Object.entries(MAT).map(([k, m]) => [k, m.name]), st.mat, 'mat')}${slider('ro', 'רדיוס חיצוני', ltr(`${num(st.ro, 0)} mm`), [50, 600], 5, st.ro)}${slider('ri', 'רדיוס הקדח (0 = מלא)', ltr(`${num(st.ri, 0)} mm`), [0, Math.max(0, st.ro - 10)], 1, st.ri)}${slider('t', 'עובי', ltr(`${num(st.t, 0)} mm`), [5, 200], 1, st.t)}
    ${slider('rpm', 'מהירות', ltr(`${num(st.rpm, 0)} rpm`), [100, 20000], 50, st.rpm)}${slider('Sy', 'חוזק כניעה Sy', ltr(`${num(st.Sy, 0)} MPa`), [100, 1500], 10, st.Sy)}
    <h3 class="pg-h">ויסות מהירות</h3>${slider('dE', 'תנודת אנרגיה במחזור ΔE', ltr(si(st.dE, 'J')), [10, 50000], 10, st.dE)}${slider('Cs', 'תנודת מהירות מותרת Cs', ltr(`${num(st.Cs * 100, 1)}%`), [0.005, 0.2], 0.001, st.Cs)}`;
  const results = (d) => {
    const yieldRpm = speedFor(d, st.Sy * 1e6), Ineed = inertiaFor(st.dE, st.Cs, d.w), n = (st.Sy * 1e6) / d.peak;
    return `<div class="pg-status ${n < 1 ? 'bad' : n < 2 ? 'warn' : 'good'}">${n < 1 ? 'המאמץ עובר את חוזק הכניעה: הדיסק ייכנע ועלול להתפוצץ.' : `מקדם ביטחון ${ltr(`n = ${num(n, 2)}`)}. הדיסק ייכנע ב-${ltr(`${num(yieldRpm, 0)} rpm`)}.`}</div>
      <div class="pg-max"><div><span>מסה</span><b>${ltr(`${num(d.m, 1)} kg`)}</b></div><div><span>מומנט התמד</span><b>${ltr(`I = ${num(d.I, 3)} kg·m²`)}</b></div>
        <div><span>אנרגיה אגורה</span><b>${ltr(`E = ${si(d.E, 'J')}`)}</b></div><div><span>אנרגיה לק"ג</span><b>${ltr(`${si(d.E / d.m, 'J/kg')}`)}</b></div>
        <div><span>I נדרש לויסות</span><b>${ltr(`ΔE/(Cs·ω²) = ${num(Ineed, 3)} kg·m²`)}</b></div><div><span>מספיק?</span><b>${d.I >= Ineed ? 'כן' : 'לא, צריך גלגל כבד או מהיר יותר'}</b></div></div>
      <p class="small">המאמץ הכי גבוה במרכז (דיסק מלא) או בדופן הקדח, ושם הדיסק נסדק ראשון. <b>קדח קטן במרכז מכפיל את המאמץ בערך פי 2</b>, אפילו אם הוא זעיר: זו דוגמה קלאסית לריכוז מאמץ. גלגל תנופה טוב שם את המסה ברדיוס גדול, ובמהירות גבוהה: האנרגיה גדלה עם ${ltr('ω²')}, אבל גם המאמץ.</p>
      <p class="small"><b>מה כדאי לנסות:</b> הוסף קדח של מילימטרים בודדים וראה את המאמץ קופץ. החלף לאלומיניום: באותה מהירות המאמץ נמוך בהרבה (צפיפות נמוכה), אבל גם האנרגיה. הכפל את המהירות: האנרגיה והמאמץ גדלים פי 4.</p>
      <p class="small muted">דיסק בעובי אחיד, מאמץ מישורי, אלסטי. צפיפות פלדה ואלומיניום כמו בשאר האפליקציה. המקור: ${SRC_FW}.</p>`;
  };
  let th = 0, last = 0;
  const refresh = (full = true) => {
    st.ri = Math.min(st.ri, st.ro - 10); const d = D(); dv.innerHTML = drawing(d);
    const xs = [], tt = [], rr = []; const r0 = st.ri / 1000, r1 = st.ro / 1000; for (let i = 0; i <= 50; i++) { const r = r0 + ((r1 - r0) * i) / 50 || 1e-9; xs.push(r * 1000); tt.push(d.st(r) / 1e6); rr.push(d.sr(r) / 1e6); }
    pv.innerHTML = plot({ xs, series: [{ ys: tt, col: COL.s, label: 'σt היקפי' }, { ys: rr, col: COL.v, label: 'σr רדיאלי' }, ...(st.Sy * 1e6 < 3 * d.peak ? [{ ys: xs.map(() => st.Sy), col: 'var(--muted)', label: 'Sy', dash: '4 3', w: 1.2 }] : [])], units: { x: 'r [mm]', l: 'MPa' }, H: 130 });
    out.innerHTML = results(d);
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); const ri = ed.querySelector('[data-f="ri"]'); if (ri) ri.max = String(Math.max(0, st.ro - 10)); }
  };
  const tick = (t) => { if (!root.isConnected) return; if (last) { th += Math.min(0.05, (t - last) / 1000) * Math.min(720, st.rpm / 10); const g = dv.querySelector('#flySpin'); if (g) g.setAttribute('transform', `rotate(${(th % 360).toFixed(1)} 100 90)`); } last = t; requestAnimationFrame(tick); };
  refresh(); requestAnimationFrame(tick);
  root.addEventListener('click', (ev) => { const b = ev.target.closest('[data-act="mat"]'); if (!b) return; st.mat = b.dataset.v; save(); refresh(); });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['ro', 'ri', 't', 'rpm', 'Sy', 'dE', 'Cs'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
