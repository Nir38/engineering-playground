// playground-labs.js: small interactive labs for the playground: classical control (poles, digital
// sampling, motion profiles), run-to-run control, optics & lasers, and semiconductors.
// Each lab is a state object (saved in localStorage, so undo/redo works), a controls panel and a view.
// Math: js/labs.js (tests/labs-cases.mjs).
import * as L from './labs.js';
import { ltr, num, text, slider, chips, plot, COL, morph, si } from './elec-ui.js';

const lg = (v) => Math.log10(v);
// a slider on a log scale: stores log10 in the input, the real value in the state
const lslider = (f, label, shown, lim, value) => slider(f, label, shown, [lg(lim[0]), lg(lim[1])], 0.01, lg(value)).replace('<input', '<input data-log="1"');
const kv = (rows) => `<div class="pg-max">${rows.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>`;
const tip = (s) => `<p class="small">💡 ${s}</p>`;
const status = (cls, s) => `<div class="pg-status ${cls}">${s}</div>`;
const svgOpen = (W, H, label) => `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="${label}">`;

function lab(def) {
  return {
    key: def.key,
    render(root) {
      let st = def.defaults();
      try { const s = JSON.parse(localStorage.getItem(def.key) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (k in s && typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
      if (def.fix) def.fix(st);
      const save = () => { try { localStorage.setItem(def.key, JSON.stringify(st)); } catch (e) { /* ignore */ } };
      root.innerHTML = `<div class="card pg-intro"><h2>${def.title}</h2><p class="small muted">${def.intro}</p><div class="lbC"></div></div>
        <div class="card pg-stage"><div class="lbS" style="margin-top:22px"></div></div><div class="card lbR"></div>`;
      const draw = () => {
        const v = def.view(st);
        morph(root.querySelector('.lbC'), def.controls(st));
        morph(root.querySelector('.lbS'), v.stage);
        morph(root.querySelector('.lbR'), v.res);
      };
      root.addEventListener('input', (ev) => {
        const el = ev.target.closest('input[type=range][data-f]'); if (!el) return;
        const x = Number(el.value); st[el.dataset.f] = el.dataset.log ? 10 ** x : x;
        if (def.fix) def.fix(st); save(); draw();
      });
      root.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-act]'); if (!b) return;
        const f = b.dataset.act, raw = b.dataset.v;
        if (f === 'preset' && def.presets) Object.assign(st, def.presets[raw]);
        else if (f in st) st[f] = typeof st[f] === 'boolean' ? raw === 'true' || raw === '1' : typeof st[f] === 'number' ? Number(raw) : raw;
        else return;
        if (def.fix) def.fix(st); save(); draw();
      });
      draw();
    },
  };
}

// =====================================================================================
// 📍 poles and the step response
const poles = lab({
  key: 'mh-pg-poles-v1', title: '📍 קטבים ותגובה למדרגה',
  intro: 'מערכת מסדר שני היא "שפה" שכל מהנדס בקרה מדבר: ζ (ריסון) ו-ωn (תדר טבעי) קובעים איפה הקטבים במישור s, והקטבים קובעים את החריגה, את זמן ההתייצבות ואת התנודות. הוסף קוטב שלישי וראה מתי הוא "נעלם" ומתי הוא משנה הכל.',
  defaults: () => ({ zeta: 0.4, wn: 10, p3: 0 }),
  presets: { a: { zeta: 0.1, p3: 0 }, b: { zeta: 0.707, p3: 0 }, c: { zeta: 1, p3: 0 }, d: { zeta: 0.4, p3: 4 } },
  controls: (st) => `${chips([['a', 'תנודתי (ζ = 0.1)'], ['b', 'מומלץ (ζ = 0.707)'], ['c', 'קריטי (ζ = 1)'], ['d', 'עם קוטב איטי']], '', 'preset')}
    ${slider('zeta', 'ζ: יחס ריסון', ltr(num(st.zeta, 2)), [0.02, 2], 0.01, st.zeta)}
    ${slider('wn', 'ωn: תדר טבעי', ltr(`${num(st.wn, 1)} rad/s`), [1, 30], 0.5, st.wn)}
    <h3 class="pg-h">קוטב שלישי (ממשי)</h3>${chips([[0, 'בלי'], [4, 's = −4'], [15, 's = −15'], [60, 's = −60']], st.p3, 'p3')}`,
  view: (st) => {
    const ps = L.poles2(st.zeta, st.wn), slow = Math.min(...ps.map((p) => Math.abs(p.re)), st.p3 || Infinity);
    const T = Math.min(30, Math.max(0.3, 7 / slow)), s = L.step2({ zeta: st.zeta, wn: st.wn, p3: st.p3, T, n: 800 }), inf = L.stepInfo(s);
    // s-plane
    const W = 360, H = 190, cx = 300, cy = 95, R = Math.max(st.wn, st.p3 || 0, ...ps.map((p) => Math.abs(p.re))) * 1.15, k = 270 / R, ky = Math.min(k, 68 / Math.max(1e-9, ...ps.map((p) => Math.abs(p.im)), st.wn * 0.3));
    const X = (re) => cx + re * k, Y = (im) => cy - im * ky;
    let g = svgOpen(W, H, 'מישור s עם הקטבים');
    g += `<rect x="0" y="0" width="${cx}" height="${H}" fill="${COL.p}" opacity=".07"/>` + text(cx - 6, 14, 'יציב', COL.p, 'end', 'pg-tn') + text(cx + 6, 14, 'לא יציב', COL.s, 'start', 'pg-tn');
    g += `<line x1="0" y1="${cy}" x2="${W}" y2="${cy}" class="pg-axis"/><line x1="${cx}" y1="4" x2="${cx}" y2="${H - 4}" class="pg-axis"/>` + text(W - 4, cy - 4, 'Re', '', 'end', 'pg-tn') + text(cx + 4, H - 6, 'Im', '', 'start', 'pg-tn');
    if (st.zeta < 1) { const th = Math.acos(st.zeta), Lr = 300; g += `<line x1="${cx}" y1="${cy}" x2="${(cx - Lr * Math.cos(th)).toFixed(1)}" y2="${(cy - (Lr * Math.sin(th) * ky) / k).toFixed(1)}" class="pg-guide"/><line x1="${cx}" y1="${cy}" x2="${(cx - Lr * Math.cos(th)).toFixed(1)}" y2="${(cy + (Lr * Math.sin(th) * ky) / k).toFixed(1)}" class="pg-guide"/>`; }
    const mark = (p, col) => `<g stroke="${col}" stroke-width="2.6"><line x1="${X(p.re) - 6}" y1="${Y(p.im) - 6}" x2="${X(p.re) + 6}" y2="${Y(p.im) + 6}"/><line x1="${X(p.re) - 6}" y1="${Y(p.im) + 6}" x2="${X(p.re) + 6}" y2="${Y(p.im) - 6}"/></g>`;
    ps.forEach((p) => (g += mark(p, COL.v)));
    if (st.p3) g += mark({ re: -st.p3, im: 0 }, COL.i) + text(X(-st.p3), cy + 20, `−${st.p3}`, COL.i, 'middle', 'pg-tn');
    if (st.zeta < 1) g += text(X(ps[0].re), Y(ps[0].im) - 10, `${num(ps[0].re, 1)} ± ${num(ps[0].im, 1)}j`, COL.v, 'middle', 'pg-tn');
    else g += text(X(ps[1].re), cy - 12, `${num(ps[1].re, 1)}, ${num(ps[0].re, 1)}`, COL.v, 'middle', 'pg-tn');
    g += '</svg>';
    const ref = st.p3 ? L.step2({ zeta: st.zeta, wn: st.wn, T, n: 800 }).y : null;
    const series = [{ ys: s.y, col: COL.v, label: 'y(t)' }, { ys: s.t.map(() => 1), col: 'var(--muted)', dash: '3 3' }];
    if (ref) series.push({ ys: ref, col: COL.i, dash: '5 4', label: 'בלי הקוטב' });
    const stage = `${g}${plot({ xs: s.t, series, units: { x: 's' } })}`;
    const os2 = L.osFromZeta(st.zeta), ts2 = 4 / (st.zeta * st.wn), sig = st.zeta < 1 ? st.zeta * st.wn : Math.abs(ps[0].re);
    const tips = [];
    if (st.zeta < 1) tips.push(`בקווים המקווקווים כל הקטבים בעלי אותו ζ: הזווית מהציר השלילי היא ${ltr(`arccos ζ = ${num((Math.acos(st.zeta) * 180) / Math.PI, 0)}°`)}. חריגה תלויה רק בזווית, וזמן ההתייצבות רק במרחק מהציר המדומה (${ltr(`σ = ζωn = ${num(sig, 2)}`)}).`);
    if (st.zeta >= 1) tips.push('ζ ≥ 1: שני קטבים ממשיים, בלי תנודה ובלי חריגה. הקוטב הקרוב לראשית הוא האיטי, והוא קובע את הזמן.');
    if (st.p3 && st.p3 > 5 * sig) tips.push(`הקוטב השלישי רחוק פי ${ltr(num(st.p3 / sig, 1))} מהזוג: הוא מהיר, דועך מהר, והזוג "דומיננטי". זו ההנחה שמאחורי כל נוסחאות הסדר השני.`);
    if (st.p3 && st.p3 <= 5 * sig) tips.push('הקוטב השלישי קרוב לציר המדומה יותר מהזוג: עכשיו הוא הדומיננטי. התגובה איטית, והנוסחאות של סדר שני כבר לא מתארות אותה.');
    const res = `${kv([['חריגה (מהסימולציה)', ltr(`${num(inf.os, 1)}%`)], ['חריגה מהנוסחה', ltr(st.p3 ? '—' : `${num(os2, 1)}%`)], ['זמן התייצבות 2%', ltr(inf.ts === null ? 'מעבר לחלון' : `${num(inf.ts, 3)} s`)], ['הערכה 4/(ζωn)', ltr(st.zeta < 1 && !st.p3 ? `${num(ts2, 3)} s` : '—')], ['זמן שיא', ltr(inf.tp === null ? '—' : `${num(inf.tp, 3)} s`)], ['זמן עלייה 10–90%', ltr(inf.rise === null ? '—' : `${num(inf.rise, 3)} s`)]])}
      ${tips.map(tip).join('')}<p class="small"><b>נוסחאות:</b> ${ltr('s = −ζωn ± jωn√(1−ζ²)')}, ${ltr('Mp = e^(−πζ/√(1−ζ²))')}, ${ltr('tp = π/ωd')}, ${ltr('ts ≈ 4/(ζωn)')}.</p>`;
    return { stage, res };
  },
});

// =====================================================================================
// ⏱ digital control: sampling period and computation delay
const digital = lab({
  key: 'mh-pg-digital-v1', title: '⏱ בקרה דיגיטלית: זמן דגימה',
  intro: 'בקר אמיתי רץ על מעבד: הוא מודד, מחשב, ומחזיק את הפקודה קבועה עד הדגימה הבאה (ZOH). כאן בקר P או PI על תהליך מסדר ראשון (τ = 1 s). הגדל את זמן הדגימה, הוסף השהיית חישוב של דגימה אחת, וראה איך גבול היציבות של Kp יורד.',
  defaults: () => ({ Kp: 3, Ki: 0, Ts: 0.1, delay: 0 }),
  controls: (st) => `${lslider('Kp', 'Kp', ltr(num(st.Kp, 2)), [0.1, 40], st.Kp)}${slider('Ki', 'Ki', ltr(`${num(st.Ki, 2)} 1/s`), [0, 6], 0.1, st.Ki)}
    ${lslider('Ts', 'זמן דגימה Ts', ltr(`${num(st.Ts * 1000, 0)} ms`), [0.005, 1], st.Ts)}
    <h3 class="pg-h">השהיית חישוב</h3>${chips([[0, 'בלי (חישוב מיידי)'], [1, 'דגימה אחת']], st.delay, 'delay')}`,
  view: (st) => {
    const T = 6, r = L.digital({ Kp: st.Kp, Ki: st.Ki, Ts: st.Ts, delay: st.delay, T }), c = L.digital({ Kp: st.Kp, Ki: st.Ki, Ts: 0.002, delay: 0, T, sub: 2 });
    const clip = (a) => a.map((v) => Math.max(-3, Math.min(4, v)));
    const n = r.t.length, cs = c.y.filter((_, i) => i % Math.max(1, Math.floor(c.t.length / n)) === 0);
    const stage = `${plot({ xs: r.t, series: [{ ys: clip(r.y), col: COL.v, label: 'y דיגיטלי' }, { ys: r.t.map((t) => { const i = Math.min(c.t.length - 1, Math.round((t / T) * (c.t.length - 1))); return Math.max(-3, Math.min(4, c.y[i])); }), col: COL.p, dash: '4 3', label: 'רציף' }, { ys: r.t.map(() => 1), col: 'var(--muted)', dash: '2 3' }], units: { x: 's', l: 'y' } })}
      ${plot({ xs: r.t, series: [{ ys: r.u.map((v) => Math.max(-50, Math.min(50, v))), col: COL.i, label: 'u (מדרגות ZOH)' }], units: { x: 's', l: 'u' }, H: 120 })}`;
    void cs;
    const km = L.kpMaxDigital({ Ts: st.Ts, delay: st.delay }), tail = r.y.slice(-Math.floor(n / 5)), osc = Math.max(...tail) - Math.min(...tail);
    let v;
    if (r.unstable || osc > 0.5) v = status('bad', 'לא יציב: התגובה מתנדנדת וגדלה. הקטן את Kp או את זמן הדגימה.');
    else if (osc > 0.02) v = status('warn', 'על הגבול: תנודה שכמעט לא דועכת.');
    else v = status('good', 'יציב.');
    const sse = 1 - r.y[r.y.length - 1];
    const tips = [];
    tips.push(`ברציף, בקר P על מערכת מסדר ראשון יציב לכל Kp. הדגימה מוסיפה השהיה אפקטיבית של בערך ${ltr('Ts/2')}, והשהיית החישוב עוד ${ltr('Ts')}: כל השהיה "אוכלת" שולי פאזה.`);
    if (!st.Ki && Math.abs(sse) > 0.01 && !r.unstable) tips.push(`עם P בלבד נשארת שגיאה של ${ltr(`1/(1+Kp) = ${num(1 / (1 + st.Kp), 3)}`)}. הוסף Ki.`);
    tips.push(`כלל אצבע: דוגמים מהר פי 10–20 מרוחב הפס של החוג, ומחשבים את הפקודה לפני הדגימה הבאה.`);
    const res = `${v}${kv([['Kp מרבי יציב (P בלבד)', ltr(num(km, 2))], ['Kp כרגע', ltr(num(st.Kp, 2))], ['קוטב התהליך הדגום', ltr(`a = e^(−Ts/τ) = ${num(Math.exp(-st.Ts), 3)}`)], ['שגיאה בסוף', ltr(r.unstable ? '—' : num(sse, 3))]])}${tips.map(tip).join('')}
      <p class="small"><b>החשבון:</b> ${st.delay ? ltr('z² − a·z + (1−a)·Kp = 0 → Kp < 1/(1−a)') : ltr('z = a − (1−a)·Kp → Kp < (1+a)/(1−a)')}.</p>`;
    return { stage, res };
  },
});

