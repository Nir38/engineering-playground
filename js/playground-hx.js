// playground-hx.js: the playground's heat-exchanger mode. A double-pipe exchanger in parallel flow or
// counterflow: the flow directions, the hot and cold temperatures along the length, and q, outlet temperatures,
// ε, NTU and LMTD, with the other arrangement for comparison. Math: js/hx.js (tests/hx-cases.mjs).
import { hx, profile, SRC_HX } from './hx.js';
import { CP_WATER, AIR_GAS } from './formulas.js';
import { ltr, num, si, text, arrow, slider, chips, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-hx-v1';
const FL = { water: { cp: CP_WATER, name: 'מים' }, air: { cp: AIR_GAS.cp, name: 'אוויר' } };
const defaults = () => ({ type: 'counter', Thi: 90, Tci: 20, mh: 0.5, mc: 0.3, fh: 'water', fc: 'water', lUA: Math.log10(1500) });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!['counter', 'parallel'].includes(st.type)) st.type = 'counter'; for (const k of ['fh', 'fc']) if (!FL[k === 'fh' ? st.fh : st.fc]) st[k] = 'water';
  if (st.Tci >= st.Thi) st.Tci = st.Thi - 5;
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const O = (type = st.type) => ({ type, Thi: st.Thi, Tci: st.Tci, mh: st.mh, cph: FL[st.fh].cp, mc: st.mc, cpc: FL[st.fc].cp, UA: 10 ** st.lUA });

