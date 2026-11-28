// playground-gdt.js: the playground's GD&T position mode. A plate with 4 holes, the feature control frame,
// and for each hole a magnified window around its true position: the stated zone, the zone with the bonus
// (MMC / LMC), and the measured centre that you drag. Practice mode: a CMM report where you judge each hole.
// Math: js/gdtpos.js (tests/gdtpos-cases.mjs).
import { checkHole, vcHole, fastenerT, randomPart, SRC_GP } from './gdtpos.js';
import { ltr, num, text, slider, chips, COL } from './elec-ui.js';

const KEY = 'mh-pg-gdt-v1';
const MODS = { M: 'Ⓜ MMC', S: 'RFS (בלי)', L: 'Ⓛ LMC' };
const defaults = () => ({ tol: 0.2, mod: 'M', dmin: 10, dmax: 10.2, F: 9.8, sel: 0, mode: 'free', seed: 1, holes: [{ dx: 0.05, dy: 0.04, d: 10.05 }, { dx: -0.09, dy: 0.12, d: 10.1 }, { dx: 0.1, dy: -0.07, d: 10.02 }, { dx: -0.03, dy: -0.05, d: 10.18 }], guess: [null, null, null, null], shown: false });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') { for (const k of ['tol', 'F', 'sel', 'seed']) if (Number.isFinite(s[k])) st[k] = s[k]; for (const k of ['mod', 'mode']) if (typeof s[k] === 'string') st[k] = s[k]; if (Array.isArray(s.holes) && s.holes.length === 4 && s.holes.every((h) => h && [h.dx, h.dy, h.d].every(Number.isFinite))) st.holes = s.holes; } } catch (e) { /* ignore */ }
  if (!MODS[st.mod]) st.mod = 'M'; if (!['free', 'cmm'].includes(st.mode)) st.mode = 'free';
  st.tol = Math.min(0.5, Math.max(0.05, st.tol)); st.sel = Math.min(3, Math.max(0, Math.round(st.sel))); st.F = Math.min(10, Math.max(9, st.F));
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...st, guess: undefined, shown: undefined })); } catch (e) { /* ignore */ } };
const call = () => ({ tol: st.tol, mod: st.mod, dmin: st.dmin, dmax: st.dmax });