// =====================================================================================
// 📈 motion profiles and residual vibration
const motion = lab({
  key: 'mh-pg-motion-v1', title: '📈 פרופיל תנועה ורטט שיורי',
  intro: 'במה של מכונה זזה מנקודה לנקודה, ומבנה המכונה גמיש: יש לו תדר עצמי. פרופיל טרפזי (תאוצה שקופצת) "מכה" במבנה, ואחרי העצירה הוא ממשיך לרטוט. פרופיל S מגביל את הג׳רק ומרכך את המכה. השווה את זמן התנועה מול הרטט השיורי.',
  defaults: () => ({ D: 0.3, vmax: 1, amax: 10, jerk: 0, fn: 25 }),
  controls: (st) => `${slider('D', 'מרחק', ltr(`${num(st.D * 1000, 0)} mm`), [0.01, 0.5], 0.005, st.D)}
    ${slider('vmax', 'מהירות מרבית', ltr(`${num(st.vmax, 2)} m/s`), [0.1, 2], 0.05, st.vmax)}
    ${slider('amax', 'תאוצה מרבית', ltr(`${num(st.amax, 1)} m/s² (${num(st.amax / 9.81, 1)} g)`), [1, 30], 0.5, st.amax)}
    <h3 class="pg-h">ג׳רק (קצב שינוי התאוצה)</h3>${chips([[0, 'טרפז (ג׳רק אינסופי)'], [1000, '1000 m/s³'], [400, '400 m/s³'], [150, '150 m/s³']], st.jerk, 'jerk')}
    ${slider('fn', 'תדר עצמי של המבנה', ltr(`${num(st.fn, 0)} Hz`), [5, 100], 1, st.fn)}`,
  view: (st) => {
    const p = L.profile({ D: st.D, vmax: st.vmax, amax: st.amax, jerk: st.jerk, n: 500 }), r = L.residual(p, st.fn, 0.02);
    const tr = st.jerk ? L.residual(L.profile({ D: st.D, vmax: st.vmax, amax: st.amax, jerk: 0, n: 500 }), st.fn, 0.02) : r;
    const stage = `${plot({ xs: p.t, series: [{ ys: p.v, col: COL.v, label: 'v [m/s]' }, { ys: p.a, col: COL.i, label: 'a [m/s²]', axis: 'r' }], units: { x: 's' }, marks: [{ x: p.T, label: 'סוף התנועה' }] })}
      ${plot({ xs: p.t, series: [{ ys: r.q.map((q) => q * 1e6), col: COL.s, label: 'רטט המבנה [µm]' }], units: { x: 's' }, sym: true, H: 130, marks: [{ x: p.T }] })}`;
    const fj = st.jerk ? 1 / (st.amax / st.jerk) : Infinity;
    const tips = [];
    if (!st.jerk) tips.push('התאוצה קופצת ברגע: כל התדרים מעוררים, והמבנה רוטט גם אחרי שהבמה עצרה. המכונה מחכה עד שהרטט ידעך לפני מדידה או חשיפה (settling).');
    else tips.push(`זמן הג׳רק ${ltr(`Tj = a/j = ${num((1000 * st.amax) / st.jerk, 1)} ms`)}. הרטט השיורי קטן כשזמני המעבר ארוכים ביחס למחזור המבנה (${ltr(`${num(1000 / st.fn, 1)} ms`)}). כש-Tj הוא כפולה שלמה של המחזור, הרטט כמעט מתאפס.`);
    if (st.jerk && fj > st.fn) tips.push('ג׳רק גבוה מדי ביחס לתדר העצמי: המעבר עדיין "חד" בעיני המבנה.');
    tips.push(`הכוח שהמנוע צריך: ${ltr('F = m·a')}. מסה של 20 kg בתאוצה הזאת דורשת ${ltr(`${num(20 * st.amax, 0)} N`)}, ועוד חיכוך.`);
    const res = `${kv([['זמן התנועה', ltr(`${num(p.T * 1000, 0)} ms`)], ['רטט שיורי', ltr(`${num(r.res * 1e6, 2)} µm`)], ['רטט שיורי בטרפז', ltr(`${num(tr.res * 1e6, 2)} µm`)], ['שיפור מול טרפז', ltr(st.jerk ? `×${num(tr.res / Math.max(r.res, 1e-12), 1)}` : '—')], ['זמן האצה', ltr(`${num(p.ta * 1000, 0)} ms`)], ['זמן במהירות קבועה', ltr(`${num(p.tc * 1000, 0)} ms`)]])}${tips.map(tip).join('')}
      <p class="small muted">המבנה מודל כאופן אחד (מסה-קפיץ) עם ריסון 2%, מעורר בתאוצת הבסיס. במכונה אמיתית מוסיפים feedforward, מסנני notch ו-input shaping.</p>`;
    return { stage, res };
  },
});

// =====================================================================================
// 🔁 run-to-run control with an EWMA observer
const r2r = lab({
  key: 'mh-pg-r2r-v1', title: '🔁 בקרת Run-to-Run (EWMA)',
  intro: 'במפעל שבבים מודדים כל פרוסה (וייפר) אחרי התהליך, ומתקנים את המתכון של הפרוסה הבאה. התהליך "זוחל" (בלאי, ציפוי בתא), ולפעמים קופץ אחרי תחזוקה. מסנן EWMA מעריך את ההיסט, ו-λ קובע כמה מאמינים למדידה האחרונה.',
  defaults: () => ({ lambda: 0.3, drift: 0.3, shift: 0, sigma: 1, ratio: 1, ctrl: true }),
  controls: (st) => `${slider('lambda', 'λ: משקל המדידה האחרונה', ltr(num(st.lambda, 2)), [0.05, 1], 0.01, st.lambda)}
    ${slider('drift', 'זחילה לכל פרוסה', ltr(`${num(st.drift, 2)} nm`), [0, 1], 0.05, st.drift)}
    ${slider('sigma', 'רעש מדידה ותהליך (σ)', ltr(`${num(st.sigma, 1)} nm`), [0, 4], 0.1, st.sigma)}
    <h3 class="pg-h">קפיצה אחרי תחזוקה (פרוסה 30)</h3>${chips([[0, 'בלי'], [6, '+6 nm']], st.shift, 'shift')}
    <h3 class="pg-h">דיוק המודל (רגישות אמיתית / מודל)</h3>${chips([[1, 'מדויק'], [0.5, 'המודל מגזים ×2'], [3, 'המודל ממעיט ×3']], st.ratio, 'ratio')}
    ${chips([[true, 'בקר פעיל'], [false, 'בלי בקר']], st.ctrl, 'ctrl')}`,
  view: (st) => {
    const g = -2, base = { drift: st.drift, shift: st.shift, sigma: st.sigma, lambda: st.lambda, g, gm: g / st.ratio };
    const a = L.r2r({ ...base, control: st.ctrl }), b = L.r2r({ ...base, control: false }), k = a.y.map((_, i) => i + 1);
    const stage = plot({ xs: k, series: [{ ys: a.y.map((v) => Math.max(60, Math.min(140, v))), col: COL.v, label: st.ctrl ? 'עם EWMA' : 'בלי בקר' }, ...(st.ctrl ? [{ ys: b.y.map((v) => Math.max(60, Math.min(140, v))), col: 'var(--muted)', dash: '4 3', label: 'בלי בקר' }] : []), { ys: k.map(() => 100), col: COL.p, dash: '2 3', label: 'יעד' }], units: { x: 'פרוסה', l: 'nm' }, zero: false, H: 190 });
    const ls = st.lambda * st.ratio, unstable = st.ctrl && ls >= 2, tips = [];
    if (st.ctrl && st.drift > 0) tips.push(`עם זחילה קבועה, EWMA משאיר שגיאה קבועה של ${ltr(`δ/λ = ${num(st.drift / st.lambda, 2)} nm`)}: הוא תמיד "מאחר" בצעד. λ גדול מקטין אותה, ובקר מסוג double-EWMA (שמעריך גם את קצב הזחילה) מבטל אותה.`);
    if (st.ctrl && st.sigma > 0) tips.push(`אבל λ גדול מעביר יותר רעש לפרוסות: שונות היציאה גדלה פי ${ltr(`2/(2−λ) = ${num(2 / (2 - st.lambda), 2)}`)}. זו הפשרה המרכזית בבחירת λ.`);
    if (st.ctrl && st.ratio !== 1) tips.push(`המודל לא מדויק: התיקון בפועל הוא ${ltr(`λ·(g/ĝ) = ${num(ls, 2)}`)}. הבקר יציב כל עוד ${ltr('0 < λ·g/ĝ < 2')}. ${ls > 1 ? 'מעל 1 הוא מתקן יותר מדי ומתנדנד מפרוסה לפרוסה.' : 'מתחת ל-λ הרצוי הוא פשוט מגיב לאט.'}`);
    const res = `${unstable ? status('bad', 'הבקר לא יציב: התיקונים גדלים מפרוסה לפרוסה.') : ''}${kv([['שגיאה RMS', ltr(`${num(a.rms, 2)} nm`)], ['שגיאה ממוצעת', ltr(`${num(a.mean, 2)} nm`)], ['RMS בלי בקר', ltr(`${num(b.rms, 2)} nm`)], ['שיפור', ltr(st.ctrl ? `×${num(b.rms / Math.max(a.rms, 1e-9), 1)}` : '—')]])}${tips.map(tip).join('')}
      <p class="small"><b>החוק:</b> ${ltr('b̂ₖ = λ·(yₖ − ĝ·uₖ) + (1−λ)·b̂ₖ₋₁')}, ואז ${ltr('uₖ₊₁ = (T − b̂ₖ)/ĝ')}. המספרים כאן סימולציה (עובי שכבה, יעד ${ltr('100 nm')}), לא תהליך מסוים.</p>`;
    return { stage, res };
  },
});

// =====================================================================================
// 🔍 thin lens ray tracing
const lens = lab({
  key: 'mh-pg-lens-v1', title: '🔍 עדשה דקה ומעקב קרניים',
  intro: 'שלוש קרניים מספיקות למצוא דמות: קרן מקבילה לציר שעוברת במוקד, קרן דרך מרכז העדשה שלא נשברת, וקרן דרך המוקד הקדמי שיוצאת מקבילה. הזז את העצם וראה מתי הדמות ממשית והפוכה, ומתי מדומה וישרה (זכוכית מגדלת).',
  defaults: () => ({ f: 100, conv: true, dObj: 250, h: 20 }),
  controls: (st) => `${chips([[true, 'עדשה מרכזת'], [false, 'עדשה מפזרת']], st.conv, 'conv')}
    ${slider('f', 'מוקד |f|', ltr(`${num(st.f, 0)} mm`), [30, 200], 5, st.f)}${slider('dObj', 'מרחק העצם', ltr(`${num(st.dObj, 0)} mm`), [20, 600], 5, st.dObj)}${slider('h', 'גובה העצם', ltr(`${num(st.h, 0)} mm`), [5, 40], 1, st.h)}`,
  view: (st) => {
    const f = st.conv ? st.f : -st.f, { di, m } = L.thinLens(f, st.dObj), hi = m * st.h, far = !Number.isFinite(di) || Math.abs(di) > 6 * st.dObj;
    const W = 360, H = 200, cx = 180, cy = 100, span = Math.max(st.dObj, st.f, far ? 0 : Math.abs(di)) * 1.08, k = 170 / span, kh = Math.min(70 / Math.max(st.h, far ? 0 : Math.abs(hi), 1), 2.2 * k);
    const X = (x) => cx + x * k, Y = (y) => cy - y * kh;
    let g = `${svgOpen(W, H, 'מעקב קרניים בעדשה דקה')}<defs><clipPath id="lnClip"><rect x="0" y="0" width="${W}" height="${H}"/></clipPath></defs><g clip-path="url(#lnClip)">`;
    g += `<line x1="0" y1="${cy}" x2="${W}" y2="${cy}" class="pg-axis"/>`;
    g += `<line x1="${cx}" y1="${cy - 85}" x2="${cx}" y2="${cy + 85}" stroke="${COL.v}" stroke-width="3"/>` + (st.conv ? `<path d="M${cx - 6},${cy - 79} L${cx},${cy - 87} L${cx + 6},${cy - 79} M${cx - 6},${cy + 79} L${cx},${cy + 87} L${cx + 6},${cy + 79}" stroke="${COL.v}" fill="none" stroke-width="2"/>` : `<path d="M${cx - 6},${cy - 87} L${cx},${cy - 79} L${cx + 6},${cy - 87} M${cx - 6},${cy + 87} L${cx},${cy + 79} L${cx + 6},${cy + 87}" stroke="${COL.v}" fill="none" stroke-width="2"/>`);
    [-st.f, st.f].forEach((x) => (g += `<circle cx="${X(x)}" cy="${cy}" r="3" fill="var(--text)"/>`));
    g += text(X(st.conv ? -st.f : st.f), cy + 14, 'F', '', 'middle', 'pg-tn') + text(X(st.conv ? st.f : -st.f), cy + 14, "F'", '', 'middle', 'pg-tn');
    const obj = (x, h, col, dash) => `<line x1="${X(x)}" y1="${cy}" x2="${X(x)}" y2="${Y(h)}" stroke="${col}" stroke-width="3" ${dash ? 'stroke-dasharray="4 3"' : ''}/><polygon points="${X(x)},${Y(h)} ${X(x) - 5},${Y(h) + (h > 0 ? 8 : -8)} ${X(x) + 5},${Y(h) + (h > 0 ? 8 : -8)}" fill="${col}"/>`;
    g += obj(-st.dObj, st.h, COL.p);
    // three rays: start at the object tip, hit the lens at height yl, leave with slope s_in − yl/f
    const x0 = -st.dObj, y0 = st.h, rays = [[y0, 0], [0, -y0 / st.dObj]];
    if (Math.abs(st.dObj - f) > 1e-6) { const yl = (y0 * f) / (f - st.dObj); if (Math.abs(yl) < 4 * st.h) rays.push([yl, (yl - y0) / st.dObj]); }
    const cols = ['#ef4444', '#f59e0b', '#a855f7'];
    rays.forEach(([yl, sIn], i) => {
      const sOut = sIn - yl / f, xe = span * 1.2;
      g += `<line x1="${X(x0)}" y1="${Y(y0)}" x2="${X(0)}" y2="${Y(yl)}" stroke="${cols[i]}" stroke-width="1.6"/><line x1="${X(0)}" y1="${Y(yl)}" x2="${X(xe)}" y2="${Y(yl + sOut * xe)}" stroke="${cols[i]}" stroke-width="1.6"/>`;
      if (di < 0 && !far) g += `<line x1="${X(0)}" y1="${Y(yl)}" x2="${X(di)}" y2="${Y(yl + sOut * di)}" stroke="${cols[i]}" stroke-width="1.2" stroke-dasharray="3 3" opacity=".8"/>`;
    });
    if (!far) g += obj(di, hi, COL.q, di < 0);
    g += '</g></svg>';
    const kind = far ? 'העצם במוקד: הקרניים יוצאות מקבילות, הדמות "באינסוף".' : di > 0 ? `דמות ממשית והפוכה, ${Math.abs(m) > 1 ? 'מוגדלת' : 'מוקטנת'}. אפשר להקרין אותה על מסך או חיישן.` : `דמות מדומה וישרה, ${Math.abs(m) > 1 ? 'מוגדלת' : 'מוקטנת'}. רואים אותה רק דרך העדשה.`;
    const tips = [];
    if (st.conv && st.dObj < st.f) tips.push('העצם בתוך המוקד: זו זכוכית מגדלת. הקרניים מתפזרות אחרי העדשה, והעין רואה אותן כאילו יצאו מהדמות המדומה.');
    if (st.conv && Math.abs(st.dObj - 2 * st.f) < 8) tips.push('העצם ב-2f: הדמות ב-2f בצד השני, באותו גודל והפוכה (הגדלה −1).');
    if (!st.conv) tips.push('עדשה מפזרת נותנת תמיד דמות מדומה, ישרה ומוקטנת, כמו בעינית של משקפת או במרחיב קרן מסוג גליליי.');
    const res = `${status(far ? 'warn' : 'good', kind)}${kv([['מרחק הדמות', ltr(far ? '∞' : `${num(di, 1)} mm`)], ['הגדלה m', ltr(far ? '—' : num(m, 2))], ['גובה הדמות', ltr(far ? '—' : `${num(hi, 1)} mm`)], ['עוצמה 1/f', ltr(`${num(1000 / f, 1)} D`)]])}${tips.map(tip).join('')}
      <p class="small"><b>נוסחת העדשה:</b> ${ltr('1/f = 1/do + 1/di')}, ${ltr('m = −di/do')}. מרחק דמות שלילי פירושו דמות מדומה, באותו צד של העצם.</p>`;
    return { stage: g, res };
  },
});