function pipeSvg() {
  const W = 360, H = 110, x0 = 30, x1 = 330;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="מחליף חום צינור בתוך צינור">`;
  s += `<rect x="${x0}" y="22" width="${x1 - x0}" height="66" rx="8" fill="${COL.v}" fill-opacity="0.15" stroke="${COL.v}"/><rect x="${x0}" y="45" width="${x1 - x0}" height="20" fill="${COL.s}" fill-opacity="0.25" stroke="${COL.s}"/>`;
  s += arrow(x0 + 20, 55, x0 + 90, 55, COL.s, 2.5, 7) + arrow(x1 - 90, 55, x1 - 20, 55, COL.s, 2.5, 7) + text(x0 + 2, 55 + 4, 'חם', COL.s, 'end');
  if (st.type === 'parallel') s += arrow(x0 + 20, 33, x0 + 90, 33, COL.v, 2.5, 7) + arrow(x0 + 20, 78, x0 + 90, 78, COL.v, 2.5, 7);
  else s += arrow(x1 - 20, 33, x1 - 90, 33, COL.v, 2.5, 7) + arrow(x1 - 20, 78, x1 - 90, 78, COL.v, 2.5, 7);
  s += text(W / 2, 14, st.type === 'parallel' ? 'זרימה מקבילה: שני הזרמים באותו כיוון' : 'זרימה נגדית: הזרמים בכיוונים מנוגדים', '', 'middle') + text(W / 2, H - 4, 'קר בטבעת החיצונית, חם בצינור הפנימי', 'var(--muted)', 'middle');
  return s + '</svg>';
}

export function renderHx(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>⇄ מחליף חום</h2><p class="small muted">נוזל חם מוסר חום לנוזל קר דרך דופן. ההבדל הגדול הוא הכיוון: בזרימה נגדית הקר פוגש בכל מקום חם יותר ממנו, ולכן אפשר לחמם אותו כמעט עד טמפרטורת הכניסה של החם. בזרימה מקבילה שני הזרמים "נפגשים באמצע".</p></div>
    <div class="card pg-stage"><div style="margin-top:22px">${chips([['counter', 'זרימה נגדית'], ['parallel', 'זרימה מקבילה']], st.type, 'type')}</div><div id="hxPipe"></div><div id="hxPlot"></div></div>
    <div class="card" id="hxEd"></div>
    <div class="card" id="hxRes"></div>`;
  const dv = root.querySelector('#hxPipe'), pv = root.querySelector('#hxPlot'), ed = root.querySelector('#hxEd'), out = root.querySelector('#hxRes');
  const editor = () => `<h3 class="pg-h">זרם חם</h3>${chips(Object.entries(FL).map(([k, f]) => [k, f.name]), st.fh, 'fh')}${slider('Thi', 'טמפרטורת כניסה', ltr(`${num(st.Thi, 0)} °C`), [30, 200], 1, st.Thi)}${slider('mh', 'ספיקה', ltr(`${num(st.mh, 2)} kg/s`), [0.02, 2], 0.01, st.mh)}
    <h3 class="pg-h">זרם קר</h3>${chips(Object.entries(FL).map(([k, f]) => [k, f.name]), st.fc, 'fc')}${slider('Tci', 'טמפרטורת כניסה', ltr(`${num(st.Tci, 0)} °C`), [0, 100], 1, st.Tci)}${slider('mc', 'ספיקה', ltr(`${num(st.mc, 2)} kg/s`), [0.02, 2], 0.01, st.mc)}
    <h3 class="pg-h">המחליף</h3>${slider('lUA', 'UA (שטח × מקדם מעבר חום)', ltr(`${num(10 ** st.lUA, 0)} W/K`), [2, 4.3], 0.01, st.lUA)}`;
  const results = () => {
    const r = hx(O()), other = hx(O(st.type === 'counter' ? 'parallel' : 'counter'));
    return `<div class="pg-max">
      <div><span>חום שעובר</span><b>${ltr(`q = ${si(r.q, 'W')}`)}</b></div><div><span>יעילות</span><b>${ltr(`ε = q/qmax = ${num(r.eps * 100, 1)}%`)}</b></div>
      <div><span>יציאה חמה</span><b>${ltr(`${num(r.Tho, 1)} °C`)}</b></div><div><span>יציאה קרה</span><b>${ltr(`${num(r.Tco, 1)} °C`)}</b></div>
      <div><span>NTU ויחס קיבולים</span><b>${ltr(`NTU = UA/Cmin = ${num(r.NTU, 2)}, Cr = ${num(r.Cr, 2)}`)}</b></div><div><span>ΔT לוגריתמי</span><b>${ltr(`ΔTlm = ${num(r.dTlm, 1)} K`)}</b></div></div>
      <p class="small">באותו מחליף, בזרימה ${st.type === 'counter' ? 'מקבילה' : 'נגדית'} היה עובר ${ltr(si(other.q, 'W'))} (${ltr(`${num((other.q / r.q - 1) * 100, 0)}%`)}). ${st.type === 'counter' ? 'לכן כמעט כל מחליפי החום הם בזרימה נגדית.' : 'זרימה מקבילה שימושית רק כשרוצים להגביל את טמפרטורת הדופן או לקרר מהר בכניסה.'}</p>
      <p class="small">${ltr('q = UA·ΔTlm')} (שיטת LMTD) מתאימה כשהיציאות ידועות. ${ltr('ε-NTU')} מתאימה כשרק הכניסות ידועות, כמו כאן: מחשבים ${ltr('NTU')}, מוצאים ${ltr('ε')} ומקבלים את ${ltr('q')}. שתי השיטות נותנות אותה תשובה.</p>
      <p class="small"><b>מה כדאי לנסות:</b> הגדל את UA בזרימה נגדית עד שהיציאה הקרה עוברת את היציאה החמה. בזרימה מקבילה זה בלתי אפשרי. הפוך את הזרם הקר לאוויר: הקיבול שלו קטן, ו-${ltr('ε')} נקבע לפיו.</p>
      <p class="small muted">${ltr('cp')} של מים ואוויר כמו בשאר האפליקציה. UA קבוע לאורך המחליף, בלי איבודי חום לסביבה. המקור: ${SRC_HX}.</p>`;
  };
  const refresh = (full = true) => {
    if (st.Tci >= st.Thi) st.Tci = st.Thi - 1;
    dv.innerHTML = pipeSvg(); const p = profile(O(), 80);
    pv.innerHTML = plot({ xs: p.xs.map((x) => x * 100), series: [{ ys: p.th, col: COL.s, label: 'חם' }, { ys: p.tc, col: COL.v, label: 'קר' }], units: { x: 'מיקום לאורך המחליף [%]', l: '°C' }, H: 140, zero: false });
    out.innerHTML = results();
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  refresh();
  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'type') { st.type = b.dataset.v; root.querySelectorAll('[data-act="type"]').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.v === st.type))); }
    else if (b.dataset.act === 'fh' || b.dataset.act === 'fc') st[b.dataset.act] = b.dataset.v; else return;
    save(); refresh();
  });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['Thi', 'Tci', 'mh', 'mc', 'lUA'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
