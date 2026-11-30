// playground-sheet.js: the playground's sheet-metal bend mode. An L bracket in section with the neutral axis,
// its flat pattern with the bend zone, bend allowance / deduction, and springback (how far to over-bend).
// Math: js/sheet.js (tests/sheet-cases.mjs).
import { bend, springback, SRC_SH } from './sheet.js';
import { ltr, num, text, slider, chips, COL } from './elec-ui.js';

const KEY = 'mh-pg-sheet-v1';
const MAT = { steel: { E: 207e3, name: 'פלדה' }, al: { E: 71.7e3, name: 'אלומיניום' } };
const defaults = () => ({ A: 40, B: 60, T: 2, R: 2, K: 0.4, ang: 90, mat: 'steel', Y: 250 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!MAT[st.mat]) st.mat = 'steel';
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const rad = (a) => (a * Math.PI) / 180;

function section(b) {
  const { A, B, T, R, K, ang } = st, th = rad(ang), dA = [-Math.cos(th), Math.sin(th)], a = Math.max(0, A - b.OSSB), bs = Math.max(0, B - b.OSSB);
  const P = (r, phi) => [r * Math.cos(phi), r * Math.sin(phi)], arc = (r, f0, f1) => { const o = []; for (let i = 0; i <= 16; i++) o.push(P(r, f0 + ((f1 - f0) * i) / 16)); return o; };
  const f0 = -Math.PI / 2, f1 = -Math.PI / 2 - th, add = (p, d, s) => [p[0] + d[0] * s, p[1] + d[1] * s];
  const outer = [[bs, -(R + T)], ...arc(R + T, f0, f1)]; outer.push(add(outer[outer.length - 1], dA, a));
  const innerArc = arc(R, f1, f0), inner = [add(innerArc[0], dA, a), ...innerArc, [bs, -R]];
  const na = [[bs, -(R + K * T)], ...arc(R + K * T, f0, f1)]; na.push(add(na[na.length - 1], dA, a));
  const all = [...outer, ...inner], xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  const W = 360, Hh = 170, minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const sc = Math.min((W - 40) / (maxX - minX || 1), (Hh - 30) / (maxY - minY || 1)), ox = 20 - minX * sc + ((W - 40) - (maxX - minX) * sc) / 2, oy = 15 + maxY * sc;
  const S = (p) => `${(ox + p[0] * sc).toFixed(1)},${(oy - p[1] * sc).toFixed(1)}`;
  let s = `<svg viewBox="0 0 ${W} ${Hh}" class="pg-svg" role="img" aria-label="חתך של זווית מכופפת">`;
  s += `<polygon points="${[...outer, ...inner].map(S).join(' ')}" fill="${COL.v}" opacity="0.45" stroke="${COL.v}"/>`;
  s += `<polyline points="${na.map(S).join(' ')}" fill="none" stroke="${COL.i}" stroke-width="1.6" stroke-dasharray="5 3"/>`;
  const ea = outer[outer.length - 1], sa = outer[outer.length - 2], ma = [(ea[0] + sa[0]) / 2, (ea[1] + sa[1]) / 2], nA = [-dA[1], dA[0]];
  s += text(ox + (ma[0] - nA[0] * 3 * T) * sc - 8, oy - (ma[1] - nA[1] * 3 * T) * sc, 'A', COL.v, 'end') + text(ox + (bs * 0.75) * sc, oy + R * sc - 8, 'B', COL.v, 'middle');
  const mid = P(R + T, (f0 + f1) / 2); s += text(ox + mid[0] * sc - 6, oy - mid[1] * sc + 14, `R ${num(R, 1)}`, 'var(--muted)', 'end');
  return s + '</svg>';
}

function flat(b) {
  const W = 360, H = 90, x0 = 20, len = W - 40, sc = len / b.flat, bs = Math.max(0, st.B - b.OSSB), y = 30, h = 16;
  const z0 = x0 + (b.flat - bs - b.BA) * sc, z1 = z0 + b.BA * sc; // drawn with flange A on the left as in the section
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="פריסה שטוחה">`;
  s += `<rect x="${x0}" y="${y}" width="${len}" height="${h}" fill="${COL.v}" opacity="0.35" stroke="${COL.v}"/><rect x="${z0.toFixed(1)}" y="${y}" width="${Math.max(1, z1 - z0).toFixed(1)}" height="${h}" fill="${COL.i}" opacity="0.6"/>`;
  for (const x of [z0, z1]) s += `<line x1="${x.toFixed(1)}" y1="${y - 8}" x2="${x.toFixed(1)}" y2="${y + h + 8}" stroke="${COL.i}" stroke-dasharray="3 2"/>`;
  s += text(W - 20, 18, 'אורך הפריסה', '', 'end') + text(20, 18, `${num(b.flat, 2)} mm`, '', 'start') + text((z0 + z1) / 2, y + h + 22, `BA = ${num(b.BA, 2)}`, COL.i, 'middle');
  return s + '</svg>';
}

export function renderSheet(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>📐 כיפוף פח</h2><p class="small muted">כשמכופפים פח, הצד הפנימי נלחץ והחיצוני נמתח. באמצע יש קו שלא משנה אורך: הציר הנייטרלי, במרחק ${ltr('K·T')} מהצד הפנימי. לפיו מחשבים את אורך הפריסה (flat pattern), כמו בשיטת ה-K-factor ב-SOLIDWORKS. ואחרי הכיפוף, הפח "קופץ" קצת בחזרה (springback).</p></div>
    <div class="card pg-stage"><div id="shSec" style="margin-top:22px"></div><div id="shFlat"></div></div>
    <div class="card" id="shEd"></div>
    <div class="card" id="shRes"></div>`;
  const sv = root.querySelector('#shSec'), fv = root.querySelector('#shFlat'), ed = root.querySelector('#shEd'), out = root.querySelector('#shRes');
  const editor = () => `${slider('A', 'כנף A (מידה חיצונית)', ltr(`${num(st.A, 0)} mm`), [5, 200], 1, st.A)}${slider('B', 'כנף B (מידה חיצונית)', ltr(`${num(st.B, 0)} mm`), [5, 200], 1, st.B)}${slider('ang', 'זווית הכיפוף', ltr(`${num(st.ang, 0)}°`), [10, 150], 1, st.ang)}
    ${slider('T', 'עובי T', ltr(`${num(st.T, 1)} mm`), [0.5, 6], 0.1, st.T)}${slider('R', 'רדיוס פנימי R', ltr(`${num(st.R, 1)} mm`), [0.2, 30], 0.1, st.R)}${slider('K', 'K-factor (דוגמה)', ltr(num(st.K, 2)), [0.2, 0.5], 0.01, st.K)}
    ${chips(Object.entries(MAT).map(([k, v]) => [k, v.name]), st.mat, 'mat')}${slider('Y', 'מאמץ כניעה Y', ltr(`${num(st.Y, 0)} MPa`), [50, 1000], 10, st.Y)}`;
  const results = (b, sp) => {
    const over = st.ang / sp.Ks - st.ang, warn = st.R / st.T < 1;
    return `<div class="pg-status ${warn ? 'warn' : 'good'}">אורך הפריסה ${ltr(`${num(b.flat, 2)} mm`)}. ${warn ? `רדיוס קטן מהעובי: בדוק את רדיוס הכיפוף המינימלי של החומר, אחרת הצד החיצוני עלול להיסדק.` : `כדי לקבל ${ltr(`${num(st.ang, 0)}°`)} צריך לכופף ל-${ltr(`${num(st.ang + over, 1)}°`)} בגלל ה-springback.`}</div>
    <div class="pg-max"><div><span>Bend Allowance</span><b>${ltr(`BA = θ·(R + K·T) = ${num(b.BA, 2)} mm`)}</b></div><div><span>Bend Deduction</span><b>${ltr(`BD = 2·OSSB − BA = ${num(b.BD, 2)} mm`)}</b></div>
      <div><span>Springback</span><b>${ltr(`Ks = ${num(sp.Ks, 4)}, Rf = ${num(sp.Rf, 2)} mm`)}</b></div><div><span>כיפוף יתר נדרש</span><b>${ltr(`${num(over, 2)}°`)}</b></div></div>
    <p class="small">${ltr('flat = A + B − BD')}: מחברים את שתי המידות החיצוניות ומורידים את מה שהקשת "חוסכת". ה-${ltr('K')} תלוי בחומר, ביחס ${ltr('R/T')} ובשיטת הכיפוף, ולכן במפעל מכיילים אותו בכיפוף ניסיון ומכניסים את הערך לטבלת הכיפוף ב-CAD. ה-springback גדל עם ${ltr('R/T')} גדול, עם כניעה גבוהה ועם ${ltr('E')} נמוך (אלומיניום).</p>
    <p class="small"><b>מה כדאי לנסות:</b> שנה את ${ltr('K')} מ-0.5 ל-0.3: הפריסה מתקצרת בכמה עשיריות מילימטר לכל כיפוף, וזה בדיוק ההבדל בין חלק שנכנס להרכבה לחלק שלא. הגדל את הרדיוס פי 10: ה-springback קופץ. החלף לאלומיניום.</p>
    <p class="small muted">כיפוף אחד, ${ltr('K')} קבוע, חומר אלסטי-פלסטי אידיאלי בנוסחת ה-springback. ה-${ltr('K')} שבמסך הוא ערך דוגמה בלבד. המקור: ${SRC_SH}.</p>`;
  };
  const refresh = (full = true) => {
    const b = bend(st), sp = springback({ R: st.R, T: st.T, Y: st.Y, E: MAT[st.mat].E });
    sv.innerHTML = section(b); fv.innerHTML = flat(b); out.innerHTML = results(b, sp);
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  refresh();
  root.addEventListener('click', (ev) => { const b = ev.target.closest('[data-act="mat"]'); if (!b) return; st.mat = b.dataset.v; save(); refresh(); });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['A', 'B', 'T', 'R', 'K', 'ang', 'Y'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