// =====================================================================================
// 🔦 focusing a Gaussian beam
const LAMS = [[355, '355 nm UV'], [532, '532 nm ירוק'], [1064, '1064 nm IR'], [10600, '10.6 µm CO₂']];
const gbeam = lab({
  key: 'mh-pg-gbeam-v1', title: '🔦 מיקוד קרן לייזר',
  intro: 'קרן לייזר אמיתית היא קרן גאוסית: היא לא מתמקדת לנקודה, אלא ל"מותן" בקוטר סופי, ועומק המוקד שלה מוגבל. בחר אורך גל, קוטר קרן נכנסת, עדשה ואיכות קרן (M²), וראה את הפשרה בין נקודה קטנה לעומק מוקד.',
  defaults: () => ({ lam: 1064, D: 6, f: 100, M2: 1.2, P: 20 }),
  controls: (st) => `${chips(LAMS, st.lam, 'lam')}${slider('D', 'קוטר הקרן על העדשה (1/e²)', ltr(`${num(st.D, 1)} mm`), [1, 20], 0.5, st.D)}
    ${slider('f', 'מוקד העדשה', ltr(`${num(st.f, 0)} mm`), [20, 500], 5, st.f)}${slider('M2', 'איכות קרן M²', ltr(num(st.M2, 1)), [1, 10], 0.1, st.M2)}${lslider('P', 'הספק', ltr(`${num(st.P, 1)} W`), [0.1, 1000], st.P)}`,
  view: (st) => {
    const lam = st.lam * 1e-9, b = L.focusSpot({ lambda: lam, f: st.f * 1e-3, win: (st.D * 1e-3) / 2, M2: st.M2 });
    const W = 360, H = 170, cx = 180, cy = 85, zmax = 3 * b.zR, kz = 165 / zmax, wmax = L.beamRadius(b.w0, b.zR, zmax), kw = 70 / wmax;
    const U = [], D = [];
    for (let i = 0; i <= 120; i++) { const z = -zmax + (2 * zmax * i) / 120, w = L.beamRadius(b.w0, b.zR, z); U.push(`${(cx + z * kz).toFixed(1)},${(cy - w * kw).toFixed(1)}`); D.push(`${(cx + z * kz).toFixed(1)},${(cy + w * kw).toFixed(1)}`); }
    const up = `M${U.join('L')}`, dn = `M${D.join('L')}`;
    let g = `${svgOpen(W, H, 'מעטפת הקרן סביב המוקד')}<path d="M${U.join('L')}L${D.reverse().join('L')}Z" fill="${COL.s}" opacity=".12"/>`;
    g += `<path d="${up}" fill="none" stroke="${COL.s}" stroke-width="2"/><path d="${dn}" fill="none" stroke="${COL.s}" stroke-width="2"/><line x1="0" y1="${cy}" x2="${W}" y2="${cy}" class="pg-guide"/>`;
    [-b.zR, b.zR].forEach((z) => (g += `<line x1="${cx + z * kz}" y1="${cy - 75}" x2="${cx + z * kz}" y2="${cy + 75}" class="pg-guide"/>`));
    g += text(cx, cy - b.w0 * kw - 6, `2w₀ = ${si(2 * b.w0, 'm', 3)}`, COL.s, 'middle', 'pg-tn') + text(cx, H - 4, `2z_R = ${si(b.dof, 'm', 3)}`, 'var(--text)', 'middle', 'pg-tn');
    g += text(W - 6, 12, `הציר האנכי מוגדל פי ${num(kw / kz, 0)}`, 'var(--muted)', 'end', 'pg-tn') + '</svg>';
    const Ipk = (2 * st.P) / (Math.PI * b.w0 * b.w0) / 1e4;
    const tips = [`הקוטר בפוקוס ${ltr('2w₀ = 4M²λf/(πD)')}: קצר את אורך הגל, הגדל את קוטר הקרן הנכנסת (מרחיב קרן) או קצר את המוקד. כל אחד מהם גם מקטין את עומק המוקד, שגדל עם ${ltr('w₀²')}.`];
    if (st.M2 > 2) tips.push(`${ltr(`M² = ${num(st.M2, 1)}`)}: הקרן "גרועה" פי ${ltr(num(st.M2, 1))} מגאוסית אידאלית. לייזרי סיב חד-אופניים מגיעים ל-${ltr('M² < 1.1')}, ולייזרים רב-אופניים בהספק גבוה ל-10 ומעלה.`);
    if (st.lam === 10600) tips.push('ב-CO₂ אורך הגל ארוך פי 10 מ-1 µm, ולכן הנקודה גדולה פי 10 עם אותה אופטיקה. בגלל זה חיתוך עדין נעשה בלייזר סיב, ו-CO₂ נשאר בעיקר לחומרים לא מתכתיים ולחיתוך עבה.');
    const res = `${kv([['קוטר נקודה 2w₀', ltr(si(2 * b.w0, 'm', 3))], ['עומק מוקד 2z_R', ltr(si(b.dof, 'm', 3))], ['זווית התבדרות θ', ltr(`${num(b.theta * 1000, 1)} mrad`)], ['עוצמת שיא', ltr(`${Number((Ipk).toPrecision(3)).toExponential(2)} W/cm²`)]])}${tips.map(tip).join('')}
      <p class="small muted">קירוב שדה רחוק (המותן במוקד העדשה), בלי אברציות. ${ltr('z_R = πw₀²/(M²λ)')}, ${ltr('w(z) = w₀√(1 + (z/z_R)²)')}.</p>`;
    return { stage: g, res };
  },
});

// =====================================================================================
// ✨ laser processing: pulse energy, fluence, threshold and overlap
const MATS = { steel: ['פלדה', 0.2, 0.04], si: ['סיליקון', 0.2, 0.8], glass: ['זכוכית', 2, 0.005] };
const TPS = [[10e-9, '10 ns'], [1e-9, '1 ns'], [10e-12, '10 ps'], [300e-15, '300 fs']];
const fth = (mat, tp) => MATS[mat][1] * Math.max(1, Math.sqrt(tp / 10e-12)); // J/cm², order of magnitude
const lproc = lab({
  key: 'mh-pg-lproc-v1', title: '✨ עיבוד בלייזר פולסי',
  intro: 'בעיבוד בלייזר (חריטה, חיתוך פרוסות, הסרת שכבות) מה שקובע הוא הפלואנס: אנרגיה לשטח בכל פולס, מול סף ההסרה של החומר. פולס קצר מרכז את האנרגיה בזמן, והחום לא מספיק לברוח לסביבה. שנה הספק, קצב, אורך פולס, נקודה ומהירות סריקה.',
  defaults: () => ({ P: 10, f: 100, tp: 10e-9, d: 30, v: 500, mat: 'steel' }),
  controls: (st) => `${chips(Object.entries(MATS).map(([k, v]) => [k, v[0]]), st.mat, 'mat')}${chips(TPS, st.tp, 'tp')}
    ${lslider('P', 'הספק ממוצע', ltr(`${num(st.P, 1)} W`), [0.1, 100], st.P)}${lslider('f', 'קצב חזרה', ltr(`${num(st.f, 0)} kHz`), [1, 2000], st.f)}
    ${slider('d', 'קוטר נקודה (1/e²)', ltr(`${num(st.d, 0)} µm`), [5, 100], 1, st.d)}${lslider('v', 'מהירות סריקה', ltr(`${num(st.v, 0)} mm/s`), [10, 5000], st.v)}`,
  view: (st) => {
    const p = L.pulseNumbers({ P: st.P, f: st.f * 1e3, tp: st.tp, d: st.d * 1e-6, v: st.v * 1e-3 }), F0 = p.Fpk / 1e4, Fth = fth(st.mat, st.tp), ratio = F0 / Fth;
    const Dabl = ratio > 1 ? (st.d / Math.SQRT2) * Math.sqrt(Math.log(ratio)) : 0, Lth = L.diffLength(MATS[st.mat][2], st.tp) * 1e4; // µm
    const W = 360, H = 150, cx = 180, base = 130, kx = 150 / st.d, top = 100, kF = top / Math.max(F0, Fth * 1.3);
    let curve = '';
    for (let i = 0; i <= 100; i++) { const x = -st.d + (2 * st.d * i) / 100, Fx = F0 * Math.exp((-8 * x * x) / (st.d * st.d)); curve += `${i ? 'L' : 'M'}${(cx + x * kx).toFixed(1)},${(base - Fx * kF).toFixed(1)}`; }
    let g = `${svgOpen(W, H, 'פרופיל הפלואנס מול סף ההסרה')}<line x1="10" y1="${base}" x2="${W - 10}" y2="${base}" class="pg-axis"/>`;
    if (Dabl) g += `<rect x="${cx - (Dabl / 2) * kx}" y="${base - 10}" width="${Dabl * kx}" height="10" fill="${COL.s}" opacity=".35"/>` + text(cx, base + 14, `D_abl ≈ ${num(Dabl, 1)} µm`, COL.s, 'middle', 'pg-tn');
    g += `<path d="${curve}" fill="none" stroke="${COL.i}" stroke-width="2.2"/><line x1="10" y1="${base - Fth * kF}" x2="${W - 10}" y2="${base - Fth * kF}" stroke="${COL.s}" stroke-dasharray="5 4"/>`;
    g += text(W - 12, base - Fth * kF - 5, `F_th ≈ ${num(Fth, 2)} J/cm²`, COL.s, 'end', 'pg-tn') + text(cx, Math.max(12, base - F0 * kF - 6), `F₀ = ${num(F0, 2)} J/cm²`, COL.i, 'middle', 'pg-tn') + '</svg>';
    // spots along the scan line
    const n = Math.min(14, Math.max(2, Math.round(p.pitch > 0 ? (st.d * 3) / (p.pitch * 1e6) : 14)));
    let sp = `${svgOpen(W, 56, 'חפיפת פולסים לאורך קו הסריקה')}`;
    const r = 18, step = Math.min(60, Math.max(0.6, (p.pitch * 1e6 * r * 2) / st.d));
    for (let i = 0; i < n; i++) { const x = 30 + i * step; if (x > W - 20) break; sp += `<circle cx="${x.toFixed(1)}" cy="28" r="${r}" fill="none" stroke="${COL.i}" stroke-width="1.2" opacity=".8"/>`; }
    sp += '</svg>';
    const Npp = p.pitch > 0 ? (st.d * 1e-6) / p.pitch : Infinity, tips = [];
    if (ratio < 1) tips.push('הפלואנס מתחת לסף: החומר מתחמם אבל לא מוסר. הגדל את האנרגיה לפולס (הספק גבוה או קצב נמוך) או הקטן את הנקודה.');
    if (ratio > 1 && ratio < 3) tips.push('קרוב לסף: ההסרה נעשית רק במרכז הנקודה, והרוחב קטן מקוטר הקרן. זה מצב נוח לחריטה עדינה.');
    if (ratio > 20) tips.push('פלואנס גבוה מאוד מעל הסף: רוב האנרגיה מתבזבזת על פלזמה וחום. ביעילות הטובה ביותר עובדים סביב ' + ltr('e² ≈ 7') + ' פעמים הסף.');
    tips.push(`אורך דיפוזיית החום בזמן הפולס: ${ltr(`2√(Dτ) ≈ ${Lth < 0.1 ? `${num(Lth * 1000, 1)} nm` : `${num(Lth, 2)} µm`}`)}. ${Lth < 0.1 ? 'החום לא מספיק לזוז: עיבוד "קר", שוליים נקיים, בלי אזור מושפע חום.' : 'החום מתפשט לפני שהחומר מוסר: יש התכה ושוליים מחוספסים (HAZ).'}`);
    if (Npp > 1) tips.push(`כ-${ltr(num(Npp, 1))} פולסים פוגעים בכל נקודה לאורך הקו. כדי לקבל קו רציף צריך חפיפה. ${Npp > 50 ? 'חפיפה גבוהה מאוד מצטברת לחום: הגבר את מהירות הסריקה.' : ''}`);
    const res = `${status(ratio > 1 ? 'good' : 'warn', ratio > 1 ? `מעל הסף פי ${num(ratio, 1)}: יש הסרה.` : `מתחת לסף (${num(ratio * 100, 0)}% ממנו): אין הסרה.`)}
      ${kv([['אנרגיה לפולס', ltr(si(p.E, 'J', 3))], ['הספק שיא', ltr(si(p.Ppk, 'W', 3))], ['פלואנס שיא', ltr(`${num(F0, 2)} J/cm²`)], ['עוצמת שיא', ltr(`${(p.I * 2 / 1e4).toExponential(2)} W/cm²`)], ['מרווח בין פולסים', ltr(`${num(p.pitch * 1e6, 2)} µm`)], ['פולסים לנקודה', ltr(Number.isFinite(Npp) ? num(Npp, 1) : '∞')]])}
      ${sp}${tips.map(tip).join('')}<p class="small muted">ערכי הסף הם סדר גודל להמחשה (תלויים באורך גל, בחומר ובמספר הפולסים). מתחת לכ-10 ps הסף כמעט לא תלוי באורך הפולס, ומעליו הוא גדל בערך כמו √τ.</p>`;
    return { stage: g, res };
  },
});

