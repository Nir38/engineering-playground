// playground-snapfit.js: the playground's snap-fit mode. A plastic cantilever latch with a hook: slide the mating
// lip in (slider or animation), watch the arm bend over the ramp and snap behind the lip, the push force along the
// way, the root strain against the material's allowed strain, and the pull-out force or locking.
// Math: js/snapfit.js (tests/snapfit-cases.mjs).
import { snap, force, wedge, SRC_SF } from './snapfit.js';
import { ltr, num, text, arrow, slider, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-snapfit-v1';
const defaults = () => ({ L: 20, h: 2, b: 6, y: 1.5, E: 2300, eps: 2, mu: 0.5, aIn: 30, aOut: 80, u: 0.35 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const S = () => snap({ L: st.L, h: st.h, b: st.b, y: st.y, E: st.E, eps: st.eps / 100, mu: st.mu, aIn: st.aIn, aOut: st.aOut });
const ramp = () => st.y / Math.tan((st.aIn * Math.PI) / 180), LIP = 3;
const travel = () => Math.ceil(ramp() + LIP + 1.5); // mm of lip travel shown, from first contact to past the snap
// lip travel x [mm] from first contact → deflection d [mm], push force [N], phase
function at(x) {
  const r = ramp(), P = (d) => force({ b: st.b, h: st.h, L: st.L, E: st.E, y: d });
  if (x <= 0) return { d: 0, W: 0, ph: 0 };
  if (x <= r) { const d = x * Math.tan((st.aIn * Math.PI) / 180); return { d, W: wedge(P(d), st.mu, st.aIn), ph: 1 }; }
  if (x <= r + LIP) return { d: st.y, W: st.mu * P(st.y), ph: 2 };
  return { d: 0, W: 0, ph: 3 };
}

function drawing(r, x) {
  const W = 360, H = 200, x0 = 40, yTop = 70, sc = Math.min(12, 230 / (st.L + 4)), th = Math.max(5, Math.min(30, st.h * sc)), hk = Math.min(24, st.y * sc);
  const { d, ph } = at(x), dPix = (d / st.y) * hk, xr = x0 + st.L * sc, rp = ramp() * sc, ret = (st.y / Math.tan((st.aOut * Math.PI) / 180)) * sc, xa = xr - rp;
  const v = (X) => { const s = (X - x0) / (st.L * sc); return -dPix * s * s * (3 - s) / 2; };
  const strained = (d / st.y) * r.eps > st.eps / 100;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="תפס snap-fit">`;
  s += `<rect x="${x0 - 22}" y="${yTop - 34}" width="22" height="${th + 90}" fill="var(--muted)" opacity="0.5"/>`;
  let top = '', bot = ''; for (let i = 0; i <= 30; i++) { const X = x0 + (st.L * sc * i) / 30; top += `${X.toFixed(1)},${(yTop + v(X)).toFixed(1)} `; bot = `${X.toFixed(1)},${(yTop + th + v(X)).toFixed(1)} ` + bot; }
  s += `<polygon points="${top}${bot}" fill="${strained ? COL.s : COL.v}" opacity="0.75"/>`;
  const dy = v(xr), by = yTop + th + dy;
  s += `<polygon points="${(xa - ret).toFixed(1)},${by.toFixed(1)} ${xa.toFixed(1)},${(by + hk).toFixed(1)} ${xr.toFixed(1)},${by.toFixed(1)}" fill="${strained ? COL.s : COL.v}" opacity="0.75"/>`;
  // mating lip: its leading edge has moved x mm past the ramp end
  const lead = xr - x * sc, lipTop = yTop + th; // the lip's top is level with the arm's underside: the hook overlaps it by y
  s += `<rect x="${lead.toFixed(1)}" y="${lipTop.toFixed(1)}" width="${(LIP * sc).toFixed(1)}" height="40" fill="${COL.i}" opacity="0.55" stroke="${COL.i}"/>`;
  s += `<rect x="${(lead + LIP * sc).toFixed(1)}" y="${(lipTop + 28).toFixed(1)}" width="${Math.max(0, W - lead - LIP * sc).toFixed(1)}" height="12" fill="${COL.i}" opacity="0.35"/>`;
  if (ph === 1 || ph === 2) s += arrow(lead + LIP * sc + 34, lipTop + 18, lead + LIP * sc + 6, lipTop + 18, COL.s, 2.2, 6);
  s += text(x0 + 6, yTop + th + 34, 'זרוע התפס', 'var(--muted)', 'start') + text(W - 8, H - 8, 'החלק השני', COL.i, 'end');
  s += text(x0 + 4, 24, ['לפני מגע', 'עולה על השיפוע', 'מחליק מעל השפה', '✓ ננעל: נקישה'][ph], ph === 3 ? COL.p : '', 'start');
  if (d > 0) s += text(x0 + 4, 44, `y = ${num(d, 2)} mm`, 'var(--muted)', 'start');
  return s + '</svg>';
}

export function renderSnapfit(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>🧷 תפס פלסטיק (snap-fit)</h2><p class="small muted">כמעט כל מארז פלסטיק נסגר בתפסים: זרוע קטנה עם וו בקצה. בהרכבה השיפוע מכופף את הזרוע, ואחרי השפה היא קופצת חזרה ונועלת. השאלה בתכן: האם הכיפוף לא שובר את הזרוע (מעוות בשורש), וכמה כוח צריך להרכיב ולפרק.</p></div>
    <div class="card pg-stage"><div style="margin-top:22px"><button class="btn" data-act="go">▶ הרכב</button></div><div id="sfDraw"></div>${slider('u', 'מיקום ההרכבה', '', [0, 1], 0.005, st.u)}<div id="sfPlot"></div></div>
    <div class="card" id="sfEd"></div>
    <div class="card" id="sfRes"></div>`;
  const dv = root.querySelector('#sfDraw'), pv = root.querySelector('#sfPlot'), ed = root.querySelector('#sfEd'), out = root.querySelector('#sfRes'), us = root.querySelector('[data-f="u"]');
  let anim = 0;
  const editor = () => `${slider('L', 'אורך הזרוע L', ltr(`${num(st.L, 1)} mm`), [5, 60], 0.5, st.L)}${slider('h', 'עובי בשורש h', ltr(`${num(st.h, 2)} mm`), [0.5, 5], 0.05, st.h)}${slider('b', 'רוחב b', ltr(`${num(st.b, 1)} mm`), [2, 20], 0.5, st.b)}${slider('y', 'גובה הוו (כמה צריך להתכופף) y', ltr(`${num(st.y, 2)} mm`), [0.2, 5], 0.05, st.y)}
    ${slider('E', 'מודול סקנטי E (דוגמה)', ltr(`${num(st.E, 0)} MPa`), [500, 10000], 50, st.E)}${slider('eps', 'מעוות מותר (דוגמה)', ltr(`${num(st.eps, 1)}%`), [0.5, 10], 0.1, st.eps)}${slider('mu', 'חיכוך μ', ltr(num(st.mu, 2)), [0, 1], 0.01, st.mu)}${slider('aIn', 'זווית שיפוע ההרכבה', ltr(`${num(st.aIn, 0)}°`), [10, 60], 1, st.aIn)}${slider('aOut', 'זווית פני הנעילה', ltr(`${num(st.aOut, 0)}°`), [30, 90], 1, st.aOut)}`;
  const results = (r) => `<div class="pg-status ${r.ok ? (r.eps > 0.8 * st.eps / 100 ? 'warn' : 'good') : 'bad'}">${r.ok ? `הזרוע עומדת: מעוות בשורש ${ltr(`ε = ${num(r.eps * 100, 2)}%`)} מתוך ${ltr(`${num(st.eps, 1)}%`)} מותר.` : `הזרוע תיסדק או תתעקם: ${ltr(`ε = ${num(r.eps * 100, 2)}% > ${num(st.eps, 1)}%`)}. הארך את הזרוע, הקטן את העובי, או הקטן את הוו.`}</div>
    <div class="pg-max"><div><span>כוח הכיפוף בקצה</span><b>${ltr(`P = ${num(r.P, 1)} N`)}</b></div><div><span>כוח הרכבה מרבי</span><b>${ltr(`${num(r.Win, 1)} N`)}</b></div>
      <div><span>כוח פירוק</span><b>${r.locks ? 'ננעל: לא יוצא בלי לשבור' : ltr(`${num(r.Wout, 1)} N`)}</b></div><div><span>גובה וו מרבי מותר</span><b>${ltr(`y = (2/3)·ε·L²/h = ${num(r.yMax, 2)} mm`)}</b></div></div>
    <p class="small">${ltr('ε = 1.5·y·h/L²')}: המעוות גדל עם העובי ויורד בריבוע האורך. לכן זרוע ארוכה ודקה סולחת. כוח ההרכבה: ${ltr('W = P·(μ + tan α)/(1 − μ·tan α)')}. בפני הנעילה, כש-${ltr('μ·tan α ≥ 1')} (זווית תלולה), התפס לא נפתח במשיכה, רק בשבירה או בכלי. זה טוב לחיבור קבוע ורע לחלק שצריך לפתוח לשירות.</p>
    <p class="small"><b>מה כדאי לנסות:</b> הכפל את האורך: המעוות יורד פי 4 וכוח ההרכבה פי 8. הקטן את זווית פני הנעילה ל-45°: עכשיו אפשר לפרק. הוסף רדיוס בשורש בתכן האמיתי, כי שם ריכוז המאמץ (ראה ${ltr('Kt')}).</p>
    <p class="small muted">זרוע בחתך מלבני קבוע, וו קשיח, מודול סקנטי קבוע. המודול והמעוות המותר הם דוגמה בלבד: לוקחים אותם מגיליון הנתונים של החומר (ומדריכי היצרנים), ובהרכבה חוזרת מתכננים למעוות נמוך יותר. בחלק אמיתי בודקים בניסוי. המקור: ${SRC_SF}.</p>`;
  const plotIt = () => {
    const T = travel(), xs = [], ws = []; for (let i = 0; i <= 120; i++) { const x = (T * i) / 120; xs.push(x); ws.push(at(x).W); }
    pv.innerHTML = plot({ xs, series: [{ ys: ws, col: COL.s, label: 'כוח דחיפה' }], units: { x: 'מהלך [mm]', l: 'W [N]' }, marks: [{ x: st.u * T, label: 'עכשיו', col: COL.i }], H: 120 });
  };
  const draw = (r) => { dv.innerHTML = drawing(r, st.u * travel()); };
  const refresh = (full = true) => {
    const r = S(); draw(r); plotIt(); out.innerHTML = results(r);
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  const go = () => {
    const id = ++anim, t0 = performance.now(), r = S();
    const step = (now) => { if (!root.isConnected || id !== anim) return; st.u = Math.min(1, (now - t0) / 2200); us.value = st.u; draw(r); plotIt(); if (st.u < 1) requestAnimationFrame(step); else { anim = 0; save(); } };
    requestAnimationFrame(step);
  };
  refresh();
  root.addEventListener('click', (ev) => { if (ev.target.closest('[data-act="go"]')) go(); });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['L', 'h', 'b', 'y', 'E', 'eps', 'mu', 'aIn', 'aOut', 'u'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    anim = 0; st[f] = v; save(); if (f === 'u') { draw(S()); plotIt(); } else refresh(false);
  });
}
