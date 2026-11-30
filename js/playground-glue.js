// playground-glue.js: the playground's adhesive lap-joint mode. Two plates bonded over an overlap, the bond line
// coloured by shear stress, the shear distribution along the overlap against the average, and the joint
// strength against overlap length (Volkersen vs. the naive uniform τ·b·L). Math: js/glue.js (tests/glue-cases.mjs).
import { lap, capacity, SRC_GL } from './glue.js';
import { ltr, num, si, text, arrow, slider, chips, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-glue-v1';
const MAT = { al: { E: 71.7e3, name: 'אלומיניום' }, steel: { E: 207e3, name: 'פלדה' } };
const defaults = () => ({ mat: 'al', P: 3000, L: 25, b: 25, t: 2, h: 0.2, G: 1000, ta: 20 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!MAT[st.mat]) st.mat = 'al';
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const G = (o = {}) => ({ P: st.P, L: st.L, b: st.b, t: st.t, E: MAT[st.mat].E, h: st.h, G: st.G, ta: st.ta, ...o });
const heat = (u) => `hsl(${(220 * (1 - Math.max(0, Math.min(1, u)))).toFixed(0)}, 80%, 50%)`;

function drawing(r) {
  const W = 360, H = 130, xa = 110, xb = 250, yc = 64, tp = 16, gl = 8, n = 40;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="חיבור הדבקה חופף">`;
  s += `<rect x="14" y="${yc - gl / 2 - tp}" width="${xb - 14}" height="${tp}" fill="${COL.v}" opacity="0.5" stroke="${COL.v}"/><rect x="${xa}" y="${yc + gl / 2}" width="${W - 14 - xa}" height="${tp}" fill="${COL.v}" opacity="0.5" stroke="${COL.v}"/>`;
  for (let i = 0; i < n; i++) { const x = -st.L / 2 + (st.L * (i + 0.5)) / n, tau = r.tau(x); s += `<rect x="${(xa + ((xb - xa) * i) / n).toFixed(1)}" y="${yc - gl / 2}" width="${((xb - xa) / n + 0.5).toFixed(1)}" height="${gl}" fill="${heat(tau / st.ta)}"/>`; }
  s += arrow(60, yc - gl / 2 - tp / 2, 16, yc - gl / 2 - tp / 2, COL.s, 2.5, 7) + arrow(W - 60, yc + gl / 2 + tp / 2, W - 16, yc + gl / 2 + tp / 2, COL.s, 2.5, 7);
  s += text(20, yc - gl / 2 - tp - 6, 'P', COL.s, 'start') + text(W - 20, yc + gl / 2 + tp + 16, 'P', COL.s, 'end');
  s += text((xa + xb) / 2, H - 6, `L = ${num(st.L, 0)} mm`, '', 'middle') + text(xb + 6, yc - 6, 'דבק', 'var(--muted)', 'start');
  return s + '</svg>';
}

export function renderGlue(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>🧴 חיבור הדבקה</h2><p class="small muted">בחיבור חופף, מחשבון פשוט יגיד: מאמץ הגזירה בדבק הוא ${ltr('P/(b·L)')}. אבל הפחים נמתחים, ולכן כמעט כל העומס עובר בקצוות של החפיפה, והאמצע כמעט לא עובד. המשמעות: מעבר לאורך מסוים, הארכת החפיפה כמעט לא מוסיפה חוזק.</p></div>
    <div class="card pg-stage"><div style="margin-top:22px">${chips(Object.entries(MAT).map(([k, v]) => [k, v.name]), st.mat, 'mat')}</div><div id="glDraw"></div><div id="glTau"></div><div id="glCap"></div></div>
    <div class="card" id="glEd"></div>
    <div class="card" id="glRes"></div>`;
  const dv = root.querySelector('#glDraw'), tv = root.querySelector('#glTau'), cv = root.querySelector('#glCap'), ed = root.querySelector('#glEd'), out = root.querySelector('#glRes');
  const editor = () => `${slider('P', 'עומס P', ltr(si(st.P, 'N')), [100, 30000], 100, st.P)}${slider('L', 'אורך החפיפה L', ltr(`${num(st.L, 0)} mm`), [3, 120], 1, st.L)}${slider('b', 'רוחב b', ltr(`${num(st.b, 0)} mm`), [5, 200], 1, st.b)}${slider('t', 'עובי הפח t', ltr(`${num(st.t, 1)} mm`), [0.5, 8], 0.1, st.t)}
    ${slider('h', 'עובי שכבת הדבק h', ltr(`${num(st.h, 2)} mm`), [0.05, 1], 0.01, st.h)}${slider('G', 'מודול גזירה של הדבק G (דוגמה)', ltr(`${num(st.G, 0)} MPa`), [100, 3000], 10, st.G)}${slider('ta', 'חוזק גזירה של הדבק (דוגמה)', ltr(`${num(st.ta, 0)} MPa`), [5, 50], 1, st.ta)}`;
  const results = (r) => {
    const cap = capacity(G()), naive = st.ta * st.b * st.L, ok = r.max <= st.ta;
    return `<div class="pg-status ${ok ? (r.max > 0.8 * st.ta ? 'warn' : 'good') : 'bad'}">${ok ? `מחזיק: בקצה ${ltr(`τmax = ${num(r.max, 1)} MPa`)} מתוך ${ltr(`${num(st.ta, 0)} MPa`)}.` : `הדבק יתחיל להיקרע מהקצוות: ${ltr(`τmax = ${num(r.max, 1)} MPa > ${num(st.ta, 0)}`)}.`}</div>
    <div class="pg-max"><div><span>מאמץ ממוצע</span><b>${ltr(`τavg = P/(bL) = ${num(r.avg, 1)} MPa`)}</b></div><div><span>מאמץ בקצה</span><b>${ltr(`τmax = ${num(r.max, 1)} MPa (×${num(r.max / r.avg, 2)})`)}</b></div>
      <div><span>חוזק החיבור</span><b>${ltr(si(cap, 'N'))}</b></div><div><span>חישוב "נאיבי" τ·b·L</span><b>${ltr(si(naive, 'N'))}</b></div></div>
    <p class="small">${ltr('ω = √(2G/(h·E·t))')} קובע באיזה מרחק מהקצה העומס "נגמר". האורך האפקטיבי הוא בערך ${ltr(`3/ω ≈ ${num(3 / r.w, 0)} mm`)} מכל קצה. מעבר לזה החוזק שואף ל-${ltr('2·b·τa/ω')}, ולכן במקום להאריך חפיפה עדיף להרחיב (${ltr('b')}), להעבות פח, או להחליש את הקצוות (הקצעה, scarf joint).</p>
    <p class="small"><b>מה כדאי לנסות:</b> הארך את החפיפה מ-25 ל-100 mm: העומס המותר כמעט לא זז, ובגרף התחתון ה"נאיבי" ממשיך לעלות. החלף לפלדה: הפח פחות נמתח והחלוקה אחידה יותר. העבה את שכבת הדבק: השיא יורד (אבל דבק עבה מדי חלש יותר במציאות).</p>
    <p class="small muted">מודל Volkersen: גזירה בדבק בלבד, פחים זהים במתיחה. הוא מתעלם מכיפוף החפיפה וממאמצי הקילוף (peel) בקצוות, שבחיבור חופף אמיתי הם לרוב הגורם לכשל (מודל Goland-Reissner). ${ltr('G')} וחוזק הדבק הם דוגמה: מגיליון הנתונים של הדבק. המקור: ${SRC_GL}.</p>`;
  };
  const refresh = (full = true) => {
    const r = lap(G()); dv.innerHTML = drawing(r);
    const xs = [], ys = [], av = []; for (let i = 0; i <= 80; i++) { const x = -st.L / 2 + (st.L * i) / 80; xs.push(x); ys.push(r.tau(x)); av.push(r.avg); }
    tv.innerHTML = plot({ xs, series: [{ ys, col: COL.s, label: 'τ(x)' }, { ys: av, col: COL.v, label: 'ממוצע', dash: '5 3', w: 1.2 }], units: { x: 'x [mm]', l: 'τ [MPa]' }, H: 110 });
    const Ls = [], cp = [], nv = []; for (let i = 0; i <= 60; i++) { const L = (120 * i) / 60; Ls.push(L); cp.push(capacity(G({ L })) / 1000); nv.push((st.ta * st.b * L) / 1000); }
    const top = Math.max(...cp) * 1.6; cv.innerHTML = plot({ xs: Ls, series: [{ ys: cp, col: COL.p, label: 'Volkersen' }, { ys: nv.map((v) => Math.min(v, top)), col: 'var(--muted)', label: 'נאיבי', dash: '4 3', w: 1.2 }], units: { x: 'L [mm]', l: 'חוזק [kN]' }, marks: [{ x: st.L, label: 'עכשיו', col: COL.i }], H: 110 });
    out.innerHTML = results(r);
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  refresh();
  root.addEventListener('click', (ev) => { const b = ev.target.closest('[data-act="mat"]'); if (!b) return; st.mat = b.dataset.v; root.querySelectorAll('[data-act="mat"]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.v === st.mat))); save(); refresh(); });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['P', 'L', 'b', 't', 'h', 'G', 'ta'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
