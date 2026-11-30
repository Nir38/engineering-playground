// playground-inertia.js: the playground's motor-and-gear sizing mode. A motor drives a load disk through a gear
// pair and repeats a point-to-point move: the required motor torque and speed for the chosen ratio, the best
// ratio, the inertia ratio, and torque against ratio with the motor's torque and speed limits.
// Math: js/inertia.js (tests/inertia-cases.mjs).
import { profile, torque, nOpt, nBest, SRC_IN } from './inertia.js';
import { ltr, num, text, slider, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-inertia-v1';
const defaults = () => ({ JM: 1, JL: 100, th: 180, t: 0.2, TL: 0, n: 5, Tpk: 1.5, rpm: 3000 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const S = () => { const p = profile((st.th * Math.PI) / 180, st.t), g = { JM: st.JM * 1e-4, JL: st.JL * 1e-4, TL: st.TL, alpha: p.alpha }; return { p, g, T: torque({ ...g, n: st.n }), wM: st.n * p.wPeak, nb: nBest(g), nmaxSpeed: ((st.rpm * 2 * Math.PI) / 60) / p.wPeak }; };

function drawing(c, thL) {
  const W = 360, H = 160, cy = 80, r1 = 16, r2 = Math.min(48, r1 * st.n), xm = 60, x1 = 120, x2 = x1 + r1 + r2 + 2, xl = Math.min(W - 34, x2 + r2 + 36);
  const spoke = (x, r, a, col) => `<line x1="${x}" y1="${cy}" x2="${(x + r * Math.cos(a)).toFixed(1)}" y2="${(cy - r * Math.sin(a)).toFixed(1)}" stroke="${col}" stroke-width="3.5" stroke-linecap="round"/><circle cx="${(x + r * 0.8 * Math.cos(a)).toFixed(1)}" cy="${(cy - r * 0.8 * Math.sin(a)).toFixed(1)}" r="3.5" fill="${col}"/>`;
  const thM = -st.n * thL, okT = c.T <= st.Tpk, okS = c.wM <= (st.rpm * 2 * Math.PI) / 60;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="מנוע, תמסורת ועומס">`;
  s += `<line x1="${xm + 16}" y1="${cy}" x2="${x1}" y2="${cy}" stroke="var(--muted)" stroke-width="4"/><line x1="${x2}" y1="${cy}" x2="${xl}" y2="${cy}" stroke="var(--muted)" stroke-width="4"/>`;
  s += `<rect x="${xm - 36}" y="${cy - 26}" width="52" height="52" rx="6" fill="${okT && okS ? COL.v : COL.s}" opacity="0.45" stroke="${okT && okS ? COL.v : COL.s}"/>`;
  s += `<circle cx="${x1}" cy="${cy}" r="${r1}" fill="${COL.i}" opacity="0.5" stroke="${COL.i}"/><circle cx="${x2}" cy="${cy}" r="${r2}" fill="${COL.i}" opacity="0.35" stroke="${COL.i}"/><circle cx="${xl}" cy="${cy}" r="28" fill="${COL.p}" opacity="0.35" stroke="${COL.p}"/>`;
  s += spoke(x1, r1, thM, 'var(--text)') + spoke(x2, r2, thL, 'var(--text)') + spoke(xl, 28, thL, 'var(--text)');
  s += text(xm - 10, cy + 44, 'מנוע', '', 'middle') + text(x2, H - 6, `n = ${num(st.n, 1)}`, '', 'middle') + text(xl, cy + 46, 'עומס', COL.p, 'middle');
  return s + '</svg>';
}

export function renderInertia(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>⚙ בחירת מנוע ויחס תמסורת</h2><p class="small muted">כדי להזיז עומס מהר (רובוט, שולחן סיבובי, ציר במכונה), המנוע צריך להאיץ גם את העומס וגם את עצמו. תמסורת מקטינה את האינרציה של העומס כפי שהמנוע "מרגיש" אותה (פי ${ltr('n²')}), אבל מכריחה את המנוע להסתובב ולהאיץ פי ${ltr('n')} יותר. יש יחס אחד שבו המנוע צריך הכי מעט מומנט.</p></div>
    <div class="card pg-stage"><div id="inDraw" style="margin-top:22px"></div><div id="inPlot"></div></div>
    <div class="card" id="inEd"></div>
    <div class="card" id="inRes"></div>`;
  const dv = root.querySelector('#inDraw'), pv = root.querySelector('#inPlot'), ed = root.querySelector('#inEd'), out = root.querySelector('#inRes');
  const editor = () => `${slider('n', 'יחס תמסורת n', ltr(num(st.n, 1)), [1, 50], 0.1, st.n)}${slider('JL', 'אינרציית העומס JL', ltr(`${num(st.JL, 1)} kg·cm²`), [1, 2000], 1, st.JL)}${slider('JM', 'אינרציית הרוטור JM', ltr(`${num(st.JM, 2)} kg·cm²`), [0.05, 20], 0.05, st.JM)}
    ${slider('th', 'זווית התנועה של העומס', ltr(`${num(st.th, 0)}°`), [10, 720], 5, st.th)}${slider('t', 'זמן התנועה', ltr(`${num(st.t, 2)} s`), [0.05, 2], 0.01, st.t)}${slider('TL', 'מומנט עומס קבוע (חיכוך)', ltr(`${num(st.TL, 2)} N·m`), [0, 20], 0.05, st.TL)}
    ${slider('Tpk', 'מומנט שיא של המנוע', ltr(`${num(st.Tpk, 2)} N·m`), [0.1, 20], 0.05, st.Tpk)}${slider('rpm', 'מהירות מרבית של המנוע', ltr(`${num(st.rpm, 0)} rpm`), [500, 10000], 50, st.rpm)}`;
  const results = (c) => {
    const rpmM = (c.wM * 60) / (2 * Math.PI), okT = c.T <= st.Tpk, okS = rpmM <= st.rpm, ratio = st.JL / (st.n * st.n * st.JM);
    const msg = okT && okS ? `המנוע מספיק: ${ltr(`${num(c.T, 2)} N·m`)} מתוך ${ltr(num(st.Tpk, 2))}, ${ltr(`${num(rpmM, 0)} rpm`)} מתוך ${ltr(num(st.rpm, 0))}.` : !okT ? `חסר מומנט: נדרש ${ltr(`${num(c.T, 2)} N·m`)}, למנוע יש ${ltr(num(st.Tpk, 2))}.` : `המנוע צריך להסתובב ${ltr(`${num(rpmM, 0)} rpm`)}, מעל המקסימום שלו. הקטן את היחס.`;
    return `<div class="pg-status ${okT && okS ? 'good' : 'bad'}">${msg}</div>
    <div class="pg-max"><div><span>יחס אופטימלי (בלי עומס)</span><b>${ltr(`n* = √(JL/JM) = ${num(nOpt(c.g.JM, c.g.JL), 1)}`)}</b></div><div><span>יחס עם מומנט מינימלי (עם העומס)</span><b>${ltr(num(c.nb, 1))}</b></div>
      <div><span>יחס אינרציה מוחזר</span><b>${ltr(`JL/(n²·JM) = ${num(ratio, 2)}`)}</b></div><div><span>תאוצת העומס</span><b>${ltr(`α = 4θ/t² = ${num(c.p.alpha, 0)} rad/s²`)}</b></div></div>
    <p class="small">${ltr('TM = (JM·n + JL/n)·α + TL/n')}: האיבר הראשון (הרוטור) גדל עם ${ltr('n')}, השני (העומס) קטן. המינימום הוא כשהאינרציה המוחזרת של העומס שווה לאינרציית הרוטור. בפועל בוחרים לעתים יחס קטן יותר בגלל מגבלת המהירות של המנוע. יחס אינרציה קטן גם עוזר לבקר להיות יציב ומדויק, ולכן יצרני סרוו ממליצים על תחום מסוים בקטלוג שלהם.</p>
    <p class="small"><b>מה כדאי לנסות:</b> גרור את ${ltr('n')} סביב הנקודה הירוקה בגרף: המומנט עולה משני הצדדים. קצר את זמן התנועה בחצי: המומנט פי 4. הוסף חיכוך: היחס הטוב זז למעלה. אם הקו של מגבלת המהירות משמאל לנקודה האופטימלית, המהירות היא שקובעת.</p>
    <p class="small muted">תמסורת אידיאלית בלי אינרציה, בלי איבודים ובלי חופש, פרופיל משולש (בלי שלב מהירות קבועה), עומס קשיח. בבחירה אמיתית בודקים גם מומנט RMS לחימום המנוע. המקור: ${SRC_IN}.</p>`;
  };
  const plotIt = (c) => {
    const top = Math.max(30, 3 * c.nb, st.n * 1.3), xs = [], ys = []; for (let i = 0; i <= 120; i++) { const n = 1 + ((top - 1) * i) / 120; xs.push(n); ys.push(torque({ ...c.g, n })); }
    const cap = Math.max(st.Tpk * 2, Math.min(...ys) * 3);
    pv.innerHTML = plot({ xs, series: [{ ys: ys.map((v) => Math.min(v, cap)), col: COL.v, label: 'מומנט נדרש' }, { ys: xs.map(() => st.Tpk), col: COL.s, label: 'שיא המנוע', dash: '5 3', w: 1.2 }], units: { x: 'n', l: 'T [N·m]' }, marks: [{ x: st.n, label: 'עכשיו', col: COL.i }, { x: c.nb, label: '', col: COL.p }, ...(c.nmaxSpeed < top ? [{ x: c.nmaxSpeed, label: 'מהירות', col: COL.s }] : [])], H: 130 });
  };
  let c = S(), t0 = performance.now();
  const tick = (now) => {
    if (!root.isConnected) return;
    const cyc = st.t * 2 + 0.6, u = ((now - t0) / 1000) % cyc, T = st.t, th = (st.th * Math.PI) / 180, a = c.p.alpha;
    const pos = (x) => (x <= T / 2 ? 0.5 * a * x * x : x <= T ? th - 0.5 * a * (T - x) ** 2 : th);
    const thL = u <= T + 0.3 ? pos(Math.min(u, T)) : th - pos(Math.min(u - T - 0.3, T));
    dv.innerHTML = drawing(c, thL); requestAnimationFrame(tick);
  };
  const refresh = (full = true) => {
    c = S(); plotIt(c); out.innerHTML = results(c);
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  refresh(); requestAnimationFrame(tick);
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['n', 'JL', 'JM', 'th', 't', 'TL', 'Tpk', 'rpm'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
