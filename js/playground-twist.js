// playground-twist.js: the playground's thin-walled torsion mode. A tube or box section, closed or slit along
// its length: the section, a twisted bar showing the angle, and closed against open side by side
// (stiffness, stress, twist). Math: js/twist.js (tests/twist-cases.mjs).
import { twist, SRC_TW } from './twist.js';
import { ltr, num, text, slider, chips, COL } from './elec-ui.js';

const KEY = 'mh-pg-twist-v1';
const MAT = { steel: { G: 80e3, name: 'פלדה' }, al: { G: 26e3, name: 'אלומיניום' } };
const defaults = () => ({ shape: 'tube', open: false, dm: 50, b: 60, h: 40, t: 2, T: 100, L: 1000, mat: 'steel' });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!['tube', 'box'].includes(st.shape)) st.shape = 'tube'; if (!MAT[st.mat]) st.mat = 'steel';
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const run = (open) => twist({ shape: st.shape, dims: st.shape === 'tube' ? { dm: st.dm } : { b: st.b, h: st.h }, t: st.t, open, T: st.T * 1000, L: st.L, G: MAT[st.mat].G });

function drawing(r) {
  const W = 360, H = 170, cx = 70, cy = 85, k = 90 / Math.max(st.shape === 'tube' ? st.dm : Math.max(st.b, st.h), 1), tw = Math.max(2, st.t * k);
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="החתך והמוט המפותל">`;
  if (st.shape === 'tube') { const R = (st.dm / 2) * k; s += st.open ? `<path d="M${cx + R * Math.cos(0.12)},${cy - R * Math.sin(0.12)} A${R},${R} 0 1 0 ${cx + R * Math.cos(-0.12)},${cy - R * Math.sin(-0.12)}" fill="none" stroke="${COL.v}" stroke-width="${tw}"/>` : `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${COL.v}" stroke-width="${tw}"/>`; }
  else { const bw = st.b * k, bh = st.h * k, x = cx - bw / 2, y = cy - bh / 2; s += st.open ? `<path d="M${cx + 4},${y} L${x + bw},${y} L${x + bw},${y + bh} L${x},${y + bh} L${x},${y} L${cx - 4},${y}" fill="none" stroke="${COL.v}" stroke-width="${tw}"/>` : `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" fill="none" stroke="${COL.v}" stroke-width="${tw}"/>`; }
  s += text(cx, 14, st.open ? 'חתך פתוח (חריץ לאורך)' : 'חתך סגור', st.open ? COL.s : COL.p);
  // twisted bar: a reference line that rotates along the length (exaggerated if tiny)
  const x0 = 160, x1 = 340, y0 = 60, y1 = 110, turn = Math.min(Math.PI * 0.95, r.theta * (r.theta < 0.05 ? 20 : 1));
  s += `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="8" fill="var(--surface-2)" stroke="var(--text)"/><rect x="${x0 - 10}" y="${y0 - 10}" width="10" height="${y1 - y0 + 20}" fill="var(--muted)" opacity="0.6"/>`;
  let p = ''; for (let i = 0; i <= 30; i++) { const x = x0 + ((x1 - x0) * i) / 30, a = (turn * i) / 30; p += `${x.toFixed(1)},${(85 - 22 * Math.cos(a)).toFixed(1)} `; }
  s += `<polyline points="${p}" fill="none" stroke="${COL.s}" stroke-width="2"/>` + text((x0 + x1) / 2, y1 + 22, `θ = ${num(r.deg, r.deg < 1 ? 3 : 1)}°${r.theta < 0.05 ? ' (הסיבוב מוגדל בציור)' : ''}`, COL.s);
  s += text(x1 - 4, y0 - 6, `T = ${num(st.T, 0)} N·m`, COL.i, 'end');
  return s + '</svg>';
}

