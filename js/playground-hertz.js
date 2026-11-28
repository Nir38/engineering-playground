// playground-hertz.js: the playground's Hertz contact mode. Two spheres or two cylinders pressed together
// (convex, flat or concave partner): the contact size, the pressure distribution, the stresses along the depth
// and where the largest shear is (below the surface: why bearings and gears pit).
// Math: js/hertz.js (tests/hertz-cases.mjs).
import { contact, stressAt, maxShear, SRC_HZ } from './hertz.js';
import { ltr, num, text, slider, chips, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-hertz-v1';
const MATP = { ss: { name: 'פלדה על פלדה', E1: 207e3, nu1: 0.3, E2: 207e3, nu2: 0.3 }, sa: { name: 'פלדה על אלומיניום', E1: 207e3, nu1: 0.3, E2: 71.7e3, nu2: 0.33 } };
const defaults = () => ({ shape: 'sph', partner: 'flat', lF: Math.log10(500), d1: 10, d2: 40, l: 10, mp: 'ss' });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!['sph', 'cyl'].includes(st.shape)) st.shape = 'sph'; if (!['convex', 'flat', 'concave'].includes(st.partner)) st.partner = 'flat'; if (!MATP[st.mp]) st.mp = 'ss';
  if (st.partner === 'concave' && st.d2 <= st.d1) st.d2 = st.d1 * 1.1;
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const d2eff = () => (st.partner === 'flat' ? Infinity : st.partner === 'concave' ? -st.d2 : st.d2);
const C = () => contact({ shape: st.shape, F: 10 ** st.lF, d1: st.d1, d2: d2eff(), l: st.l, ...MATP[st.mp] });

