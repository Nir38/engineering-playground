// playground-fourbar.js: the playground's four-bar linkage. An animated linkage with the coupler-point path,
// the Grashof class, the transmission angle (red when it is poor), and the output angle and transmission
// angle over a full turn of the crank. Math: js/fourbar.js (tests/fourbar-cases.mjs).
import { grashof, position, crankRange, SRC_FB4 } from './fourbar.js';
import { ltr, num, text, slider, chips, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-fourbar-v1';
const PRESETS = { cr: { name: 'ארכובה-נדנד', L: [7, 2, 6, 5] }, dc: { name: 'ארכובה כפולה', L: [2, 7, 6, 5] }, dr: { name: 'נדנד כפול', L: [7, 6, 2, 5] }, ng: { name: 'לא Grashof', L: [7, 4, 3, 5.5] } };
const KIND = { crankrocker: 'ארכובה-נדנד: הארכובה מסתובבת סיבוב מלא, והנדנד מתנדנד', dcrank: 'ארכובה כפולה: שתי הזרועות מסתובבות סיבוב מלא', drocker: 'נדנד כפול (Grashof): המצמד מסתובב, שתי הזרועות מתנדנדות', nongrashof: 'לא Grashof (נדנד משולש): אף חוליה לא מסתובבת סיבוב מלא', change: 'נקודת שינוי: המנגנון יכול להתיישר לגמרי ולהחליף ענף, וצריך מגבלה מכנית' };
const defaults = () => ({ L1: 7, L2: 2, L3: 6, L4: 5, r: 0.6, a: 40, branch: 1, run: true });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  for (const k of ['L1', 'L2', 'L3', 'L4']) st[k] = Math.min(10, Math.max(1, st[k])); st.r = Math.min(1.5, Math.max(0, st.r)); st.a = Math.min(90, Math.max(-90, st.a)); if (![1, -1].includes(st.branch)) st.branch = 1;
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const pos = (t) => position(st.L1, st.L2, st.L3, st.L4, t, st.branch, { r: st.r, a: st.a });

let range = null, path = [], view = null;
function prepare() {
  range = crankRange(st.L1, st.L2, st.L3, st.L4);
  const arc = range.full ? range.ok : Array.from({ length: Math.max(0, Math.round(range.hi - range.lo)) + 1 }, (_, i) => range.lo + i);
  path = arc.map((t) => pos(t)).filter(Boolean).map((p) => p.P);
  const xs = [0, st.L1, ...path.map((p) => p[0])], ys = [0, ...path.map((p) => p[1])];
  for (const t of range.ok) { const p = pos(t); if (p) { xs.push(p.A[0], p.B[0]); ys.push(p.A[1], p.B[1]); } }
  const x0 = Math.min(...xs) - 0.5, x1 = Math.max(...xs) + 0.5, y0 = Math.min(...ys) - 0.5, y1 = Math.max(...ys) + 0.5, W = 360, H = 240, k = Math.min((W - 20) / (x1 - x0), (H - 30) / (y1 - y0));
  view = { k, X: (x) => 10 + (x - x0) * k + ((W - 20) - (x1 - x0) * k) / 2, Y: (y) => H - 15 - (y - y0) * k - ((H - 30) - (y1 - y0) * k) / 2, W, H };
}
function frame(t) {
  const p = pos(t), { X, Y, W, H } = view;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="מנגנון ארבע חוליות">`;
  if (path.length > 1) s += `<polyline points="${path.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(' ')}${range.full ? ` ${X(path[0][0]).toFixed(1)},${Y(path[0][1]).toFixed(1)}` : ''}" fill="none" stroke="${COL.q}" stroke-width="1.5" stroke-dasharray="3 2"/>`;
  const gnd = (x, y) => `<polygon points="${X(x)},${Y(y)} ${X(x) - 9},${Y(y) + 14} ${X(x) + 9},${Y(y) + 14}" fill="none" stroke="var(--muted)" stroke-width="1.5"/>`;
  s += `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(st.L1)}" y2="${Y(0)}" stroke="var(--muted)" stroke-dasharray="6 4"/>` + gnd(0, 0) + gnd(st.L1, 0);
  if (!p) return s + text(W / 2, 20, 'המנגנון לא נסגר בזווית הזו', COL.s) + '</svg>';
  const bad = p.mu < 40 || p.mu > 140, L = (a, b, col, w) => `<line x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
  s += `<polygon points="${[p.A, p.B, p.P].map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(' ')}" fill="${COL.i}" fill-opacity="0.18" stroke="none"/>`;
  s += L([0, 0], p.A, COL.v, 6) + L(p.A, p.B, COL.i, 6) + L(p.O4, p.B, COL.p, 6) + L(p.A, p.P, COL.i, 1.5) + L(p.B, p.P, COL.i, 1.5);
  for (const q of [[0, 0], p.A, p.B, p.O4]) s += `<circle cx="${X(q[0])}" cy="${Y(q[1])}" r="4.5" fill="var(--surface)" stroke="var(--text)" stroke-width="1.5"/>`;
  s += `<circle cx="${X(p.P[0])}" cy="${Y(p.P[1])}" r="5" fill="${COL.q}"/>`;
  s += text(X(p.B[0]) + 8, Y(p.B[1]) - 6, `μ = ${num(p.mu, 0)}°`, bad ? COL.s : COL.p, 'start') + text(12, 16, `θ2 = ${num(((t % 360) + 360) % 360, 0)}°`, '', 'start');
  return s + '</svg>';
}

export function renderFourbar(root) {
  load(); prepare();
  root.innerHTML = `
    <div class="card pg-intro"><h2>⟲ מנגנון ארבע חוליות</h2><p class="small muted">ארבע חוליות מחוברות במפרקים: קרקע (מקווקו), ארכובה (כחול) שמסובבים, מצמד (כתום) ונדנד (ירוק). המנגנון ממיר סיבוב לתנודה או לתנועה מורכבת. הנקודה הסגולה על המצמד מציירת את עקומת המצמד.</p></div>
    <div class="card pg-stage"><div id="fbDraw" style="margin-top:22px"></div><div class="chips"><button class="chip" data-act="run">${st.run ? '⏸ עצור' : '▶ הפעל'}</button></div><div id="fbPlot"></div></div>
    <div class="card" id="fbEd"></div>
    <div class="card" id="fbRes"></div>`;
  const dv = root.querySelector('#fbDraw'), pv = root.querySelector('#fbPlot'), ed = root.querySelector('#fbEd'), out = root.querySelector('#fbRes');
  const editor = () => `${chips(Object.entries(PRESETS).map(([k, v]) => [k, v.name]), '', 'preset')}
    ${slider('L1', 'קרקע L1', ltr(num(st.L1, 1)), [1, 10], 0.1, st.L1)}${slider('L2', 'ארכובה L2', ltr(num(st.L2, 1)), [1, 10], 0.1, st.L2)}${slider('L3', 'מצמד L3', ltr(num(st.L3, 1)), [1, 10], 0.1, st.L3)}${slider('L4', 'נדנד L4', ltr(num(st.L4, 1)), [1, 10], 0.1, st.L4)}
    <h3 class="pg-h">נקודה על המצמד</h3>${slider('r', 'מרחק מ-A (חלק מ-L3)', ltr(num(st.r, 2)), [0, 1.5], 0.01, st.r)}${slider('a', 'זווית מהמצמד', ltr(`${num(st.a, 0)}°`), [-90, 90], 1, st.a)}
    ${chips([[1, 'ענף פתוח'], [-1, 'ענף מוצלב']], st.branch, 'branch')}`;
  const results = () => {
    const g = grashof(st.L1, st.L2, st.L3, st.L4), mus = range.ok.map((t) => pos(t)).filter(Boolean).map((p) => p.mu), mn = Math.min(...mus), mx = Math.max(...mus), poor = mn < 40 || mx > 140;
    return `<div class="pg-status ${g.kind === 'crankrocker' || g.kind === 'dcrank' ? 'good' : 'warn'}">${KIND[g.kind]}.</div>
      <div class="pg-max"><div><span>תנאי Grashof</span><b>${ltr(`S + L = ${num(g.S + g.L, 2)} ${g.grashof ? '≤' : '>'} P + Q = ${num(g.PQ, 2)}`)}</b></div><div><span>טווח הארכובה</span><b>${range.full ? 'סיבוב מלא' : ltr(`${range.ok.length ? `${range.lo % 360}° … ${range.hi % 360}°` : 'לא נסגר'}`)}</b></div>
      <div><span>זווית העברה (מינ׳ עד מקס׳)</span><b class="${poor ? 'bad' : ''}">${ltr(`${num(mn, 0)}° … ${num(mx, 0)}°`)}</b></div></div>
      <p class="small">${poor ? '<b>זווית העברה גרועה:</b> ' : ''}זווית ההעברה ${ltr('μ')} היא הזווית בין המצמד לנדנד. ב-90° כל הכוח מהמצמד מסובב את הנדנד. כשהיא מתקרבת ל-0° או ל-180°, רוב הכוח רק דוחס את הנדנד לכיוון הציר שלו, והמנגנון "נתקע" ונשחק. כלל אצבע מקובל: לשמור אותה בין כ-40° לכ-140°.</p>
      <p class="small"><b>מה כדאי לנסות:</b> עבור בין ארבעת הסוגים. חוק Grashof: אם סכום הקצרה והארוכה קטן מסכום השתיים האחרות, לפחות חוליה אחת מסתובבת סיבוב מלא, והקצרה קובעת איזו. הזז את נקודת המצמד וראה עקומות שונות: מנגנונים כאלה משמשים להנעת מגבים, מכונות אריזה ומכונות תפירה.</p>
      <p class="small muted">אורכים יחסיים (בלי יחידות), מפרקים אידיאליים. המקור: ${SRC_FB4}.</p>`;
  };
  const plots = () => {
    const arc = range.full ? range.ok : Array.from({ length: Math.max(0, Math.round(range.hi - range.lo)) + 1 }, (_, i) => range.lo + i);
    const xs = [], t4 = [], mu = []; for (const t of arc) { const p = pos(t); if (!p) continue; xs.push(t); t4.push(p.th4); mu.push(p.mu); }
    pv.innerHTML = xs.length > 1 ? plot({ xs, series: [{ ys: t4, col: COL.p, label: 'θ4 נדנד [°]' }, { ys: mu, col: COL.s, label: 'μ [°]' }], units: { x: 'θ2 [°]', l: '°' }, H: 130, zero: false }) : '';
  };
  let t = range.ok.length ? (range.full ? range.ok[0] : range.lo) : 0, dir = 1, last = 0;
  const refresh = (full = true) => { prepare(); if (!range.ok.includes(Math.round(((t % 360) + 360) % 360))) t = range.ok.length ? (range.full ? range.ok[0] : range.lo) : 0; dv.innerHTML = frame(t); plots(); out.innerHTML = results(); if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); } };
  const tick = (now) => {
    if (!root.isConnected) return;
    if (st.run && last && range.ok.length) {
      const dt = Math.min(0.05, (now - last) / 1000);
      if (range.full) t = (t + 90 * dt) % 360;
      else { const lo = range.lo, hi = range.hi; t += dir * 60 * dt; if (t > hi) { t = hi; dir = -1; } if (t < lo) { t = lo; dir = 1; } }
      dv.innerHTML = frame(t);
    }
    last = now; requestAnimationFrame(tick);
  };
  refresh(); requestAnimationFrame(tick);
  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'run') { st.run = !st.run; b.textContent = st.run ? '⏸ עצור' : '▶ הפעל'; save(); return; }
    if (act === 'preset') [st.L1, st.L2, st.L3, st.L4] = PRESETS[b.dataset.v].L; else if (act === 'branch') st.branch = Number(b.dataset.v); else return;
    save(); refresh();
  });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['L1', 'L2', 'L3', 'L4', 'r', 'a'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
