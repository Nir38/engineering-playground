// playground-fmea.js: the playground's FMEA mode. An example design FMEA of a sensor bracket: a risk matrix
// (severity against occurrence), a Pareto of RPN with an action threshold, and one card per failure mode
// where you change S/O/D and apply the recommended action. Logic: js/fmea.js (tests/fmea-cases.mjs).
import { evaluate, EXAMPLE, SRC_FM } from './fmea.js';
import { esc } from './text.js';
import { ltr, num, text, slider, COL } from './elec-ui.js';

const KEY = 'mh-pg-fmea-v1';
let st = null;
function load() {
  st = { rows: EXAMPLE.map((r) => ({ ...r })), done: {}, th: 100 };
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && typeof s === 'object') {
      if (Number.isFinite(s.th)) st.th = Math.min(300, Math.max(20, s.th));
      if (s.done && typeof s.done === 'object') for (const r of EXAMPLE) if (s.done[r.id] === true) st.done[r.id] = true;
      if (s.sod && typeof s.sod === 'object') for (const r of st.rows) { const v = s.sod[r.id]; if (v) for (const k of ['S', 'O', 'D']) if (Number.isInteger(v[k]) && v[k] >= 1 && v[k] <= 10) r[k] = v[k]; }
    }
  } catch (e) { /* ignore */ }
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ th: st.th, done: st.done, sod: Object.fromEntries(st.rows.map((r) => [r.id, { S: r.S, O: r.O, D: r.D }])) })); } catch (e) { /* ignore */ } };

function matrix(ev) {
  const W = 360, H = 250, pl = 34, pr = 10, pt = 26, pb = 30, cw = (W - pl - pr) / 10, ch = (H - pt - pb) / 10;
  const X = (o) => pl + (o - 0.5) * cw, Y = (s) => H - pb - (s - 0.5) * ch;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="מטריצת סיכון: חומרה מול הסתברות">`;
  for (let S = 1; S <= 10; S++) for (let O = 1; O <= 10; O++) { const z = S >= 9 ? '#ef4444' : S * O >= 40 ? '#f59e0b' : S * O >= 20 ? '#eab308' : '#16a34a'; s += `<rect x="${(pl + (O - 1) * cw).toFixed(1)}" y="${(H - pb - S * ch).toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" fill="${z}" opacity="0.16" stroke="var(--surface)" stroke-width="0.5"/>`; }
  for (let i = 1; i <= 10; i++) s += text(X(i), H - pb + 12, String(i), 'var(--muted)') + text(pl - 5, Y(i) + 3, String(i), 'var(--muted)', 'end');
  s += text(W - pr, H - 4, 'הסתברות O', '', 'end') + text(pl + 70, pt - 10, 'חומרה S', '', 'start');
  ev.forEach((r, i) => {
    const orig = EXAMPLE.find((q) => q.id === r.id), moved = st.done[r.id] && orig;
    if (moved && r.act.O !== r.O0) s += `<line x1="${X(st.rows.find((q) => q.id === r.id).O)}" y1="${Y(r.S)}" x2="${X(r.O)}" y2="${Y(r.S)}" stroke="var(--muted)" stroke-dasharray="3 2"/>`;
    s += `<circle cx="${X(r.O).toFixed(1)}" cy="${(Y(r.S) + (i % 2 ? 4 : -4)).toFixed(1)}" r="9" fill="${r.safety ? COL.s : r.act_needed ? COL.i : COL.p}" stroke="#fff" stroke-width="1.5"/>` + text(X(r.O), Y(r.S) + (i % 2 ? 8 : 0), String(EXAMPLE.findIndex((q) => q.id === r.id) + 1), '#fff');
  });
  return s + '</svg>';
}
function pareto(ev) {
  const W = 360, H = 30 + ev.length * 26, mx = Math.max(st.th * 1.2, ...ev.map((r) => r.before)), X = (v) => 120 + (v / mx) * (W - 140);
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="Pareto של RPN">`;
  ev.forEach((r, i) => { const y = 14 + i * 26; s += `<rect x="120" y="${y}" width="${(X(r.before) - 120).toFixed(1)}" height="16" fill="var(--muted)" opacity="0.2"/><rect x="120" y="${y}" width="${(X(r.R) - 120).toFixed(1)}" height="16" fill="${r.safety ? COL.s : r.R >= st.th ? COL.i : COL.p}"/>` + text(114, y + 12, `${EXAMPLE.findIndex((q) => q.id === r.id) + 1}. ${r.mode.slice(0, 16)}`, '', 'end') + text(X(r.R) + 4, y + 12, String(r.R), '', 'start'); });
  s += `<line x1="${X(st.th)}" y1="6" x2="${X(st.th)}" y2="${H - 4}" stroke="${COL.s}" stroke-dasharray="4 3"/>` + text(X(st.th), H - 2, `סף ${st.th}`, COL.s);
  return s + '</svg>';
}