// =====================================================================================
// 🥽 laser safety: MPE, optical density, NOHD
const BANDS = { vis: ['גלוי 400–700 nm', 0.25], nir: ['1064 nm (IR קרוב)', 10], co2: ['10.6 µm (CO₂)', 10] };
const lsafe = lab({
  key: 'mh-pg-lsafe-v1', title: '🥽 בטיחות לייזר: MPE ו-OD',
  intro: 'MPE היא החשיפה המרבית שהעין יכולה לספוג בלי נזק. מחשבים את העוצמה שמגיעה לעין, משווים ל-MPE, ומזה יוצאים צפיפות אופטית (OD) למשקפי המגן ומרחק הסכנה (NOHD). בגלוי החשיפה היא 0.25 s (רפלקס עפעוף), ובאינפרה-אדום אין רפלקס, ולכן 10 s.',
  defaults: () => ({ band: 'vis', P: 5, a: 2, phi: 1, r: 1 }),
  controls: (st) => `${chips(Object.entries(BANDS).map(([k, v]) => [k, v[0]]), st.band, 'band')}
    ${lslider('P', 'הספק (CW)', ltr(st.P >= 1000 ? `${num(st.P / 1000, 2)} W` : `${num(st.P, 2)} mW`), [0.1, 100000], st.P)}
    ${slider('a', 'קוטר הקרן ביציאה', ltr(`${num(st.a, 1)} mm`), [0.5, 10], 0.1, st.a)}${slider('phi', 'התבדרות (זווית מלאה)', ltr(`${num(st.phi, 1)} mrad`), [0.2, 10], 0.1, st.phi)}
    ${lslider('r', 'מרחק מהלייזר', ltr(`${num(st.r, 1)} m`), [0.1, 3000], st.r)}`,
  view: (st) => {
    const t = BANDS[st.band][1], M = L.mpe(st.band, t), P = st.P / 1000, a = st.a / 10, phi = st.phi / 1000;
    const E = L.irradiance(P, a, phi, st.r * 100), od = L.odNeeded(E, M), Ns = L.nohd(P, a, phi, M) / 100;
    const rs = [], ys = [];
    for (let i = 0; i <= 120; i++) { const r = 10 ** (-1 + (i / 120) * (lg(3000) + 1)); rs.push(lg(r)); ys.push(lg(L.irradiance(P, a, phi, r * 100) / M)); }
    const stage = `${plot({ xs: rs, series: [{ ys, col: COL.s, label: 'log₁₀(E/MPE) = OD נדרש' }, { ys: rs.map(() => 0), col: COL.p, dash: '4 3' }], units: { x: 'log₁₀(מרחק במטרים)' }, zero: false, marks: [{ x: lg(st.r), label: `${num(st.r, 1)} m`, col: COL.v }, ...(Ns > 0.1 && Ns < 3000 ? [{ x: lg(Ns), label: 'NOHD', col: COL.p }] : [])], H: 190 })}`;
    const vis = st.band === 'vis', cls = vis ? (st.P < 0.39 ? '1' : st.P <= 1 ? '2' : st.P <= 5 ? '3R' : st.P <= 500 ? '3B' : '4') : st.P <= 0.5 ? '1 (בערך)' : st.P <= 500 ? '3B' : '4';
    const tips = [];
    if (vis && cls === '2') tips.push('Class 2: גלוי, עד 1 mW. רפלקס העפעוף מגן במבט מקרי, אבל לא בהסתכלות מכוונת לתוך הקרן.');
    if (cls === '3B' || cls === '4') tips.push(`Class ${cls}: מסוכן לעין גם בפגיעה ישירה קצרה${cls === '4' ? ', וגם בהחזרה מפוזרת ולעור, ויכול להצית חומרים' : ''}. נדרשים אזור מבוקר, שילוט, אינטרלוק ומשקפי מגן לפי OD.`);
    if (!vis) tips.push('באינפרה-אדום הקרן בלתי נראית, ואין רפלקס עפעוף: נפגעים בלי להרגיש. 1064 nm עובר את העדשה ונמקד על הרשתית, ולכן הוא מהמסוכנים ביותר. 10.6 µm נבלע בקרנית.');
    tips.push(`משקפי מגן מסומנים ב-OD ובאורך גל: ${ltr('OD = log₁₀(E/MPE)')}. OD 3 מחליש פי 1000. משקפיים לאורך גל אחד לא מגינים מאורך גל אחר.`);
    const res = `${status(E > M ? 'bad' : 'good', E > M ? `במרחק ${num(st.r, 1)} m העוצמה גבוהה פי ${num(E / M, E / M > 100 ? 0 : 1)} מה-MPE: צריך משקפי מגן.` : `במרחק ${num(st.r, 1)} m העוצמה מתחת ל-MPE.`)}
      ${kv([['עוצמה בעין', ltr(`${(E * 1000).toPrecision(3)} mW/cm²`)], ['MPE (חשיפה ' + num(t, 2) + ' s)', ltr(`${(M * 1000).toPrecision(3)} mW/cm²`)], ['OD נדרש', ltr(od > 0 ? num(Math.ceil(od * 10) / 10, 1) : '0')], ['NOHD', ltr(Ns > 0 ? (Ns >= 1000 ? `${num(Ns / 1000, 2)} km` : `${num(Ns, 1)} m`) : 'בטוח מהיציאה')], ['מחלקה (הערכה)', ltr(cls)]])}${tips.map(tip).join('')}
      <p class="small muted">חישוב מפושט ללימוד, בסגנון ANSI Z136.1: קרן רציפה, חשיפה אחת, בלי מקדמי תיקון לאורכי גל אחרים. החלטות בטיחות אמיתיות רק לפי התקן וקצין בטיחות הלייזר (LSO).</p>`;
    return { stage, res };
  },
});

// =====================================================================================
// ➡ PN diode: I–V curve and the load line
const DIODES = { si: ['סיליקון', 1e-14, 1], sch: ['שוטקי', 1e-8, 1.05], led: ['LED אדום', 1e-20, 2] };
const diode = lab({
  key: 'mh-pg-diode-v1', title: '➡ צומת PN: דיודה וקו עומס',
  intro: 'זרם הדיודה גדל אקספוננציאלית עם המתח (משוואת שוקלי). במעגל עם נגד, נקודת העבודה היא החיתוך בין עקומת הדיודה לקו העומס של הנגד. שנה מקור, נגד וטמפרטורה, ושים לב: מתח הדיודה כמעט לא זז, כי הזרם אקספוננציאלי.',
  defaults: () => ({ type: 'si', Vs: 5, R: 1000, T: 300 }),
  controls: (st) => `${chips(Object.entries(DIODES).map(([k, v]) => [k, v[0]]), st.type, 'type')}
    ${slider('Vs', 'מתח המקור', ltr(`${num(st.Vs, 1)} V`), [0.5, 12], 0.1, st.Vs)}${lslider('R', 'נגד טורי', ltr(st.R >= 1000 ? `${num(st.R / 1000, 2)} kΩ` : `${num(st.R, 0)} Ω`), [10, 100000], st.R)}
    ${slider('T', 'טמפרטורה', ltr(`${num(st.T - 273.15, 0)} °C`), [233, 423], 1, st.T)}`,
  view: (st) => {
    const [, Is0, n] = DIODES[st.type], Is = L.isAtT(Is0, st.T), op = L.diodeOp({ Vs: st.Vs, R: st.R, Is, n, Tk: st.T }), op0 = L.diodeOp({ Vs: st.Vs, R: st.R, Is: Is0, n, Tk: 300 });
    const Imax = (st.Vs / st.R) * 1.15, Vx = [], Id = [], Ll = [];
    for (let i = 0; i <= 200; i++) { const V = (st.Vs * i) / 200; Vx.push(V); const I = L.diodeI(V, Is, n, st.T); Id.push(I <= Imax ? I * 1000 : NaN); Ll.push(((st.Vs - V) / st.R) * 1000); }
    const stage = plot({ xs: Vx, series: [{ ys: Id, col: COL.v, label: 'דיודה' }, { ys: Ll, col: COL.i, label: 'קו עומס', dash: '5 3' }], units: { x: 'V', l: 'mA' }, marks: [{ x: op.Vd, label: `${num(op.Vd, 3)} V`, col: COL.s }], H: 200 });
    const dVdT = ((op.Vd - op0.Vd) / (st.T - 300 || 1)) * 1000, tips = [];
    tips.push(`הזרם בקירוב ${ltr('(Vs − Vd)/R')}: ${ltr(`(${num(st.Vs, 1)} − ${num(op.Vd, 2)})/${st.R >= 1000 ? `${num(st.R / 1000, 2)}k` : num(st.R, 0)} = ${si(op.I, 'A', 3)}`)}. בגלל זה מתכננים לפי "מפל של כ-0.7 V" בסיליקון.`);
    if (st.T !== 300) tips.push(`המתח על הדיודה ${dVdT < 0 ? 'יורד' : 'עולה'} בכ-${ltr(`${num(Math.abs(dVdT), 1)} mV/K`)} (בסיליקון בערך ${ltr('−2 mV/K')}). זה הבסיס לחיישני טמפרטורה על השבב, וגם הסכנה ב"בריחה תרמית" כשמחברים דיודות במקביל.`);
    if (st.type === 'led') tips.push('ב-LED פער האנרגיה גדול יותר, ולכן מתח ההולכה גבוה (אדום בערך 1.8–2 V, כחול כ-3 V). הנגד הטורי הוא מה שמגביל את הזרם: בלעדיו הזרם בורח.');
    if (st.type === 'sch') tips.push('לדיודת שוטקי (צומת מתכת-מוליך למחצה) זרם רוויה גבוה בהרבה, ולכן מפל נמוך (0.2–0.4 V) ומיתוג מהיר. המחיר: זרם זליגה הפוך גבוה.');
    const res = `${kv([['מתח על הדיודה', ltr(`${num(op.Vd, 3)} V`)], ['זרם', ltr(si(op.I, 'A', 3))], ['הספק בדיודה', ltr(si(op.I * op.Vd, 'W', 3))], ['מתח תרמי nV_T', ltr(`${num(n * L.VT(st.T) * 1000, 1)} mV`)], ['זרם רוויה Is', ltr(`${Is.toExponential(1)} A`)], ['התנגדות דינמית', ltr(`${num((n * L.VT(st.T)) / Math.max(op.I, 1e-15), 2)} Ω`)]])}${tips.map(tip).join('')}
      <p class="small"><b>שוקלי:</b> ${ltr('I = Is·(e^(V/(n·V_T)) − 1)')}, ${ltr('V_T = kT/q ≈ 25.9 mV')} ב-300 K. כל עשור בזרם מוסיף כ-${ltr(`${num(n * L.VT(st.T) * Math.LN10 * 1000, 0)} mV`)}.</p>`;
    return { stage, res };
  },
});

// =====================================================================================
// 🔲 MOSFET output characteristics
const mosfet = lab({
  key: 'mh-pg-mosfet-v1', title: '🔲 טרנזיסטור MOSFET',
  intro: 'מתח השער (Vgs) יוצר תעלה מתחת לתחמוצת, ומתח הניקוז (Vds) מושך דרכה זרם. מתחת ל-Vth אין תעלה (קטעון). במתח ניקוז נמוך הטרנזיסטור הוא נגד שנשלט במתח (ליניארי), ומעל Vgs − Vth התעלה "נצבטת" והזרם כמעט קבוע (רוויה). זה הבסיס של כל שער לוגי בשבב.',
  defaults: () => ({ Vgs: 2.5, Vds: 3, Vth: 0.7, k: 2, lam: 0.04 }),
  controls: (st) => `${slider('Vgs', 'מתח שער Vgs', ltr(`${num(st.Vgs, 2)} V`), [0, 5], 0.05, st.Vgs)}${slider('Vds', 'מתח ניקוז Vds', ltr(`${num(st.Vds, 2)} V`), [0, 5], 0.05, st.Vds)}
    ${slider('Vth', 'מתח סף Vth', ltr(`${num(st.Vth, 2)} V`), [0.2, 1.5], 0.05, st.Vth)}${slider('k', 'k = µCox·W/L', ltr(`${num(st.k, 1)} mA/V²`), [0.2, 10], 0.1, st.k)}${slider('lam', 'λ: אפנון אורך תעלה', ltr(`${num(st.lam, 2)} 1/V`), [0, 0.15], 0.01, st.lam)}`,
  view: (st) => {
    const k = st.k * 1e-3, V = [], series = [], cols = ['#94a3b8', '#64748b', '#475569', '#334155'];
    for (let i = 0; i <= 100; i++) V.push((5 * i) / 100);
    [1, 2, 3, 4].map((dv) => st.Vth + (dv * (5 - st.Vth)) / 4).forEach((vg, j) => series.push({ ys: V.map((vd) => L.mosId({ Vgs: vg, Vds: vd, Vth: st.Vth, k, lam: st.lam }).Id * 1000), col: cols[j], w: 1.2 }));
    series.push({ ys: V.map((vd) => L.mosId({ Vgs: st.Vgs, Vds: vd, Vth: st.Vth, k, lam: st.lam }).Id * 1000), col: COL.v, label: `Vgs = ${num(st.Vgs, 2)} V`, w: 2.6 });
    series.push({ ys: V.map((vd) => (0.5 * k * vd * vd) * 1000), col: COL.s, dash: '4 3', label: 'גבול רוויה' });
    const ymax = 0.5 * k * (5 - st.Vth) ** 2 * (1 + st.lam * 5) * 1000 * 1.05;
    series.forEach((s) => (s.ys = s.ys.map((y) => (y > ymax ? NaN : y))));
    const op = L.mosId({ Vgs: st.Vgs, Vds: st.Vds, Vth: st.Vth, k, lam: st.lam }), ov = st.Vgs - st.Vth;
    const stage = plot({ xs: V, series, units: { x: 'Vds [V]', l: 'mA' }, marks: [{ x: st.Vds, label: `${num(op.Id * 1000, 2)} mA`, col: COL.v }], H: 210 });
    const name = { cut: 'קטעון: אין תעלה, אין זרם (המתג פתוח).', lin: 'ליניארי (טריודה): התעלה רציפה, הטרנזיסטור מתנהג כנגד שתלוי ב-Vgs (המתג סגור).', sat: 'רוויה: התעלה צבוטה ליד הניקוז, הזרם כמעט לא תלוי ב-Vds (מגבר, מקור זרם).' }[op.region];
    const gm = op.region === 'sat' ? k * ov * (1 + st.lam * (st.Vds - ov)) : op.region === 'lin' ? k * st.Vds : 0, ron = op.region === 'lin' ? 1 / (k * (ov - st.Vds)) : null;
    const tips = [`בלוגיקה דיגיטלית הטרנזיסטור הוא מתג: ${ltr('Vgs = 0')} (קטעון) או ${ltr('Vgs = VDD')} (ליניארי, התנגדות נמוכה). המעבר בין המצבים לוקח זמן כי צריך לטעון את קיבול השער: זה מה שמגביל את מהירות השעון.`];
    if (st.lam > 0.08) tips.push('λ גדול: אפנון אורך תעלה חזק, כמו בטרנזיסטורים עם תעלה קצרה מאוד. הזרם ברוויה ממשיך לעלות עם Vds, וההגבר של מגבר יורד.');
    tips.push(`הקטנת אורך התעלה L מגדילה את k (יותר זרם ומהירות), ולכן תעשיית השבבים מקטינה ממדים כבר 50 שנה. מתחת לכ-20 nm עברו ל-FinFET ול-GAA, שבהם השער עוטף את התעלה ושולט בה טוב יותר.`);
    const res = `${status(op.region === 'cut' ? 'warn' : 'good', name)}${kv([['זרם ניקוז Id', ltr(si(op.Id, 'A', 3))], ['מתח יתר Vgs − Vth', ltr(`${num(ov, 2)} V`)], ['gm', ltr(si(gm, 'S', 3))], [op.region === 'lin' ? 'R_on (מקורב)' : 'ro = 1/(λ·Id)', ltr(op.region === 'lin' ? `${num(ron, 1)} Ω` : op.region === 'sat' && st.lam > 0 ? si(1 / (st.lam * op.Id), 'Ω', 3) : '—')]])}${tips.map(tip).join('')}
      <p class="small"><b>מודל ריבועי:</b> ליניארי ${ltr('Id = k·((Vgs−Vth)·Vds − Vds²/2)')}, רוויה ${ltr('Id = ½k·(Vgs−Vth)²·(1 + λ·(Vds − Vov))')}. מודל לימוד: בטרנזיסטור מודרני הזרם קרוב יותר לליניארי במתח היתר (רוויית מהירות).</p>`;
    return { stage, res };
  },
});

