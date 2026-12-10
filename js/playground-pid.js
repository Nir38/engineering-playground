// playground-pid.js: the playground's PID mode. Pick a plant (a wafer-stage-like mass on a linear motor,
// a heated plate, a mass-spring-damper), set Kp, Ki, Kd and the practical options (D on the measurement,
// D filter, actuator limits with anti-windup, sensor noise, a disturbance, a motion profile, feedforward),
// and see the step response, the controller output split into its P, I and D parts, and the numbers an
// engineer reads off: rise time, overshoot, settling time, steady error, disturbance rejection.
// A time cursor shows the loop at one instant. A Ziegler-Nichols helper measures Ku and Tu.
// Math: js/pid.js (tests/control-cases.mjs).
import { simulate, metrics, oscillation, zieglerNichols, margins, PLANTS, SRC_PID } from './pid.js';
import { ltr, num, text, arrow, slider, chips, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-pid-v1';
const PRESETS = {
  stage: [['p', 'P בלבד', { Kp: 4, Ki: 0, Kd: 0 }], ['pd', 'PD', { Kp: 4, Ki: 0, Kd: 0.15 }], ['pid', 'PID', { Kp: 4, Ki: 40, Kd: 0.15 }], ['prof', 'PID + פרופיל + FF', { Kp: 4, Ki: 40, Kd: 0.15, ramp: 0.1, ff: true }], ['hot', 'Ki גבוה מדי', { Kp: 4, Ki: 140, Kd: 0.15 }]],
  thermal: [['p', 'P בלבד', { Kp: 3, Ki: 0, Kd: 0 }], ['pi', 'PI', { Kp: 4, Ki: 0.05, Kd: 0 }], ['pid', 'PID', { Kp: 5, Ki: 0.07, Kd: 60 }], ['zn', 'Ziegler-Nichols', null], ['wind', 'רוויה ו-windup', { Kp: 5, Ki: 0.2, Kd: 60, umax: 30, aw: false }]],
  msd: [['p', 'P בלבד', { Kp: 4, Ki: 0, Kd: 0 }], ['pd', 'PD', { Kp: 4, Ki: 0, Kd: 2.5 }], ['pid', 'PID', { Kp: 4, Ki: 2, Kd: 2.5 }], ['big', 'Kp גבוה', { Kp: 18, Ki: 2, Kd: 0.5 }]],
};
const defaults = () => ({ plant: 'stage', ...PLANTS.stage.gains, dMode: 'meas', filter: true, aw: true, sat: true, noise: false, dist: true, ramp: 0, ff: false, delay: 0, umax: null, cur: 0.3, parts: true });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (k in s && (st[k] === null || typeof s[k] === typeof st[k]) && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!PLANTS[st.plant]) st.plant = 'stage';
  const L = PLANTS[st.plant].lim; for (const g of ['Kp', 'Ki', 'Kd']) st[g] = Math.min(L[g][1], Math.max(0, Number(st[g]) || 0));
  if (!['meas', 'err'].includes(st.dMode)) st.dMode = 'meas';
  if (!DELAYS[st.plant].includes(st.delay)) st.delay = 0;
  st.cur = Math.min(1, Math.max(0, st.cur));
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const P = () => PLANTS[st.plant];
const run = () => simulate({ plant: st.plant, Kp: st.Kp, Ki: st.Ki, Kd: st.Kd, dMode: st.dMode, filter: st.filter, aw: st.aw, sat: st.sat, noise: st.noise, dist: st.dist, ramp: st.plant === 'thermal' ? 0 : st.ramp, ff: st.ff, delay: st.delay, umax: st.umax ?? undefined });
const fmtT = (v) => (v === null || v === undefined ? '—' : st.plant === 'thermal' ? `${num(v, 0)} s` : st.plant === 'stage' ? `${num(v * 1000, 0)} ms` : `${num(v, 2)} s`);
const yUnit = () => P().y;
const DELAYS = { stage: [0, 0.002, 0.005], thermal: [0, 5, 15], msd: [0, 0.1, 0.3] };
const satLabel = () => (st.plant === 'stage' ? `±${st.umax ?? P().umax} N` : st.plant === 'thermal' ? `0 עד ${st.umax ?? P().umax}%` : `±${st.umax ?? P().umax}`);
const showY = (v) => (st.plant === 'thermal' ? P().base + v : v); // the plate is shown in °C, not as a rise

// the loop at one instant: setpoint → Σ → P/I/D → saturation → plant → output, with the live numbers
function loop(s, i) {
  const W = 360, H = 150, y = 70, u = P().u ? ` ${P().u}` : '', yu = yUnit() ? ` ${yUnit()}` : '';
  const r = showY(s.r[i]), ym = showY(s.ym[i]), e = s.r[i] - s.ym[i];
  let g = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="חוג הבקרה ברגע הנבחר">`;
  const box = (x, w, label, sub, col = 'var(--border)') => `<rect x="${x}" y="${y - 20}" width="${w}" height="40" rx="7" fill="var(--surface-2)" stroke="${col}" stroke-width="1.5"/>` + text(x + w / 2, y - 3, label, '', 'middle', 'pg-b') + (sub ? text(x + w / 2, y + 12, sub, 'var(--muted)', 'middle', 'pg-tn') : '');
  g += text(14, y - 26, 'r', COL.q, 'middle', 'pg-b') + text(14, y + 30, `${num(r, 2)}${yu}`, COL.q, 'middle', 'pg-tn') + arrow(4, y, 38, y, COL.q, 1.6);
  g += `<circle cx="46" cy="${y}" r="8" fill="none" stroke="var(--text)" stroke-width="1.4"/>` + text(46, y + 4, 'Σ', '', 'middle', 'pg-tn') + text(52, y + 22, '−', '', 'middle', 'pg-b');
  g += arrow(54, y, 80, y, 'var(--text)', 1.4) + text(67, y - 6, 'e', '', 'middle', 'pg-tn') + text(67, y + 34, `${num(e, 3)}`, '', 'middle', 'pg-tn');
  g += box(82, 74, 'PID', `${num(s.uP[i] + s.uI[i] + s.uD[i] + (s.uF ? s.uF[i] : 0), 1)}${u}`, COL.v);
  g += arrow(156, y, 172, y, 'var(--text)', 1.4);
  g += box(174, 44, s.sat[i] ? 'רוויה!' : 'מגביל', st.sat ? `${num(s.u[i], 1)}${u}` : 'כבוי', s.sat[i] ? COL.s : 'var(--border)');
  g += arrow(218, y, 234, y, 'var(--text)', 1.4);
  g += box(236, 76, { stage: 'במה', thermal: 'לוח + מחמם', msd: 'מסה-קפיץ' }[st.plant], { stage: 'm·ẍ + b·ẋ = F', thermal: '3 × τ = 20 s', msd: 'mẍ + cẋ + kx = F' }[st.plant], 'var(--border)');
  g += arrow(312, y, 350, y, COL.p, 1.8) + text(334, y - 26, 'y', COL.p, 'middle', 'pg-b') + text(334, y + 30, `${num(showY(s.y[i]), 2)}${yu}`, COL.p, 'middle', 'pg-tn');
  // feedback path through the sensor
  g += `<path d="M330,${y} L330,${y + 52} L46,${y + 52} L46,${y + 10}" fill="none" stroke="var(--muted)" stroke-width="1.4"/>` + arrow(46, y + 20, 46, y + 9, 'var(--muted)', 1.4);
  g += `<rect x="150" y="${y + 42}" width="70" height="20" rx="5" fill="var(--surface)" stroke="var(--muted)"/>` + text(185, y + 56, st.noise ? 'חיישן + רעש' : 'חיישן', 'var(--muted)', 'middle', 'pg-tn') + text(258, y + 48, `${num(ym, 2)}${yu}`, 'var(--muted)', 'middle', 'pg-tn');
  if (s.tDist != null && s.t[i] >= s.tDist) g += arrow(274, 16, 274, y - 22, COL.s, 1.6) + text(274, 12, 'הפרעה', COL.s, 'middle', 'pg-tn');
  g += text(W - 4, 12, `t = ${fmtT(s.t[i])}`, 'var(--muted)', 'end', 'pg-tn');
  return g + '</svg>';
}
// P, I, D (and feedforward) at the cursor, as bars around zero
function partsBars(s, i) {
  const parts = [['P', s.uP[i], COL.v], ['I', s.uI[i], COL.i], ['D', s.uD[i], COL.q]];
  if (st.ff) parts.push(['FF', s.uF[i], COL.p]);
  const W = 360, rowH = 22, H = parts.length * rowH + 8, mid = W / 2 + 20, max = Math.max(1e-9, ...parts.map((p) => Math.abs(p[1])), Math.abs(s.u[i]));
  let g = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="תרומת P, I ו-D">`;
  g += `<line x1="${mid}" y1="2" x2="${mid}" y2="${H - 2}" stroke="var(--muted)"/>`;
  parts.forEach(([n, v, col], k) => { const w = (Math.abs(v) / max) * (W / 2 - 70), yy = 6 + k * rowH; g += text(26, yy + 13, n, col, 'middle', 'pg-b') + `<rect x="${(v >= 0 ? mid : mid - w).toFixed(1)}" y="${yy}" width="${w.toFixed(1)}" height="15" rx="3" fill="${col}" opacity=".8"/>` + text(v >= 0 ? mid - 6 : mid + 6, yy + 12, `${num(v, 2)}`, col, v >= 0 ? 'end' : 'start', 'pg-tn'); });
  return g + '</svg>';
}

export function renderPid(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>🎛 בקר PID</h2><p class="small muted">מכונה אמיתית מחזיקה עשרות חוגי בקרה: מיקום הבמה, טמפרטורה, לחץ, מיקוד. כאן בוחרים מערכת, מכוונים ${ltr('Kp, Ki, Kd')} ורואים את התגובה למדרגה ולהפרעה. גרור את סמן הזמן כדי לראות מה כל אות "אומרת" באותו רגע.</p>
      <div class="chips" id="pdPlant"></div><div class="chips" id="pdPre"></div></div>
    <div class="card pg-stage"><div id="pdLoop" style="margin-top:22px"></div><div id="pdY"></div><div id="pdU"></div>
      <label class="pg-range"><span>סמן זמן <b id="pdCurV"></b></span><input type="range" id="pdCur" min="0" max="1" step="0.002" value="${st.cur}" aria-label="סמן זמן"></label><div id="pdBars"></div></div>
    <div class="card" id="pdEd"></div>
    <div class="card" id="pdRes"></div>
    <div class="card" id="pdBode"></div>`;
  const $ = (s) => root.querySelector(s);
  let sim = null, m = null;
  const editor = () => {
    const p = P(), u = (k) => (p[`unit${k}`] ? ` ${p[`unit${k}`]}` : '');
    return `<h3 class="pg-h">הגברים</h3>
      ${slider('Kp', 'Kp: פרופורציונלי (ההווה)', ltr(`${num(st.Kp, 3)}${u('Kp')}`), p.lim.Kp, p.step.Kp, st.Kp)}
      ${slider('Ki', 'Ki: אינטגרלי (העבר)', ltr(`${num(st.Ki, 4)}${u('Ki')}`), p.lim.Ki, p.step.Ki, st.Ki)}
      ${slider('Kd', 'Kd: נגזרתי (העתיד)', ltr(`${num(st.Kd, 4)}${u('Kd')}`), p.lim.Kd, p.step.Kd, st.Kd)}
      <h3 class="pg-h">הנגזרת</h3>${chips([['meas', 'על המדידה'], ['err', 'על השגיאה (kick)']], st.dMode, 'dMode')}${chips([[1, 'עם מסנן'], [0, 'בלי מסנן']], st.filter ? 1 : 0, 'filter')}
      <h3 class="pg-h">המציאות</h3>${chips([[1, `מגבלת מפעיל (${satLabel()})`], [0, 'בלי מגבלה']], st.sat ? 1 : 0, 'sat')}
      ${st.sat ? chips([[1, 'anti-windup פעיל'], [0, 'בלי anti-windup']], st.aw ? 1 : 0, 'aw') : ''}
      ${chips([[1, `${P().distName}`], [0, 'בלי הפרעה']], st.dist ? 1 : 0, 'dist')}${chips([[1, 'רעש בחיישן'], [0, 'חיישן נקי']], st.noise ? 1 : 0, 'noise')}
      ${st.plant !== 'thermal' ? `<h3 class="pg-h">הפקודה</h3>${chips(st.plant === 'stage' ? [[0, 'מדרגה'], [0.1, 'פרופיל S של 100 ms'], [0.2, 'פרופיל S של 200 ms']] : [[0, 'מדרגה'], [2, 'פרופיל S של 2 s']], st.ramp, 'ramp')}` : ''}
      ${chips([[1, 'עם feedforward מהמודל'], [0, 'בלי feedforward']], st.ff ? 1 : 0, 'ff')}
      <h3 class="pg-h">השהיה בחיישן</h3>${chips(DELAYS[st.plant].map((d) => [d, d === 0 ? 'בלי השהיה' : fmtT(d)]), st.delay, 'delay')}`;
  };
  const verdict = () => {
    if (sim.unstable) return '<div class="pg-status bad">המערכת לא יציבה: התגובה גדלה בלי גבול. הורד את Kp או את Ki.</div>';
    const o = oscillation(sim, 0.5);
    if (o.kind === 'growing' || o.kind === 'sustained') return `<div class="pg-status bad">תנודה ${o.kind === 'growing' ? 'שגדלה' : 'קבועה'} (מחזור ${ltr(fmtT(o.period))}): המערכת על גבול היציבות או מעבר לו.</div>`;
    if (m.overshoot > 25) return '<div class="pg-status warn">יציב, אבל עם חריגה גדולה ותנודות.</div>';
    if (m.settling === null) return '<div class="pg-status warn">לא מתייצב בתוך ±2% לפני ההפרעה. צריך יותר Ki, או Kp גבוה יותר.</div>';
    if (Math.abs(m.sseRel) > 0.02) return `<div class="pg-status warn">מתייצב, אבל נשארת שגיאה קבועה של ${ltr(`${num(100 * Math.abs(m.sseRel), 1)}%`)}. רק I מבטל אותה.</div>`;
    return '<div class="pg-status good">יציב, מגיע ליעד ומתייצב.</div>';
  };
  const tips = () => {
    const out = [];
    if (st.Ki === 0 && Math.abs(m.sseRel) > 0.005 && st.plant !== 'stage') out.push(`בלי I נשארת שגיאה קבועה: בבקר P צריך שגיאה כדי לייצר את הכוח או ההספק שמחזיקים את המערכת ביעד.`);
    if (st.Ki === 0 && st.dist && m.distErr != null && Math.abs(m.distErr) > 0.01 * Math.abs(P().r1)) out.push(`ההפרעה הקבועה משאירה שגיאה של ${ltr(`${num(m.distErr, 3)} ${yUnit()}`)}. ${st.plant === 'stage' ? `בדיוק ${ltr('|d|/Kp')}: הבקר צריך שגיאה כדי לייצר כוח נגדי.` : ''} I צובר את השגיאה ומבטל אותה.`);
    if (st.dMode === 'err' && st.Kd > 0) out.push(`נגזרת על השגיאה: ברגע המדרגה השגיאה קופצת, והנגזרת שלה "אינסופית". זה ה-derivative kick: קוץ ב-u (ראה הגרף התחתון). ברוב הבקרים התעשייתיים גוזרים את המדידה בלבד.`);
    if (st.noise && st.Kd > 0 && !st.filter) out.push(`D בלי מסנן מגביר את רעש החיישן: נגזרת של רעש מהיר היא גדולה. הפעל את המסנן או הורד את Kd.`);
    if (st.sat && m.satFrac > 0.02 && !st.aw && st.Ki > 0) out.push(`המפעיל ברוויה ${ltr(`${num(100 * m.satFrac, 0)}%`)} מהזמן ואין anti-windup: האינטגרל ממשיך לגדול בזמן שהמנוע או המחמם כבר על המקסימום, ואחר כך "משלמים" בחריגה. הפעל anti-windup והשווה.`);
    if (st.plant === 'stage' && st.ramp === 0 && m.overshoot > 10) out.push(`במה אמיתית לא מקבלת מדרגה: היא מקבלת פרופיל תנועה (S-curve). נסה "פרופיל S" ו-feedforward: הבקר רק מתקן את מה שהמודל לא צפה, והחריגה כמעט נעלמת.`);
    if (st.plant === 'stage' && st.ff && st.ramp > 0) out.push(`ה-feedforward מחשב מראש את הכוח לפי ${ltr('F = m·a + b·v')} של הפרופיל. ה-PID מטפל רק בשארית: אי-דיוק במודל והפרעות.`);
    if (st.plant === 'thermal' && st.ff) out.push(`ב-feedforward התרמי מוסיפים את ההספק הקבוע שצריך לטמפרטורה הזאת (${ltr('r/K')}). עם מדרגה הוא מוסיף על ה-PID, אז צריך להוריד את Kp או Ki כדי לא לחרוג.`);
    return out;
  };
  const results = () => {
    const yu = yUnit() ? ` ${yUnit()}` : '';
    return `${verdict()}<div class="pg-max">
      <div><span>זמן עלייה (10%–90%)</span><b>${ltr(fmtT(m.rise))}</b></div><div><span>חריגה (overshoot)</span><b>${ltr(`${num(m.overshoot, 1)}%`)}</b></div>
      <div><span>זמן התייצבות (±2%)</span><b>${ltr(m.settling === null ? 'לא מתייצב' : fmtT(m.settling))}</b></div><div><span>שגיאה במצב מתמיד</span><b>${ltr(`${num(m.sse, 3)}${yu}`)}</b></div>
      ${m.distDev != null ? `<div><span>סטייה מרבית בהפרעה</span><b>${ltr(`${num(m.distDev, 3)}${yu}`)}</b></div><div><span>שגיאה בסוף, אחרי ההפרעה</span><b>${ltr(`${num(m.distErr, 3)}${yu}`)}</b></div>` : ''}
      <div><span>מאמץ בקרה מרבי</span><b>${ltr(`${num(m.uMax, 1)} ${P().u}`)}</b></div><div><span>זמן ברוויה</span><b>${ltr(`${num(100 * m.satFrac, 0)}%`)}</b></div></div>
      ${tips().map((x) => `<p class="small">💡 ${x}</p>`).join('')}
      ${zn()}
      <p class="small"><b>איך לקרוא:</b> P מגיב לשגיאה עכשיו (גדול מדי: תנודות). I צובר את השגיאה לאורך הזמן ומבטל שגיאה קבועה (גדול מדי: חריגה ותנודות איטיות). D מגיב לקצב השינוי, "בולם" לפני היעד (גדול מדי: רגיש לרעש). שלושתם נסכמים לפקודה אחת.</p>
      <p class="small muted">המודלים פשוטים ומנורמלים ללימוד, לא מודל של מכונה מסוימת. הבקר מחושב בכל צעד זמן (כמעט רציף), עם נגזרת מסוננת, anti-windup מסוג clamping, והתחלה ממנוחה. נוסחאות ושיטות: ${SRC_PID}.</p>`;
  };
  // Ziegler–Nichols helper: only with P alone
  const zn = () => {
    if (st.Ki !== 0 || st.Kd !== 0) return st.plant === 'thermal' ? `<p class="small">📐 <b>Ziegler–Nichols:</b> אפס את Ki ו-Kd (או בחר "Ziegler-Nichols" למעלה), והעלה את Kp עד תנודה קבועה.</p>` : '';
    const long = simulate({ plant: st.plant, Kp: st.Kp, dMode: 'meas', sat: false, T: P().T * 2.5 }), o = oscillation(long, 0.4);
    if (st.plant === 'stage') return `<p class="small">📐 <b>Ziegler–Nichols כאן לא עובד:</b> הבמה במודל היא מערכת מסדר שני בלי השהיה, ולכן עם P בלבד היא אף פעם לא מגיעה לתנודה קבועה שגדלה: אין ${ltr('Ku')}. השיטה מתאימה לתהליכים עם השהיות, כמו הלוח המחומם.</p>`;
    const msg = { decaying: 'התנודה דועכת: העלה את Kp.', growing: 'התנודה גדלה: עברת את Ku. הורד מעט את Kp.', sustained: 'תנודה קבועה! זה Ku.', none: 'אין תנודה ברורה עדיין: העלה את Kp.' }[o.kind];
    return `<div class="pg-status ${o.kind === 'sustained' ? 'good' : 'warn'}">📐 ניסוי Ziegler–Nichols: ${msg}${o.period ? ` מחזור ${ltr(fmtT(o.period))}.` : ''}</div>
      ${o.kind === 'sustained' ? `<p class="small">${ltr(`Ku = ${num(st.Kp, 2)}, Tu = ${fmtT(o.period)}`)}. לפי הטבלה: ${ltr('Kp = 0.6Ku, Ti = Tu/2, Td = Tu/8')}.</p><div class="chips"><button class="chip" data-act="applyzn" data-ku="${st.Kp}" data-tu="${o.period}">החל רווחי ZN</button></div>` : ''}`;
  };

  // frequency response of the open loop L = C·G·e^(−jωT): Bode plot, crossover, phase and gain margins
  const bode = () => {
    const o = { plant: st.plant, Kp: st.Kp, Ki: st.Ki, Kd: st.Kd, filter: st.filter, delay: st.delay }, m = margins(o, 400);
    if (st.Kp === 0 && st.Ki === 0 && st.Kd === 0) return '<h3>📈 תגובת תדר</h3><p class="small muted">כל ההגברים באפס: אין חוג.</p>';
    const xs = m.ws.map((w) => Math.log10(w)), db = m.pts.map((p) => Math.max(-80, Math.min(80, 20 * Math.log10(p.mag)))), ph = m.pts.map((p) => Math.max(-360, (p.phase * 180) / Math.PI));
    const flat = (v) => xs.map(() => v); // reference lines: 0 dB and −180°
    const marks = []; if (m.wc) marks.push({ x: Math.log10(m.wc), label: 'ωc' }); if (Number.isFinite(m.gm) && m.w180) marks.push({ x: Math.log10(m.w180), label: '−180°', col: COL.s });
    const fmtW = (w) => `${num(w, w < 1 ? 4 : 1)} rad/s (${num(w / (2 * Math.PI), w < 6 ? 4 : 1)} Hz)`;
    const pm = m.pm, gm = m.gmDb, maxDelay = pm !== null && m.wc ? ((pm * Math.PI) / 180) / m.wc : null;
    const cls = pm === null ? 'warn' : pm <= 0 ? 'bad' : pm < 45 ? 'warn' : 'good';
    const verdict = pm === null ? 'ההגבר לא חוצה את 0 dB בטווח: החוג איטי מאוד או שאין לו רוחב סרט.' : pm <= 0 ? 'שולי פאזה שליליים: החוג הסגור לא יציב.' : pm < 30 ? 'שולי פאזה קטנים: יציב, אבל עם חריגה גדולה ותנודות.' : pm < 45 ? 'שולי פאזה גבוליים: יציב, עם חריגה ניכרת. היעד המקובל הוא 45°–60°.' : pm <= 70 ? 'שולי פאזה בריאים (45°–60° זה היעד המקובל).' : 'שולי פאזה גדולים: שמרני, אפשר כנראה להאיץ.';
    return `<h3>📈 תגובת תדר של החוג הפתוח</h3>
      <p class="small muted">${ltr('L(jω) = C(jω)·G(jω)' + (st.delay ? '·e^(−jωT)' : ''))}: כמה החוג מגביר ומשהה אות בכל תדר. היציבות נקבעת בתדר שבו ההגבר יורד ל-1 (0 dB).</p>
      ${plot({ xs, series: [{ ys: flat(0), col: 'var(--muted)', dash: '4 3', w: 1 }, { ys: db, col: COL.v, label: '|L| dB', w: 2 }], units: { x: 'log₁₀ ω', l: 'dB' }, marks, zero: true, H: 140 })}
      ${plot({ xs, series: [{ ys: flat(-180), col: COL.s, dash: '4 3', w: 1, label: '−180°' }, { ys: ph, col: COL.q, label: '∠L°', w: 2 }], units: { x: 'log₁₀ ω', l: '°' }, marks, H: 140 })}
      <p class="small muted">הפאזה מוצגת עד −360°; הגבר בטווח ±80 dB.</p>${''}
      <div class="pg-status ${cls}">${verdict}</div>
      <div class="pg-max">
        <div><span>תדר חציה ωc (רוחב סרט בקירוב)</span><b>${ltr(m.wc ? fmtW(m.wc) : '—')}</b></div>
        <div><span>שולי פאזה (PM)</span><b>${ltr(pm === null ? '—' : `${num(pm, 1)}°`)}</b></div>
        <div><span>שולי הגבר (GM)</span><b>${ltr(Number.isFinite(gm) ? `${num(gm, 1)} dB (×${num(m.gm, 2)})` : '∞')}</b></div>
        <div><span>השהיה נוספת עד חוסר יציבות</span><b>${ltr(maxDelay !== null && maxDelay > 0 ? fmtT(maxDelay) : '—')}</b></div></div>
      <p class="small">💡 השהיה ${ltr('T')} לא משנה את ההגבר, אבל מורידה פאזה של ${ltr('ω·T')}: ככל שהחוג מהיר יותר (ωc גבוה), אותה השהיה "אוכלת" יותר שולי פאזה. לכן חוג מהיר דורש חיישן ובקר מהירים.</p>
      ${Number.isFinite(m.gm) ? `<p class="small">💡 שולי הגבר של ${ltr(`×${num(m.gm, 2)}`)} אומרים שאפשר להכפיל את כל הבקר פי ${ltr(num(m.gm, 2))} עד שהמערכת תתנדנד. בניסוי Ziegler–Nichols עם P בלבד זה בדיוק Ku.</p>` : ''}`;
  };
  const draw = (full = true) => {
    sim = run(); m = metrics(sim);
    const n = sim.t.length, every = Math.max(1, Math.floor(n / 500)), idx = []; for (let i = 0; i < n; i += every) idx.push(i);
    const xs = idx.map((i) => sim.t[i]), tx = st.plant === 'stage' ? 1000 : 1, xsU = xs.map((x) => x * tx), xU = st.plant === 'stage' ? 'ms' : 's';
    const ci = Math.min(n - 1, Math.round(st.cur * (n - 1))), cx = sim.t[ci] * tx;
    const marks = [{ x: sim.tStep * tx, label: 'פקודה' }]; if (sim.tDist != null) marks.push({ x: sim.tDist * tx, label: 'הפרעה', col: COL.s });
    const ys = [{ ys: idx.map((i) => showY(sim.r[i])), col: COL.q, label: 'r', dash: '5 3', w: 1.6 }];
    if (st.noise) ys.push({ ys: idx.map((i) => showY(sim.ym[i])), col: 'var(--muted)', w: 0.8 });
    ys.push({ ys: idx.map((i) => showY(sim.y[i])), col: COL.p, label: 'y', w: 2.2 });
    $('#pdY').innerHTML = plot({ xs: xsU, series: ys, units: { x: xU, l: yUnit() || 'y' }, cursor: cx, marks, zero: st.plant !== 'thermal', H: 170 });
    const us = [{ ys: idx.map((i) => sim.u[i]), col: COL.v, label: 'u', w: 2 }];
    if (st.parts) { us.push({ ys: idx.map((i) => sim.uP[i]), col: COL.v, label: 'P', dash: '2 3', w: 1 }, { ys: idx.map((i) => sim.uI[i]), col: COL.i, label: 'I', w: 1.2 }, { ys: idx.map((i) => sim.uD[i]), col: COL.q, label: 'D', w: 1 }); }
    $('#pdU').innerHTML = plot({ xs: xsU, series: us, units: { x: xU, l: P().u || 'u' }, cursor: cx, H: 140 });
    $('#pdLoop').innerHTML = loop(sim, ci);
    $('#pdBars').innerHTML = partsBars(sim, ci);
    $('#pdCurV').innerHTML = ltr(fmtT(sim.t[ci]));
    $('#pdRes').innerHTML = results();
    $('#pdBode').innerHTML = bode();
    $('#pdPlant').innerHTML = Object.entries(PLANTS).map(([id, p]) => `<button class="chip" data-act="plant" data-v="${id}" aria-pressed="${id === st.plant}">${p.name}</button>`).join('');
    $('#pdPre').innerHTML = PRESETS[st.plant].map(([id, name]) => `<button class="chip" data-act="pre" data-v="${id}">${name}</button>`).join('') + `<button class="chip" data-act="parts" aria-pressed="${st.parts}">P/I/D בגרף</button>`;
    if (full) $('#pdEd').innerHTML = editor();
    else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); $('#pdEd').querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  draw();
  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act, v = b.dataset.v;
    if (a === 'plant') { if (v === st.plant) return; st = { ...defaults(), plant: v, ...PLANTS[v].gains, parts: st.parts }; st.ramp = 0; }
    else if (a === 'pre') {
      const pr = PRESETS[st.plant].find((x) => x[0] === v); if (!pr) return;
      const base = { ...defaults(), plant: st.plant, parts: st.parts };
      if (v === 'zn') { st = { ...base, Kp: 4, Ki: 0, Kd: 0, dist: false }; }
      else st = { ...base, ...pr[2] };
    }
    else if (a === 'applyzn') { const z = zieglerNichols(Number(b.dataset.ku), Number(b.dataset.tu)); const L = P().lim; st.Kp = Math.min(L.Kp[1], z.Kp); st.Ki = Math.min(L.Ki[1], z.Ki); st.Kd = Math.min(L.Kd[1], z.Kd); st.dist = true; }
    else if (a === 'parts') st.parts = !st.parts;
    else if (a === 'dMode') st.dMode = v;
    else if (a === 'ramp') st.ramp = Number(v);
    else if (a === 'delay') st.delay = Number(v);
    else if (['filter', 'sat', 'aw', 'dist', 'noise', 'ff'].includes(a)) st[a] = v === '1';
    else return;
    save(); draw();
  });
  root.addEventListener('input', (ev) => {
    if (ev.target.id === 'pdCur') { st.cur = parseFloat(ev.target.value); save(); draw(false); return; }
    const f = ev.target.dataset.f; if (!['Kp', 'Ki', 'Kd'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); draw(false);
  });
}
