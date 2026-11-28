// playground-belt.js: the playground's flat-belt drive. Two pulleys and the belt to scale (tight side red,
// slack side blue, thickness by tension), the wrap angle, tensions, the initial tension needed against slip,
// and the power capacity against belt speed (the centrifugal limit). Math: js/belt.js (tests/belt-cases.mjs).
import { belt, capacity, bestSpeed, SRC_BT } from './belt.js';
import { ltr, num, si, text, slider, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-belt-v1';
const LIM = { d: [40, 300], D: [40, 800], C: [150, 2000], n: [100, 6000], P: [100, 30000], f: [0.1, 0.6], m: [0.05, 1], Fi: [10, 3000] };
const defaults = () => ({ d: 100, D: 300, C: 500, n: 1500, P: 3000, f: 0.3, m: 0.2, Fi: 550 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (Number.isFinite(s[k])) st[k] = s[k]; } catch (e) { /* ignore */ }
  clamp();
}
function clamp() { for (const [k, [a, b]] of Object.entries(LIM)) st[k] = Math.min(b, Math.max(a, st[k])); st.D = Math.max(st.D, st.d); st.C = Math.max(st.C, (st.D + st.d) / 2 + 10); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const B = () => belt(st);

function drawing(b) {
  const W = 360, H = 190, r = st.d / 2, R = st.D / 2, span = st.C + r + R, k = Math.min(300 / span, 150 / (2 * R)), cy = 100;
  const x1 = 30 + r * k, x2 = x1 + st.C * k, s0 = Math.asin((R - r) / st.C);
  // tangent points: the belt leaves each pulley at angle π/2 + s0 (top) and −(π/2 + s0) (bottom) on the small one
  const ang = Math.PI / 2 + s0, tp = (cx, rr, a) => [cx + rr * k * Math.cos(a), cy - rr * k * Math.sin(a)];
  const a1 = tp(x1, r, ang), a2 = tp(x2, R, ang), b1 = tp(x1, r, -ang), b2 = tp(x2, R, -ang);
  const wT = 2 + Math.min(8, (b.F1 / Math.max(b.F1, 1)) * 6), wS = 2 + Math.min(8, Math.max(0.5, (b.F2 / Math.max(b.F1, 1)) * 6));
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="תמסורת רצועה שטוחה">`;
  s += `<line x1="${a1[0].toFixed(1)}" y1="${a1[1].toFixed(1)}" x2="${a2[0].toFixed(1)}" y2="${a2[1].toFixed(1)}" stroke="${COL.v}" stroke-width="${wS.toFixed(1)}"/>`;
  s += `<line x1="${b1[0].toFixed(1)}" y1="${b1[1].toFixed(1)}" x2="${b2[0].toFixed(1)}" y2="${b2[1].toFixed(1)}" stroke="${COL.s}" stroke-width="${wT.toFixed(1)}"/>`;
  s += `<circle cx="${x1}" cy="${cy}" r="${(r * k).toFixed(1)}" fill="var(--surface-2)" stroke="var(--text)" stroke-width="2"/><circle cx="${x2}" cy="${cy}" r="${(R * k).toFixed(1)}" fill="var(--surface-2)" stroke="var(--text)" stroke-width="2"/>`;
  s += `<g id="btSpin1"><line x1="${x1}" y1="${cy}" x2="${x1 + r * k * 0.8}" y2="${cy}" stroke="${COL.i}" stroke-width="2"/></g><g id="btSpin2"><line x1="${x2}" y1="${cy}" x2="${x2 + R * k * 0.8}" y2="${cy}" stroke="${COL.i}" stroke-width="2"/></g>`;
  s += text((a1[0] + a2[0]) / 2, Math.min(a1[1], a2[1]) - 8, `F2 = ${num(b.F2, 0)} N (רפוי)`, COL.v) + text((b1[0] + b2[0]) / 2, Math.max(b1[1], b2[1]) + 16, `F1 = ${num(b.F1, 0)} N (מתוח)`, COL.s);
  s += text(x1, cy + 4, `φ ${num((b.td * 180) / Math.PI, 0)}°`, '', 'middle');
  return { svg: s + '</svg>', x1, x2, cy };
}

export function renderBelt(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>➰ תמסורת רצועה</h2><p class="small muted">רצועה מעבירה מומנט בחיכוך: הצד המושך מתוח (F1) והצד השני רפוי (F2), וההפרש ביניהם מסובב את הגלגלת. כמה הפרש אפשר לקבל בלי החלקה תלוי בחיכוך ובזווית העטיפה על הגלגלת הקטנה, ולכן צריך מתיחה התחלתית.</p></div>
    <div class="card pg-stage"><div id="btDraw" style="margin-top:22px"></div><div id="btPlot"></div></div>
    <div class="card" id="btEd"></div>
    <div class="card" id="btRes"></div>`;
  const dv = root.querySelector('#btDraw'), pv = root.querySelector('#btPlot'), ed = root.querySelector('#btEd'), out = root.querySelector('#btRes');
  const editor = () => `${slider('d', 'גלגלת קטנה (מניעה) d', ltr(`${num(st.d, 0)} mm`), LIM.d, 5, st.d)}${slider('D', 'גלגלת גדולה D', ltr(`${num(st.D, 0)} mm`), LIM.D, 5, st.D)}${slider('C', 'מרחק צירים C', ltr(`${num(st.C, 0)} mm`), LIM.C, 10, st.C)}
    ${slider('n', 'מהירות המנוע', ltr(`${num(st.n, 0)} rpm`), LIM.n, 50, st.n)}${slider('P', 'הספק', ltr(si(st.P, 'W')), LIM.P, 100, st.P)}
    ${slider('f', 'מקדם חיכוך f (הערכה)', ltr(num(st.f, 2)), LIM.f, 0.01, st.f)}${slider('m', 'מסת הרצועה למטר', ltr(`${num(st.m, 2)} kg/m`), LIM.m, 0.01, st.m)}${slider('Fi', 'מתיחה התחלתית Fi', ltr(`${num(st.Fi, 0)} N`), LIM.Fi, 5, st.Fi)}`;
  const results = (b) => `<div class="pg-status ${b.slip ? 'bad' : 'good'}">${b.slip ? `הרצועה מחליקה: צריך הפרש ${ltr(`ΔF = ${num(b.dF, 0)} N`)}, אבל במתיחה הזו אפשר רק ${ltr(`${num(b.dFmax, 0)} N`)}. הגדל את המתיחה ל-${ltr(`Fi ≥ ${num(b.FiNeed, 0)} N`)}, או את זווית העטיפה.` : `הרצועה מעבירה את ההספק בלי החלקה. המתיחה הנדרשת לכל הפחות: ${ltr(`${num(b.FiNeed, 0)} N`)}.`}</div>
    <div class="pg-max"><div><span>מהירות הרצועה</span><b>${ltr(`V = ${num(b.V, 2)} m/s`)}</b></div><div><span>יחס ומהירות יציאה</span><b>${ltr(`${num(b.ratio, 2)} : 1, ${num(b.nOut, 0)} rpm`)}</b></div>
      <div><span>זווית עטיפה (גלגלת קטנה)</span><b>${ltr(`φ = ${num((b.td * 180) / Math.PI, 1)}°`)}</b></div><div><span>אורך הרצועה</span><b>${ltr(`L = ${num(b.L, 0)} mm`)}</b></div>
      <div><span>הפרש מתיחות</span><b>${ltr(`ΔF = 2T/d = ${num(b.dF, 0)} N`)}</b></div><div><span>מתיחה צנטריפוגלית</span><b>${ltr(`Fc = m·V² = ${num(b.Fc, 1)} N`)}</b></div></div>
    <p class="small">${ltr('(F1 − Fc)/(F2 − Fc) = e^(f·φ)')}: היחס בין הצדדים גדל אקספוננציאלית עם החיכוך וזווית העטיפה. לכן מגבלה חשובה היא הגלגלת הקטנה: גלגלות בהבדל גדול וקרובות זו לזו מקטינות את הזווית, וגלגלת מתיחה (idler) מגדילה אותה.</p>
    <p class="small"><b>מה כדאי לנסות:</b> קרב את הגלגלות זו לזו: הזווית יורדת והרצועה מחליקה. הגדל את המהירות מאוד: הכוח הצנטריפוגלי "מרים" את הרצועה מהגלגלת, ויכולת ההעברה יורדת (הגרף). היכולת הגדולה ביותר ב-${ltr(`V ≈ ${num(bestSpeed(st.Fi, st.m), 1)} m/s`)}, כש-${ltr('Fc = Fi/3')}.</p>
    <p class="small muted">רצועה שטוחה פתוחה, מתיחה התחלתית שלא משתנה בזמן הפעולה. מקדם החיכוך ומסת הרצועה הם ערכים לדוגמה, ובפועל לוקחים אותם מהיצרן. ברצועת V החיכוך האפקטיבי גדול יותר בגלל הטריז. המקור: ${SRC_BT}.</p>`;
  let th = 0, last = 0, geo = null;
  const refresh = (full = true) => {
    clamp(); const b = B(), d = drawing(b); geo = d; dv.innerHTML = d.svg;
    const Vb = bestSpeed(st.Fi, st.m), xs = [], ys = []; for (let i = 0; i <= 60; i++) { const V = (Vb * 2 * i) / 60; xs.push(V); ys.push(capacity(st.Fi, st.m, b.ef, V)); }
    pv.innerHTML = plot({ xs, series: [{ ys, col: COL.p, label: 'הספק אפשרי [W]' }, { ys: xs.map(() => st.P), col: COL.s, label: 'נדרש', dash: '4 3', w: 1.2 }], units: { x: 'V [m/s]', l: 'W' }, marks: [{ x: b.V, label: 'עכשיו', col: COL.i }], H: 130 });
    out.innerHTML = results(b);
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  const tick = (t) => {
    if (!root.isConnected) return;
    if (last && geo) { th += Math.min(0.05, (t - last) / 1000) * 120; const g1 = dv.querySelector('#btSpin1'), g2 = dv.querySelector('#btSpin2'); if (g1) g1.setAttribute('transform', `rotate(${th.toFixed(1)} ${geo.x1} ${geo.cy})`); if (g2) g2.setAttribute('transform', `rotate(${(th * st.d / st.D).toFixed(1)} ${geo.x2} ${geo.cy})`); }
    last = t; requestAnimationFrame(tick);
  };
  refresh(); requestAnimationFrame(tick);
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!f || !(f in LIM)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