// =====================================================================================
// 🔆 lithography: Rayleigh resolution and depth of focus
const SRCS = { g: ['g-line 436', 436, 0.6, 1], i: ['i-line 365', 365, 0.65, 1], krf: ['KrF 248', 248, 0.93, 1], arf: ['ArF 193', 193, 0.93, 1], arfi: ['ArF טבילה', 193, 1.35, 1.44], euv: ['EUV 13.5', 13.5, 0.55, 1] };
const litho = lab({
  key: 'mh-pg-litho-v1', title: '🔆 ליתוגרפיה: רזולוציה ועומק מוקד',
  intro: 'הסורק מקרין את המסכה על הפרוסה דרך עדשה ענקית. הקו הדק ביותר שאפשר להדפיס הוא CD = k₁·λ/NA: אורך גל קצר יותר ו-NA גדול יותר משפרים רזולוציה, אבל עומק המוקד יורד כמו λ/NA². k₁ מייצג את "הטריקים": מסכות מתקנות (OPC), תאורה מיוחדת, מסכות פאזה.',
  defaults: () => ({ src: 'arfi', NA: 1.35, k1: 0.3 }),
  fix: (st) => { if (!SRCS[st.src]) st.src = 'arfi'; st.NA = Math.min(SRCS[st.src][2], Math.max(0.2, st.NA)); },
  controls: (st) => `${chips(Object.entries(SRCS).map(([k, v]) => [k, v[0]]), st.src, 'src')}
    ${slider('NA', 'מפתח נומרי NA', ltr(num(st.NA, 2)), [0.2, SRCS[st.src][2]], 0.01, st.NA)}${slider('k1', 'k₁: מקדם תהליך', ltr(num(st.k1, 2)), [0.25, 0.8], 0.01, st.k1)}`,
  view: (st) => {
    const [, lam, , nImm] = SRCS[st.src], { CD, DOF } = L.litho({ lambda: lam, NA: st.NA, k1: st.k1 });
    // the half-pitch of every source at its own best NA, same k1
    const W = 360, rowH = 22, entries = Object.entries(SRCS), H = entries.length * rowH + 10, best = entries.map(([k, v]) => [k, v[0], L.litho({ lambda: v[1], NA: k === st.src ? st.NA : v[2], k1: st.k1 }).CD]);
    const mx = Math.max(...best.map((b) => b[2])), kx = (W - 165) / mx;
    let g = svgOpen(W, H, 'רזולוציה של כל מקור אור');
    best.forEach(([k, name, cd], i) => { const y = 6 + i * rowH, on = k === st.src; g += text(W - 4, y + 13, name, on ? COL.v : 'var(--muted)', 'end', on ? 'pg-b' : 'pg-tn') + `<rect x="${W - 100 - cd * kx}" y="${y}" width="${(cd * kx).toFixed(1)}" height="15" rx="3" fill="${on ? COL.v : 'var(--muted)'}" opacity="${on ? 0.9 : 0.35}"/>` + text(W - 104 - cd * kx, y + 12, `${num(cd, 1)} nm`, on ? COL.v : 'var(--muted)', 'end', 'pg-tn'); });
    g += '</svg>';
    // a line/space pattern at the current half-pitch, drawn against 100 nm
    const scale = 300 / Math.max(100, 6 * CD);
    let pat = `${svgOpen(W, 60, 'קווים ורווחים ברזולוציה הנוכחית')}`;
    for (let x = 30; x < 330; x += 2 * CD * scale) pat += `<rect x="${x.toFixed(1)}" y="8" width="${Math.max(0.6, CD * scale).toFixed(1)}" height="34" fill="${COL.q}" opacity=".75"/>`;
    pat += `<line x1="30" y1="52" x2="${30 + 100 * scale}" y2="52" stroke="var(--text)" stroke-width="2"/>` + text(30 + 100 * scale + 4, 56, '100 nm', '', 'start', 'pg-tn') + '</svg>';
    const tips = [];
    if (st.k1 < 0.28) tips.push('k₁ קרוב לגבול התאורטי 0.25 לחשיפה אחת: צריך OPC אגרסיבי, תאורה מחוץ לציר ומסכות מדויקות. מתחת לזה עוברים לחשיפה כפולה או מרובעת (multi-patterning).');
    if (st.src === 'arfi') tips.push(`בטבילה ממלאים מים (${ltr(`n = ${nImm}`)}) בין העדשה לפרוסה, ולכן ${ltr('NA = n·sin θ')} יכול לעבור את 1. כך ArF נשאר הסוס של התעשייה עד שהגיע EUV.`);
    if (st.src === 'euv') tips.push('ב-EUV אין עדשות: כל חומר בולע את האור הזה. האופטיקה כולה מראות רב-שכבתיות בוואקום, והאור נוצר מפלזמה של טיפות בדיל שנפגעות בלייזר CO₂.');
    tips.push(`עומק המוקד ${ltr(`≈ ${num(DOF, 0)} nm`)}: כל הפרוסה (כולל טופוגרפיה, עיוות ושגיאת גובה של הבמה) חייבת להיכנס לחלון הזה. לכן CMP ומדידת גובה (leveling) הם חלק קריטי בליתוגרפיה.`);
    const res = `${kv([['רזולוציה (חצי פסיעה)', ltr(`${num(CD, 1)} nm`)], ['פסיעה מינימלית', ltr(`${num(2 * CD, 1)} nm`)], ['עומק מוקד (k₂ = 1)', ltr(`${num(DOF, 0)} nm`)], ['אורך גל', ltr(`${lam} nm`)]])}${pat}${tips.map(tip).join('')}
      <p class="small muted">${ltr('CD = k₁·λ/NA')}, ${ltr('DOF = k₂·λ/NA²')} (נוסחאות ריילי, k₂ ≈ 1). הערכים להמחשה, לא מפרט של סורק מסוים.</p>`;
    return { stage: g, res };
  },
});

// =====================================================================================
// 🟢 yield: dies per wafer and random defects
const yieldLab = lab({
  key: 'mh-pg-yield-v1', title: '🟢 תשואה: שבבים לפרוסה ופגמים',
  intro: 'פרוסה עגולה מחולקת לשבבים מלבניים. שבבים בשוליים נחתכים ונזרקים, ופגם אקראי אחד יכול להרוג שבב שלם. שבב גדול "תופס" יותר פגמים, ולכן התשואה יורדת אקספוננציאלית עם השטח. זה מה שמניע את המעבר ל-chiplets.',
  defaults: () => ({ d: 300, a: 10, b: 10, D0: 0.1, seed: 1, cost: 10000 }),
  controls: (st) => `${chips([[200, 'פרוסה 200 mm'], [300, 'פרוסה 300 mm']], st.d, 'd')}
    ${slider('a', 'רוחב שבב', ltr(`${num(st.a, 1)} mm`), [2, 30], 0.5, st.a)}${slider('b', 'גובה שבב', ltr(`${num(st.b, 1)} mm`), [2, 30], 0.5, st.b)}
    ${lslider('D0', 'צפיפות פגמים D₀', ltr(`${num(st.D0, 3)} /cm²`), [0.01, 2], st.D0)}${slider('cost', 'עלות פרוסה מעובדת', ltr(`$${num(st.cost, 0)}`), [1000, 25000], 500, st.cost)}
    <div class="chips"><button class="chip" data-act="seed" data-v="${(st.seed % 97) + 1}">🎲 פיזור פגמים חדש</button></div>`,
  view: (st) => {
    const R = st.d / 2, W = 360, H = 320, c = 160, k = 150 / R, A = (st.a * st.b) / 100; // cm²
    // grid of dies, centred; a die counts if all four corners are inside the usable radius (3 mm edge exclusion)
    const Ru = R - 3, dies = [];
    for (let x = -Math.ceil(R / st.a) * st.a; x < R; x += st.a) for (let y = -Math.ceil(R / st.b) * st.b; y < R; y += st.b) {
      const ok = [[x, y], [x + st.a, y], [x, y + st.b], [x + st.a, y + st.b]].every(([p, q]) => p * p + q * q <= Ru * Ru);
      if (ok) dies.push({ x, y, bad: false });
    }
    const r = L.rng(st.seed * 7919 + 13), nDef = Math.round(st.D0 * Math.PI * (R / 10) ** 2), defs = [];
    for (let i = 0; i < nDef && i < 4000; i++) { const rr = R * Math.sqrt(r()), th = 2 * Math.PI * r(); defs.push([rr * Math.cos(th), rr * Math.sin(th)]); }
    defs.forEach(([p, q]) => { const d = dies.find((dd) => p >= dd.x && p < dd.x + st.a && q >= dd.y && q < dd.y + st.b); if (d) d.bad = true; });
    const good = dies.filter((d) => !d.bad).length;
    let g = `${svgOpen(W, H, 'פרוסה עם שבבים ופגמים')}<circle cx="${c}" cy="${c}" r="${R * k}" fill="var(--surface-2)" stroke="var(--text)" stroke-width="1.5"/>`;
    dies.forEach((d) => (g += `<rect x="${(c + d.x * k).toFixed(1)}" y="${(c + d.y * k).toFixed(1)}" width="${(st.a * k - 0.6).toFixed(1)}" height="${(st.b * k - 0.6).toFixed(1)}" fill="${d.bad ? COL.s : COL.p}" opacity="${d.bad ? 0.75 : 0.55}"/>`));
    if (defs.length <= 1500) defs.forEach(([p, q]) => (g += `<circle cx="${(c + p * k).toFixed(1)}" cy="${(c + q * k).toFixed(1)}" r="1.4" fill="var(--text)"/>`));
    g += `<rect x="${c - 6}" y="${c + R * k - 3}" width="12" height="6" fill="var(--surface)"/>` + text(c, c + R * k + 14, 'חריץ (notch)', 'var(--muted)', 'middle', 'pg-tn');
    g += `<g transform="translate(${c + R * k + 14},40)"><rect width="10" height="10" fill="${COL.p}" opacity=".55"/>${text(14, 9, 'תקין', '', 'start', 'pg-tn')}<rect y="18" width="10" height="10" fill="${COL.s}" opacity=".75"/>${text(14, 27, 'פגום', '', 'start', 'pg-tn')}<circle cx="5" cy="41" r="2" fill="var(--text)"/>${text(14, 45, 'פגם', '', 'start', 'pg-tn')}</g></svg>`;
    const gross = L.diesPerWafer(st.d, st.a * st.b), Yp = L.yieldPoisson(A, st.D0), Ym = L.yieldMurphy(A, st.D0), simY = dies.length ? good / dies.length : 0;
    const tips = [`נוסחת השבבים לפרוסה ${ltr('πd²/(4A) − πd/√(2A)')}: האיבר השני הוא השבבים שנחתכים בשוליים. שבב גדול מאבד יותר שטח בשוליים.`];
    tips.push(`תשואה לפי פואסון ${ltr('Y = e^(−A·D₀)')}: עם ${ltr(`A·D₀ = ${num(A * st.D0, 2)}`)} יש בממוצע ${ltr(num(A * st.D0, 2))} פגמים לשבב. הכפלת שטח השבב מעלה את התשואה בחזקה 2, לא מחלקת אותה ב-2.`);
    if (A > 4) tips.push('שבב ענק: לכן מעבדים ושבבי AI גדולים בונים היום מכמה chiplets קטנים במארז אחד. כל חלק נבדק לפני ההרכבה (known good die), והתשואה הכוללת עולה.');
    const res = `${kv([['שבבים שלמים בפרוסה (בציור)', ltr(String(dies.length))], ['שבבים לפי הנוסחה', ltr(String(gross))], ['תקינים בציור', ltr(`${good} (${num(simY * 100, 0)}%)`)], ['תשואה: פואסון', ltr(`${num(Yp * 100, 1)}%`)], ['תשואה: מרפי', ltr(`${num(Ym * 100, 1)}%`)], ['עלות לשבב תקין', ltr(`$${num(st.cost / Math.max(1, gross * Ym), 2)}`)]])}${tips.map(tip).join('')}
      <p class="small muted">הפגמים מפוזרים באקראי ואחיד. במציאות הם מקובצים (ולכן מודל מרפי או "binomial שלילי" מדויקים יותר), ויש גם הפסדי תשואה שיטתיים, למשל בשולי הפרוסה.</p>`;
    return { stage: g, res };
  },
});


