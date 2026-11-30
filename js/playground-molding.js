// playground-molding.js: the playground's injection-moulding mode. A wall between the two mould halves cooling
// over time: a colour map across the thickness, the temperature profile with the ejection temperature, the
// cooling time, cooling time against wall thickness, and the clamp force. Math: js/molding.js (tests/molding-cases.mjs).
import { coolTime, temp, clampTonnes, SRC_MD } from './molding.js';
import { ltr, num, text, slider, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-molding-v1';
const defaults = () => ({ s: 2, a: 0.1, Tm: 240, Tw: 50, Te: 90, f: 0.5, A: 100, p: 300 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  clamp();
}
const clamp = () => { st.Tw = Math.min(st.Tw, st.Te - 5); st.Te = Math.min(st.Te, st.Tm - 5); };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const G = () => ({ s: st.s, a: st.a, Tm: st.Tm, Tw: st.Tw, Te: st.Te });
const colorOf = (T) => { const u = Math.max(0, Math.min(1, (T - st.Tw) / (st.Tm - st.Tw))); return `hsl(${(240 * (1 - u)).toFixed(0)}, 75%, 50%)`; };

function drawing(tc, t) {
  const W = 360, H = 150, x0 = 30, x1 = 330, yc = 75, wh = 34 + st.s * 10, n = 30, center = temp({ ...G(), x: 0, t });
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="קיר פלסטיק מתקרר בתבנית">`;
  s += `<rect x="${x0}" y="${yc - wh / 2 - 26}" width="${x1 - x0}" height="26" fill="var(--muted)" opacity="0.55"/><rect x="${x0}" y="${yc + wh / 2}" width="${x1 - x0}" height="26" fill="var(--muted)" opacity="0.55"/>`;
  for (let i = 0; i < n; i++) { const xm = -st.s / 2 + (st.s * (i + 0.5)) / n; s += `<rect x="${x0}" y="${(yc - wh / 2 + (wh * i) / n).toFixed(1)}" width="${x1 - x0}" height="${(wh / n + 0.6).toFixed(1)}" fill="${colorOf(temp({ ...G(), x: xm, t }))}"/>`; }
  for (const y of [yc - wh / 2 - 13, yc + wh / 2 + 13]) for (let x = x0 + 30; x < x1; x += 60) s += `<circle cx="${x}" cy="${y}" r="5" fill="${COL.v}" opacity="0.8"/>`;
  s += text(x0 + 4, yc - wh / 2 - 32, 'תבנית (תעלות קירור)', 'var(--muted)', 'start') + text(x1, H - 2, `t = ${num(t, 1)} s`, '', 'end');
  s += text(W / 2 + 10, H - 2, 'במרכז', 'var(--muted)', 'end') + text(W / 2 + 14, H - 2, `${num(center, 0)}°C`, center <= st.Te ? COL.p : COL.s, 'start');
  return s + '</svg>';
}

export function renderMolding(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>🧪 הזרקת פלסטיק: זמן קירור</h2><p class="small muted">ברוב החלקים המוזרקים, החלק הארוך במחזור הוא הקירור: מחכים שמרכז הדופן יתקרר מספיק כדי להוציא את החלק בלי שיתעוות. החום יוצא רק דרך הדפנות לתבנית, ולכן הזמן תלוי בריבוע העובי. זה הכלל הכי חשוב ב-DFM לפלסטיק: דופן דקה ואחידה.</p></div>
    <div class="card pg-stage"><div style="margin-top:22px"><button class="btn" data-act="play">▶ הזרק וקרר</button></div><div id="mdDraw"></div>${slider('f', 'זמן מאז ההזרקה', '', [0, 1.5], 0.005, st.f)}<div id="mdProf"></div></div>
    <div class="card" id="mdEd"></div>
    <div class="card" id="mdRes"></div>`;
  const dv = root.querySelector('#mdDraw'), pf = root.querySelector('#mdProf'), ed = root.querySelector('#mdEd'), out = root.querySelector('#mdRes'), fs = root.querySelector('[data-f="f"]');
  let anim = 0;
  const editor = () => `${slider('s', 'עובי הדופן s', ltr(`${num(st.s, 1)} mm`), [0.5, 6], 0.1, st.s)}${slider('Tm', 'טמפרטורת ההתכה', ltr(`${num(st.Tm, 0)}°C`), [150, 350], 1, st.Tm)}${slider('Tw', 'טמפרטורת התבנית', ltr(`${num(st.Tw, 0)}°C`), [10, 150], 1, st.Tw)}${slider('Te', 'טמפרטורת הוצאה', ltr(`${num(st.Te, 0)}°C`), [40, 200], 1, st.Te)}${slider('a', 'דיפוזיביות תרמית α (דוגמה)', ltr(`${num(st.a, 3)} mm²/s`), [0.05, 0.2], 0.005, st.a)}
    ${slider('A', 'שטח מוקרן של החלק', ltr(`${num(st.A, 0)} cm²`), [5, 2000], 5, st.A)}${slider('p', 'לחץ בחלל (דוגמה)', ltr(`${num(st.p, 0)} bar`), [100, 1000], 10, st.p)}`;
  const results = (tc) => `<div class="pg-status good">זמן קירור ${ltr(`≈ ${num(tc, 1)} s`)}. כוח סגירה נדרש ${ltr(`≈ ${num(clampTonnes(st.p, st.A), 1)} t`)} (טון-כוח).</div>
    <div class="pg-max"><div><span>זמן קירור</span><b>${ltr(`t = s²/(π²α)·ln(4/π·(Tm−Tw)/(Te−Tw))`)}</b></div><div><span>אם הדופן כפולה</span><b>${ltr(`${num(coolTime({ ...G(), s: 2 * st.s }), 1)} s (×4)`)}</b></div>
      <div><span>כוח סגירה</span><b>${ltr(`F = p·A = ${num(clampTonnes(st.p, st.A), 1)} t`)}</b></div><div><span>החלק החם ביותר</span><b>מרכז הדופן</b></div></div>
    <p class="small">למה זה חשוב: דופן עבה באזור אחד (צלע עבה, בליטה מלאה) מאריכה את כל המחזור, ובנוסף מתקררת אחרונה ומתכווצת יותר: שקעים (sink marks), חללים ועיוות. לכן מרוקנים אזורים עבים (coring), שומרים על עובי אחיד, וצלעות עושים דקות מהדופן. כוח הסגירה קובע את גודל המכונה, ולכן את מחיר השעה.</p>
    <p class="small"><b>מה כדאי לנסות:</b> לחץ "הזרק וקרר" וראה את המרכז האדום מתקרר אחרון. הכפל את העובי: הזמן פי 4. קרר את התבנית: הזמן יורד, אבל במציאות תבנית קרה מדי פוגעת בפני השטח ובזרימה.</p>
    <p class="small muted">הולכה חד-ממדית בקיר אחיד, תכונות קבועות, דופן התבנית בטמפרטורה קבועה, בלי השפעת לחץ הדחיסה והתגבשות. ${ltr('α')}, הלחץ בחלל וטמפרטורות התהליך הם דוגמה: את הערכים לוקחים מגיליון הנתונים של החומר ומהמלצות היצרן. המקור: ${SRC_MD}.</p>`;
  const profile = (tc, t) => {
    const xs = [], ys = [], ye = []; for (let i = 0; i <= 60; i++) { const x = -st.s / 2 + (st.s * i) / 60; xs.push(x); ys.push(temp({ ...G(), x, t })); ye.push(st.Te); }
    pf.innerHTML = plot({ xs, series: [{ ys, col: COL.s, label: 'T לאורך העובי' }, { ys: ye, col: COL.p, label: 'הוצאה', dash: '5 3', w: 1.2 }, { ys: xs.map(() => st.Tm), col: 'var(--muted)', label: 'התכה', dash: '2 3', w: 1 }], units: { x: 'x [mm]', l: 'T [°C]' }, H: 120 });
  };
  const show = () => { const tc = coolTime(G()), t = st.f * tc; dv.innerHTML = drawing(tc, t); profile(tc, t); };
  const refresh = (full = true) => {
    clamp(); const tc = coolTime(G()); show(); out.innerHTML = results(tc);
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  const play = () => {
    const id = ++anim, t0 = performance.now();
    const step = (now) => { if (!root.isConnected || id !== anim) return; st.f = Math.min(1.2, ((now - t0) / 3000) * 1.2); fs.value = st.f; show(); if (st.f < 1.2) requestAnimationFrame(step); else { anim = 0; save(); } };
    requestAnimationFrame(step);
  };
  refresh();
  root.addEventListener('click', (ev) => { if (ev.target.closest('[data-act="play"]')) play(); });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['s', 'Tm', 'Tw', 'Te', 'a', 'A', 'p', 'f'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    anim = 0; st[f] = v; save(); if (f === 'f') show(); else refresh(false);
  });
}
