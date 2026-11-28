// playground-vessel.js: the playground's pressure-vessel mode. A cylinder (or sphere) with a stress element
// on its wall, the hoop and radial stress across the wall by Lamé against the thin-wall average, and the
// von Mises factor of safety. Math: js/vessel.js (tests/vessel-cases.mjs).
import { vessel, lame, SRC_V } from './vessel.js';
import { ltr, num, text, arrow, slider, chips, plot, COL, go } from './elec-ui.js';

const KEY = 'mh-pg-vessel-v1';
const LIM = { p: [0.1, 100], di: [20, 2000], t: [1, 200], Sy: [100, 1200] };
const defaults = () => ({ shape: 'cyl', p: 2, di: 500, t: 5, Sy: 250 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!['cyl', 'sph'].includes(st.shape)) st.shape = 'cyl';
  for (const [k, [a, b]] of Object.entries(LIM)) st[k] = Math.min(b, Math.max(a, st[k]));
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };

function drawing(v) {
  const W = 360, H = 170;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="מכל לחץ ואלמנט מאמץ על הדופן">`;
  if (st.shape === 'cyl') {
    s += `<rect x="40" y="45" width="180" height="90" rx="4" fill="var(--surface-2)" stroke="var(--text)" stroke-width="1.5"/><ellipse cx="40" cy="90" rx="16" ry="45" fill="var(--surface-2)" stroke="var(--text)" stroke-width="1.5"/><ellipse cx="220" cy="90" rx="16" ry="45" fill="var(--surface-2)" stroke="var(--text)" stroke-width="1.5"/>`;
  } else s += `<circle cx="130" cy="90" r="62" fill="var(--surface-2)" stroke="var(--text)" stroke-width="1.5"/><ellipse cx="130" cy="90" rx="62" ry="16" fill="none" stroke="var(--muted)" stroke-dasharray="4 3"/>`;
  // stress element on the wall
  const ex = 130, ey = 70, e = 16, aT = 10 + 16 * Math.min(1, v.thinT / Math.max(v.thinT, v.thinL)), aL = 10 + 16 * Math.min(1, v.thinL / Math.max(v.thinT, v.thinL));
  s += `<rect x="${ex - e}" y="${ey - e}" width="${2 * e}" height="${2 * e}" fill="${COL.v}" fill-opacity="0.25" stroke="${COL.v}" stroke-width="1.5"/>`;
  s += arrow(ex, ey - e, ex, ey - e - aT, COL.s, 2.5, 6) + arrow(ex, ey + e, ex, ey + e + aT, COL.s, 2.5, 6) + arrow(ex - e, ey, ex - e - aL, ey, COL.i, 2.5, 6) + arrow(ex + e, ey, ex + e + aL, ey, COL.i, 2.5, 6);
  s += text(ex + 6, ey - e - aT + 4, 'σt', COL.s, 'start') + text(ex + e + aL + 2, ey - 4, st.shape === 'cyl' ? 'σl' : 'σt', COL.i, 'start');
  s += text(290, 50, `p = ${num(st.p, 1)} MPa`, '', 'middle') + text(290, 72, `d = ${num(st.di, 0)}, t = ${num(st.t, 1)} mm`, 'var(--muted)', 'middle') + text(290, 94, `t/r = ${num(v.ratio, 3)}`, v.ratio > 0.1 ? COL.s : 'var(--muted)', 'middle');
  s += text(290, 120, v.ratio > 0.1 ? 'דופן עבה: Lamé' : 'דופן דקה', v.ratio > 0.1 ? COL.s : COL.p, 'middle');
  return s + '</svg>';
}

export function renderVessel(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>🛢 מכלי לחץ</h2><p class="small muted">לחץ פנימי מותח את הדופן לכל הכיוונים. בגליל, המאמץ ההיקפי (hoop) כפול מהצירי, ולכן גליל מתפוצץ לאורכו (סדק לאורך הגליל). בדופן עבה המאמץ לא אחיד, והכי גבוה בצד הפנימי.</p></div>
    <div class="card pg-stage"><div id="vsDraw" style="margin-top:22px"></div><div id="vsPlot"></div></div>
    <div class="card" id="vsEd"></div>
    <div class="card" id="vsRes"></div>`;
  const dv = root.querySelector('#vsDraw'), pv = root.querySelector('#vsPlot'), ed = root.querySelector('#vsEd'), out = root.querySelector('#vsRes');
  const editor = () => `${chips([['cyl', 'גליל עם קצוות סגורים'], ['sph', 'כדור']], st.shape, 'shape')}
    ${slider('p', 'לחץ פנימי p', ltr(`${num(st.p, 1)} MPa = ${num(st.p * 10, 0)} bar`), LIM.p, 0.1, st.p)}${slider('di', 'קוטר פנימי d', ltr(`${num(st.di, 0)} mm`), LIM.di, 5, st.di)}${slider('t', 'עובי דופן t', ltr(`${num(st.t, 1)} mm`), LIM.t, 0.5, st.t)}
    ${slider('Sy', 'חוזק כניעה Sy', ltr(`${num(st.Sy, 0)} MPa`), LIM.Sy, 10, st.Sy)}`;
  const results = (v) => {
    const err = (v.thickT / (st.shape === 'cyl' ? v.thinT : v.thinT) - 1) * 100;
    return `<div class="pg-status ${v.n < 1 ? 'bad' : v.n < 2 ? 'warn' : 'good'}">${v.n < 1 ? 'הדופן נכנעת' : 'הדופן מחזיקה'}: מקדם ביטחון ${ltr(`n = Sy/σ′ = ${num(v.n, 2)}`)}.${v.ratio > 0.1 ? ` הדופן עבה (${ltr(`t/r = ${num(v.ratio, 2)}`)}): הנוסחה הפשוטה מטעה ב-${ltr(`${num(err, 0)}%`)}.` : ''}</div>
      <div class="pg-max">
      <div><span>היקפי, דופן דקה</span><b>${ltr(`σt = p·d/${st.shape === 'cyl' ? '2' : '4'}t = ${num(v.thinT, 1)} MPa`)}</b></div><div><span>${st.shape === 'cyl' ? 'צירי, דופן דקה' : 'בכל כיוון'}</span><b>${ltr(`${st.shape === 'cyl' ? 'σl = p·d/4t' : 'σ'} = ${num(v.thinL, 1)} MPa`)}</b></div>
      <div><span>היקפי בצד הפנימי (Lamé)</span><b>${ltr(`σt = ${num(v.thickT, 1)} MPa`)}</b></div><div><span>רדיאלי בצד הפנימי</span><b>${ltr(`σr = −p = ${num(v.thickR, 1)} MPa`)}</b></div>
      <div><span>מאמץ שקול von Mises</span><b>${ltr(`σ′ = ${num(v.vm, 1)} MPa`)}</b></div><div><span>גזירה מקסימלית</span><b>${ltr(`τmax = ${num(v.tau, 1)} MPa`)}</b></div></div>
      <p class="small">שלושת המאמצים הראשיים בדופן הם ההיקפי, הצירי והרדיאלי. בדופן דקה מזניחים את הרדיאלי, ואז הגזירה המקסימלית האמיתית יוצאת מחוץ למישור הדופן (ראה ${go('mohr', '◯ מעגל Mohr')}, "מכל לחץ"). ${st.shape === 'cyl' ? 'כדור באותו קוטר ועובי נושא פי 2 לחץ, ולכן מכלי גז גדולים כדוריים.' : 'בכדור המאמץ שווה בכל הכיוונים, חצי מההיקפי של גליל באותו קוטר ועובי.'}</p>
      <p class="small"><b>מה כדאי לנסות:</b> הגדל את העובי עד ${ltr('t/r > 0.1')} וראה את הקווים בגרף נפרדים: ההיקפי גבוה בצד הפנימי ונמוך בחיצוני. לכן הוספת עובי למכל עבה עוזרת פחות ופחות. בגליל, התפר שנושא את ההיקפי הוא התפר האורכי, ולכן בודקים אותו ראשון.</p>
      <p class="small muted">לחץ פנימי בלבד, דופן אחידה, הרחק מהקצוות ומהחיבורים (שם יש מאמצי כפיפה נוספים). תכן מכלים בפועל לפי תקן (כמו ASME BPVC), עם מקדמי תפר ותוספת קורוזיה. המקור: ${SRC_V}.</p>`;
  };
  const refresh = (full = true) => {
    const v = vessel(st); dv.innerHTML = drawing(v);
    const xs = [], ht = [], hr = [], thin = []; for (let i = 0; i <= 40; i++) { const r = v.ri + ((v.ro - v.ri) * i) / 40; xs.push(r); const s = lame(st.p, v.ri, v.ro, r); ht.push(st.shape === 'cyl' ? s.t : (st.p * v.ri ** 3 * (v.ro ** 3 + 2 * r ** 3)) / (2 * r ** 3 * (v.ro ** 3 - v.ri ** 3))); hr.push(st.shape === 'cyl' ? s.r : (-st.p * v.ri ** 3 * (v.ro ** 3 - r ** 3)) / (r ** 3 * (v.ro ** 3 - v.ri ** 3))); thin.push(v.thinT); }
    pv.innerHTML = plot({ xs, series: [{ ys: ht, col: COL.s, label: 'σt (Lamé)' }, { ys: hr, col: COL.v, label: 'σr' }, { ys: thin, col: 'var(--muted)', label: 'דופן דקה', dash: '4 3', w: 1.2 }], units: { x: 'r [mm]', l: 'MPa' }, H: 140 });
    out.innerHTML = results(v);
    if (full) ed.innerHTML = editor();
    else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  refresh();
  root.addEventListener('click', (ev) => { const b = ev.target.closest('[data-act="shape"]'); if (!b) return; st.shape = b.dataset.v; save(); refresh(); });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!f || !(f in LIM)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = Math.min(LIM[f][1], Math.max(LIM[f][0], v)); save(); refresh(false);
  });
}