// =====================================================================================
// 〰 Michelson interferometer: fringes, counting, coherence and air
const ILAMS = [[633, '633 nm HeNe'], [532, '532 nm'], [1550, '1550 nm']];
const SRCC = { laser: ['לייזר מיוצב', 2e5], led: ['LED', 20], white: ['אור לבן', 1.5] }; // coherence length [µm]
const interf = lab({
  key: 'mh-pg-interf-v1', title: '〰 אינטרפרומטר מיכלסון',
  intro: 'קרן מתפצלת לשתי זרועות, חוזרת ממראות ומתאחדת. כשמזיזים מראה ב-λ/2, הדרך האופטית משתנה ב-λ ועובר פס אחד שלם (בהיר-כהה-בהיר). כך מודדות במות של מכונות שבבים את המיקום שלהן ברזולוציה של ננומטרים. שחק עם הזזה, הטיה, מקור האור והאוויר.',
  defaults: () => ({ lam: 633, d: 0.5, tilt: 0.3, src: 'laser', dL: 0, L: 0.5, dT: 0.5 }),
  controls: (st) => `${chips(ILAMS, st.lam, 'lam')}${chips(Object.entries(SRCC).map(([k, v]) => [k, v[0]]), st.src, 'src')}
    ${slider('d', 'הזזת המראה הנעה', ltr(`${num(st.d * 1000, 0)} nm`), [0, 3], 0.005, st.d)}
    ${slider('tilt', 'הטיית מראה', ltr(`${num(st.tilt, 2)} mrad`), [0, 1], 0.01, st.tilt)}
    ${slider('dL', 'הפרש אורך בין הזרועות', ltr(`${num(st.dL, 1)} µm`), [0, 40], 0.5, st.dL)}
    <h3 class="pg-h">אוויר בדרך הקרן</h3>${slider('L', 'אורך הדרך באוויר', ltr(`${num(st.L, 2)} m`), [0, 2], 0.05, st.L)}${slider('dT', 'שינוי טמפרטורה', ltr(`${num(st.dT, 2)} K`), [0, 2], 0.05, st.dT)}`,
  view: (st) => {
    const lam = st.lam / 1000, Lc = SRCC[st.src][1], V = L.visibility(2 * (st.dL + st.d), Lc); // µm
    // fringe strip on a 4 mm detector: tilt θ adds 2·θ·x of path across it
    const W = 360, n = 120, det = 4000; // µm
    let g = `${svgOpen(W, 92, 'הפסים על הגלאי')}`;
    for (let i = 0; i < n; i++) { const x = (i / n - 0.5) * det, I = L.michelsonI(st.d + st.tilt * 1e-3 * x, lam, V); g += `<rect x="${((i * W) / n).toFixed(1)}" y="0" width="${(W / n + 0.6).toFixed(1)}" height="70" fill="${st.lam === 532 ? '#16a34a' : st.lam === 633 ? '#dc2626' : '#7c3aed'}" opacity="${(0.06 + 0.94 * I).toFixed(3)}"/>`; }
    g += `<rect x="0" y="0" width="${W}" height="70" fill="none" stroke="var(--line)"/>` + text(W / 2, 86, 'הגלאי (4 mm)', 'var(--muted)', 'middle', 'pg-tn') + '</svg>';
    const ds = [], Is = [];
    for (let i = 0; i <= 300; i++) { const d = (3 * i) / 300; ds.push(d * 1000); Is.push(L.michelsonI(d, lam, L.visibility(2 * (st.dL + d), Lc))); }
    const stage = `${g}${plot({ xs: ds, series: [{ ys: Is, col: COL.v, label: 'עוצמה בגלאי' }], units: { x: 'nm' }, zero: false, marks: [{ x: st.d * 1000, label: `${num(L.fringes(st.d, lam), 2)} פסים`, col: COL.s }], H: 150 })}`;
    const spacing = st.tilt > 0 ? lam / (2 * st.tilt * 1e-3) : Infinity, err = L.airError(st.L, st.dT) * 1e9; // µm, nm
    const tips = [`כל פס = ${ltr(`λ/2 = ${num((lam * 1000) / 2, 1)} nm`)} של תזוזה. ספירת פסים לבדה נותנת רזולוציה של ${ltr('λ/2')}, אבל אלקטרוניקה שמודדת את הפאזה (שני גלאים ב-90°, "קוודרטורה") מחלקת כל פס לאלפי חלקים: רזולוציה תת-ננומטרית.`];
    tips.push(st.tilt > 0 ? `הטיה של ${ltr(`${num(st.tilt, 2)} mrad`)} יוצרת פסים ישרים במרווח ${ltr(`λ/(2θ) = ${spacing >= 1000 ? `${num(spacing / 1000, 2)} mm` : `${num(spacing, 0)} µm`}`)}. לכן היישור של אינטרפרומטר קריטי: הטיה גדולה מדי מטשטשת את האות על גלאי גדול.` : 'בלי הטיה כל הגלאי בהיר או כהה ביחד: זה מצב העבודה של מדידת מרחק.');
    if (V < 0.5) tips.push(`הפרש הדרכים (${ltr(`${num(2 * (st.dL + st.d), 1)} µm`)}) גדול ביחס לאורך הקוהרנטיות של המקור (${ltr(`~${num(Lc, 1)} µm`)}): הפסים נעלמים. לכן מודדים מרחקים רק עם לייזר יציב, ואור לבן משמש דווקא לזיהוי "אפס" מדויק (white-light interferometry, למשל במדידת פרופיל פני שטח).`);
    if (err > 1) tips.push(`האוויר: מקדם השבירה משתנה בכ-${ltr('10⁻⁶')} לכל מעלה. שינוי של ${ltr(`${num(st.dT, 2)} K`)} על ${ltr(`${num(st.L, 2)} m`)} של אוויר נראה כמו תזוזה של ${ltr(`${num(err, 0)} nm`)}. לכן במות מדויקות עובדות בתא עם בקרת טמפרטורה של אלפיות מעלה, מתקנות לפי חיישני לחץ וטמפרטורה, או עוברות לסרגלים אופטיים (encoders).`);
    const res = `${kv([['פסים שעברו', ltr(num(L.fringes(st.d, lam), 2))], ['פאזה', ltr(`${num(((4 * Math.PI * st.d) / lam) % (2 * Math.PI), 2)} rad`)], ['ניגודיות V', ltr(num(V, 3))], ['מרווח פסים', ltr(Number.isFinite(spacing) ? (spacing >= 1000 ? `${num(spacing / 1000, 2)} mm` : `${num(spacing, 0)} µm`) : '∞')], ['שגיאת אוויר', ltr(`${num(err, 1)} nm`)]])}${tips.map(tip).join('')}
      <p class="small"><b>נוסחאות:</b> ${ltr('φ = 4πd/λ')}, ${ltr('I = ½·(1 + V·cos φ)')}, ${ltr('N = 2d/λ')}. הניגודיות כאן מקורבת כ-${ltr('V = e^(−(OPD/Lc)²)')}.</p>`;
    return { stage, res };
  },
});

// =====================================================================================
// 🔬 SEM: probe size vs aperture, interaction volume vs energy
const SEMMAT = { c: ['פחמן', 12.01, 6, 2.2], si: ['סיליקון', 28.09, 14, 2.33], cu: ['נחושת', 63.55, 29, 8.96], au: ['זהב', 196.97, 79, 19.3] };
const GUNS = { w: ['טונגסטן', 1e9, 2, 3e-3, 3e-3], feg: ['פליטת שדה (FEG)', 1e12, 0.4, 1.5e-3, 1.5e-3] }; // β20 [A/m²sr], ΔE [eV], Cs, Cc [m]
const sem = lab({
  key: 'mh-pg-sem-v1', title: '🔬 מיקרוסקופ אלקטרונים (SEM)',
  intro: 'קרן אלקטרונים ממוקדת סורקת את הפרוסה. קוטר הקרן קובע את הרזולוציה, והוא פשרה בין עקיפה (צמצם קטן), אברציה כדורית וכרומטית (צמצם גדול) וגודל המקור. מתח ההאצה קובע כמה עמוק האלקטרונים חודרים: נפח האינטראקציה. כך עובדות מכונות הבדיקה (CD-SEM, review) במפעל.',
  defaults: () => ({ kV: 5, alpha: 6, I: 10, gun: 'feg', mat: 'si' }),
  controls: (st) => `${chips(Object.entries(GUNS).map(([k, v]) => [k, v[0]]), st.gun, 'gun')}${chips(Object.entries(SEMMAT).map(([k, v]) => [k, v[0]]), st.mat, 'mat')}
    ${lslider('kV', 'מתח האצה', ltr(`${num(st.kV, st.kV < 2 ? 2 : 1)} kV`), [0.3, 30], st.kV)}
    ${slider('alpha', 'זווית התכנסות α (צמצם)', ltr(`${num(st.alpha, 1)} mrad`), [1, 25], 0.1, st.alpha)}
    ${lslider('I', 'זרם הקרן', ltr(`${num(st.I, 1)} pA`), [1, 10000], st.I)}`,
  view: (st) => {
    const [, b20, dE, Cs, Cc] = GUNS[st.gun], V = st.kV * 1000, P = { V, I: st.I * 1e-12, beta20: b20, Cs, Cc, dE };
    const pr = L.probeSize({ ...P, alpha: st.alpha * 1e-3 });
    const as = [], tot = [], dd = [], dsph = [], dcc = [], dgg = [];
    for (let i = 0; i <= 120; i++) { const a = 1 + (24 * i) / 120, q = L.probeSize({ ...P, alpha: a * 1e-3 }); as.push(a); tot.push(q.d * 1e9); dd.push(q.dd * 1e9); dsph.push(q.ds * 1e9); dcc.push(q.dc * 1e9); dgg.push(q.dg * 1e9); }
    const best = as[tot.indexOf(Math.min(...tot))], cap = Math.min(...tot) * 6, c = (a) => a.map((v) => (v > cap ? NaN : v));
    const [, A, Z, rho] = SEMMAT[st.mat], R = L.kanaya(st.kV, A, Z, rho); // µm
    // interaction volume: a pear below the surface, scaled to fit
    const W = 360, H = 150, cx = 180, top = 34, k = 100 / Math.max(R, 1e-6);
    const pear = `M${cx},${top} C${cx + 0.75 * R * k},${top + 0.1 * R * k} ${cx + 0.65 * R * k},${top + 1.0 * R * k} ${cx},${top + R * k} C${cx - 0.65 * R * k},${top + 1.0 * R * k} ${cx - 0.75 * R * k},${top + 0.1 * R * k} ${cx},${top}Z`;
    let g = `${svgOpen(W, H, 'נפח האינטראקציה מתחת לפני השטח')}<rect x="0" y="${top}" width="${W}" height="${H - top}" fill="var(--surface-2)"/><line x1="0" y1="${top}" x2="${W}" y2="${top}" class="pg-axis"/>`;
    g += `<line x1="${cx}" y1="4" x2="${cx}" y2="${top}" stroke="${COL.i}" stroke-width="3"/><path d="${pear}" fill="${COL.i}" opacity=".25" stroke="${COL.i}"/>`;
    g += `<rect x="${cx - 0.3 * R * k}" y="${top}" width="${0.6 * R * k}" height="${0.3 * R * k}" fill="${COL.v}" opacity=".25"/>` + `<rect x="${cx - 6}" y="${top}" width="12" height="3" fill="${COL.s}"/>`;
    g += text(cx + 0.8 * R * k + 6, top + 0.55 * R * k, `R ≈ ${R >= 1 ? `${num(R, 2)} µm` : `${num(R * 1000, 0)} nm`}`, COL.i, 'start', 'pg-tn') + text(8, top - 8, 'SE: כמה ננומטרים עליונים', COL.s, 'start', 'pg-tn') + text(W - 8, top - 8, 'BSE: אזור רחב יותר', COL.v, 'end', 'pg-tn') + '</svg>';
    const stage = `${plot({ xs: as, series: [{ ys: c(tot), col: COL.v, label: 'קוטר כולל', w: 2.6 }, { ys: c(dd), col: '#a855f7', dash: '4 3', label: 'עקיפה' }, { ys: c(dsph), col: COL.s, dash: '4 3', label: 'כדורית' }, { ys: c(dcc), col: COL.i, dash: '4 3', label: 'כרומטית' }, { ys: c(dgg), col: COL.p, dash: '2 3', label: 'מקור' }], units: { x: 'mrad', l: 'nm' }, marks: [{ x: st.alpha, label: `${num(pr.d * 1e9, 2)} nm`, col: COL.v }], H: 190 })}${g}`;
    const tips = [`הצמצם האופטימלי כאן הוא בערך ${ltr(`${num(best, 1)} mrad`)}. צמצם קטן יותר: העקיפה (${ltr('1.22λ/α')}) שולטת. גדול יותר: האברציה הכדורית גדלה כמו ${ltr('α³')}.`];
    if (st.kV < 2) tips.push(`במתח נמוך האלקטרונים לא חודרים עמוק (${ltr(`R ≈ ${num(R * 1000, 0)} nm`)}): רואים את פני השטח עצמם, ומבודדים כמעט לא נטענים. בגלל זה CD-SEM במפעל עובד סביב ${ltr('0.5–1 kV')}. המחיר: האברציה הכרומטית (${ltr('ΔE/E')}) גדלה והקרן רחבה יותר.`);
    if (st.kV >= 10) tips.push(`ב-${ltr(`${num(st.kV, 0)} kV`)} האלקטרונים חודרים עד ${ltr(R >= 1 ? `${num(R, 2)} µm` : `${num(R * 1000, 0)} nm`)}: טוב לניתוח הרכב (EDX) ולאלקטרונים מוחזרים, אבל פרטים עדינים על הפנים מיטשטשים, ובמבודדים יש טעינה.`);
    if (st.gun === 'w') tips.push('לתותח טונגסטן בהירות נמוכה פי אלף ופיזור אנרגיה גדול: כדי לקבל זרם צריך נקודה גדולה. מכונות מתקדמות משתמשות בפליטת שדה (Schottky FEG).');
    if (st.I > 1000) tips.push('זרם גבוה: יותר אות ופחות רעש, אבל גודל המקור (תמונת הפולט) גדל ומרחיב את הקרן. זו הפשרה בין מהירות סריקה לרזולוציה.');
    const res = `${kv([['קוטר הקרן', ltr(`${num(pr.d * 1e9, 2)} nm`)], ['אורך גל האלקטרון', ltr(`${num(L.lambdaE(V) * 1e12, 2)} pm`)], ['צמצם אופטימלי', ltr(`${num(best, 1)} mrad`)], ['טווח חדירה (Kanaya–Okayama)', ltr(R >= 1 ? `${num(R, 2)} µm` : `${num(R * 1000, 0)} nm`)]])}${tips.map(tip).join('')}
      <p class="small muted">${ltr('d² = d_g² + (1.22λ/α)² + (½·Cs·α³)² + (Cc·α·ΔE/E)²')}, ${ltr('R = 0.0276·A·E^1.67/(Z^0.89·ρ)')} [µm, keV]. מקדמי העדשה והבהירות הם ערכים טיפוסיים להמחשה.</p>`;
    return { stage, res };
  },
});