function fcf() {
  const W = 360, H = 64;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="מסגרת הטולרנס">`;
  s += text(180, 16, `4× Ø${st.dmin.toFixed(1)} +${(st.dmax - st.dmin).toFixed(1)}/0`, '', 'middle');
  const cells = ['⌖', `Ø${num(st.tol, 2)}${st.mod === 'M' ? ' Ⓜ' : st.mod === 'L' ? ' Ⓛ' : ''}`, 'A', 'B', 'C'], ws = [30, 90, 30, 30, 30];
  let x = 180 - ws.reduce((a, b) => a + b, 0) / 2;
  cells.forEach((c, i) => { s += `<rect x="${x}" y="26" width="${ws[i]}" height="26" fill="none" stroke="var(--text)" stroke-width="1.4"/>` + text(x + ws[i] / 2, 44, c, i === 1 ? COL.v : '', 'middle'); x += ws[i]; });
  return s + '</svg>';
}
let view = null;
function panels(holes, reveal) {
  const W = 360, H = 316, pw = 170, ph = 140, maxR = (st.tol + (st.dmax - st.dmin)) / 2 + 0.06, k = 58 / maxR;
  const origins = [[10, 10], [180, 10], [10, 155], [180, 155]];
  view = { origins, pw, ph, k };
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" id="gdPanels" role="img" aria-label="ארבעת החורים בהגדלה">`;
  holes.forEach((h, i) => {
    const [ox, oy] = origins[i], cx = ox + pw / 2, cy = oy + ph / 2 + 6, r = checkHole(call(), h), judged = st.mode === 'free' || reveal;
    const col = !judged ? COL.i : r.ok ? COL.p : COL.s, sel = i === st.sel && st.mode === 'free';
    s += `<rect x="${ox}" y="${oy}" width="${pw}" height="${ph}" rx="10" fill="var(--surface-2)" stroke="${sel ? COL.v : 'var(--border)'}" stroke-width="${sel ? 2.5 : 1}" data-hole="${i}"/>`;
    s += text(ox + 8, oy + 16, `חור ${i + 1}`, '', 'start') + text(ox + pw - 8, oy + 16, `Ø${h.d.toFixed(3)}`, h.d < st.dmin || h.d > st.dmax ? COL.s : 'var(--muted)', 'end');
    s += `<circle cx="${cx}" cy="${cy}" r="${((st.tol / 2) * k).toFixed(1)}" fill="none" stroke="var(--muted)" stroke-dasharray="4 3"/>`;
    if (judged && r.bonus > 0) s += `<circle cx="${cx}" cy="${cy}" r="${((r.allowed / 2) * k).toFixed(1)}" fill="${COL.p}" fill-opacity="0.12" stroke="${COL.p}" stroke-width="1.5"/>`;
    s += `<line x1="${cx - 8}" y1="${cy}" x2="${cx + 8}" y2="${cy}" stroke="var(--text)"/><line x1="${cx}" y1="${cy - 8}" x2="${cx}" y2="${cy + 8}" stroke="var(--text)"/>`;
    const px = cx + h.dx * k, py = cy - h.dy * k;
    if (judged) s += `<circle cx="${cx}" cy="${cy}" r="${((r.meas / 2) * k).toFixed(1)}" fill="none" stroke="${col}" stroke-width="1" stroke-dasharray="2 2"/>`;
    s += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="6" fill="${col}" stroke="#fff" stroke-width="1.5" data-hole="${i}"/>`;
    if (st.mode === 'cmm' && !reveal) s += text(cx, oy + ph - 8, st.guess[i] == null ? 'עובר או נכשל?' : st.guess[i] ? 'סימנת: עובר' : 'סימנת: נכשל', 'var(--muted)', 'middle');
    else s += text(cx, oy + ph - 8, r.ok ? 'עובר' : !r.sizeOk ? 'נכשל: גודל' : 'נכשל: מיקום', col, 'middle');
  });
  s += text(180, 311, `הגדלה: ${num(k, 0)} פיקסלים למ"מ. מקווקו: האזור הנקוב, ירוק: עם הבונוס`, 'var(--muted)', 'middle');
  return s + '</svg>';
}

export function renderGdt(root) {
  load();
  if (st.mode === 'cmm') st.holes = randomPart(call(), st.seed);
  root.innerHTML = `
    <div class="card pg-intro"><h2>⌖ GD&T: טולרנס מיקום</h2><p class="small muted">טולרנס מיקום מגדיר אזור עגול סביב המיקום התאורטי של כל חור (ביחס לדאטומים A, B, C). עם Ⓜ (MMC), חור שיצא גדול יותר מקבל טולרנס נוסף (בונוס), כי יש לבורג יותר מקום. גרור את מרכז החור.</p></div>
    <div class="card pg-stage"><div id="gdFcf" style="margin-top:22px"></div><div id="gdPan"></div></div>
    <div class="card" id="gdEd"></div>
    <div class="card" id="gdRes"></div>`;
  const fv = root.querySelector('#gdFcf'), pv = root.querySelector('#gdPan'), ed = root.querySelector('#gdEd'), out = root.querySelector('#gdRes');
  const editor = () => {
    const top = `${chips([['free', 'מצב חופשי'], ['cmm', 'תרגול: דוח CMM']], st.mode, 'mode')}${chips(Object.entries(MODS), st.mod, 'mod')}${slider('tol', 'טולרנס המיקום הנקוב', ltr(`Ø${num(st.tol, 2)}`), [0.05, 0.5], 0.01, st.tol)}`;
    if (st.mode === 'cmm') return `${top}<div class="chips">${st.holes.map((_, i) => `<button class="chip" data-act="g" data-i="${i}" data-v="1" aria-pressed="${st.guess[i] === true}">${i + 1}: עובר</button><button class="chip" data-act="g" data-i="${i}" data-v="0" aria-pressed="${st.guess[i] === false}">${i + 1}: נכשל</button>`).join('')}</div><div class="chips"><button class="chip" data-act="reveal">✔ בדוק</button><button class="chip" data-act="newpart">↻ חלק חדש</button></div>`;
    const h = st.holes[st.sel];
    return `${top}<h3 class="pg-h">חור ${st.sel + 1}</h3>${slider('d', 'קוטר בפועל', ltr(`Ø${h.d.toFixed(3)}`), [9.95, 10.25], 0.005, h.d)}${slider('dx', 'סטייה ב-x', ltr(`${h.dx >= 0 ? '+' : ''}${h.dx.toFixed(3)}`), [-0.3, 0.3], 0.005, h.dx)}${slider('dy', 'סטייה ב-y', ltr(`${h.dy >= 0 ? '+' : ''}${h.dy.toFixed(3)}`), [-0.3, 0.3], 0.005, h.dy)}
      ${slider('F', 'קוטר הבורג (לבדיקת הרכבה)', ltr(`Ø${num(st.F, 2)}`), [9, 10], 0.05, st.F)}`;
  };
  const table = (reveal) => `<div style="overflow-x:auto"><table class="pg-table" style="font-size:.82rem"><thead><tr><th>חור</th><th>${ltr('dx, dy')}</th><th>קוטר</th>${reveal || st.mode === 'free' ? '<th>אזור נמדד</th><th>מותר</th><th></th>' : ''}</tr></thead><tbody>${st.holes.map((h, i) => { const r = checkHole(call(), h); return `<tr><td>${i + 1}</td><td>${ltr(`${h.dx.toFixed(3)}, ${h.dy.toFixed(3)}`)}</td><td>${ltr(h.d.toFixed(3))}</td>${reveal || st.mode === 'free' ? `<td>${ltr(`Ø${r.meas.toFixed(3)}`)}</td><td>${ltr(`Ø${r.allowed.toFixed(3)}`)}</td><td style="color:${r.ok ? COL.p : COL.s}">${r.ok ? '✓' : '✗'}</td>` : ''}</tr>`; }).join('')}</tbody></table></div>`;
  const results = () => {
    const reveal = st.mode === 'cmm' && st.shown;
    let head = '';
    if (st.mode === 'cmm') {
      if (reveal) { const right = st.holes.filter((h, i) => st.guess[i] === checkHole(call(), h).ok).length; head = `<div class="pg-status ${right === 4 ? 'good' : 'warn'}">צדקת ב-${right} מתוך 4.</div>`; }
      else head = '<p class="small">דוח מכונת מדידה (CMM): לכל חור הסטייה מהמיקום התאורטי והקוטר. חשב לכל חור את האזור הנמדד ${2√(dx² + dy²)}$, הוסף בונוס אם צריך, וסמן עובר או נכשל.</p>'.replace('${2√(dx² + dy²)}$', ltr('2√(dx² + dy²)'));
    }
    const T = fastenerT(st.dmin, st.F);
    return `${head}${table(reveal)}
      <div class="pg-max"><div><span>מצב וירטואלי של החור</span><b>${ltr(`VC = MMC − tol = ${num(vcHole(call()), 2)}`)}</b></div><div><span>בדיקת הרכבה (floating)</span><b>${ltr(`T = H − F = ${num(T, 2)}`)}</b></div></div>
      ${st.mode === 'free' ? `<p class="small">${T + 1e-9 >= st.tol ? `הבורג Ø${num(st.F, 2)} ייכנס בכל חלק שעובר את הבדיקה: ${ltr(`H − F = ${num(T, 2)} ≥ ${num(st.tol, 2)}`)}.` : `<b>שים לב:</b> ${ltr(`H − F = ${num(T, 2)} < ${num(st.tol, 2)}`)}: יכול להיות חלק שעובר את הבדיקה ובכל זאת הבורג לא ייכנס. צריך להקטין את הטולרנס או את הבורג.`}</p>` : ''}
      <p class="small">${ltr('האזור הנמדד = 2√(dx² + dy²)')}: הקוטר של העיגול הקטן ביותר סביב המיקום התאורטי שמכיל את המרכז. עם Ⓜ, ${ltr('מותר = נקוב + (קוטר בפועל − MMC)')}, ובחור ה-MMC הוא הקוטר הקטן. עם Ⓛ הבונוס הפוך, ובלי סימן (RFS) אין בונוס. גודל החור נבדק בנפרד: חור מחוץ לתחום הגודל נכשל גם אם הוא במקום.</p>
      <p class="small"><b>למה זה חשוב בראיון:</b> MMC מוריד עלות, כי חלקים שהיו נפסלים בלי בונוס עוברים ועדיין מתחברים. המצב הווירטואלי ${ltr('(VC)')} הוא הגבול שהבורג "רואה", ולפיו מתכננים פיני בדיקה (functional gauge).</p>
      <p class="small muted">לפי ${SRC_GP}. המידות כאן לדוגמה. בפועל המיקום נמדד ביחס למערכת הדאטומים כפי שהיא מוגדרת בשרטוט.</p>`;
  };
  const refresh = (full = true) => { fv.innerHTML = fcf(); pv.innerHTML = panels(st.holes, st.mode === 'cmm' && st.shown); out.innerHTML = results(); if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((b, i) => { if (nb[i]) b.innerHTML = nb[i].innerHTML; }); } };
  refresh();
  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act]');
    if (!b) { const hp = ev.target.closest('[data-hole]'); if (hp && st.mode === 'free') { st.sel = Number(hp.dataset.hole); save(); refresh(); } return; }
    const act = b.dataset.act;
    if (act === 'mode') { st.mode = b.dataset.v; st.shown = false; st.guess = [null, null, null, null]; if (st.mode === 'cmm') st.holes = randomPart(call(), st.seed); else st.holes = defaults().holes; }
    else if (act === 'mod') { st.mod = b.dataset.v; }
    else if (act === 'g') { st.guess[Number(b.dataset.i)] = b.dataset.v === '1'; }
    else if (act === 'reveal') { st.shown = true; }
    else if (act === 'newpart') { st.seed = (st.seed * 7 + 13) % 100000; st.holes = randomPart(call(), st.seed); st.shown = false; st.guess = [null, null, null, null]; }
    else return;
    save(); refresh();
  });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f, v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    if (f === 'tol') st.tol = v; else if (f === 'F') st.F = v; else if (['d', 'dx', 'dy'].includes(f)) st.holes[st.sel][f] = v; else return;
    save(); refresh(false);
  });
  // drag a hole centre inside its window (free mode)
  let drag = null;
  const setFrom = (ev) => {
    const sv = pv.querySelector('svg'); if (!sv || !view) return;
    const p = sv.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; const q = p.matrixTransform(sv.getScreenCTM().inverse());
    const [ox, oy] = view.origins[drag.i], cx = ox + view.pw / 2, cy = oy + view.ph / 2 + 6, h = st.holes[drag.i];
    h.dx = Math.round(Math.max(-0.3, Math.min(0.3, (q.x - cx) / view.k)) * 1000) / 1000; h.dy = Math.round(Math.max(-0.3, Math.min(0.3, (cy - q.y) / view.k)) * 1000) / 1000;
    refresh(false); ed.querySelectorAll('.pg-range input').forEach((el) => { if (el.dataset.f === 'dx') el.value = h.dx; if (el.dataset.f === 'dy') el.value = h.dy; });
  };
  pv.addEventListener('pointerdown', (ev) => { const hp = ev.target.closest('[data-hole]'); if (!hp || st.mode !== 'free') return; ev.preventDefault(); const i = Number(hp.dataset.hole); if (i !== st.sel) { st.sel = i; ed.innerHTML = editor(); } drag = { id: ev.pointerId, i }; try { pv.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ } setFrom(ev); });
  pv.addEventListener('pointermove', (ev) => { if (drag && drag.id === ev.pointerId) setFrom(ev); });
  const end = (ev) => { if (!drag || drag.id !== ev.pointerId) return; drag = null; save(); refresh(); };
  pv.addEventListener('pointerup', end); pv.addEventListener('pointercancel', end);
}
