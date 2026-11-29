// playground-screw.js: the playground's power-screw mode. A screw jack: the load, the screw and nut, the lever,
// the thread unwrapped into an inclined plane, raise and lower torque, self-locking, efficiency and the hand force.
// Math: js/screw.js (tests/screw-cases.mjs).
import { screw, THREADS, SRC_PS } from './screw.js';
import { ltr, num, text, arrow, slider, chips, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-screw-v1';
const defaults = () => ({ F: 6.4, d: 32, p: 4, starts: 2, thread: 'sq', f: 0.08, fc: 0.08, dc: 40, L: 300 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!THREADS[st.thread]) st.thread = 'sq'; if (![1, 2, 3].includes(st.starts)) st.starts = 1; clamp();
}
const clamp = () => { st.p = Math.min(st.p, Math.round(st.d / 3 * 2) / 2); st.dc = Math.max(st.dc, st.d); };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const S = (o = {}) => screw({ F: st.F * 1000, d: st.d, p: st.p, starts: st.starts, f: st.f, fc: st.fc, dc: st.dc, thread: st.thread, ...o });

function drawing(r) {
  const W = 360, H = 230, cx = 90, sw = 34, top = 62, bot = 196;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="ג'ק בורגי ומישור משופע">`;
  // load and collar
  s += `<rect x="${cx - 46}" y="${top - 40}" width="92" height="26" rx="4" fill="${COL.i}" opacity="0.35" stroke="${COL.i}"/>` + text(cx, top - 22, `F = ${num(st.F, 1)} kN`, '', 'middle');
  s += `<rect x="${cx - 28}" y="${top - 14}" width="56" height="10" fill="var(--muted)" opacity="${st.fc > 0 ? 0.7 : 0.25}"/>`;
  // screw with helix lines, spacing ∝ pitch
  s += `<rect x="${cx - sw / 2}" y="${top - 4}" width="${sw}" height="${bot - top + 4}" fill="var(--surface, #888)" opacity="0.25" stroke="var(--text)"/>`;
  const gap = Math.max(5, st.p * 2.2);
  for (let y = top + 4; y < bot - 2; y += gap / st.starts) s += `<line x1="${cx - sw / 2}" y1="${y + gap * 0.35}" x2="${cx + sw / 2}" y2="${y}" stroke="var(--text)" stroke-width="1.2" opacity="0.7"/>`;
  // nut / body
  s += `<path d="M${cx - 60},${bot + 26} L${cx - 30},${top + 70} L${cx - sw / 2},${top + 70} L${cx - sw / 2},${bot + 26} Z M${cx + 60},${bot + 26} L${cx + 30},${top + 70} L${cx + sw / 2},${top + 70} L${cx + sw / 2},${bot + 26} Z" fill="${COL.v}" opacity="0.3" stroke="${COL.v}"/>`;
  // lever and hand force
  s += `<line x1="${cx}" y1="${top + 2}" x2="${cx + 90}" y2="${top + 2}" stroke="var(--text)" stroke-width="5" stroke-linecap="round"/>` + arrow(cx + 90, top + 30, cx + 90, top + 8, COL.s, 2.5, 7) + text(cx + 94, top + 44, `${num(r.Tr / st.L, 0)} N`, COL.s, 'start');
  // unwrapped thread: inclined plane (angle exaggerated ×4 so it can be seen)
  const x0 = 190, y0 = 200, bw = 150, ang = Math.min(60, r.lambda * 4) * Math.PI / 180, hh = bw * Math.tan(ang);
  s += `<polygon points="${x0},${y0} ${x0 + bw},${y0} ${x0 + bw},${y0 - hh}" fill="${COL.p}" opacity="0.18" stroke="${COL.p}"/>`;
  s += text(x0 + bw / 2, y0 + 14, 'π·dm', '', 'middle') + text(x0 + bw + 4, y0 - hh / 2 + 4, 'l', '', 'start') + text(x0 + 34, y0 - 6, `λ = ${num(r.lambda, 1)}°`, '', 'start');
  const bx = x0 + bw * 0.55, by = y0 - bw * 0.55 * Math.tan(ang), c = Math.cos(ang), sn = Math.sin(ang);
  s += `<rect x="-11" y="-20" width="22" height="20" transform="translate(${bx.toFixed(1)},${by.toFixed(1)}) rotate(${(-ang * 180 / Math.PI).toFixed(1)})" fill="${COL.i}" opacity="0.6"/>`;
  s += arrow(bx - 40 * c, by - 10 + 40 * sn, bx - 8 * c, by - 10 + 8 * sn, COL.s, 2.2, 6);
  s += text(x0 + 4, 40, 'ההברגה פרושה', 'var(--muted)', 'start') + text(x0 + 4, 58, 'זווית מוגדלת ×4', 'var(--muted)', 'start');
  return s + '</svg>';
}

export function renderScrew(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>🔧 בורג הנעה וג'ק</h2><p class="small muted">בורג הנעה הופך סיבוב לתנועה קווית: ג'ק, מלחציים, מכונת CNC. אם "פורשים" את ההברגה, היא מישור משופע: מסובבים לאורך ${ltr('π·dm')} ועולים ${ltr('l')} (הצעד, lead). החיכוך קובע כמה כוח צריך, ואם המשקל יחזיר את הבורג אחורה לבד.</p></div>
    <div class="card pg-stage"><div id="psDraw" style="margin-top:22px"></div><div id="psPlot"></div></div>
    <div class="card" id="psEd"></div>
    <div class="card" id="psRes"></div>`;
  const dv = root.querySelector('#psDraw'), pv = root.querySelector('#psPlot'), ed = root.querySelector('#psEd'), out = root.querySelector('#psRes');
  const editor = () => `${chips(Object.entries(THREADS).map(([k, v]) => [k, v.name]), st.thread, 'thread')}${chips([[1, 'כניסה אחת'], [2, '2 כניסות'], [3, '3 כניסות']], st.starts, 'starts')}
    ${slider('F', 'עומס F', ltr(`${num(st.F, 1)} kN`), [0.5, 50], 0.1, st.F)}${slider('d', 'קוטר חיצוני d', ltr(`${num(st.d, 0)} mm`), [10, 80], 1, st.d)}${slider('p', 'פסיעה p', ltr(`${num(st.p, 1)} mm`), [1.5, 16], 0.5, st.p)}
    ${slider('f', 'חיכוך בהברגה f', ltr(num(st.f, 2)), [0, 0.3], 0.01, st.f)}${slider('fc', 'חיכוך בצווארון fc (0 = מיסב)', ltr(num(st.fc, 2)), [0, 0.3], 0.01, st.fc)}${slider('dc', 'קוטר צווארון dc', ltr(`${num(st.dc, 0)} mm`), [10, 120], 1, st.dc)}${slider('L', 'אורך הידית', ltr(`${num(st.L, 0)} mm`), [50, 1000], 10, st.L)}`;
  const results = (r) => {
    const fStar = r.l / (Math.PI * r.dm) * Math.cos(THREADS[st.thread].a * Math.PI / 180);
    const status = r.self ? `<div class="pg-status good">ההברגה נועלת את עצמה: המשקל לא יסובב את הבורג אחורה (${ltr(`π·f·dm·sec α > l`)}).</div>`
      : r.Tl > 0 ? `<div class="pg-status warn">ההברגה לבדה לא נועלת. רק החיכוך בצווארון מחזיק את העומס. אם החיכוך יירד (שימון, רטט), העומס ייפול.</div>`
        : `<div class="pg-status bad">לא נועל: העומס יסובב את הבורג ויירד לבד. צריך בלם, או הברגה עם צעד קטן יותר.</div>`;
    return `${status}
      <div class="pg-max"><div><span>מומנט להרמה</span><b>${ltr(`${num(r.Tr / 1000, 2)} N·m`)}</b></div><div><span>מומנט להורדה</span><b>${ltr(`${num(r.Tl / 1000, 2)} N·m`)}</b></div>
        <div><span>כוח ביד</span><b>${ltr(`${num(r.Tr / st.L, 0)} N`)}</b></div><div><span>נצילות</span><b>${ltr(`e = ${num(r.e * 100, 0)}%`)}</b></div>
        <div><span>קוטר ממוצע וצעד</span><b>${ltr(`dm = ${num(r.dm, 1)}, l = ${num(r.l, 1)} mm`)}</b></div><div><span>מתוך ההרמה: הברגה / צווארון</span><b>${ltr(`${num(r.TrT / 1000, 2)} / ${num(r.Tc / 1000, 2)} N·m`)}</b></div></div>
      <p class="small">מומנט ההרמה: ${ltr('T = (F·dm/2)·(l + π·f·dm·sec α)/(π·dm − f·l·sec α)')} ועוד הצווארון ${ltr('F·fc·dc/2')}. ההברגה נועלת כש-${ltr(`f > ${num(fStar, 3)}`)}. בורג שנועל את עצמו הוא בורג עם נצילות נמוכה, בערך מתחת ל-50%: אותו חיכוך שמחזיק את העומס אוכל את העבודה. לכן במכונות CNC משתמשים בבורג כדורי (${ltr('ball screw')}, נצילות גבוהה בהרבה) ומוסיפים בלם.</p>
      <p class="small"><b>מה כדאי לנסות:</b> עבור ל-3 כניסות: הבורג מהיר פי 3 אבל מפסיק לנעול. אפס את חיכוך הצווארון (מיסב לחץ) וראה כמה מומנט נחסך. החלף ל-ACME: ${ltr('sec α')} מגדיל את החיכוך, טוב לנעילה ורע לנצילות. ההתחלה היא הדוגמה 8-1 מ-Shigley.</p>
      <p class="small muted">חיכוך קבוע (ערכי ${ltr('f')} לפי זוג החומרים והשימון, בטבלה 8-5 בספר), בלי רטט ובלי בדיקת מאמצים בבורג. ${ltr('dm = d − p/2')}, ${ltr('l = n·p')}. המקור: ${SRC_PS}.</p>`;
  };
  const refresh = (full = true) => {
    clamp(); const r = S(); dv.innerHTML = drawing(r);
    const xs = [], e1 = [], e2 = []; for (let i = 0; i <= 60; i++) { const f = 0.3 * i / 60; xs.push(f); e1.push(S({ f, fc: 0 }).e * 100); e2.push(S({ f }).e * 100); }
    const fStar = r.l / (Math.PI * r.dm) * Math.cos(THREADS[st.thread].a * Math.PI / 180);
    pv.innerHTML = plot({ xs, series: [{ ys: e1, col: COL.v, label: 'הברגה בלבד' }, { ys: e2, col: COL.i, label: 'עם צווארון' }], units: { x: 'חיכוך f', l: 'נצילות [%]' }, marks: [{ x: st.f, label: Math.abs(st.f - fStar) < 0.04 ? '' : 'עכשיו', col: COL.s }, ...(fStar <= 0.3 ? [{ x: fStar, label: 'מכאן נועל', col: COL.p }] : [])], H: 130 });
    out.innerHTML = results(r);
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  refresh();
  root.addEventListener('click', (ev) => { const b = ev.target.closest('[data-act]'); if (!b || !['thread', 'starts'].includes(b.dataset.act)) return; st[b.dataset.act] = b.dataset.act === 'starts' ? Number(b.dataset.v) : b.dataset.v; save(); refresh(); });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['F', 'd', 'p', 'f', 'fc', 'dc', 'L'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
