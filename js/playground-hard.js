// playground-hard.js: the playground's hardness and quenching mode. Part 1: the hardness tests (Brinell,
// Vickers, Rockwell C/B) with the indentation drawn to scale and the number computed from it. Part 2: a
// schematic continuous-cooling diagram of a eutectoid steel with a cooling-rate slider and the product.
// Math: js/hardness.js (tests/hardness-cases.mjs).
import { hb, hv, hrc, hrb, brinellOk, tsFromHB, cctProduct, RCRIT, RPEARL, MS, SRC_H } from './hardness.js';
import { ltr, num, text, slider, chips, COL } from './elec-ui.js';

const KEY = 'mh-pg-hard-v1';
const TESTS = {
  hb: { name: 'Brinell', lim: [2, 6.5], step: 0.05, unit: 'mm', label: 'קוטר הטביעה d' },
  hv: { name: 'Vickers', lim: [0.1, 1.5], step: 0.01, unit: 'mm', label: 'אלכסון הטביעה d' },
  hrc: { name: 'Rockwell C', lim: [0.04, 0.16], step: 0.001, unit: 'mm', label: 'עומק קבוע h' },
  hrb: { name: 'Rockwell B', lim: [0.06, 0.2], step: 0.001, unit: 'mm', label: 'עומק קבוע h' },
};
const defaults = () => ({ part: 'hard', test: 'hb', x: { hb: 4, hv: 0.5, hrc: 0.08, hrb: 0.1 }, P: 3000, F: 30, R: 60 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') { for (const k of ['part', 'test']) if (typeof s[k] === 'string') st[k] = s[k]; for (const k of ['P', 'F', 'R']) if (Number.isFinite(s[k])) st[k] = s[k]; if (s.x) for (const k of Object.keys(st.x)) if (Number.isFinite(s.x[k])) st.x[k] = s.x[k]; } } catch (e) { /* ignore */ }
  if (!['hard', 'cct'].includes(st.part)) st.part = 'hard'; if (!TESTS[st.test]) st.test = 'hb'; if (![500, 1000, 3000].includes(st.P)) st.P = 3000; if (![10, 30, 50].includes(st.F)) st.F = 30;
  for (const [k, t] of Object.entries(TESTS)) st.x[k] = Math.min(t.lim[1], Math.max(t.lim[0], st.x[k]));
  st.R = Math.min(1000, Math.max(1, st.R));
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };

function value() {
  const x = st.x[st.test];
  if (st.test === 'hb') return { v: hb(st.P, 10, x), unit: 'HB', ok: brinellOk(x, 10) };
  if (st.test === 'hv') return { v: hv(st.F, x), unit: 'HV', ok: true };
  if (st.test === 'hrc') return { v: hrc(x), unit: 'HRC', ok: true };
  return { v: hrb(x), unit: 'HRB', ok: true };
}
// the indenter and the mark it leaves: top view (left) and section (right), to scale within each test
function indentSvg() {
  const W = 360, H = 190, x = st.x[st.test], cx = 90, cy = 100, sx = 250, sy = 92;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="טביעת הבדיקה">`;
  s += text(cx, 30, 'מבט על', 'var(--muted)') + text(sx + 70, 30, 'חתך', 'var(--muted)');
  s += `<rect x="${sx - 90}" y="${sy}" width="180" height="90" fill="var(--surface-2)" stroke="var(--muted)"/>`;
  if (st.test === 'hb') {
    const k = 22, r = (x / 2) * k, k2 = 12, r2 = (x / 2) * k2, R = 5 * k2, depth = R - Math.sqrt(R * R - r2 * r2);
    s += `<circle cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" fill="var(--surface)" stroke="${COL.v}" stroke-width="2"/>` + text(cx, cy + r + 14, `d = ${num(x, 2)} mm`, COL.v);
    s += `<circle cx="${sx}" cy="${(sy + depth - R).toFixed(1)}" r="${R}" fill="${COL.i}" fill-opacity="0.25" stroke="${COL.i}" clip-path="url(#hdClip)"/><defs><clipPath id="hdClip"><rect x="${sx - 90}" y="0" width="180" height="${sy + 40}"/></clipPath></defs>`;
    s += `<line x1="${sx - r2}" y1="${sy}" x2="${sx + r2}" y2="${sy}" stroke="${COL.v}" stroke-width="2.5"/>` + text(sx, sy + depth + 16, 'כדור Ø10 mm', COL.i);
  } else if (st.test === 'hv') {
    const k = 70, h = (x / 2) * k;
    s += `<polygon points="${cx},${cy - h} ${cx + h},${cy} ${cx},${cy + h} ${cx - h},${cy}" fill="var(--surface)" stroke="${COL.v}" stroke-width="2"/><line x1="${cx - h}" y1="${cy}" x2="${cx + h}" y2="${cy}" stroke="${COL.v}" stroke-dasharray="3 2"/>` + text(cx, cy + h + 14, `d = ${num(x, 3)} mm`, COL.v);
    const dep = (x / 7) * k; // depth ≈ d/7 for the 136° pyramid
    s += `<polygon points="${sx - h},${sy} ${sx},${sy + dep} ${sx + h},${sy} ${sx + h * 0.6},${sy - 30} ${sx - h * 0.6},${sy - 30}" fill="${COL.i}" fill-opacity="0.25" stroke="${COL.i}"/>` + text(sx, sy + dep + 14, 'פירמידה 136°', COL.i);
  } else {
    const k = 500, h = x * k, ball = st.test === 'hrb';
    s += `<circle cx="${cx}" cy="${cy}" r="${(h * 1.2).toFixed(1)}" fill="var(--surface)" stroke="${COL.v}" stroke-width="2"/>`;
    s += ball ? `<circle cx="${sx}" cy="${sy + h - 28}" r="28" fill="${COL.i}" fill-opacity="0.25" stroke="${COL.i}"/>` : `<polygon points="${sx - 30},${sy - 40} ${sx + 30},${sy - 40} ${sx + h * 0.4},${sy + h - 2} ${sx},${sy + h} ${sx - h * 0.4},${sy + h - 2}" fill="${COL.i}" fill-opacity="0.25" stroke="${COL.i}"/>`;
    s += `<line x1="${sx + 60}" y1="${sy}" x2="${sx + 60}" y2="${sy + h}" stroke="${COL.s}" stroke-width="2"/>` + text(sx + 64, sy + h / 2 + 4, `h = ${num(x, 3)}`, COL.s, 'start') + text(sx, sy + h + 16, ball ? 'כדור 1/16"' : 'חרוט יהלום 120°', COL.i);
  }
  return s + '</svg>';
}
// schematic CCT of a eutectoid steel: log time, a pearlite nose, Ms, and the cooling curve for the rate R
function cctSvg() {
  const W = 360, H = 230, pl = 40, pr = 12, pt = 26, pb = 26, lt = [-1, 4], T0 = 800;
  const X = (t) => pl + ((Math.log10(Math.max(t, 0.1)) - lt[0]) / (lt[1] - lt[0])) * (W - pl - pr), Y = (T) => H - pb - (T / T0) * (H - pt - pb);
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="דיאגרמת קירור רציף, סכמטית"><defs><clipPath id="ccClip"><rect x="${pl}" y="${pt}" width="${W - pl - pr}" height="${H - pt - pb}"/></clipPath></defs>`;
  s += `<line x1="${pl}" y1="${H - pb}" x2="${W - pr}" y2="${H - pb}" stroke="var(--muted)"/><line x1="${pl}" y1="${pt}" x2="${pl}" y2="${H - pb}" stroke="var(--muted)"/>`;
  // the pearlite nose: start and finish curves placed so that 140 °C/s just misses the start and 35 °C/s just reaches the finish
  const nose = (Rt) => { let p = ''; for (let T = 700; T >= 420; T -= 10) { const tN = (T0 - 540) / Rt, t = tN * Math.exp(((T - 540) / 95) ** 2); p += `${X(t).toFixed(1)},${Y(T).toFixed(1)} `; } return p; };
  s += `<polyline clip-path="url(#ccClip)" points="${nose(RCRIT)}" fill="none" stroke="var(--text)" stroke-width="2"/><polyline clip-path="url(#ccClip)" points="${nose(RPEARL)}" fill="none" stroke="var(--text)" stroke-width="2" stroke-dasharray="5 3"/>`;
  s += `<line x1="${pl}" y1="${Y(727)}" x2="${W - pr}" y2="${Y(727)}" stroke="var(--muted)" stroke-dasharray="3 3"/>` + text(pl - 3, Y(727) + 3, '727', 'var(--muted)', 'end');
  s += `<line x1="${pl}" y1="${Y(MS)}" x2="${W - pr}" y2="${Y(MS)}" stroke="${COL.s}" stroke-dasharray="4 3"/>` + text(W - pr, Y(MS) - 4, 'Ms (מרטנזיט מתחיל)', COL.s, 'end') + text(pl - 3, Y(MS) + 3, String(MS), COL.s, 'end');
  s += text(X(30), Y(600), 'פרליט', 'var(--muted)', 'start');
  // reference rates and the user's rate
  const cool = (R, col, w, dash = '') => { let p = ''; for (let i = 0; i <= 60; i++) { const t = 10 ** (lt[0] + ((lt[1] - lt[0]) * i) / 60), T = T0 - R * t; if (T < 0) break; p += `${X(t).toFixed(1)},${Y(T).toFixed(1)} `; } return `<polyline clip-path="url(#ccClip)" points="${p}" fill="none" stroke="${col}" stroke-width="${w}" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`; };
  s += cool(RCRIT, 'var(--muted)', 1, '2 3') + cool(RPEARL, 'var(--muted)', 1, '2 3') + cool(st.R, COL.v, 3);
  s += text(X((T0 - 120) / RCRIT) + 3, Y(120), `${RCRIT}`, 'var(--muted)', 'start') + text(X((T0 - 120) / RPEARL) + 3, Y(120), `${RPEARL} °C/s`, 'var(--muted)', 'start');
  for (const e of [-1, 0, 1, 2, 3, 4]) s += text(X(10 ** e), H - pb + 12, e < 0 ? '0.1' : String(10 ** e), 'var(--muted)');
  s += text(W - pr, H - 2, 'זמן [s] (לוגריתמי)', '', 'end') + text(pl + 70, pt - 8, 'T [°C]', '', 'start');
  return s + '</svg>';
}

export function renderHard(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>💎 קשיות והקשיה</h2><p class="small muted">קשיות היא התנגדות לחדירה: לוחצים גוף קשה לתוך החומר ומודדים את הטביעה. היא מהירה, כמעט לא הורסת את החלק, וקשורה לחוזק. הקשיה משנה את הקשיות דרך קצב הקירור.</p></div>
    <div class="card pg-stage"><div style="margin-top:22px">${chips([['hard', 'בדיקות קשיות'], ['cct', 'הקשיה: קצב קירור']], st.part, 'part')}</div><div id="hdDraw"></div></div>
    <div class="card" id="hdEd"></div>
    <div class="card" id="hdRes"></div>`;
  const dv = root.querySelector('#hdDraw'), ed = root.querySelector('#hdEd'), out = root.querySelector('#hdRes');
  const editor = () => {
    if (st.part === 'cct') return slider('R', 'קצב קירור', ltr(`${num(st.R, 0)} °C/s`), [0, 3], 0.01, Math.log10(st.R)).replace('data-f="R"', 'data-f="lR"') + chips([[2, 'בתנור (ליבון)'], [20, 'באוויר'], [80, 'בשמן'], [300, 'במים']], '', 'rate');
    const t = TESTS[st.test], x = st.x[st.test];
    return `${chips(Object.entries(TESTS).map(([k, v]) => [k, v.name]), st.test, 'test')}
      ${slider('x', t.label, ltr(`${num(x, st.test === 'hb' ? 2 : 3)} ${t.unit}`), t.lim, t.step, x)}
      ${st.test === 'hb' ? chips([[3000, 'P = 3000 kgf (פלדה)'], [1000, '1000 kgf'], [500, '500 kgf (מתכות רכות)']], st.P, 'P') : st.test === 'hv' ? chips([[10, 'F = 10 kgf'], [30, '30 kgf'], [50, '50 kgf']], st.F, 'F') : ''}`;
  };
  const results = () => {
    if (st.part === 'cct') {
      const p = cctProduct(st.R);
      return `<div class="pg-status ${p.key === 'm' ? 'good' : p.key === 'p' ? 'warn' : 'warn'}">בקצב ${ltr(`${num(st.R, 0)} °C/s`)}: ${p.name}</div><p class="small">${p.note}</p>
        <p class="small">בפלדה אוטקטואידית (0.76% C): מהר מ-${ltr(`≈ ${RCRIT} °C/s`)} (קצב הקירור הקריטי) מתקבל מרטנזיט בלבד, ולאט מ-${ltr(`≈ ${RPEARL} °C/s`)} פרליט בלבד. הקו הכחול הוא הקירור שלך, והקווים המקווקווים הם שני הקצבים האלה. מים מקררים מהר יותר משמן, אבל גורמים ליותר עיוות וסדקים.</p>
        <p class="small"><b>אחרי ההקשיה:</b> מרטנזיט קשה מאוד ושביר. מרפים (tempering): מחממים מתחת ל-727°C, הקשיות יורדת קצת והקשיחות (toughness) עולה הרבה. סגסוגות (Cr, Mo, Ni) מזיזות את ה"אף" ימינה, ולכן פלדה מסוגסגת מתקשה גם בשמן ובחלקים עבים יותר (hardenability).</p>
        <p class="small muted">הדיאגרמה סכמטית: הקצבים ${RCRIT} ו-${RPEARL} °C/s ו-${ltr(`Ms ≈ ${MS} °C`)} לפלדה אוטקטואידית לפי Callister (פרק 10), וצורת ה"אף" מצוירת כך שתתאים להם. בפלדות אחרות הערכים שונים. קצבי הקירור בכפתורים (תנור, אוויר, שמן, מים) הם סדרי גודל להמחשה, ותלויים מאוד בגודל החלק.</p>`;
    }
    const r = value(), warn = r.ok ? '' : `<div class="pg-status warn">בבדיקת Brinell הטביעה צריכה להיות בין ${ltr('0.24·D')} ל-${ltr('0.6·D')} (${ltr('2.4')} עד ${ltr('6 mm')}). מחוץ לזה בוחרים עומס אחר.</div>`;
    const f = st.test === 'hb' ? ltr(`HB = 2P / (πD(D − √(D² − d²)))`) : st.test === 'hv' ? ltr('HV = 1.8544·F / d²') : st.test === 'hrc' ? ltr('HRC = 100 − h/0.002') : ltr('HRB = 130 − h/0.002');
    return `${warn}<div class="pg-max"><div><span>קשיות</span><b>${ltr(`${num(r.v, 1)} ${r.unit}`)}</b></div>${st.test === 'hb' ? `<div><span>חוזק מתיחה משוער (פלדה)</span><b>${ltr(`TS ≈ 3.45·HB = ${num(tsFromHB(r.v), 0)} MPa`)}</b></div>` : ''}</div>
      <p class="small">${f}. ${st.test === 'hb' ? 'כדור גדול ועומס גבוה: טביעה גדולה שממצעת על פני גרעינים רבים, מתאים ליציקות ולחומר לא אחיד.' : st.test === 'hv' ? 'פירמידת יהלום קטנה: אותה סקאלה לכל החומרים, גם לשכבות דקות ולמיקרו-קשיות.' : st.test === 'hrc' ? 'חרוט יהלום, מודדים עומק במקום קוטר: מהיר מאוד, נפוץ בקו ייצור לפלדות מוקשות.' : 'כדור קטן, לחומרים רכים יותר (פלדה רכה, פליז, אלומיניום).'}</p>
      <p class="small">טביעה קטנה יותר = חומר קשה יותר. ההמרה בין סקאלות (HB, HV, HRC) נעשית לפי טבלאות (ASTM E140, ISO 18265), לא לפי נוסחה, ושונה לחומרים שונים.</p>
      <p class="small muted">הנוסחאות לפי התקנים: ${SRC_H}. הקשר ${ltr('TS ≈ 3.45·HB')} הוא קירוב לפלדות (Callister). הציורים מוגדלים, והעומק של Vickers מוערך כ-${ltr('d/7')}.</p>`;
  };
  const refresh = (full = true) => { dv.innerHTML = st.part === 'cct' ? cctSvg() : indentSvg(); out.innerHTML = results(); if (full) ed.innerHTML = editor(); else { const b = ed.querySelector('.pg-range b'), tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelector('.pg-range b'); if (b && nb) b.innerHTML = nb.innerHTML; } };
  refresh();
  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act, v = b.dataset.v;
    if (act === 'part') { st.part = v; root.querySelectorAll('[data-act="part"]').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.v === v))); }
    else if (act === 'test') st.test = v; else if (act === 'P') st.P = Number(v); else if (act === 'F') st.F = Number(v); else if (act === 'rate') st.R = Number(v);
    else return;
    save(); refresh();
  });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f, v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    if (f === 'x') st.x[st.test] = v; else if (f === 'lR') st.R = Math.round(10 ** v); else return;
    save(); refresh(false);
  });
}