export function renderTwist(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>⟳ פיתול בחתכים דקי דופן</h2><p class="small muted">צינור סגור מתנגד לפיתול מצוין: זרם הגזירה מסתובב סביב כל החתך. חתוך אותו לאורכו, וכל צד של החריץ זז חופשי: החתך נעשה רך מאות מונים. לכן פרופילים פתוחים (U, I, צינור חתוך) גרועים בפיתול.</p></div>
    <div class="card pg-stage"><div style="margin-top:22px">${chips([['false', 'סגור'], ['true', 'חתוך לאורכו']], String(st.open), 'open')}</div><div id="twDraw"></div></div>
    <div class="card" id="twEd"></div>
    <div class="card" id="twRes"></div>`;
  const dv = root.querySelector('#twDraw'), ed = root.querySelector('#twEd'), out = root.querySelector('#twRes');
  const editor = () => `${chips([['tube', 'צינור עגול'], ['box', 'פרופיל מלבני']], st.shape, 'shape')}${chips(Object.entries(MAT).map(([k, m]) => [k, m.name]), st.mat, 'mat')}
    ${st.shape === 'tube' ? slider('dm', 'קוטר ממוצע', ltr(`${num(st.dm, 0)} mm`), [10, 200], 1, st.dm) : slider('b', 'רוחב', ltr(`${num(st.b, 0)} mm`), [10, 200], 1, st.b) + slider('h', 'גובה', ltr(`${num(st.h, 0)} mm`), [10, 200], 1, st.h)}
    ${slider('t', 'עובי דופן t', ltr(`${num(st.t, 1)} mm`), [0.5, 10], 0.1, st.t)}${slider('T', 'מומנט פיתול T', ltr(`${num(st.T, 0)} N·m`), [1, 2000], 1, st.T)}${slider('L', 'אורך', ltr(`${num(st.L, 0)} mm`), [100, 5000], 10, st.L)}`;
  const results = () => {
    const c = run(false), o = run(true), cur = st.open ? o : c;
    return `<div class="pg-status ${st.open ? 'warn' : 'good'}">${st.open ? `החתך הפתוח רך פי ${ltr(num(c.J / o.J, 0))} מהסגור, באותה כמות חומר.` : `החתך הסגור קשיח פי ${ltr(num(c.J / o.J, 0))} מאותו חתך אם היו חותכים אותו לאורכו.`}</div>
      ${cur.tau > 144 ? `<div class="pg-status bad">מאמץ גזירה של ${ltr(`${num(cur.tau, 0)} MPa`)} גבוה מחוזק הגזירה של פלדה מבנית רגילה (בערך ${ltr('0.577·Sy')}, ${ltr('Sy ≈ 250 MPa')}): בפועל החלק ייכנע, והחישוב האלסטי כבר לא תקף.</div>` : ''}
      <table class="pg-table"><thead><tr><th></th><th>סגור</th><th>חתוך</th></tr></thead><tbody>
      <tr><td>קבוע פיתול J</td><td>${ltr(`${num(c.J, 0)} mm⁴`)}</td><td>${ltr(`${num(o.J, 0)} mm⁴`)}</td></tr>
      <tr><td>מאמץ גזירה</td><td>${ltr(`${num(c.tau, 1)} MPa`)}</td><td>${ltr(`${num(o.tau, 1)} MPa`)}</td></tr>
      <tr><td>זווית פיתול</td><td>${ltr(`${num(c.deg, 3)}°`)}</td><td>${ltr(`${num(o.deg, 1)}°`)}</td></tr></tbody></table>
      <p class="small">סגור (Bredt): ${ltr('τ = T/(2·Am·t)')}, כאשר ${ltr('Am')} הוא השטח שבתוך קו האמצע של הדופן. פתוח: ${ltr('J = Σ b·t³/3')}, והעובי בחזקה שלישית: דופן דקה כמעט לא מתנגדת. היחס בצינור הוא ${ltr('3(r/t)²')}. לכן שלדות רכב ומטוס בנויות מקופסאות סגורות, ופרופיל U או I צריך חיזוקים אם יש פיתול.</p>
      <p class="small"><b>מה כדאי לנסות:</b> החלף בין סגור לחתוך וראה את הזווית קופצת. עבה את הדופן בחתך הפתוח: הקשיחות עולה בחזקה שלישית. השווה צינור עגול לפרופיל מלבני עם אותו היקף: העגול סוגר יותר שטח ולכן קשיח יותר.</p>
      <p class="small muted">דופן דקה (${ltr('t')} קטן בהרבה מהרוחב), עובי אחיד, בלי ריסון של התעקמות (warping). ${ltr('G')} של פלדה ואלומיניום כמו בשאר האפליקציה. המקור: ${SRC_TW}.</p>`;
  };
  const refresh = (full = true) => { dv.innerHTML = drawing(run(st.open)); out.innerHTML = results(); if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); } };
  refresh();
  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'open') { st.open = b.dataset.v === 'true'; root.querySelectorAll('[data-act="open"]').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.v === String(st.open)))); }
    else if (b.dataset.act === 'shape' || b.dataset.act === 'mat') st[b.dataset.act] = b.dataset.v; else return;
    save(); refresh();
  });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['dm', 'b', 'h', 't', 'T', 'L'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
