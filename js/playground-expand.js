// playground-expand.js: the playground's thermal-expansion mode. Part 1: a shaft in a hub of other materials,
// the fit against temperature (an aluminium housing loses its grip on a steel bearing when hot). Part 2: a bar
// between two walls with a gap: free growth, contact and thermal stress. Math: js/thermal.js (tests/thermal-cases.mjs).
import { fitAt, tZero, bar, TMATS, SRC_TH } from './thermal.js';
import { ltr, num, text, slider, chips, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-expand-v1';
const defaults = () => ({ part: 'fit', shaft: 'steel', hub: 'al', d: 20, fit20: -15, T: 80, mat: 'steel', L: 1000, g: 0.5, dT: 60 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!['fit', 'bar'].includes(st.part)) st.part = 'fit'; for (const k of ['shaft', 'hub', 'mat']) if (!TMATS[st[k]]) st[k] = 'steel';
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const mchips = (act, cur) => chips(Object.entries(TMATS).map(([k, m]) => [k, `${m.name} (${m.a})`]), cur, act);

function fitSvg(f) {
  const W = 360, H = 150, cx = 90, cy = 75, Rh = 58, Rs = 34, gap = Math.max(-8, Math.min(8, f / 3));
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="ציר בתוך רכזת">`;
  s += `<circle cx="${cx}" cy="${cy}" r="${Rh}" fill="${COL.i}" fill-opacity="0.25" stroke="var(--text)"/><circle cx="${cx}" cy="${cy}" r="${Rs + Math.max(0, gap)}" fill="var(--surface)" stroke="var(--text)"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${Rs - Math.min(0, gap) * 0}" fill="${COL.v}" fill-opacity="${gap < 0 ? 0.6 : 0.35}" stroke="${gap < 0 ? COL.s : 'var(--text)'}" stroke-width="${gap < 0 ? 2.5 : 1}"/>`;
  s += text(230, 40, `רכזת: ${TMATS[st.hub].name}`, COL.i, 'middle') + text(230, 60, `ציר: ${TMATS[st.shaft].name}`, COL.v, 'middle');
  s += text(230, 92, `${num(st.T, 0)} °C`, '', 'middle') + text(230, 114, f < 0 ? `לחיצה ${num(-f, 1)} µm` : `מרווח ${num(f, 1)} µm`, f < 0 ? COL.s : COL.p, 'middle');
  return s + '</svg>';
}
function barSvg(b) {
  const W = 360, H = 120, x0 = 40, x1 = 320, len = x1 - x0, k = len / st.L, g = st.g * k * 20, grow = Math.min(b.free, st.g) * k * 20; // growth exaggerated ×20
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="מוט בין שני קירות">`;
  s += `<rect x="${x0 - 12}" y="20" width="12" height="80" fill="var(--muted)" opacity="0.6"/><rect x="${x0 + len * 0.8 + g}" y="20" width="12" height="80" fill="var(--muted)" opacity="0.6"/>`;
  s += `<rect x="${x0}" y="48" width="${(len * 0.8 + grow).toFixed(1)}" height="24" fill="${b.touch ? COL.s : COL.v}" fill-opacity="0.45" stroke="${b.touch ? COL.s : COL.v}"/>`;
  s += text(x0 + len * 0.4, 40, b.touch ? `σ = ${num(b.sigma, 0)} MPa (לחיצה)` : `גדל ${num(b.free, 3)} mm, עוד לא נוגע`, b.touch ? COL.s : COL.p);
  s += text(W / 2, H - 6, 'ההתארכות בציור מוגדלת', 'var(--muted)');
  return s + '</svg>';
}

export function renderExpand(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>🌡 התפשטות תרמית</h2><p class="small muted">כל חומר מתארך בחימום לפי ${ltr('ΔL = α·L·ΔT')}. כשמחברים שני חומרים שונים, או כשמונעים מחלק להתארך, ההבדל הקטן הזה הופך להתאמה שנעלמת, לרווח שנסגר או למאמץ גדול.</p></div>
    <div class="card pg-stage"><div style="margin-top:22px">${chips([['fit', 'ציר ברכזת'], ['bar', 'מוט בין קירות']], st.part, 'part')}</div><div id="exDraw"></div><div id="exPlot"></div></div>
    <div class="card" id="exEd"></div>
    <div class="card" id="exRes"></div>`;
  const dv = root.querySelector('#exDraw'), pv = root.querySelector('#exPlot'), ed = root.querySelector('#exEd'), out = root.querySelector('#exRes');
  const editor = () => st.part === 'fit'
    ? `<h3 class="pg-h">ציר</h3>${mchips('shaft', st.shaft)}<h3 class="pg-h">רכזת</h3>${mchips('hub', st.hub)}
      ${slider('d', 'קוטר d', ltr(`${num(st.d, 0)} mm`), [5, 100], 1, st.d)}${slider('fit20', 'התאמה ב-20°C (שלילי = לחיצה)', ltr(`${num(st.fit20, 0)} µm`), [-50, 50], 1, st.fit20)}${slider('T', 'טמפרטורת עבודה', ltr(`${num(st.T, 0)} °C`), [-60, 250], 1, st.T)}`
    : `${mchips('mat', st.mat)}${slider('L', 'אורך L', ltr(`${num(st.L, 0)} mm`), [100, 5000], 10, st.L)}${slider('g', 'מרווח בקצה g', ltr(`${num(st.g, 2)} mm`), [0, 5], 0.05, st.g)}${slider('dT', 'שינוי טמפרטורה ΔT', ltr(`${num(st.dT, 0)} K`), [0, 200], 1, st.dT)}`;
  const results = () => {
    if (st.part === 'fit') {
      const f = fitAt(st.shaft, st.hub, st.d, st.fit20, st.T), tz = tZero(st.shaft, st.hub, st.d, st.fit20), da = TMATS[st.hub].a - TMATS[st.shaft].a;
      const lost = st.fit20 < 0 && f >= 0, seized = st.fit20 > 0 && f <= 0;
      return `<div class="pg-status ${lost || seized ? 'bad' : 'good'}">${lost ? `ב-${ltr(`${num(st.T, 0)} °C`)} הלחיצה נעלמה: הרכזת התרחבה יותר מהציר, והחלק יכול להסתובב או ליפול.` : seized ? `ב-${ltr(`${num(st.T, 0)} °C`)} המרווח נסגר: החלקים ננעלים (תפיסה).` : f < 0 ? `ב-${ltr(`${num(st.T, 0)} °C`)} עדיין לחיצה של ${ltr(`${num(-f, 1)} µm`)}.` : `ב-${ltr(`${num(st.T, 0)} °C`)} מרווח של ${ltr(`${num(f, 1)} µm`)}.`}</div>
        <div class="pg-max"><div><span>שינוי ההתאמה</span><b>${ltr(`Δ = (α_hub − α_shaft)·d·ΔT = ${num(f - st.fit20, 1)} µm`)}</b></div><div><span>טמפרטורת אפס</span><b>${tz == null ? 'אותו חומר: לא משתנה' : ltr(`${num(tz, 0)} °C`)}</b></div></div>
        <p class="small">${da > 0 ? 'הרכזת מתרחבת יותר מהציר: בחום ההתאמה משתחררת, ובקור מתהדקת.' : da < 0 ? 'הציר מתרחב יותר מהרכזת: בחום ההתאמה מתהדקת, ובקור משתחררת.' : 'אותו α: ההתאמה לא תלויה בטמפרטורה.'} זו בעיה מוכרת בבית אלומיניום עם מיסב פלדה: בהרכבה בחדר הוא לחוץ, ובמנוע חם הוא מסתובב בבית. פותרים בתותב פלדה, בהתאמה הדוקה יותר או בנעילה צירית.</p>`;
    }
    const b = bar(st.mat, st.L, st.g, st.dT), m = TMATS[st.mat];
    return `<div class="pg-status ${b.touch ? 'bad' : 'good'}">${b.touch ? `המוט נגע בקיר ב-${ltr(`ΔT = ${num(b.dTtouch, 0)} K`)}, ומעבר לזה נלחץ: ${ltr(`σ = ${num(b.sigma, 0)} MPa`)}.` : `המוט מתארך ${ltr(`${num(b.free, 3)} mm`)} ועוד לא נגע. הוא ייגע ב-${ltr(`ΔT = ${num(b.dTtouch, 0)} K`)}.`}</div>
      <div class="pg-max"><div><span>התארכות חופשית</span><b>${ltr(`δ = α·L·ΔT = ${num(b.free, 3)} mm`)}</b></div><div><span>מאמץ בריסון מלא</span><b>${ltr(`σ = −E·α·ΔT = ${num(-m.E * 1e3 * m.a * 1e-6 * st.dT, 0)} MPa`)}</b></div></div>
      <p class="small">מאמץ תרמי לא תלוי באורך ולא בשטח, רק ב-${ltr('E·α·ΔT')}: מוט פלדה מרוסן לגמרי מקבל כ-2.5 MPa לכל מעלה. לכן משאירים מרווח או מוסיפים חיבור התפשטות (expansion joint) בצנרת ארוכה, בגשרים ובמסילות. מוט ארוך ודק שנלחץ עלול גם לקרוס הצידה.</p>`;
  };
  const refresh = (full = true) => {
    if (st.part === 'fit') {
      dv.innerHTML = fitSvg(fitAt(st.shaft, st.hub, st.d, st.fit20, st.T));
      const xs = [], ys = []; for (let T = -60; T <= 250; T += 5) { xs.push(T); ys.push(fitAt(st.shaft, st.hub, st.d, st.fit20, T)); }
      pv.innerHTML = plot({ xs, series: [{ ys, col: COL.v, label: 'התאמה [µm] (שלילי = לחיצה)' }], units: { x: 'T [°C]', l: 'µm' }, marks: [{ x: st.T, label: `${num(st.T, 0)}°C`, col: COL.i }], H: 130, sym: false });
    } else { dv.innerHTML = barSvg(bar(st.mat, st.L, st.g, st.dT)); pv.innerHTML = ''; }
    out.innerHTML = results() + `<p class="small muted">ערכי α (בתוך הכפתורים, ${ltr('10⁻⁶/K')}) ו-${ltr('E')} טיפוסיים בטמפרטורת החדר: פלדה, אלומיניום ונירוסטה כמו בשאר האפליקציה, והשאר לפי ${SRC_TH}. α משתנה מעט עם הטמפרטורה.</p>`;
    if (full) ed.innerHTML = editor();
    else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  refresh();
  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'part') { st.part = b.dataset.v; root.querySelectorAll('[data-act="part"]').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.v === st.part))); }
    else if (['shaft', 'hub', 'mat'].includes(act)) st[act] = b.dataset.v; else return;
    save(); refresh();
  });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['d', 'fit20', 'T', 'L', 'g', 'dT'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