export function renderFmea(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>⚠ FMEA: ניתוח כשלים</h2><p class="small muted">לכל דרך שבה חלק יכול להיכשל נותנים שלושה ציונים מ-1 עד 10: חומרה (S), הסתברות (O) וגילוי (D, כמה קשה לתפוס את הכשל לפני שמגיע ללקוח). ${ltr('RPN = S × O × D')} מדרג מה לטפל קודם. הדוגמה: תושבת חיישן מוברגת ומרותכת.</p></div>
    <div class="card pg-stage"><div id="fmMat" style="margin-top:22px"></div><div id="fmPar"></div></div>
    <div id="fmRows"></div>
    <div class="card" id="fmRes"></div>`;
  const mv = root.querySelector('#fmMat'), pv = root.querySelector('#fmPar'), rv = root.querySelector('#fmRows'), out = root.querySelector('#fmRes');
  const stepper = (id, k, v) => `<span class="pg-sod"><b>${k}</b><button class="chip" data-act="dec" data-id="${id}" data-k="${k}" aria-label="הורד">−</button><span class="ltr">${v}</span><button class="chip" data-act="inc" data-id="${id}" data-k="${k}" aria-label="העלה">+</button></span>`;
  const rowsHtml = (ev) => ev.map((r) => { const n = EXAMPLE.findIndex((q) => q.id === r.id) + 1, base = st.rows.find((q) => q.id === r.id); return `<div class="card"><h3 class="pg-h">${n}. ${esc(r.item)}: ${esc(r.mode)}</h3>
      <p class="small">השפעה: ${esc(r.effect)}. סיבה: ${esc(r.cause)}.</p>
      <div class="chips">${stepper(r.id, 'S', base.S)}${stepper(r.id, 'O', base.O)}${stepper(r.id, 'D', base.D)}</div>
      <div class="pg-status ${r.safety ? 'bad' : r.R >= st.th ? 'warn' : 'good'}">RPN ${st.done[r.id] ? `${ltr(String(r.before))} ← ` : ''}${ltr(String(r.R))}${st.done[r.id] ? ` (${ltr(`${r.S}·${r.O}·${r.D}`)})` : ''}${r.safety ? ': חומרה בטיחותית, מטפלים בכל מקרה.' : r.R >= st.th ? ': מעל הסף, צריך פעולה.' : ': מתחת לסף.'}</div>
      <div class="chips"><button class="chip" data-act="do" data-id="${r.id}" aria-pressed="${!!st.done[r.id]}">${st.done[r.id] ? '✓ ' : ''}פעולה: ${esc(r.act.text)}</button></div></div>`; }).join('');
  const results = (ev) => {
    const tot = ev.reduce((s, r) => s + r.R, 0), tot0 = ev.reduce((s, r) => s + r.before, 0), open = ev.filter((r) => r.act_needed && !st.done[r.id]).length;
    return `${slider('th', 'סף לפעולה (RPN)', ltr(String(st.th)), [20, 300], 10, st.th)}
      <div class="pg-max"><div><span>סך RPN</span><b>${ltr(`${tot0} → ${tot}`)}</b></div><div><span>פריטים שדורשים פעולה ולא טופלו</span><b>${open}</b></div></div>
      <p class="small"><b>איך קוראים את זה:</b> פעולה מונעת (תכן, חומר, poka-yoke) מורידה את <b>O</b>. בדיקה או חיישן מורידים את <b>D</b>. את <b>S</b> משנים רק בשינוי תכן שמוריד את תוצאת הכשל. לכן הפעולות הכי חזקות הן אלה שמונעות את הסיבה, ולא אלה שרק תופסות אותה.</p>
      <p class="small"><b>זהירות עם RPN:</b> אותו RPN יכול להתקבל מכשל בטיחותי נדיר (S 10) ומכשל קוסמטי שכיח. לכן חומרה 9 עד 10 מטופלת תמיד. בגרסה החדשה של מדריך AIAG ו-VDA (2019) הדירוג לפי RPN הוחלף ב"עדיפות פעולה" (Action Priority) שנותנת משקל ראשון לחומרה. במכשור רפואי ניהול הסיכונים נעשה לפי ISO 14971.</p>
      <p class="small muted">השורות הן דוגמה שנכתבה לאפליקציה, לא נתונים ממוצר אמיתי. סולמות הציונים, הסף וצבעי המטריצה מוגדרים בכל ארגון בטבלאות שלו, וכאן הם להמחשה. המקור לשיטה: ${SRC_FM}.</p>`;
  };
  const refresh = () => { const ev = evaluate(st.rows, st.done, st.th); mv.innerHTML = matrix(ev); pv.innerHTML = pareto(ev); rv.innerHTML = rowsHtml(ev); out.innerHTML = results(ev); };
  refresh();
  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act]'); if (!b) return;
    const r = st.rows.find((q) => q.id === b.dataset.id);
    if (b.dataset.act === 'do' && r) { st.done[r.id] = !st.done[r.id]; if (!st.done[r.id]) delete st.done[r.id]; }
    else if ((b.dataset.act === 'inc' || b.dataset.act === 'dec') && r) { const k = b.dataset.k; r[k] = Math.min(10, Math.max(1, r[k] + (b.dataset.act === 'inc' ? 1 : -1))); }
    else return;
    save(); refresh();
  });
  root.addEventListener('input', (ev) => { if (ev.target.dataset.f !== 'th') return; const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return; st.th = v; save(); const e = evaluate(st.rows, st.done, st.th); mv.innerHTML = matrix(e); pv.innerHTML = pareto(e); rv.innerHTML = rowsHtml(e); const b = out.querySelector('.pg-range b'); if (b) b.innerHTML = ltr(String(st.th)); });
}