// =====================================================================================
// ⊕ combined stress: von Mises and Tresca
const MATSY = [[250, 'פלדה S235 (250)'], [350, 'פלדה S355 (350)'], [270, 'אלומיניום 6061-T6 (270)'], [880, 'טיטניום Ti-6Al-4V (880)']];
const vm = lab({
  key: 'mh-pg-vm-v1', title: '⊕ מאמץ משולב: von Mises ו-Tresca',
  intro: 'ציר שמתכופף ומתפתל בבת אחת, או מכל לחץ עם מאמץ היקפי וצירי: איך יודעים אם החומר ייכנע? מחשבים מאמצים ראשיים ומשווים לקריטריון כניעה. von Mises (אנרגיית עיוות) מתאים למתכות רקיעות, ו-Tresca (גזירה מרבית) שמרני יותר.',
  defaults: () => ({ sx: 120, sy: 0, txy: 60, Sy: 250 }),
  presets: { shaft: { sx: 120, sy: 0, txy: 60 }, vessel: { sx: 100, sy: 50, txy: 0 }, shear: { sx: 0, sy: 0, txy: 120 }, eq: { sx: 150, sy: -150, txy: 0 } },
  controls: (st) => `${chips([['shaft', 'ציר: כפיפה + פיתול'], ['vessel', 'מכל לחץ (2:1)'], ['shear', 'גזירה טהורה'], ['eq', 'מתיחה + לחיצה']], '', 'preset')}
    ${slider('sx', 'σx', ltr(`${num(st.sx, 0)} MPa`), [-300, 300], 5, st.sx)}${slider('sy', 'σy', ltr(`${num(st.sy, 0)} MPa`), [-300, 300], 5, st.sy)}${slider('txy', 'τxy', ltr(`${num(st.txy, 0)} MPa`), [-200, 200], 5, st.txy)}
    <h3 class="pg-h">חומר (חוזק כניעה Sy, MPa)</h3>${chips(MATSY, st.Sy, 'Sy')}`,
  view: (st) => {
    const { s1, s2, tmax } = L.principal(st.sx, st.sy, st.txy), sv = L.vonMises(st.sx, st.sy, st.txy), tr = L.tresca(st.sx, st.sy, st.txy);
    const W = 360, H = 300, c = 180, cy = 150, k = 125 / (st.Sy * 1.25);
    const X = (a) => c + a * k, Y = (b) => cy - b * k;
    let g = `${svgOpen(W, H, 'גבולות הכניעה במישור המאמצים הראשיים')}<line x1="10" y1="${cy}" x2="${W - 10}" y2="${cy}" class="pg-axis"/><line x1="${c}" y1="8" x2="${c}" y2="${H - 8}" class="pg-axis"/>`;
    // von Mises ellipse: σ1² − σ1σ2 + σ2² = Sy², axes along ±45°
    let e = '';
    // in rotated axes u = (σ1+σ2)/√2, v = (σ1−σ2)/√2 the ellipse is u²/2 + 3v²/2 = Sy²
    for (let i = 0; i <= 120; i++) { const t = (2 * Math.PI * i) / 120, u = Math.SQRT2 * st.Sy * Math.cos(t), v = Math.sqrt(2 / 3) * st.Sy * Math.sin(t); e += `${i ? 'L' : 'M'}${X((u + v) / Math.SQRT2).toFixed(1)},${Y((u - v) / Math.SQRT2).toFixed(1)}`; }
    g += `<path d="${e}Z" fill="${COL.p}" opacity=".12" stroke="${COL.p}" stroke-width="2"/>`;
    const S = st.Sy, hexP = [[S, 0], [S, S], [0, S], [-S, 0], [-S, -S], [0, -S]];
    g += `<polygon points="${hexP.map(([a, b]) => `${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join(' ')}" fill="none" stroke="${COL.s}" stroke-width="1.8" stroke-dasharray="5 4"/>`;
    const ok = sv <= st.Sy, px = X(s1), py = Y(s2);
    g += `<line x1="${c}" y1="${cy}" x2="${px}" y2="${py}" stroke="var(--muted)" stroke-dasharray="3 3"/><circle cx="${px}" cy="${py}" r="7" fill="${ok ? COL.p : COL.s}" stroke="var(--surface)" stroke-width="2"/>`;
    g += text(W - 12, cy - 6, 'σ₁', '', 'end', 'pg-tn') + text(c + 6, 16, 'σ₂', '', 'start', 'pg-tn') + text(X(S * 0.72), Y(S * 1.02), 'von Mises', COL.p, 'middle', 'pg-tn') + text(X(-S * 0.62), Y(S * 0.62), 'Tresca', COL.s, 'middle', 'pg-tn') + '</svg>';
    const n = st.Sy / sv, nt = st.Sy / tr, tips = [];
    tips.push(`הנקודה היא מצב המאמץ (${ltr('σ₁, σ₂')}). בתוך האליפסה החומר אלסטי, על הקו הוא מתחיל להיכנע. המשושה של Tresca כולו בתוך האליפסה, ולכן הוא תמיד שמרני יותר (עד ${ltr('15%')}).`);
    if (Math.abs(st.sx) < 1 && Math.abs(st.sy) < 1) tips.push(`בגזירה טהורה ${ltr('σ₁ = −σ₂ = τ')}. לפי von Mises החומר נכנע ב-${ltr('τ = Sy/√3 ≈ 0.577·Sy')}, ולפי Tresca כבר ב-${ltr('0.5·Sy')}.`);
    if (s1 > 0 && s2 < 0 && Math.abs(st.txy) < 1) tips.push('מתיחה בכיוון אחד ולחיצה בשני הם המצב המסוכן ביותר: הם "מושכים" את הגזירה המרבית בשני הכיוונים.');
    tips.push('מקדם בטחון בתכן מכני: בדרך כלל 1.5–3 לעומס סטטי, יותר כשהעומסים או החומר לא ודאיים. לעומס מחזורי בודקים עייפות בנפרד.');
    const res = `${status(ok ? (n < 1.5 ? 'warn' : 'good') : 'bad', ok ? `לא נכנע. מקדם בטחון (von Mises) ${num(n, 2)}${n < 1.5 ? ': נמוך לתכן.' : '.'}` : `נכנע: מאמץ von Mises גבוה פי ${num(1 / n, 2)} מחוזק הכניעה.`)}
      ${kv([['σ₁', ltr(`${num(s1, 1)} MPa`)], ['σ₂', ltr(`${num(s2, 1)} MPa`)], ['τ מרבי', ltr(`${num(tmax, 1)} MPa`)], ['von Mises', ltr(`${num(sv, 1)} MPa`)], ['מקדם בטחון (VM)', ltr(num(n, 2))], ['מקדם בטחון (Tresca)', ltr(num(nt, 2))]])}${g}${tips.map(tip).join('')}
      <p class="small"><b>נוסחאות:</b> ${ltr('σ₁,₂ = (σx+σy)/2 ± √(((σx−σy)/2)² + τ²)')}, ${ltr('σ_VM = √(σx² − σxσy + σy² + 3τ²)')}.</p>`;
    return { stage: g, res: res.replace(g, '') };
  },
});

// =====================================================================================
// ⚙ servo sizing: gearbox ratio and inertia matching
const imatch = lab({
  key: 'mh-pg-imatch-v1', title: '⚙ מנוע, גיר והתאמת אינרציה',
  intro: 'כשמנוע סרוו מאיץ עומס דרך גיר, הוא מאיץ גם את עצמו. יחס תמסורת גבוה מקטין את האינרציה של העומס כפי שהמנוע "מרגיש" אותה (חלקי n²), אבל מחייב את המנוע להסתובב מהר יותר. יש יחס אופטימלי שבו המומנט הנדרש הכי קטן.',
  defaults: () => ({ Jm: 1.2, JL: 60, aL: 200, wL: 300, nmaxM: 6000, Tpk: 4, n: 5 }),
  controls: (st) => `${lslider('Jm', 'אינרציית הרוטור', ltr(`${num(st.Jm, 2)} kg·cm²`), [0.1, 50], st.Jm)}${lslider('JL', 'אינרציית העומס (בציר העומס)', ltr(`${num(st.JL, 1)} kg·cm²`), [1, 5000], st.JL)}
    ${lslider('aL', 'תאוצה זוויתית של העומס', ltr(`${num(st.aL, 0)} rad/s²`), [10, 3000], st.aL)}${slider('wL', 'מהירות מרבית של העומס', ltr(`${num(st.wL, 0)} rpm`), [10, 3000], 10, st.wL)}
    ${slider('nmaxM', 'מהירות מרבית של המנוע', ltr(`${num(st.nmaxM, 0)} rpm`), [1000, 10000], 100, st.nmaxM)}${slider('Tpk', 'מומנט שיא של המנוע', ltr(`${num(st.Tpk, 1)} N·m`), [0.2, 40], 0.1, st.Tpk)}
    ${lslider('n', 'יחס התמסורת n', ltr(`${num(st.n, 2)} : 1`), [1, 100], st.n)}`,
  view: (st) => {
    const Jm = st.Jm * 1e-4, JL = st.JL * 1e-4, T = (n) => L.motorTorque(Jm, JL, n, st.aL), no = L.nOpt(Jm, JL), nMaxSpd = st.nmaxM / st.wL;
    const ns = [], Ts = [];
    for (let i = 0; i <= 160; i++) { const n = 10 ** ((2 * i) / 160); ns.push(lg(n)); Ts.push(T(n)); }
    const cap = Math.max(st.Tpk * 2.5, T(no) * 3);
    const stage = plot({ xs: ns, series: [{ ys: Ts.map((v) => (v > cap ? NaN : v)), col: COL.v, label: 'מומנט נדרש' }, { ys: ns.map(() => st.Tpk), col: COL.s, dash: '5 4', label: 'מומנט שיא' }], units: { x: 'log₁₀ n', l: 'N·m' }, marks: [{ x: lg(st.n), label: `n = ${num(st.n, 1)}`, col: COL.i }, { x: lg(no), label: 'אופטימום', col: COL.p }, ...(nMaxSpd < 100 ? [{ x: lg(nMaxSpd), label: 'גבול מהירות', col: COL.s }] : [])], H: 200 });
    const Tn = T(st.n), ratio = JL / (st.n * st.n) / Jm, spd = st.n * st.wL, okT = Tn <= st.Tpk, okS = spd <= st.nmaxM;
    const tips = [`היחס האופטימלי ${ltr(`n = √(J_L/J_m) = ${num(no, 2)}`)}: שם האינרציה המוחזרת ${ltr('J_L/n²')} שווה לאינרציית הרוטור, וחצי מהמומנט הולך להאצת המנוע עצמו.`];
    tips.push(`יחס אינרציות (עומס מוחזר : רוטור) = ${ltr(`${num(ratio, 1)} : 1`)}. ${ratio > 10 ? 'מעל 10:1 קשה לכייל חוג מהירות יציב והדוק: כל גמישות בגיר או בצימוד הופכת לתהודה.' : ratio < 0.3 ? 'האינרציה של העומס קטנה מאוד ביחס למנוע: המנוע "מבזבז" מומנט על עצמו. אפשר לשקול מנוע קטן יותר.' : 'בטווח הנוח לבקרה (בערך 1:1 עד 10:1).'}`);
    if (!okS) tips.push(`ביחס הזה המנוע צריך ${ltr(`${num(spd, 0)} rpm`)}, מעל המהירות המרבית שלו. הקטן את n או בחר מנוע מהיר יותר.`);
    const res = `${status(okT && okS ? 'good' : 'bad', okT && okS ? 'המנוע מספיק: גם מומנט וגם מהירות בתחום.' : !okT ? `חסר מומנט: נדרש ${num(Tn, 2)} N·m, למנוע יש ${num(st.Tpk, 1)}.` : 'המנוע לא מגיע למהירות הנדרשת.')}
      ${kv([['מומנט נדרש', ltr(`${num(Tn, 2)} N·m`)], ['n אופטימלי', ltr(num(no, 2))], ['מומנט באופטימום', ltr(`${num(T(no), 2)} N·m`)], ['מהירות מנוע', ltr(`${num(spd, 0)} rpm`)], ['יחס אינרציות', ltr(`${num(ratio, 1)} : 1`)], ['n מרבי (מהירות)', ltr(num(nMaxSpd, 1))]])}${tips.map(tip).join('')}
      <p class="small"><b>החשבון:</b> ${ltr('T_m = (J_m·n + J_L/n)·α_L')}, בלי חיכוך ויעילות גיר. בתכן אמיתי מוסיפים חיכוך, כוח חיצוני ויעילות (${ltr('~0.9–0.97')} לשלב), ובודקים גם את מומנט ה-RMS לאורך המחזור.</p>`;
    return { stage, res };
  },
});

// =====================================================================================
// 📏 measurement system: %GRR and misclassification
const grr = lab({
  key: 'mh-pg-grr-v1', title: '📏 מערכת מדידה ו-Gage R&R',
  intro: 'גם מכשיר המדידה מפזר. כשפיזור המדידה גדול ביחס לטולרנס, חלקים טובים נפסלים וחלקים פגומים עוברים. %GRR משווה את פיזור המדידה לטולרנס: עד 10% טוב, 10–30% על הגבול, מעל 30% המדידה לא שמישה.',
  defaults: () => ({ T: 0.2, sp: 0.03, sm: 0.006, off: 0 }),
  controls: (st) => `${slider('T', 'טולרנס כולל (USL − LSL)', ltr(`${num(st.T, 3)} mm`), [0.02, 0.5], 0.005, st.T)}${slider('sp', 'פיזור התהליך σp', ltr(`${num(st.sp * 1000, 1)} µm`), [0.002, 0.1], 0.001, st.sp)}
    ${slider('sm', 'פיזור המדידה σm', ltr(`${num(st.sm * 1000, 1)} µm`), [0, 0.04], 0.0005, st.sm)}${slider('off', 'הסטת ממוצע התהליך', ltr(`${num(st.off * 1000, 0)} µm`), [-0.1, 0.1], 0.002, st.off)}`,
  view: (st) => {
    const LSL = -st.T / 2, USL = st.T / 2, m = L.misclass({ mu: st.off, sp: st.sp, sm: st.sm, LSL, USL }), pgrr = (6 * st.sm) / st.T * 100, so = Math.hypot(st.sp, st.sm);
    const ndc = st.sm > 0 ? (1.41 * st.sp) / st.sm : Infinity, cpk = Math.min(USL - st.off, st.off - LSL) / (3 * so);
    const xs = [], ys1 = [], ys2 = [], span = Math.max(st.T * 0.9, 4 * so + Math.abs(st.off));
    const pdf = (x, mu, s) => Math.exp(-0.5 * ((x - mu) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));
    for (let i = 0; i <= 200; i++) { const x = -span + (2 * span * i) / 200; xs.push(x * 1000); ys1.push(pdf(x, st.off, st.sp)); ys2.push(pdf(x, st.off, so)); }
    const stage = plot({ xs, series: [{ ys: ys1, col: COL.p, label: 'הערך האמיתי' }, { ys: ys2, col: COL.i, dash: '5 3', label: 'מה שנמדד' }], units: { x: 'µm' }, marks: [{ x: LSL * 1000, label: 'LSL', col: COL.s }, { x: USL * 1000, label: 'USL', col: COL.s }], H: 190 });
    const cls = pgrr <= 10 ? 'good' : pgrr <= 30 ? 'warn' : 'bad', tips = [];
    tips.push(`הפיזור שרואים הוא צירוף של שניהם: ${ltr(`σ_obs = √(σp² + σm²) = ${num(so * 1000, 1)} µm`)}. מכשיר רועש גורם לתהליך טוב להיראות גרוע יותר (Cpk נמוך מהאמיתי).`);
    tips.push(`כלל אצבע ישן ("כלל 10"): הרזולוציה וחוסר הוודאות של מכשיר המדידה צריכים להיות לפחות פי 10 קטנים מהטולרנס. ${ltr(`ndc = 1.41·σp/σm = ${Number.isFinite(ndc) ? num(ndc, 1) : '∞'}`)} הוא מספר הקטגוריות שהמכשיר מבדיל בתהליך; צריך לפחות 5.`);
    if (m.falseAccept * 1e6 > 50) tips.push('חלקים פגומים עוברים בדיקה. פתרון נפוץ: guard band, כלומר לקבל רק בתוך גבולות פנימיים, במחיר פסילה של יותר חלקים טובים.');
    const res = `${status(cls, cls === 'good' ? `%GRR = ${num(pgrr, 1)}%: מערכת המדידה מתאימה.` : cls === 'warn' ? `%GRR = ${num(pgrr, 1)}%: על הגבול, תלוי בחשיבות המידה.` : `%GRR = ${num(pgrr, 1)}%: המדידה לא מתאימה לטולרנס הזה.`)}
      ${kv([['%GRR (מטולרנס)', ltr(`${num(pgrr, 1)}%`)], ['ndc', ltr(Number.isFinite(ndc) ? num(ndc, 1) : '∞')], ['Cpk שנראה', ltr(num(cpk, 2))], ['טובים שנפסלים', ltr(`${num(m.falseReject * 1e6, 0)} ppm`)], ['פגומים שעוברים', ltr(`${num(m.falseAccept * 1e6, 0)} ppm`)]])}${tips.map(tip).join('')}
      <p class="small muted">${ltr('%GRR = 6σm/(USL − LSL)')} לפי AIAG MSA. במחקר אמיתי מפרידים את σm לחזרתיות (מכשיר) ושחזוריות (מודד), עם 10 חלקים × 3 מודדים × 2–3 חזרות.</p>`;
    return { stage, res };
  },
});

