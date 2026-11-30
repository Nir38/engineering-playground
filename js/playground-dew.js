// playground-dew.js: the playground's condensation mode. Room air (temperature, humidity) and a colder surface
// (a cold pipe, a window, a device brought in from the cold, a cooled enclosure): a small psychrometric chart
// with the cooling line to the dew point, whether water condenses on the surface, and the margin.
// Math: js/dew.js (tests/dew-cases.mjs).
import { es, dewPoint, omegaOf, rhAt, SRC_DW } from './dew.js';
import { ltr, num, text, slider, COL } from './elec-ui.js';

const KEY = 'mh-pg-dew-v1';
const defaults = () => ({ T: 25, RH: 50, Ts: 10 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };

function chart(Td) {
  const W = 360, H = 220, x0 = 40, x1 = 340, y0 = 190, y1 = 20, Tmin = -10, Tmax = 45, wmax = 0.035;
  const X = (T) => x0 + ((T - Tmin) / (Tmax - Tmin)) * (x1 - x0), Y = (w) => y0 - (Math.min(w, wmax) / wmax) * (y0 - y1);
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="דיאגרמה פסיכרומטרית">`;
  s += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" stroke="var(--muted)"/><line x1="${x1}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="var(--muted)"/>`;
  for (const rh of [25, 50, 75, 100]) { let p = ''; for (let T = Tmin; T <= Tmax; T += 1) { const w = omegaOf(T, rh); if (w > wmax) break; p += `${X(T).toFixed(1)},${Y(w).toFixed(1)} `; } s += `<polyline points="${p}" fill="none" stroke="${rh === 100 ? COL.v : 'var(--muted)'}" stroke-width="${rh === 100 ? 2.5 : 1}" opacity="${rh === 100 ? 1 : 0.6}"/>`; }
  s += text(X(28), Y(omegaOf(28, 100)) - 4, '100%', COL.v, 'end');
  for (const T of [0, 10, 20, 30, 40]) s += text(X(T), y0 + 14, String(T), 'var(--muted)', 'middle');
  s += text(x0, y0 + 28, 'T [°C]', 'var(--muted)', 'start') + text(x1 + 2, y1 - 6, 'ω [g/kg]', 'var(--muted)', 'end');
  for (const w of [0.01, 0.02, 0.03]) s += text(x1 - 4, Y(w) + 4, String(w * 1000), 'var(--muted)', 'end');
  const w = omegaOf(st.T, st.RH), cond = st.Ts < Td;
  s += `<line x1="${X(st.T)}" y1="${Y(w)}" x2="${X(Math.max(Td, Tmin))}" y2="${Y(w)}" stroke="${COL.i}" stroke-width="2" stroke-dasharray="5 3"/>`;
  s += `<circle cx="${X(Td)}" cy="${Y(w)}" r="5" fill="${COL.v}"/>` + text(X(Td) - 6, Y(w) - 8, 'נקודת טל', COL.v, 'end');
  s += `<line x1="${X(st.Ts)}" y1="${y0}" x2="${X(st.Ts)}" y2="${y1}" stroke="${cond ? COL.s : COL.p}" stroke-width="2"/>` + text(X(st.Ts) + 4, y1 + 12, 'משטח', cond ? COL.s : COL.p, 'start');
  s += `<circle cx="${X(st.T)}" cy="${Y(w)}" r="6" fill="${COL.i}"/>` + text(X(st.T) + 8, Y(w) + 4, 'אוויר', COL.i, 'start');
  return s + '</svg>';
}

export function renderDew(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>💧 נקודת טל ועיבוי</h2><p class="small muted">כשאוויר לח פוגש משטח קר, הוא מתקרר עד שהוא לא יכול להחזיק את כל אדי המים, והם מתעבים: טיפות על כוס קרה, על צינור מים קרים, או בתוך מארז של מכשיר שהוכנס מהקור. הטמפרטורה שבה זה מתחיל היא נקודת הטל. אם המשטח קר ממנה, יהיו מים.</p></div>
    <div class="card pg-stage"><div id="dwChart" style="margin-top:22px"></div></div>
    <div class="card" id="dwEd"></div>
    <div class="card" id="dwRes"></div>`;
  const cv = root.querySelector('#dwChart'), ed = root.querySelector('#dwEd'), out = root.querySelector('#dwRes');
  const editor = () => `${slider('T', 'טמפרטורת האוויר', ltr(`${num(st.T, 1)}°C`), [-10, 45], 0.5, st.T)}${slider('RH', 'לחות יחסית', ltr(`${num(st.RH, 0)}%`), [5, 100], 1, st.RH)}${slider('Ts', 'טמפרטורת המשטח', ltr(`${num(st.Ts, 1)}°C`), [-20, 45], 0.5, st.Ts)}`;
  const results = (Td) => {
    const cond = st.Ts < Td, margin = st.Ts - Td, rhMax = Math.min(100, rhAt(st.T, st.Ts));
    return `<div class="pg-status ${cond ? 'bad' : margin < 3 ? 'warn' : 'good'}">${cond ? `יש עיבוי: המשטח (${ltr(`${num(st.Ts, 1)}°C`)}) קר מנקודת הטל (${ltr(`${num(Td, 1)}°C`)}).` : `אין עיבוי. מרווח של ${ltr(`${num(margin, 1)}°C`)} מעל נקודת הטל.`}</div>
    <div class="pg-max"><div><span>נקודת טל</span><b>${ltr(`Td = ${num(Td, 1)}°C`)}</b></div><div><span>תכולת מים באוויר</span><b>${ltr(`ω = ${num(omegaOf(st.T, st.RH) * 1000, 1)} g/kg`)}</b></div>
      <div><span>לחץ אדים</span><b>${ltr(`pv = ${num((st.RH / 100) * es(st.T), 1)} hPa`)}</b></div><div><span>לחות שבה המשטח יתחיל להירטב</span><b>${st.Ts >= st.T ? 'אף פעם (המשטח לא קר מהאוויר)' : ltr(`${num(rhMax, 0)}%`)}</b></div></div>
    <p class="small">בדיאגרמה: הנקודה הכתומה היא האוויר. קירור בלי להוסיף או להוציא מים הוא קו אופקי שמאלה, עד שהוא פוגש את עקומת הרוויה (100%): שם נקודת הטל. בתכן מכשירים זה חשוב במיוחד: מכשיר שהובל בקור והוכנס לחדר חם מתכסה בעיבוי מבפנים, ולכן מחכים שיתחמם לפני הפעלה, או אוטמים ומוסיפים חומר סופח לחות.</p>
    <p class="small"><b>מה כדאי לנסות:</b> קבע 25°C ו-50%, והורד את המשטח עד שמופיעים מים (בערך 14°C). העלה את הלחות ל-80%: נקודת הטל קופצת ל-21°C. בדוק "מכשיר מהקור": משטח של 5°C בחדר ממוזג.</p>
    <p class="small muted">לחץ אטמוספרי סטנדרטי, נוסחת Magnus (מדויקת בערך בין −40 ל-50°C, מעל מים). מתחת ל-0°C נוצר בפועל כפור, לא טיפות. המקור: ${SRC_DW}.</p>`;
  };
  const refresh = (full = true) => {
    const Td = dewPoint(st.T, st.RH); cv.innerHTML = chart(Td); out.innerHTML = results(Td);
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  refresh();
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['T', 'RH', 'Ts'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
