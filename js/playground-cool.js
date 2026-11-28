// playground-cool.js: the playground's electronics-cooling mode. A power component on a finned heat sink:
// the resistance chain from junction to air with the temperature at each point, the fin efficiency and the
// sink resistance from its geometry, and the resistance the sink must reach. Math: js/cooling.js
// (tests/cooling-cases.mjs); k of the sink metal from js/heat.js (as in the app's conduction lesson).
import { sinkR, chain, SRC_CL } from './cooling.js';
import { KMAT, HRANGE } from './heat.js';
import { ltr, num, text, slider, chips, COL } from './elec-ui.js';

const KEY = 'mh-pg-cool-v1';
const defaults = () => ({ P: 20, Ta: 40, TjMax: 125, Rjc: 0.5, Rcs: 0.3, metal: 'al', lh: 1, N: 10, L: 30, t: 2, W: 100 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!['al', 'cu'].includes(st.metal)) st.metal = 'al'; st.N = Math.round(Math.min(40, Math.max(2, st.N))); st.t = Math.min(5, Math.max(0.5, st.t));
  if (st.N * st.t > st.W * 0.8) st.N = Math.max(2, Math.floor((st.W * 0.8) / st.t));
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const calc = () => { const sk = sinkR({ h: 10 ** st.lh, k: KMAT[st.metal].k, W: st.W / 1000, D: st.W / 1000, N: st.N, L: st.L / 1000, t: st.t / 1000 }); return { sk, c: chain({ P: st.P, Ta: st.Ta, TjMax: st.TjMax, Rjc: st.Rjc, Rcs: st.Rcs, Rsa: sk.R }) }; };

function drawing({ sk, c }) {
  const W = 360, H = 210, x0 = 30, bw = 170, k = bw / st.W, by = 150, finH = Math.min(100, st.L * k);
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="רכיב על גוף קירור">`;
  const hot = (T) => `hsl(${Math.round(Math.max(0, 220 - ((T - st.Ta) / Math.max(st.TjMax - st.Ta, 1)) * 220))}, 75%, 50%)`;
  s += `<rect x="${x0}" y="${by}" width="${bw}" height="10" fill="${hot(c.Ts)}" opacity="0.8"/>`;
  const pitch = st.N > 1 ? (bw - st.t * k) / (st.N - 1) : 0;
  for (let i = 0; i < st.N; i++) s += `<rect x="${(x0 + i * pitch).toFixed(1)}" y="${(by - finH).toFixed(1)}" width="${Math.max(1, st.t * k).toFixed(1)}" height="${finH.toFixed(1)}" fill="${hot(st.Ta + (c.Ts - st.Ta) * (0.6 + 0.4 * sk.eta))}" opacity="0.85"/>`;
  s += `<rect x="${x0 + bw / 2 - 25}" y="${by + 10}" width="50" height="16" rx="3" fill="${hot(c.Tj)}" stroke="var(--text)"/>` + text(x0 + bw / 2, by + 40, 'רכיב', 'var(--muted)');
  // temperature ladder
  const rows = [['צומת', 'Tj', c.Tj], ['מארז', 'Tc', c.Tc], ['גוף קירור', 'Ts', c.Ts], ['אוויר', 'Ta', st.Ta]];
  rows.forEach(([n, sym, T], i) => { const y = 30 + i * 38; s += `<rect x="232" y="${y - 12}" width="16" height="16" rx="3" fill="${hot(T)}"/>` + text(254, y + 1, `${sym} = ${num(T, 1)}°C`, i === 0 && c.margin < 0 ? COL.s : '', 'start') + text(356, y + 1, n, 'var(--muted)', 'end'); if (i < 3) s += text(240, y + 22, `${['Rjc', 'Rcs', 'Rsa'][i]} = ${num([st.Rjc, st.Rcs, sk.R][i], 2)}`, 'var(--muted)', 'start'); });
  return s + '</svg>';
}

export function renderCool(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>🔌 קירור אלקטרוניקה</h2><p class="small muted">רכיב הספק (מעבד, טרנזיסטור) מייצר חום שעובר בשרשרת התנגדויות תרמיות: מהצומת למארז (${ltr('Rjc')}), דרך חומר המילוי (${ltr('Rcs')}), לגוף הקירור ומשם לאוויר (${ltr('Rsa')}). צריך לשמור את טמפרטורת הצומת מתחת למקסימום בגיליון הנתונים.</p></div>
    <div class="card pg-stage"><div id="clDraw" style="margin-top:22px"></div></div>
    <div class="card" id="clEd"></div>
    <div class="card" id="clRes"></div>`;
  const dv = root.querySelector('#clDraw'), ed = root.querySelector('#clEd'), out = root.querySelector('#clRes');
  const hLab = () => { const h = 10 ** st.lh, r = Object.values(HRANGE).find(([a, b]) => h >= a && h <= b); return `${num(h, h < 10 ? 1 : 0)} W/m²K${r ? ` (${r[2]})` : ''}`; };
  const editor = () => `<h3 class="pg-h">הרכיב</h3>${slider('P', 'הספק מבוזבז P', ltr(`${num(st.P, 0)} W`), [1, 150], 1, st.P)}${slider('Ta', 'טמפרטורת האוויר', ltr(`${num(st.Ta, 0)} °C`), [0, 85], 1, st.Ta)}${slider('TjMax', 'Tj מקסימלי (גיליון נתונים)', ltr(`${num(st.TjMax, 0)} °C`), [85, 175], 5, st.TjMax)}${slider('Rjc', 'Rjc צומת-מארז (גיליון נתונים)', ltr(`${num(st.Rjc, 2)} K/W`), [0.05, 3], 0.05, st.Rjc)}${slider('Rcs', 'Rcs חומר מילוי (TIM)', ltr(`${num(st.Rcs, 2)} K/W`), [0.02, 1.5], 0.02, st.Rcs)}
    <h3 class="pg-h">גוף הקירור</h3>${chips([['al', 'אלומיניום'], ['cu', 'נחושת']], st.metal, 'metal')}${slider('lh', 'הסעה h', ltr(hLab()), [0.3, 2.4], 0.01, st.lh)}${slider('W', 'רוחב ועומק הבסיס', ltr(`${num(st.W, 0)} mm`), [30, 200], 5, st.W)}${slider('N', 'מספר צלעות N', ltr(String(st.N)), [2, 40], 1, st.N)}${slider('L', 'גובה צלע', ltr(`${num(st.L, 0)} mm`), [5, 80], 1, st.L)}${slider('t', 'עובי צלע', ltr(`${num(st.t, 1)} mm`), [0.5, 5], 0.1, st.t)}`;
  const results = ({ sk, c }) => `<div class="pg-status ${c.margin < 0 ? 'bad' : c.margin < 10 ? 'warn' : 'good'}">${c.margin < 0 ? `הצומת מגיע ל-${ltr(`${num(c.Tj, 1)} °C`)}, מעל המקסימום ב-${ltr(`${num(-c.margin, 1)} K`)}: הרכיב יתחמם יתר על המידה.` : `${ltr(`Tj = ${num(c.Tj, 1)} °C`)}, מרווח של ${ltr(`${num(c.margin, 1)} K`)} מהמקסימום.`}</div>
    <div class="pg-max"><div><span>יעילות צלע</span><b>${ltr(`η = tanh(mL)/mL = ${num(sk.eta * 100, 0)}%`)}</b></div><div><span>התנגדות גוף הקירור</span><b>${ltr(`Rsa = ${num(sk.R, 2)} K/W`)}</b></div>
      <div><span>Rsa נדרש לכל היותר</span><b>${ltr(`(Tjmax − Ta)/P − Rjc − Rcs = ${num(c.Rreq, 2)} K/W`)}</b></div><div><span>שטח צלעות</span><b>${ltr(`${num(sk.Afin * 1e4, 0)} cm²`)}</b></div></div>
    <p class="small">${c.Rreq <= 0 ? '<b>שים לב:</b> גם גוף קירור מושלם לא יספיק, כי ' + ltr('Rjc + Rcs') + ' לבד כבר מעלים את הצומת מעל המקסימום. צריך להוריד הספק, להוריד את טמפרטורת האוויר, או לבחור רכיב אחר.' : 'גוף הקירור הוא בדרך כלל הנגד הגדול בשרשרת, ושם יש הכי הרבה מה לשפר: יותר שטח (צלעות), ובעיקר מאוורר (h גבוה פי 5 עד 10).'} צלעות ארוכות ודקות מוסיפות שטח, אבל היעילות שלהן יורדת כי הקצה כבר קר. צלעות צפופות מדי חוסמות את זרימת האוויר, וזה לא מופיע במודל הפשוט הזה.</p>
    <p class="small"><b>מה כדאי לנסות:</b> הגדל את h מהסעה חופשית למאולצת. החלף לנחושת: היעילות עולה, אבל המשקל והמחיר גבוהים יותר. הקטן את ${ltr('Rcs')} (חומר מילוי טוב יותר, לחץ הידוק נכון): בהספק גבוה זה משנה כמה מעלות.</p>
    <p class="small muted">מודל פשוט: h אחיד על כל גוף הקירור, צלעות ישרות עם קצה מבודד, בלי קרינה ובלי השפעת הצפיפות על הזרימה. ${ltr('k')} של אלומיניום ונחושת טהורים כמו בשיעור ההולכה (סגסוגות של גופי קירור מוליכות פחות). ${ltr('Rjc')} ו-${ltr('Tj max')} מגיעים מגיליון הנתונים של הרכיב. המקור: ${SRC_CL}.</p>`;
  const refresh = (full = true) => { const r = calc(); dv.innerHTML = drawing(r); out.innerHTML = results(r); if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); } };
  refresh();
  root.addEventListener('click', (ev) => { const b = ev.target.closest('[data-act="metal"]'); if (!b) return; st.metal = b.dataset.v; save(); refresh(); });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['P', 'Ta', 'TjMax', 'Rjc', 'Rcs', 'lh', 'W', 'N', 'L', 't'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = f === 'N' ? Math.round(v) : v; if (st.N * st.t > st.W * 0.8) st.N = Math.max(2, Math.floor((st.W * 0.8) / st.t)); save(); refresh(false);
  });
}
