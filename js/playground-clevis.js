// playground-clevis.js: the playground's pin-joint (clevis) mode. A lug on a pin between the two plates of a
// fork: a face view and a section view with the governing failure highlighted, a safety factor bar for each of
// the five failure modes, and design advice. Math: js/clevis.js (tests/clevis-cases.mjs).
import { clevis, MODES, SRC_CV } from './clevis.js';
import { ltr, num, si, text, arrow, slider, COL } from './elec-ui.js';

const KEY = 'mh-pg-clevis-v1';
const defaults = () => ({ F: 20000, d: 16, t: 12, t2: 8, w: 40, e: 30, SyPin: 600, SyLug: 250, nT: 2 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  clamp();
}
const clamp = () => { st.d = Math.min(st.d, st.w - 4); st.e = Math.max(st.e, st.d / 2 + 1); };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const C = () => clevis(st);

function drawing(c) {
  const W = 360, H = 170, sc = Math.min(2.4, 110 / st.w), cy = 80, hw = (st.w * sc) / 2, xe = 190, xc = xe - st.e * sc, r = (st.d * sc) / 2, g = c.gov, red = COL.s;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="חיבור פין">`;
  s += `<path d="M 20 ${cy - hw} L ${xe} ${cy - hw} L ${xe} ${cy + hw} L 20 ${cy + hw} Z" fill="${COL.v}" opacity="0.35" stroke="${COL.v}"/>`;
  s += `<circle cx="${xc}" cy="${cy}" r="${r}" fill="${g === 'pin' ? red : 'var(--muted)'}" opacity="0.9"/>`;
  if (g === 'net') s += `<line x1="${xc}" y1="${cy - hw}" x2="${xc}" y2="${cy - r}" stroke="${red}" stroke-width="4"/><line x1="${xc}" y1="${cy + r}" x2="${xc}" y2="${cy + hw}" stroke="${red}" stroke-width="4"/>`;
  if (g === 'tear') s += `<line x1="${xc}" y1="${cy - r * 0.7}" x2="${xe}" y2="${cy - r * 0.7}" stroke="${red}" stroke-width="4"/><line x1="${xc}" y1="${cy + r * 0.7}" x2="${xe}" y2="${cy + r * 0.7}" stroke="${red}" stroke-width="4"/>`;
  if (g === 'bl' || g === 'bf') s += `<path d="M ${xc} ${cy - r - 2} A ${r + 2} ${r + 2} 0 0 1 ${xc} ${cy + r + 2}" fill="none" stroke="${red}" stroke-width="5"/>`;
  s += arrow(60, cy, 22, cy, COL.i, 2.5, 7) + text(24, cy - 8, 'F', COL.i, 'start');
  s += `<line x1="${xc}" y1="${cy + hw + 12}" x2="${xe}" y2="${cy + hw + 12}" stroke="var(--muted)"/>` + text((xc + xe) / 2, cy + hw + 26, `e = ${num(st.e, 0)}`, 'var(--muted)', 'middle');
  // section view: fork / lug / fork with the pin
  const x0 = 250, tw = 80, k = Math.min(3, 110 / (2 * st.t2 + st.t)), y0 = cy - ((2 * st.t2 + st.t) * k) / 2, pw = Math.min(26, st.d * 1.2);
  const layers = [[st.t2, COL.q, 'מזלג'], [st.t, COL.v, 'עין'], [st.t2, COL.q, 'מזלג']]; let y = y0;
  for (const [th, col] of layers) { s += `<rect x="${x0}" y="${y.toFixed(1)}" width="${tw}" height="${(th * k).toFixed(1)}" fill="${col}" opacity="0.35" stroke="${col}"/>`; y += th * k; }
  s += `<rect x="${x0 + tw / 2 - pw / 2}" y="${y0 - 6}" width="${pw}" height="${(y - y0 + 12).toFixed(1)}" fill="${g === 'pin' ? red : 'var(--muted)'}" opacity="0.85"/>`;
  for (const yy of [y0 + st.t2 * k, y0 + (st.t2 + st.t) * k]) s += `<line x1="${x0 - 6}" y1="${yy.toFixed(1)}" x2="${x0 + tw + 6}" y2="${yy.toFixed(1)}" stroke="${g === 'pin' ? red : 'var(--text)'}" stroke-dasharray="4 3" stroke-width="1.5"/>`;
  s += text(x0 + tw / 2, H - 6, 'חתך: 2 מישורי גזירה', 'var(--muted)', 'middle');
  return s + '</svg>';
}

function bars(c) {
  const W = 360, rowH = 24, H = 12 + Object.keys(MODES).length * rowH, xL = 120, xR = 340, max = Math.max(st.nT * 2.5, 4), X = (n) => xL + (Math.min(n, max) / max) * (xR - xL);
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="מקדמי ביטחון לכל אופן כשל">`;
  Object.keys(MODES).forEach((m, i) => {
    const y = 8 + i * rowH, n = c.n[m], col = n < st.nT ? COL.s : m === c.gov ? COL.i : COL.p;
    s += text(xL - 6, y + 14, MODES[m], m === c.gov ? '' : 'var(--muted)', 'end') + `<rect x="${xL}" y="${y + 3}" width="${(X(n) - xL).toFixed(1)}" height="14" rx="3" fill="${col}" opacity="0.8"/>` + text(Math.min(X(n) + 4, xR - 26), y + 14, num(n, 2), '', 'start');
  });
  s += `<line x1="${X(st.nT)}" y1="4" x2="${X(st.nT)}" y2="${H - 2}" stroke="${COL.s}" stroke-dasharray="4 3"/>`;
  return s + '</svg>';
}

export function renderClevis(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>📎 חיבור פין (עין ומזלג)</h2><p class="small muted">חיבור פין נראה פשוט, אבל יש לו חמש דרכים להיכשל: הפין נגזר בשני מישורים, החור נמעך, העין נקרעת בחתך שליד החור, או שהפין "חותך" את החומר עד הקצה. בודקים את כולן, והחלשה קובעת.</p></div>
    <div class="card pg-stage"><div id="cvDraw" style="margin-top:22px"></div><div id="cvBars"></div></div>
    <div class="card" id="cvEd"></div>
    <div class="card" id="cvRes"></div>`;
  const dv = root.querySelector('#cvDraw'), bv = root.querySelector('#cvBars'), ed = root.querySelector('#cvEd'), out = root.querySelector('#cvRes');
  const editor = () => `${slider('F', 'עומס F', ltr(si(st.F, 'N')), [1000, 200000], 500, st.F)}${slider('d', 'קוטר הפין d', ltr(`${num(st.d, 0)} mm`), [4, 60], 1, st.d)}${slider('w', 'רוחב העין w', ltr(`${num(st.w, 0)} mm`), [10, 150], 1, st.w)}${slider('e', 'מרכז החור עד הקצה e', ltr(`${num(st.e, 0)} mm`), [4, 120], 1, st.e)}
    ${slider('t', 'עובי העין t', ltr(`${num(st.t, 0)} mm`), [2, 50], 1, st.t)}${slider('t2', 'עובי כל לוח במזלג', ltr(`${num(st.t2, 0)} mm`), [2, 40], 1, st.t2)}${slider('SyPin', 'Sy של הפין', ltr(`${num(st.SyPin, 0)} MPa`), [150, 1200], 10, st.SyPin)}${slider('SyLug', 'Sy של העין והמזלג', ltr(`${num(st.SyLug, 0)} MPa`), [100, 900], 10, st.SyLug)}${slider('nT', 'מקדם ביטחון נדרש', ltr(num(st.nT, 1)), [1, 4], 0.1, st.nT)}`;
  const tips = { pin: 'הגדל את קוטר הפין (החוזק עולה בריבוע הקוטר) או פין מפלדה חזקה יותר.', bl: 'העבה את העין או הגדל את הפין: שטח המגע הוא d·t.', bf: 'העבה את לוחות המזלג.', net: 'הרחב את העין: החומר שנשאר ליד החור הוא w − d.', tear: 'הרחק את החור מהקצה. כלל אצבע נפוץ: לפחות 1.5 קטרים מהקצה.' };
  const results = (c) => `<div class="pg-status ${c.nmin >= st.nT ? 'good' : 'bad'}">${c.nmin >= st.nT ? 'עומד' : 'לא עומד'}: הקובע הוא ${MODES[c.gov]}, ${ltr(`n = ${num(c.nmin, 2)}`)}. ${tips[c.gov]}</div>
    <div class="pg-max"><div><span>גזירה בפין</span><b>${ltr(`τ = F/(2·πd²/4) = ${num(c.s.pin, 0)} MPa`)}</b></div><div><span>מעיכה בעין</span><b>${ltr(`σ = F/(d·t) = ${num(c.s.bl, 0)} MPa`)}</b></div>
      <div><span>מתיחה בחתך נטו</span><b>${ltr(`σ = F/((w−d)·t) = ${num(c.s.net, 0)} MPa`)}</b></div><div><span>קריעה לקצה</span><b>${ltr(`τ = F/(2·(e−d/2)·t) = ${num(c.s.tear, 0)} MPa`)}</b></div></div>
    <p class="small">תכן טוב מאזן את אופני הכשל, ולא מגזים באחד. בחלק מהתכנונים בוחרים בכוונה שהפין ייכשל ראשון: הוא זול ומוחלף בקלות, כמו "נתיך" מכני (shear pin).</p>
    <p class="small"><b>מה כדאי לנסות:</b> קרב את החור לקצה עד שהקריעה קובעת. הקטן את הפין: הגזירה בו יורדת מהר. הרחב את העין: רק המתיחה בחתך נטו משתפרת.</p>
    <p class="small muted">מאמצים ממוצעים, בלי ריכוז מאמצים סביב החור (שחשוב בעייפות), בלי כיפוף הפין ובלי מרווח בין הפין לחור. בגזירה ${ltr('Ssy = 0.577·Sy')}. המזלג באותו רוחב ומאותו חומר כמו העין. המקור: ${SRC_CV}.</p>`;
  const refresh = (full = true) => {
    clamp(); const c = C(); dv.innerHTML = drawing(c); bv.innerHTML = bars(c); out.innerHTML = results(c);
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  refresh();
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['F', 'd', 'w', 'e', 't', 't2', 'SyPin', 'SyLug', 'nT'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
