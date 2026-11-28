// playground-cam.js: the playground's cam mode. A rise–dwell–fall–dwell disk cam with a radial follower,
// turning, its profile drawn from the chosen motion law, and the s, v, a, j diagrams with the peaks in real
// units at the chosen speed. Math: js/cam.js (tests/cam-cases.mjs).
import { follower, LAWS, SRC_CAM } from './cam.js';
import { ltr, num, text, slider, chips, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-cam-v1';
const defaults = () => ({ law: 'cyc', h: 20, b1: 90, d1: 60, b2: 90, Rb: 40, rpm: 300, run: true });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!LAWS[st.law]) st.law = 'cyc'; clamp();
}
function clamp() { st.b1 = Math.min(180, Math.max(30, st.b1)); st.b2 = Math.min(180, Math.max(30, st.b2)); st.d1 = Math.max(0, Math.min(360 - st.b1 - st.b2, st.d1)); st.h = Math.min(50, Math.max(2, st.h)); st.Rb = Math.min(80, Math.max(15, st.Rb)); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const F = (t) => follower(st.law, st.h, st.b1, st.d1, st.b2, t);

function camSvg(theta) {
  const W = 360, H = 230, cx = 130, cy = 140, k = 1.4 / Math.max(1, (st.Rb + st.h) / 60);
  let p = '';
  for (let phi = 0; phi < 360; phi += 3) { const r = (st.Rb + F(phi).s) * k, a = ((90 + phi - theta) * Math.PI) / 180; p += `${(cx + r * Math.cos(a)).toFixed(1)},${(cy - r * Math.sin(a)).toFixed(1)} `; }
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="זיזה מסתובבת עם עוקב">`;
  s += `<polygon points="${p}" fill="${COL.i}" fill-opacity="0.3" stroke="${COL.i}" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${(st.Rb * k).toFixed(1)}" fill="none" stroke="var(--muted)" stroke-dasharray="4 3"/><circle cx="${cx}" cy="${cy}" r="4" fill="var(--text)"/>`;
  const f = F(theta), ty = cy - (st.Rb + f.s) * k;
  s += `<rect x="${cx - 5}" y="${ty - 70}" width="10" height="70" fill="var(--surface-2)" stroke="var(--text)"/><circle cx="${cx}" cy="${ty - 4}" r="5" fill="${COL.v}"/>`;
  s += `<rect x="${cx - 14}" y="12" width="28" height="8" fill="var(--muted)" opacity="0.5"/>`;
  s += text(250, 50, `s = ${num(f.s, 1)} mm`, COL.v, 'middle') + text(250, 72, f.seg === 'rise' ? 'עלייה' : f.seg === 'fall' ? 'ירידה' : 'השהיה', 'var(--muted)', 'middle') + text(250, 94, `θ = ${num(((theta % 360) + 360) % 360, 0)}°`, '', 'middle');
  return s + '</svg>';
}

export function renderCam(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>◔ זיזים ותנועת עוקב</h2><p class="small muted">זיזה (cam) מסתובבת ודוחפת עוקב: עולה, נח, יורד, נח. הצורה של חוק התנועה קובעת את התאוצה, ולכן את הכוחות, הרעידות והרעש. הכלל החשוב: התאוצה צריכה להיות רציפה לאורך כל הסיבוב.</p></div>
    <div class="card pg-stage"><div id="cmDraw" style="margin-top:22px"></div><div class="chips"><button class="chip" data-act="run">${st.run ? '⏸ עצור' : '▶ סובב'}</button></div><div id="cmS"></div><div id="cmA"></div></div>
    <div class="card" id="cmEd"></div>
    <div class="card" id="cmRes"></div>`;
  const dv = root.querySelector('#cmDraw'), sv = root.querySelector('#cmS'), av = root.querySelector('#cmA'), ed = root.querySelector('#cmEd'), out = root.querySelector('#cmRes');
  const editor = () => `${chips(Object.entries(LAWS).map(([k, l]) => [k, l.name]), st.law, 'law')}
    ${slider('h', 'גובה ההרמה h', ltr(`${num(st.h, 0)} mm`), [2, 50], 1, st.h)}${slider('b1', 'זווית העלייה β1', ltr(`${num(st.b1, 0)}°`), [30, 180], 5, st.b1)}${slider('d1', 'השהיה למעלה', ltr(`${num(st.d1, 0)}°`), [0, 300], 5, st.d1)}${slider('b2', 'זווית הירידה β2', ltr(`${num(st.b2, 0)}°`), [30, 180], 5, st.b2)}
    ${slider('Rb', 'רדיוס בסיס', ltr(`${num(st.Rb, 0)} mm`), [15, 80], 1, st.Rb)}${slider('rpm', 'מהירות', ltr(`${num(st.rpm, 0)} rpm`), [10, 3000], 10, st.rpm)}`;
  const results = () => {
    const w = (st.rpm * 2 * Math.PI) / 60; let vm = 0, am = 0, jm = 0;
    for (let t = 0; t < 360; t += 0.5) { const f = F(t); vm = Math.max(vm, Math.abs(f.v)); am = Math.max(am, Math.abs(f.a)); jm = Math.max(jm, Math.abs(f.j)); }
    const ok = st.law === 'cyc' || st.law === 'p345';
    return `<div class="pg-status ${ok ? 'good' : 'bad'}">${ok ? 'החוק עומד בכלל היסודי: התאוצה רציפה, והמעבר להשהיות חלק.' : st.law === 'cv' ? 'מהירות קבועה: בתחילת העלייה ובסופה המהירות קופצת, כלומר תאוצה אינסופית (מכה). מתאים רק במהירות נמוכה מאוד.' : 'הרמוני פשוט: התאוצה קופצת בכניסה להשהיה ובצאת ממנה (טלטלה אינסופית), וזה יוצר רעידות ורעש. בלי השהיות הוא דווקא טוב.'}</div>
      <div class="pg-max"><div><span>מהירות מקסימלית</span><b>${ltr(`${num((vm * w) / 1000, 3)} m/s`)}</b></div><div><span>תאוצה מקסימלית</span><b>${st.law === 'cv' ? 'אינסופית בקצוות' : ltr(`${num((am * w * w) / 1000, 1)} m/s²`)}</b></div>
        <div><span>טלטלה (jerk) מקסימלית</span><b>${ok ? ltr(`${num((jm * w ** 3) / 1000, 0)} m/s³`) : 'אינסופית'}</b></div></div>
      <p class="small">התאוצה עולה עם ${ltr('ω²')}: הכפלת המהירות מכפילה פי 4 את הכוח על העוקב (${ltr('F = m·a')}). ולכן במכונות מהירות בוחרים חוק עם תאוצה רציפה. ציקלואידי ו-3-4-5 שניהם טובים: 3-4-5 נותן תאוצה שיא קצת נמוכה יותר, וציקלואידי נותן טלטלה רציפה יותר.</p>
      <p class="small"><b>מה כדאי לנסות:</b> השווה "הרמוני פשוט" ל"ציקלואידי" בגרף התאוצה: בקצוות של ההרמוני יש קפיצה. קצר את זווית העלייה: התאוצה עולה בריבוע. אפס את ההשהיה: עם הרמוני פשוט העלייה והירידה מתחברות בצורה חלקה.</p>
      <p class="small muted">עוקב רדיאלי עם קצה חד, ופרופיל הזיזה ${ltr('r = Rb + s(θ)')}. בעוקב עם גלגלת בודקים גם זווית לחץ ורדיוס עקמומיות, שלא מוצגים כאן. המקור: ${SRC_CAM}.</p>`;
  };
  let th = 0, last = 0;
  const graphs = () => {
    const xs = [], s = [], v = [], a = []; for (let t = 0; t <= 360; t += 2) { const f = F(t); xs.push(t); s.push(f.s); v.push(f.v); a.push(f.a); }
    sv.innerHTML = plot({ xs, series: [{ ys: s, col: COL.v, label: 's [mm]' }, { ys: v, col: COL.p, label: 'v [mm/rad]', axis: 'r' }], units: { x: 'θ [°]', l: 'mm', r: 'mm/rad' }, H: 120, cursor: ((th % 360) + 360) % 360 });
    av.innerHTML = plot({ xs, series: [{ ys: a, col: COL.s, label: 'a [mm/rad²]' }], units: { x: 'θ [°]', l: 'mm/rad²' }, H: 110, sym: true, cursor: ((th % 360) + 360) % 360 });
  };
  const refresh = (full = true) => { clamp(); dv.innerHTML = camSvg(th); graphs(); out.innerHTML = results(); if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); } };
  const tick = (t) => { if (!root.isConnected) return; if (st.run && last) { th = (th + Math.min(0.05, (t - last) / 1000) * 60) % 360; dv.innerHTML = camSvg(th); } last = t; requestAnimationFrame(tick); };
  refresh(); requestAnimationFrame(tick);
  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'run') { st.run = !st.run; b.textContent = st.run ? '⏸ עצור' : '▶ סובב'; save(); return; }
    if (b.dataset.act === 'law') { st.law = b.dataset.v; save(); refresh(); }
  });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['h', 'b1', 'd1', 'b2', 'Rb', 'rpm'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
