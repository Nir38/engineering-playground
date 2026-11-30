// playground-crack.js: the playground's fracture-mechanics mode. A cracked plate under cyclic stress: the crack
// grows by the Paris law (animated over the life), the stress intensity against the toughness, the critical crack
// size, cycles to failure, and the inspection window from a detectable crack. Math: js/crack.js (tests/crack-cases.mjs).
import { kI, aCrit, cycles, sizeAt, SRC_CK } from './crack.js';
import { ltr, num, text, arrow, slider, chips, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-crack-v1';
const TYPES = { edge: ['סדק שפה', 1.12], center: ['סדק במרכז', 1] };
const defaults = () => ({ type: 'edge', ds: 200, ai: 1, ad: 3, KIc: 50, lc: -11.16, m: 3, f: 0 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!TYPES[st.type]) st.type = 'edge';
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const P = () => { const Y = TYPES[st.type][1], ac = aCrit(Y, st.ds, st.KIc), ai = st.ai / 1000, C = 10 ** st.lc, g = { Y, ds: st.ds, ai, af: ac, C, m: st.m }; return { Y, ac, ai, C, g, N: ac > ai ? cycles(g) : 0 }; };

function drawing(p, a) {
  const W = 360, H = 170, x0 = 40, x1 = 320, y0 = 40, y1 = 130, yc = (y0 + y1) / 2, span = Math.max(p.ac, p.ai) * (st.type === 'edge' ? 1.6 : 3), sc = (x1 - x0) / span, broke = a >= p.ac * 0.999;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="לוח עם סדק">`;
  s += `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="${COL.v}" opacity="0.2" stroke="${COL.v}"/>`;
  const L = a * sc, xs = st.type === 'edge' ? x0 : (x0 + x1) / 2 - L, xe = st.type === 'edge' ? x0 + L : (x0 + x1) / 2 + L, open = broke ? 10 : 3;
  s += `<path d="M ${xs} ${yc} L ${(xs + xe) / 2} ${yc - open} L ${xe} ${yc} L ${(xs + xe) / 2} ${yc + open} Z" fill="${broke ? COL.s : 'var(--text)'}"/>`;
  for (const xt of st.type === 'edge' ? [xe] : [xs, xe]) s += `<circle cx="${xt}" cy="${yc}" r="${broke ? 0 : 7}" fill="${COL.s}" opacity="0.35"/>`;
  const acX = st.type === 'edge' ? x0 + p.ac * sc : (x0 + x1) / 2 + p.ac * sc;
  s += `<line x1="${acX}" y1="${y0 - 4}" x2="${acX}" y2="${y1 + 4}" stroke="${COL.s}" stroke-dasharray="4 3"/>` + text(acX, y1 + 16, 'ac', COL.s, 'middle');
  for (let x = x0 + 25; x < x1; x += 50) s += arrow(x, y0 - 4, x, y0 - 24, COL.i, 1.6, 5) + arrow(x, y1 + 4, x, y1 + 24, COL.i, 1.6, 5);
  s += text(x0, 14, broke ? 'שבר!' : `a = ${num(a * 1000, 2)} mm`, broke ? COL.s : '', 'start') + text(x1, 14, `K = ${num(kI(p.Y, st.ds, Math.min(a, p.ac)), 1)} MPa√m`, broke ? COL.s : '', 'end');
  return s + '</svg>';
}

export function renderCrack(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>⚡ מכניקת שבר וגידול סדק</h2><p class="small muted">לכל חלק אמיתי יש פגמים קטנים. תחת עומס מחזורי, סדק קטן גדל קצת בכל מחזור, לאט מאוד בהתחלה ומהר מאוד בסוף. כשמקדם עוצמת המאמץ ${ltr('K')} מגיע לחוזק השבר של החומר (${ltr('KIc')}), החלק נשבר בבת אחת. ככה מתכננים מטוסים: מניחים שיש סדק, ובודקים לפני שהוא מגיע לגודל הקריטי.</p></div>
    <div class="card pg-stage"><div style="margin-top:22px">${chips(Object.entries(TYPES).map(([k, v]) => [k, v[0]]), st.type, 'type')}</div><div id="ckDraw"></div><div class="chips"><button class="btn" data-act="play">▶ הרץ מחזורים</button></div>${slider('f', 'מחזורים מתוך החיים', '', [0, 1], 0.002, st.f)}<div id="ckPlot"></div></div>
    <div class="card" id="ckEd"></div>
    <div class="card" id="ckRes"></div>`;
  const dv = root.querySelector('#ckDraw'), pv = root.querySelector('#ckPlot'), ed = root.querySelector('#ckEd'), out = root.querySelector('#ckRes'), fs = root.querySelector('[data-f="f"]');
  let anim = 0;
  const editor = () => `${slider('ds', 'טווח מאמץ Δσ (R = 0)', ltr(`${num(st.ds, 0)} MPa`), [20, 500], 5, st.ds)}${slider('ai', 'סדק התחלתי ai', ltr(`${num(st.ai, 2)} mm`), [0.05, 10], 0.05, st.ai)}${slider('ad', 'סדק שאפשר לגלות בבדיקה', ltr(`${num(st.ad, 1)} mm`), [0.5, 20], 0.5, st.ad)}
    ${slider('KIc', 'חוזק שבר KIc (דוגמה)', ltr(`${num(st.KIc, 0)} MPa√m`), [10, 200], 1, st.KIc)}${slider('lc', 'קבוע Paris C (דוגמה)', ltr(`${(10 ** st.lc).toExponential(2)}`), [-13, -9], 0.02, st.lc)}${slider('m', 'מעריך Paris m (דוגמה)', ltr(num(st.m, 2)), [2.1, 4.5], 0.05, st.m)}`;
  const results = (p) => {
    if (p.ac <= p.ai) return `<div class="pg-status bad">הסדק כבר גדול מהקריטי (${ltr(`ac = ${num(p.ac * 1000, 2)} mm`)}): החלק נשבר בעומס הראשון.</div>`;
    const ad = st.ad / 1000, win = ad < p.ac ? cycles({ ...p.g, ai: Math.max(ad, p.ai) }) : 0;
    return `<div class="pg-status good">חיים: ${ltr(`N ≈ ${p.N.toExponential(2)}`)} מחזורים, עד שהסדק מגיע ל-${ltr(`ac = ${num(p.ac * 1000, 2)} mm`)}.</div>
    <div class="pg-max"><div><span>K בהתחלה</span><b>${ltr(`${num(kI(p.Y, st.ds, p.ai), 1)} MPa√m`)}</b></div><div><span>גודל קריטי</span><b>${ltr(`ac = (1/π)·(KIc/Yσ)² = ${num(p.ac * 1000, 2)} mm`)}</b></div>
      <div><span>מסדק שמגלים עד שבר</span><b>${ad < p.ac ? ltr(`${win.toExponential(2)} מחזורים`) : 'לא מספיק: הסדק נשבר לפני שרואים אותו'}</b></div><div><span>סוג הסדק</span><b>${st.type === 'edge' ? 'סדק שפה, Y = 1.12' : 'סדק במרכז, Y = 1'}</b></div></div>
    <p class="small">${ltr('da/dN = C·ΔK^m')}: מאחר ש-${ltr('ΔK')} גדל עם ${ltr('√a')}, הסדק מאיץ את עצמו. רוב החיים עוברים כשהסדק עוד קטן ובלתי נראה, והסוף מהיר. בתכנון לפי עמידות לנזק (damage tolerance) קובעים מרווח בדיקות קצר בהרבה מהזמן שבין סדק שאפשר לגלות לסדק קריטי.</p>
    <p class="small"><b>מה כדאי לנסות:</b> לחץ "הרץ מחזורים" וראה את הסדק זוחל ואז "מתפוצץ". הכפל את טווח המאמץ: החיים יורדים פי ${ltr('2^m')}. הקטן את ${ltr('KIc')} (חומר פריך): הגודל הקריטי קטן, וחלון הבדיקה נסגר. הקטן את הסדק ההתחלתי: איכות ייצור וביקורת מאריכות חיים.</p>
    <p class="small muted">לוח רחב, ${ltr('Y')} קבוע, ${ltr('R = 0')} בלי השפעת מאמץ ממוצע, בלי סף ${ltr('ΔKth')} ובלי פלסטיות בקצה. ${ltr('KIc')}, ${ltr('C')} ו-${ltr('m')} הם דוגמה: לוקחים אותם מנתוני החומר. המקור: ${SRC_CK}.</p>`;
  };
  const show = () => {
    const p = P(), a = p.ac > p.ai ? sizeAt({ ...p.g, N: st.f * p.N }) : p.ac; dv.innerHTML = drawing(p, a);
    if (p.ac > p.ai) { const xs = [], ys = [], yc = []; for (let i = 0; i <= 100; i++) { const N = (p.N * i) / 100; xs.push(N / 1000); ys.push(sizeAt({ ...p.g, N }) * 1000); yc.push(p.ac * 1000); } pv.innerHTML = plot({ xs, series: [{ ys, col: COL.s, label: 'a' }, { ys: yc, col: 'var(--muted)', label: 'ac', dash: '5 3', w: 1.2 }], units: { x: 'אלפי מחזורים', l: 'a [mm]' }, marks: [{ x: (st.f * p.N) / 1000, label: 'עכשיו', col: COL.i }], H: 120 }); } else pv.innerHTML = '';
  };
  const refresh = (full = true) => {
    show(); out.innerHTML = results(P());
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  const play = () => {
    const id = ++anim, t0 = performance.now();
    const step = (now) => { if (!root.isConnected || id !== anim) return; st.f = Math.min(1, (now - t0) / 4000); fs.value = st.f; show(); if (st.f < 1) requestAnimationFrame(step); else { anim = 0; save(); } };
    requestAnimationFrame(step);
  };
  refresh();
  root.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-act="play"]')) { play(); return; }
    const b = ev.target.closest('[data-act="type"]'); if (!b) return;
    anim = 0; st.type = b.dataset.v; root.querySelectorAll('[data-act="type"]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.v === st.type))); save(); refresh();
  });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['ds', 'ai', 'ad', 'KIc', 'lc', 'm', 'f'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    anim = 0; st[f] = v; save(); if (f === 'f') show(); else refresh(false);
  });
}
