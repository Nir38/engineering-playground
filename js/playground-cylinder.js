// playground-cylinder.js: the playground's hydraulic-cylinder mode. A double-acting cylinder: extend, retract
// or regenerative extend, an animated stroke at the real speed (time-capped), force, speed, stroke time and power
// per mode, and the area ratio behind the differences. Math: js/cylinder.js (tests/cylinder-cases.mjs).
import { cyl, SRC_CY } from './cylinder.js';
import { ltr, num, si, text, arrow, slider, chips, COL, go } from './elec-ui.js';

const KEY = 'mh-pg-hcyl-v1';
const MODES = { ext: 'שליפה', ret: 'החזרה', regen: 'שליפה רגנרטיבית' };
const defaults = () => ({ mode: 'ext', D: 50, d: 28, p: 100, Q: 20, L: 300, eta: 0.85, pos: 0 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!MODES[st.mode]) st.mode = 'ext'; clamp();
}
const clamp = () => { st.d = Math.min(st.d, st.D - 5); st.pos = Math.max(0, Math.min(1, st.pos)); };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const C = (mode = st.mode) => cyl({ D: st.D, d: st.d, p: st.p, Q: st.Q, mode });

function drawing(c) {
  const W = 360, H = 175, x0 = 24, x1 = 220, yc = 95, bh = 30 + st.D * 0.2, rh = Math.max(6, (st.d / st.D) * bh), px = x0 + 10 + (x1 - x0 - 30) * st.pos, oil = COL.s, low = COL.v;
  const capHot = st.mode !== 'ret', rodHot = st.mode !== 'ext';
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="צילינדר הידראולי">`;
  s += `<rect x="${x0 + 4}" y="${yc - bh / 2}" width="${px - x0 - 4}" height="${bh}" fill="${capHot ? oil : low}" opacity="${capHot ? 0.45 : 0.2}"/>`;
  s += `<rect x="${px + 14}" y="${yc - bh / 2}" width="${Math.max(0, x1 - px - 14)}" height="${bh}" fill="${rodHot ? oil : low}" opacity="${rodHot ? 0.45 : 0.2}"/>`;
  s += `<rect x="${x0}" y="${yc - bh / 2 - 5}" width="${x1 - x0}" height="${bh + 10}" fill="none" stroke="var(--text)" stroke-width="3"/>`;
  s += `<rect x="${px}" y="${yc - bh / 2}" width="14" height="${bh}" fill="var(--muted)"/><rect x="${px + 14}" y="${yc - rh / 2}" width="${W - 20 - px}" height="${rh}" fill="var(--muted)" opacity="0.85"/>`;
  // ports and flow lines
  const pc = x0 + 14, pr = x1 - 14, yp = yc - bh / 2 - 5;
  s += `<line x1="${pc}" y1="${yp}" x2="${pc}" y2="${yp - 26}" stroke="${capHot ? oil : low}" stroke-width="4"/><line x1="${pr}" y1="${yp}" x2="${pr}" y2="${yp - 26}" stroke="${rodHot ? oil : low}" stroke-width="4"/>`;
  if (st.mode === 'regen') s += `<line x1="${pc}" y1="${yp - 26}" x2="${pr}" y2="${yp - 26}" stroke="${oil}" stroke-width="4"/>` + arrow(pr - 20, yp - 34, pc + 20, yp - 34, oil, 1.6, 6) + text((pc + pr) / 2, yp - 40, 'השמן מהצד של המוט חוזר לצד הראש', 'var(--muted)', 'middle');
  else s += text(pc, yp - 30, st.mode === 'ext' ? 'לחץ' : 'החזר', capHot ? oil : 'var(--muted)', 'middle') + text(pr, yp - 30, st.mode === 'ret' ? 'לחץ' : 'החזר', rodHot ? oil : 'var(--muted)', 'middle');
  const dir = st.mode === 'ret' ? -1 : 1, xa = W - 30;
  s += arrow(xa - 20 * dir, yc + bh / 2 + 22, xa + 20 * dir, yc + bh / 2 + 22, COL.p, 2.5, 7) + text(W - 10, yc + bh / 2 + 40, `F = ${si(c.F, 'N')}`, COL.p, 'end');
  s += text(x0, H - 4, `v = ${num(c.v * 1000, 0)} mm/s`, '', 'start');
  return s + '</svg>';
}

export function renderCylinder(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>🛢 צילינדר הידראולי</h2><p class="small muted">המשאבה דוחפת ספיקה ${ltr('Q')}, והלחץ ${ltr('p')} נבנה לפי העומס. הכוח הוא לחץ כפול שטח, והמהירות היא ספיקה חלקי שטח. מאחר שבצד של המוט השטח קטן יותר, הצילינדר חוזר מהר יותר וחלש יותר ממה שהוא נשלף.</p></div>
    <div class="card pg-stage"><div style="margin-top:22px">${chips(Object.entries(MODES), st.mode, 'mode')}</div><div id="hcDraw"></div><div class="chips"><button class="btn" data-act="run">▶ הפעל מהלך</button></div></div>
    <div class="card" id="hcEd"></div>
    <div class="card" id="hcRes"></div>`;
  const dv = root.querySelector('#hcDraw'), ed = root.querySelector('#hcEd'), out = root.querySelector('#hcRes');
  let anim = 0;
  const editor = () => `${slider('D', 'קוטר הבוכנה D', ltr(`${num(st.D, 0)} mm`), [20, 200], 1, st.D)}${slider('d', 'קוטר המוט d', ltr(`${num(st.d, 0)} mm`), [10, 150], 1, st.d)}${slider('p', 'לחץ p', ltr(`${num(st.p, 0)} bar`), [10, 350], 5, st.p)}${slider('Q', 'ספיקת המשאבה Q', ltr(`${num(st.Q, 1)} L/min`), [1, 200], 0.5, st.Q)}${slider('L', 'מהלך', ltr(`${num(st.L, 0)} mm`), [50, 2000], 10, st.L)}${slider('eta', 'נצילות כוללת (דוגמה)', ltr(`${num(st.eta * 100, 0)}%`), [0.5, 1], 0.01, st.eta)}`;
  const results = (c) => {
    const rows = Object.keys(MODES).map((m) => { const k = C(m); return `<tr${m === st.mode ? ' style="font-weight:700"' : ''}><td>${MODES[m]}</td><td>${ltr(si(k.F, 'N'))}</td><td>${ltr(`${num(k.v * 1000, 0)}`)}</td><td>${ltr(num(st.L / 1000 / k.v, 1))}</td></tr>`; }).join('');
    return `<div class="pg-status good">${MODES[st.mode]}: ${ltr(`F = ${si(c.F, 'N')}`)}, ${ltr(`v = ${num(c.v * 1000, 0)} mm/s`)}, מהלך מלא ב-${ltr(`${num(st.L / 1000 / c.v, 1)} s`)}.</div>
    <div style="overflow-x:auto"><table class="pg-table"><thead><tr><th>מצב</th><th>כוח</th><th>mm/s</th><th>זמן [s]</th></tr></thead><tbody>${rows}</tbody></table></div>
    <div class="pg-max"><div><span>הספק הידראולי</span><b>${ltr(`p·Q = ${num(c.P, 2)} kW`)}</b></div><div><span>הספק מנוע המשאבה</span><b>${ltr(`${num(c.P / st.eta, 2)} kW`)}</b></div>
      <div><span>יחס שטחים</span><b>${ltr(`A/Aa = ${num(c.A / c.Aa, 2)}`)}</b></div><div><span>שטח הראש</span><b>${ltr(`${num(c.A / 100, 1)} cm²`)}</b></div></div>
    <p class="small">בכל המצבים ${ltr('F·v = p·Q')}: אותו הספק, מתחלק אחרת בין כוח למהירות. במעגל רגנרטיבי השמן מצד המוט לא חוזר למכל אלא מצטרף לצד הראש. לכן הצילינדר נשלף מהר (בשטח המוט בלבד), אבל בכוח קטן. משתמשים בזה לגישה מהירה, ועוברים לשליפה רגילה כשנוגעים בעומס.</p>
    <p class="small"><b>מה כדאי לנסות:</b> קבע את המוט לחצי מקוטר הבוכנה ובדוק את היחס בין שליפה להחזרה. הכפל את הלחץ: הכוח כפול, המהירות לא משתנה. הכפל את הספיקה: המהירות כפולה, הכוח לא משתנה. מוט ארוך ודק בשליפה הוא עמוד בלחיצה: בדוק אותו ב-${go('buck', '⇩ קריסה')}.</p>
    <p class="small muted">בלי חיכוך באטמים, בלי נפילות לחץ בצנרת ובשסתומים, ושמן לא דחיס. הנצילות היא דוגמה. המקור: ${SRC_CY}.</p>`;
  };
  const refresh = (full = true) => {
    clamp(); const c = C(); dv.innerHTML = drawing(c); out.innerHTML = results(c);
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  const run = () => {
    const c = C(), real = st.L / 1000 / c.v, dur = Math.min(5, Math.max(0.8, real)) * 1000, dir = st.mode === 'ret' ? -1 : 1, p0 = dir > 0 ? 0 : 1, id = ++anim, t0 = performance.now();
    const step = (now) => { if (!root.isConnected || id !== anim) return; const u = Math.min(1, (now - t0) / dur); st.pos = p0 + dir * u; dv.innerHTML = drawing(c); if (u < 1) requestAnimationFrame(step); else { anim = 0; save(); } };
    requestAnimationFrame(step);
  };
  refresh();
  root.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-act="run"]')) { run(); return; }
    const b = ev.target.closest('[data-act="mode"]'); if (!b) return;
    anim = 0; st.mode = b.dataset.v; root.querySelectorAll('[data-act="mode"]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.v === st.mode))); save(); refresh();
  });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['D', 'd', 'p', 'Q', 'L', 'eta'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    anim = 0; st[f] = v; save(); refresh(false);
  });
}
