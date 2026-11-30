// playground-plate.js: the playground's circular-plate mode. A round cover or diaphragm under pressure, clamped
// or simply supported: the deflected section (exaggerated), radial and hoop stress across the radius, maximum
// deflection and stress against yield, and a warning when the deflection is no longer small.
// Math: js/plate.js (tests/plate-cases.mjs).
import { plate, SRC_PL } from './plate.js';
import { ltr, num, text, arrow, slider, chips, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-plate-v1';
const MAT = { steel: { E: 207e3, nu: 0.3, name: 'פלדה' }, al: { E: 71.7e3, nu: 0.33, name: 'אלומיניום' } };
const EDGES = { clamped: 'שפה מרותכת (קבועה)', ss: 'שפה נשענת חופשית' };
const defaults = () => ({ mat: 'steel', edge: 'clamped', p: 1, a: 100, t: 3, Sy: 250 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!MAT[st.mat]) st.mat = 'steel'; if (!EDGES[st.edge]) st.edge = 'clamped';
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const P = (o = {}) => plate({ q: st.p / 10, a: st.a, t: st.t, E: MAT[st.mat].E, nu: MAT[st.mat].nu, edge: st.edge, ...o });

function drawing(c) {
  const W = 360, H = 170, x0 = 40, x1 = 320, yc = 90, half = (x1 - x0) / 2, xm = (x0 + x1) / 2, th = Math.max(3, Math.min(14, (st.t / st.a) * half)), amp = Math.min(50, 10 + 40 * Math.min(1, c.wmax / st.t)), sc = amp / c.wmax;
  const big = c.wmax > st.t / 2, bad = c.smax > st.Sy;
  let top = '', bot = ''; for (let i = 0; i <= 40; i++) { const u = -1 + (2 * i) / 40, x = xm + u * half, w = c.w(Math.abs(u) * st.a) * sc; top += `${x.toFixed(1)},${(yc + w - th / 2).toFixed(1)} `; bot = `${x.toFixed(1)},${(yc + w + th / 2).toFixed(1)} ` + bot; }
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="חתך לוח עגול תחת לחץ">`;
  s += `<line x1="${x0}" y1="${yc}" x2="${x1}" y2="${yc}" stroke="var(--muted)" stroke-dasharray="4 4"/><polygon points="${top}${bot}" fill="${bad ? COL.s : COL.v}" opacity="0.75"/>`;
  if (st.edge === 'clamped') for (const x of [x0 - 14, x1]) s += `<rect x="${x}" y="${yc - 30}" width="14" height="60" fill="var(--muted)" opacity="0.6"/>`;
  else for (const x of [x0, x1]) s += `<polygon points="${x},${yc + th / 2} ${x - 9},${yc + th / 2 + 14} ${x + 9},${yc + th / 2 + 14}" fill="none" stroke="var(--muted)" stroke-width="2"/>`;
  for (let i = 1; i < 9; i++) { const x = x0 + ((x1 - x0) * i) / 9, w = c.w(Math.abs((x - xm) / half) * st.a) * sc; s += arrow(x, yc + w - th / 2 - 30, x, yc + w - th / 2 - 4, COL.i, 1.6, 5); }
  s += text(x0, 18, `p = ${num(st.p, 1)} bar`, COL.i, 'start') + text(x1, 18, `wmax = ${num(c.wmax, 3)} mm`, big ? COL.s : '', 'end') + text(xm, H - 6, 'השקיעה מצוירת מוגדלת', 'var(--muted)', 'middle');
  return s + '</svg>';
}

export function renderPlate(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>◯ לוח עגול תחת לחץ</h2><p class="small muted">מכסה של מכל, דיאפרגמה של חיישן לחץ, חלון במארז: לוח עגול שלחץ דוחף אותו. האם השפה מרותכת או רק נשענת משנה הכל: במרותכת הלוח שוקע פחות פי 4, אבל המאמץ הגדול ביותר עובר לשפה.</p></div>
    <div class="card pg-stage"><div style="margin-top:22px">${chips(Object.entries(EDGES), st.edge, 'edge')}</div><div id="plDraw"></div><div id="plPlot"></div></div>
    <div class="card" id="plEd"></div>
    <div class="card" id="plRes"></div>`;
  const dv = root.querySelector('#plDraw'), pv = root.querySelector('#plPlot'), ed = root.querySelector('#plEd'), out = root.querySelector('#plRes');
  const editor = () => `${chips(Object.entries(MAT).map(([k, v]) => [k, v.name]), st.mat, 'mat')}${slider('p', 'לחץ p', ltr(`${num(st.p, 1)} bar`), [0.1, 50], 0.1, st.p)}${slider('a', 'רדיוס a', ltr(`${num(st.a, 0)} mm`), [10, 500], 1, st.a)}${slider('t', 'עובי t', ltr(`${num(st.t, 1)} mm`), [0.2, 30], 0.1, st.t)}${slider('Sy', 'Sy', ltr(`${num(st.Sy, 0)} MPa`), [50, 1000], 10, st.Sy)}`;
  const results = (c) => {
    const big = c.wmax > st.t / 2, n = st.Sy / c.smax, other = P({ edge: st.edge === 'clamped' ? 'ss' : 'clamped' });
    return `<div class="pg-status ${c.smax > st.Sy ? 'bad' : big ? 'warn' : 'good'}">${c.smax > st.Sy ? `נכנע: ${ltr(`σmax = ${num(c.smax, 0)} MPa > Sy`)} ${st.edge === 'clamped' ? 'בשפה' : 'במרכז'}.` : `מתחת לכניעה, ${ltr(`n = ${num(n, 2)}`)}.`}${big ? ` השקיעה (${ltr(`${num(c.wmax, 2)} mm`)}) כבר לא קטנה ביחס לעובי: הלוח מתחיל לעבוד גם כממברנה, והנוסחאות כאן כבר לא מדויקות (בדרך כלל מגזימות).` : ''}</div>
    <div class="pg-max"><div><span>שקיעה מרבית (מרכז)</span><b>${ltr(`${num(c.wmax, 3)} mm`)}</b></div><div><span>מאמץ מרבי</span><b>${ltr(`${num(c.smax, 0)} MPa`)} ${st.edge === 'clamped' ? '(בשפה, רדיאלי)' : '(במרכז)'}</b></div>
      <div><span>קשיחות כפיפה</span><b>${ltr(`D = Et³/12(1−ν²) = ${num(c.D / 1000, 0)} N·m`)}</b></div><div><span>${st.edge === 'clamped' ? 'אם השפה רק נשענת' : 'אם השפה מרותכת'}</span><b>${ltr(`w = ${num(other.wmax, 3)} mm, σ = ${num(other.smax, 0)} MPa`)}</b></div></div>
    <p class="small">${st.edge === 'clamped' ? ltr('w = qa⁴/(64D), σ = 3qa²/(4t²)') : ltr('w = (5+ν)qa⁴/(64(1+ν)D), σ = 3(3+ν)qa²/(8t²)')}. השקיעה גדלה עם ${ltr('a⁴')} ויורדת עם ${ltr('t³')}, המאמץ עם ${ltr('a²/t²')}. לכן מכסה גדול צריך עובי גדול, או צלעות. בשפה מרותכת המאמץ בשפה, ושם גם הריתוך: מקום רגיש לעייפות.</p>
    <p class="small"><b>מה כדאי לנסות:</b> החלף בין שני סוגי השפה ושים לב לגרף: בשפה מרותכת המאמץ מחליף סימן. הכפל את העובי: השקיעה פי 8 קטנה. הכפל את הרדיוס: פי 16 יותר שקיעה.</p>
    <p class="small muted">תורת לוחות דקים בשקיעה קטנה (בערך עד חצי עובי), חומר אלסטי, לחץ אחיד, בלי חורים. מאמצים על פני הלוח (בצד השני הסימן הפוך). המקור: ${SRC_PL}.</p>`;
  };
  const refresh = (full = true) => {
    const c = P(); dv.innerHTML = drawing(c);
    const xs = [], a1 = [], a2 = []; for (let i = 0; i <= 50; i++) { const r = (st.a * i) / 50; xs.push(r); a1.push(c.sr(r)); a2.push(c.st(r)); }
    pv.innerHTML = plot({ xs, series: [{ ys: a1, col: COL.s, label: 'רדיאלי' }, { ys: a2, col: COL.v, label: 'היקפי' }], units: { x: 'r [mm]', l: 'σ [MPa]' }, H: 120 });
    out.innerHTML = results(c);
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  refresh();
  root.addEventListener('click', (ev) => { const b = ev.target.closest('[data-act]'); if (!b || !['edge', 'mat'].includes(b.dataset.act)) return; st[b.dataset.act] = b.dataset.v; save(); refresh(); if (b.dataset.act === 'edge') root.querySelectorAll('[data-act="edge"]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.v === st.edge))); });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['p', 'a', 't', 'Sy'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