function drawing(c, ms) {
  const W = 360, H = 200, cx = 150, y0 = 110, R = 50;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="שני גופים במגע">`;
  // lower body
  if (st.partner === 'flat') s += `<rect x="40" y="${y0}" width="220" height="70" fill="var(--surface-2)" stroke="var(--text)"/>`;
  else if (st.partner === 'convex') { const R2 = Math.min(90, R * (st.d2 / st.d1)); s += `<circle cx="${cx}" cy="${y0 + R2}" r="${R2}" fill="var(--surface-2)" stroke="var(--text)"/>`; }
  else { const R2 = R * (st.d2 / st.d1); s += `<path d="M40,${y0 - 30} L40,${y0 + 70} L260,${y0 + 70} L260,${y0 - 30} L${cx + Math.sqrt(Math.max(0, R2 * R2 - (R2 - 30) ** 2))},${y0 - 30} A${R2},${R2} 0 0 1 ${cx - Math.sqrt(Math.max(0, R2 * R2 - (R2 - 30) ** 2))},${y0 - 30} Z" fill="var(--surface-2)" stroke="var(--text)"/>`; }
  s += `<circle cx="${cx}" cy="${y0 - R}" r="${R}" fill="${COL.v}" fill-opacity="0.25" stroke="var(--text)"/>`;
  if (c) {
    const w = 46; // drawn half-width of the contact (exaggerated, not to scale)
    let p = ''; for (let i = 0; i <= 40; i++) { const x = -1 + (2 * i) / 40, pr = st.shape === 'sph' ? Math.sqrt(Math.max(0, 1 - x * x)) : Math.sqrt(Math.max(0, 1 - x * x)); p += `${(cx + x * w).toFixed(1)},${(y0 - 4 - 30 * pr).toFixed(1)} `; }
    s += `<polyline points="${p}" fill="${COL.s}" fill-opacity="0.2" stroke="${COL.s}" stroke-width="2"/><line x1="${cx - w}" y1="${y0}" x2="${cx + w}" y2="${y0}" stroke="${COL.s}" stroke-width="3"/>`;
    s += `<circle cx="${cx}" cy="${y0 + (ms.z / c.half) * w}" r="6" fill="${COL.q}" stroke="#fff" stroke-width="1.5"/>`;
    s += text(262, 60, `${st.shape === 'sph' ? 'a' : 'b'} = ${num(c.half * 1000, 1)} µm`, COL.s, 'start') + text(262, 82, `pmax = ${num(c.pmax, 0)} MPa`, COL.s, 'start') + text(262, 120, `τmax בעומק`, COL.q, 'start') + text(262, 138, `${num(ms.z * 1000, 1)} µm`, COL.q, 'start');
    s += text(cx, H - 4, 'רוחב המגע מוגדל מאוד בציור', 'var(--muted)');
  }
  return s + '</svg>';
}

export function renderHertz(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>● מאמצי מגע (Hertz)</h2><p class="small muted">כדור או גליל שנלחצים על משטח נוגעים בשטח זעיר, והלחץ שם עצום. החשוב: הגזירה המקסימלית לא על פני השטח אלא <b>מתחתיו</b>. שם מתחיל סדק עייפות שמתפתח לשבב (pitting), וזה מה שגומר מיסבים, גלגלי שיניים וזיזים.</p></div>
    <div class="card pg-stage"><div id="hzDraw" style="margin-top:22px"></div><div id="hzPlot"></div></div>
    <div class="card" id="hzEd"></div>
    <div class="card" id="hzRes"></div>`;
  const dv = root.querySelector('#hzDraw'), pv = root.querySelector('#hzPlot'), ed = root.querySelector('#hzEd'), out = root.querySelector('#hzRes');
  const editor = () => `${chips([['sph', 'כדורים (מגע נקודתי)'], ['cyl', 'גלילים (מגע קווי)']], st.shape, 'shape')}${chips([['convex', 'גוף קמור'], ['flat', 'משטח שטוח'], ['concave', 'שקע (מסילה)']], st.partner, 'partner')}${chips(Object.entries(MATP).map(([k, m]) => [k, m.name]), st.mp, 'mp')}
    ${slider('lF', 'כוח F', ltr(`${num(10 ** st.lF, 0)} N`), [1, 5], 0.01, st.lF)}${slider('d1', 'קוטר הגוף העליון d1', ltr(`${num(st.d1, 1)} mm`), [2, 100], 0.5, st.d1)}${st.partner === 'flat' ? '' : slider('d2', st.partner === 'concave' ? 'קוטר השקע d2' : 'קוטר הגוף התחתון d2', ltr(`${num(st.d2, 1)} mm`), [2, 300], 0.5, st.d2)}${st.shape === 'cyl' ? slider('l', 'אורך המגע l', ltr(`${num(st.l, 0)} mm`), [1, 100], 1, st.l) : ''}`;
  const results = (c, ms) => {
    if (!c) return '<div class="pg-status bad">בשקע, הקוטר שלו חייב להיות גדול מקוטר הגוף שבתוכו.</div>';
    return `<div class="pg-max"><div><span>${st.shape === 'sph' ? 'רדיוס אזור המגע' : 'חצי רוחב המגע'}</span><b>${ltr(`${st.shape === 'sph' ? 'a' : 'b'} = ${num(c.half * 1000, 1)} µm`)}</b></div><div><span>לחץ מקסימלי</span><b>${ltr(`pmax = ${num(c.pmax, 0)} MPa`)}</b></div>
      <div><span>גזירה מקסימלית מתחת לשטח</span><b>${ltr(`τmax = ${num(ms.tau, 0)} MPa = ${num(ms.tau / c.pmax, 2)}·pmax`)}</b></div><div><span>בעומק</span><b>${ltr(`z = ${num(ms.z * 1000, 1)} µm = ${num(ms.z / c.half, 2)}·${st.shape === 'sph' ? 'a' : 'b'}`)}</b></div></div>
      <p class="small">הלחץ גדל לאט עם הכוח (${st.shape === 'sph' ? ltr('pmax ∝ F^⅓') + ' בכדור' : ltr('pmax ∝ F^½') + ' בגליל'}), כי גם שטח המגע גדל. בגרף רואים שכל המאמצים לוחצים, אבל ההפרש ביניהם, הגזירה, מגיע לשיא בעומק ${ltr(st.shape === 'sph' ? '≈ 0.48a' : '≈ 0.79b')}. לכן מקשים את פני השטח לעומק שמכסה את השיא הזה (הקשיה שטחית, cementation).</p>
      <p class="small"><b>מה כדאי לנסות:</b> החלף משטח שטוח בשקע עם קוטר קרוב לקוטר הכדור: המגע מתפזר והלחץ יורד מאוד. לכן במסבים המסילה בנויה כשקע מעוגל. החלף לפלדה על אלומיניום: החומר הרך "נכנע" יותר והלחץ יורד, אבל האלומיניום גם חלש יותר.</p>
      <p class="small muted">מגע אלסטי בלי חיכוך, גופים חלקים ואיזוטרופיים. המאמצים בגרף מחושבים לגוף העליון. המקור: ${SRC_HZ}.</p>`;
  };
  const refresh = (full = true) => {
    const c = C(), ms = c ? maxShear(st.shape, c.pmax, c.half, MATP[st.mp].nu1) : null;
    dv.innerHTML = drawing(c, ms);
    if (c) { const xs = [], sx = [], sy = [], sz = [], tau = []; for (let i = 0; i <= 80; i++) { const z = (3 * c.half * i) / 80, q = stressAt(st.shape, c.pmax, c.half, MATP[st.mp].nu1, z); xs.push(z / c.half); sx.push(q.sx); sy.push(q.sy); sz.push(q.sz); tau.push(q.tau); } pv.innerHTML = plot({ xs, series: [{ ys: sz, col: COL.v, label: 'σz' }, { ys: sx, col: COL.i, label: 'σx' }, ...(st.shape === 'cyl' ? [{ ys: sy, col: COL.p, label: 'σy', dash: '4 3' }] : []), { ys: tau, col: COL.q, label: 'τ' }], units: { x: `עומק z/${st.shape === 'sph' ? 'a' : 'b'}`, l: 'MPa' }, marks: [{ x: ms.z / c.half, label: 'τmax', col: COL.q }], H: 150 }); } else pv.innerHTML = '';
    out.innerHTML = results(c, ms);
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  refresh();
  root.addEventListener('click', (ev) => { const b = ev.target.closest('[data-act]'); if (!b || !['shape', 'partner', 'mp'].includes(b.dataset.act)) return; st[b.dataset.act] = b.dataset.v; if (st.partner === 'concave' && st.d2 <= st.d1) st.d2 = Math.round(st.d1 * 1.1 * 10) / 10; save(); refresh(); });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['lF', 'd1', 'd2', 'l'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