// =====================================================================================
// ⏳ lumped-capacitance cooling of a small part
const LMAT = { al: ['אלומיניום', 205, 2700, 900], st: ['פלדה', 45, 7850, 460], cu: ['נחושת', 400, 8960, 385], gl: ['זכוכית', 1.0, 2500, 840] };
const HS = [[10, 'אוויר שקט (10)'], [50, 'מאוורר (50)'], [500, 'מים (500)'], [3000, 'חיסום בשמן (3000)']];
const lumped = lab({
  key: 'mh-pg-lumped-v1', title: '⏳ קירור חלק: קיבול מרוכז',
  intro: 'כדור חם מתקרר בסביבה. אם החום זורם בתוכו הרבה יותר מהר משהוא יוצא מהשטח (מספר Biot קטן), כל הגוף באותה טמפרטורה והקירור אקספוננציאלי עם קבוע זמן אחד. זה הבסיס להערכת זמני חימום, קירור והקשיה.',
  defaults: () => ({ mat: 'st', D: 20, h: 50, T0: 200, Tinf: 25 }),
  controls: (st) => `${chips(Object.entries(LMAT).map(([k, v]) => [k, v[0]]), st.mat, 'mat')}<h3 class="pg-h">מקדם הסעה h [W/m²K]</h3>${chips(HS, st.h, 'h')}
    ${lslider('D', 'קוטר הכדור', ltr(`${num(st.D, 1)} mm`), [1, 200], st.D)}${slider('T0', 'טמפרטורה התחלתית', ltr(`${num(st.T0, 0)} °C`), [50, 900], 10, st.T0)}${slider('Tinf', 'טמפרטורת הסביבה', ltr(`${num(st.Tinf, 0)} °C`), [0, 60], 1, st.Tinf)}`,
  view: (st) => {
    const [, k, rho, c] = LMAT[st.mat], r = L.lumped({ D: st.D / 1000, k, rho, c, h: st.h }), T5 = 5 * r.tau;
    const ts = [], Ts = [];
    for (let i = 0; i <= 200; i++) { const t = (T5 * i) / 200; ts.push(t / (r.tau > 600 ? 60 : 1)); Ts.push(L.lumpedT(t, r.tau, st.T0, st.Tinf)); }
    const unit = r.tau > 600 ? 'min' : 's', u = (t) => (r.tau > 600 ? `${num(t / 60, 1)} min` : `${num(t, 1)} s`);
    const tHalf = r.tau * Math.log(2), t50 = (st.T0 - st.Tinf) > 25 ? r.tau * Math.log((st.T0 - st.Tinf) / 25) : 0;
    const stage = plot({ xs: ts, series: [{ ys: Ts, col: COL.s, label: 'T(t)' }, { ys: ts.map(() => st.Tinf), col: 'var(--muted)', dash: '3 3' }], units: { x: unit, l: '°C' }, zero: false, marks: [{ x: r.tau / (r.tau > 600 ? 60 : 1), label: 'τ (63%)', col: COL.v }], H: 200 });
    const okBi = r.Bi < 0.1, tips = [];
    tips.push(okBi ? `${ltr(`Bi = h·Lc/k = ${num(r.Bi, 4)}`)} קטן מ-0.1: הפרש הטמפרטורות בתוך הכדור זניח, והמודל מדויק.` : `${ltr(`Bi = ${num(r.Bi, 2)}`)} גדול מ-0.1: פני השטח מתקררים הרבה יותר מהר מהמרכז. המודל כאן אופטימי למרכז; צריך פתרון הולכה (טבלאות Heisler או FEA). זה בדיוק מה שקורה בהקשיה של חלקים עבים: הליבה לא מתקררת מספיק מהר.`);
    tips.push(`קבוע הזמן ${ltr('τ = ρ·c·Lc/h')} גדל עם הגודל (${ltr('Lc = D/6')} לכדור): כדור כפול בקוטר מתקרר לאט פי 2. מים מקררים בערך פי 10 ממאוורר.`);
    const res = `${status(okBi ? 'good' : 'warn', okBi ? 'קיבול מרוכז תקף (Bi < 0.1).' : 'Bi גדול: המודל לא מדויק, יש גרדיאנט טמפרטורה בתוך החלק.')}
      ${kv([['קבוע זמן τ', ltr(u(r.tau))], ['מחצית הפרש הטמפרטורות', ltr(u(tHalf))], ['עד 25° מעל הסביבה', ltr(t50 ? u(t50) : '—')], ['מספר Biot', ltr(num(r.Bi, r.Bi < 0.01 ? 4 : 3))]])}${tips.map(tip).join('')}
      <p class="small"><b>נוסחה:</b> ${ltr('T(t) = T∞ + (T₀ − T∞)·e^(−t/τ)')}. בלי קרינה: בטמפרטורות גבוהות (מעל כ-400°C) הקרינה מוסיפה הרבה, והקירור בפועל מהיר יותר בתחילתו.</p>`;
    return { stage, res };
  },
});

// =====================================================================================
// ⚖️ material selection with Ashby indices
const AMATS = [
  ['פלדה', 210, 350, 7850, 1], ['אלומיניום', 70, 250, 2700, 3], ['טיטניום', 110, 880, 4500, 25], ['מגנזיום', 45, 200, 1800, 4],
  ['CFRP', 70, 600, 1600, 40], ['GFRP', 25, 200, 1900, 10], ['עץ (לאורך הסיבים)', 12, 50, 600, 1], ['ABS', 2.3, 40, 1050, 3], ['בטון (לחיצה)', 30, 30, 2400, 0.1],
].map(([name, E, sy, rho, cost]) => ({ name, E, sy, rho, cost }));
const ashby = lab({
  key: 'mh-pg-ashby-v1', title: '⚖️ בחירת חומר (אינדקסים של Ashby)',
  intro: 'איזה חומר הכי טוב? תלוי במה שהחלק צריך לעשות. לקורה קשיחה וקלה לא חשוב E לבד, אלא השילוב E^½/ρ. בחר את תפקיד החלק וראה איך הדירוג מתהפך: מוט מתיחה, קורה, לוח, חוזק או עלות.',
  defaults: () => ({ idx: 'beam' }),
  controls: (st) => `${chips(Object.entries(L.INDICES).map(([k, v]) => [k, v[0]]), st.idx, 'idx')}`,
  view: (st) => {
    const [title, f, formula] = L.INDICES[st.idx], base = f(AMATS[0]), rows = AMATS.map((m) => ({ ...m, v: f(m) / base })).sort((a, b) => b.v - a.v), mx = rows[0].v;
    const W = 360, rowH = 26, H = rows.length * rowH + 14;
    let g = svgOpen(W, H, `דירוג חומרים: ${title}`);
    rows.forEach((m, i) => {
      const y = 8 + i * rowH, w = (m.v / mx) * 190, top = i === 0;
      g += text(W - 4, y + 15, m.name, top ? COL.v : 'var(--text)', 'end', top ? 'pg-b' : 'pg-tn') + `<rect x="${W - 110 - w}" y="${y + 2}" width="${w.toFixed(1)}" height="17" rx="5" fill="${top ? COL.v : COL.p}" opacity="${top ? 0.95 : 0.55}"/>` + text(W - 114 - w, y + 15, `×${num(m.v, m.v < 10 ? 2 : 0)}`, 'var(--muted)', 'end', 'pg-tn');
    });
    g += '</svg>';
    const best = rows[0], tips = [];
    const why = { tie: 'במוט מתיחה המשקל פרופורציוני ל-ρ/E: כל החומרים המתכתיים הנפוצים (פלדה, אלומיניום, טיטניום) כמעט שווים! לכן חומרים מרוכבים מנצחים.', beam: 'בקורה אפשר להגדיל את החתך: הקשיחות גדלה עם הגובה בחזקה, ולכן חומר קל מנצח גם אם E שלו נמוך. עץ ומרוכבים מצוינים כאן.', panel: 'בלוח רק העובי חופשי, והקשיחות גדלה כמו עובי בשלישית: חומרים קלים מאוד (עץ, מגנזיום, אפילו פלסטיק) עוקפים את הפלדה. לכן גוף מטוס מאלומיניום ולוחות מעץ לבוד.', sbeam: 'לקורה שלא תיכנע (ולא רק תתכופף) חשוב החוזק: טיטניום ומרוכבים מובילים, ופלדה רגילה מאחור.', cheap: 'כשהמחיר חשוב, פלדה ובטון (לחיצה) מובילים בבירור. לכן גשרים ובניינים לא בנויים מקרבון.' }[st.idx];
    tips.push(why);
    tips.push(`אינדקס ${ltr(formula)}: בקורה קשיחה בעומס נתון, המשקל פרופורציוני ל-${ltr('ρ/E^½')}. המספרים מנורמלים לפלדה = 1: ×2 פירושו חצי משקל לאותה קשיחות.`);
    const res = `${status('good', `המוביל: ${best.name} (×${num(best.v, 2)} לעומת פלדה).`)}${g}${tips.map(tip).join('')}
      <p class="small muted">ערכים טיפוסיים (E ב-GPa, σy ב-MPa, ρ ב-kg/m³, מחיר יחסי לק"ג). בחירה אמיתית כוללת גם עייפות, קורוזיה, טמפרטורה, ייצור ועמידות לשבר. מקור: Ashby, Materials Selection in Mechanical Design.</p>`;
    return { stage: g, res: res.replace(g, '') };
  },
});

// =====================================================================================
// 🔋 battery runtime, Peukert and internal resistance
const CHEMS = { li: ['ליתיום-יון', 1.05, 3.6, 0.03], pb: ['עופרת-חומצה', 1.25, 12, 0.015], nimh: ['NiMH', 1.12, 1.2, 0.02] };
const battery = lab({
  key: 'mh-pg-battery-v1', title: '🔋 סוללה: זמן פריקה והתנגדות פנימית',
  intro: 'הקיבולת שכתובה על סוללה (Ah) נמדדת בזרם נמוך. בזרם גבוה מקבלים פחות (חוק Peukert), והמתח בהדקים יורד בגלל ההתנגדות הפנימית, שגם מחממת את הסוללה. חשוב לכל מוצר נייד, רובוט ורחפן.',
  defaults: () => ({ chem: 'li', C: 5, H: 5, I: 5, cells: 4 }),
  controls: (st) => `${chips(Object.entries(CHEMS).map(([k, v]) => [k, v[0]]), st.chem, 'chem')}
    ${lslider('C', 'קיבולת נקובה', ltr(`${num(st.C, 1)} Ah`), [0.5, 200], st.C)}${chips([[1, 'נמדדה ב-1 h'], [5, '5 h'], [20, '20 h']], st.H, 'H')}
    ${lslider('I', 'זרם העומס', ltr(`${num(st.I, 2)} A`), [0.05, 200], st.I)}${slider('cells', 'תאים בטור', ltr(String(st.cells)), [1, 12], 1, st.cells)}`,
  view: (st) => {
    const [, k, V0, R] = CHEMS[st.chem], Vn = V0 * st.cells, Rt = R * st.cells, t = L.peukert(st.C, st.H, st.I, k), ideal = st.C / st.I, Vt = Vn - st.I * Rt;
    const Is = [], ts = [], tid = [];
    for (let i = 0; i <= 120; i++) { const I = st.C * 10 ** (-2 + (3.3 * i) / 120); Is.push(lg(I)); ts.push(L.peukert(st.C, st.H, I, k)); tid.push(st.C / I); }
    const stage = plot({ xs: Is, series: [{ ys: ts.map((v) => lg(v)), col: COL.v, label: 'זמן אמיתי' }, { ys: tid.map((v) => lg(v)), col: 'var(--muted)', dash: '4 3', label: 'C/I אידאלי' }], units: { x: 'log₁₀ I [A]', l: 'log₁₀ h' }, zero: false, marks: [{ x: lg(st.I), label: `${num(st.I, 1)} A`, col: COL.s }], H: 190 });
    const crate = st.I / st.C, loss = st.I * st.I * Rt, Pout = Vt * st.I, eff = Pout / (Pout + loss), tips = [];
    tips.push(`זרם של ${ltr(`${num(crate, 2)}C`)} (C = הזרם שמרוקן את הסוללה בשעה). ${crate > 2 ? 'זרם גבוה: הסוללה מתחממת, הקיבולת יורדת ואורך החיים מתקצר. מתאים רק לתאי הספק (כמו ברחפנים).' : crate < 0.2 ? 'זרם נמוך: מקבלים כמעט את כל הקיבולת.' : 'בתחום עבודה רגיל.'}`);
    tips.push(`ההתנגדות הפנימית מורידה את המתח ב-${ltr(`I·R = ${num(st.I * Rt, 2)} V`)} ומבזבזת ${ltr(`I²R = ${num(loss, 1)} W`)} כחום. בקור ההתנגדות גדלה, ולכן מצבר רכב "חלש" בבוקר חורפי.`);
    if (st.chem === 'pb') tips.push('בעופרת-חומצה Peukert חזק (k ≈ 1.2–1.3): סוללה של 100 Ah שנמדדה ב-20 שעות תיתן בזרם גבוה הרבה פחות. ופריקה עמוקה מקצרת מאוד את חייה.');
    const res = `${status(Vt > 0.8 * Vn ? 'good' : 'warn', Vt > 0.8 * Vn ? `זמן פריקה ≈ ${t >= 1 ? `${num(t, 2)} h` : `${num(t * 60, 0)} min`}.` : `המתח בהדקים יורד ל-${num(Vt, 2)} V: הזרם גבוה מדי לסוללה הזאת.`)}
      ${kv([['זמן פריקה (Peukert)', ltr(t >= 1 ? `${num(t, 2)} h` : `${num(t * 60, 0)} min`)], ['זמן אידאלי C/I', ltr(ideal >= 1 ? `${num(ideal, 2)} h` : `${num(ideal * 60, 0)} min`)], ['מתח נקוב', ltr(`${num(Vn, 1)} V`)], ['מתח בעומס', ltr(`${num(Vt, 2)} V`)], ['אנרגיה נקובה', ltr(`${num(Vn * st.C, 0)} Wh`)], ['נצילות פריקה', ltr(`${num(eff * 100, 1)}%`)]])}${tips.map(tip).join('')}
      <p class="small"><b>Peukert:</b> ${ltr('t = H·(C/(I·H))^k')}. ערכי k ו-R טיפוסיים לכל תא; בפועל תלויים ביצרן, בטמפרטורה ובגיל הסוללה.</p>`;
    return { stage, res };
  },
});

export const LABS = { poles, digital, motion, r2r, lens, gbeam, lproc, lsafe, diode, mosfet, litho, yield: yieldLab, interf, sem, vm, imatch, grr, lumped, ashby, battery };
export const LAB_KEYS = Object.fromEntries(Object.entries(LABS).map(([m, l]) => [m, l.key]));
