// playground-secant.js: the playground's eccentric-column mode. A column with the load a little off its axis:
// it bends from the first newton, the bending grows sharply near the Euler load, and the load that yields the
// outer fibre is below the Euler load. Math: js/secant.js (tests/secant-cases.mjs); ends and E: js/columns.js.
import { props, secant, euler, loadAt, SRC_SC } from './secant.js';
import { ENDS, MATS } from './columns.js';
import { ltr, num, si, text, arrow, slider, chips, plot, COL, go } from './elec-ui.js';

const KEY = 'mh-pg-secant-v1';
const defaults = () => ({ kind: 'rod', d: 30, D: 40, t: 3, b: 40, h: 20, L: 800, ends: 'pp', mat: 'steel', e: 2, fP: 0.5, Sy: 250 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!['rod', 'tube', 'rect'].includes(st.kind)) st.kind = 'rod'; if (!ENDS[st.ends]) st.ends = 'pp'; if (!MATS[st.mat]) st.mat = 'steel'; st.t = Math.min(st.t, st.D / 2 - 0.5);
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const ctx = () => { const p = props({ kind: st.kind, d: st.d, D: st.D, t: st.t, b: st.b, h: st.h }), E = MATS[st.mat].E / 1e6, Le = ENDS[st.ends].K * st.L, Pe = euler(p, Le, E); return { p, E, Le, Pe, P: st.fP * Pe }; };

function drawing(c, r) {
  const W = 360, H = 220, x0 = 110, yt = 34, yb = 196, amp = Math.min(60, 6 + (Number.isFinite(r.y) ? r.y : 99) * 4), ecc = 10;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="עמוד עם עומס אקסצנטרי">`;
  let p = ''; for (let i = 0; i <= 40; i++) { const sN = i / 40; p += `${(x0 + amp * Math.sin(Math.PI * sN)).toFixed(1)},${(yb - sN * (yb - yt)).toFixed(1)} `; }
  s += `<line x1="${x0}" y1="${yt}" x2="${x0}" y2="${yb}" stroke="var(--muted)" stroke-dasharray="4 4"/><polyline points="${p}" fill="none" stroke="${r.sigma > st.Sy ? COL.s : COL.v}" stroke-width="7" stroke-linecap="round" opacity="0.85"/>`;
  s += `<polygon points="${x0},${yb} ${x0 - 10},${yb + 14} ${x0 + 10},${yb + 14}" fill="none" stroke="var(--muted)" stroke-width="2"/><polygon points="${x0},${yt} ${x0 - 10},${yt - 14} ${x0 + 10},${yt - 14}" fill="none" stroke="var(--muted)" stroke-width="2"/>`;
  s += arrow(x0 + ecc, yt - 34, x0 + ecc, yt - 4, COL.i, 3, 8) + arrow(x0 + ecc, yb + 34, x0 + ecc, yb + 4, COL.i, 3, 8) + text(x0 + ecc + 6, yt - 20, `P, e = ${num(st.e, 1)} mm`, COL.i, 'start');
  s += text(230, 70, `P = ${si(c.P, 'N')}`, '', 'start') + text(230, 92, `Pcr = ${si(c.Pe, 'N')}`, 'var(--muted)', 'start') + text(230, 124, `y = ${Number.isFinite(r.y) ? num(r.y, 2) : '∞'} mm`, COL.v, 'start') + text(230, 146, `σmax = ${Number.isFinite(r.sigma) ? num(r.sigma, 0) : '∞'} MPa`, r.sigma > st.Sy ? COL.s : '', 'start');
  return s + '</svg>';
}

export function renderSecant(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>⇘ עמוד עם עומס אקסצנטרי</h2><p class="small muted">במציאות העומס אף פעם לא בדיוק במרכז, והעמוד אף פעם לא ישר לגמרי. לכן הוא מתכופף מהניוטון הראשון, והכיפוף גדל מהר מאוד כשמתקרבים לעומס של Euler. נוסחת הסקנט מראה מתי הסיב החיצוני מגיע לכניעה, לפני Euler.</p></div>
    <div class="card pg-stage"><div id="scDraw" style="margin-top:22px"></div><div id="scPlot"></div></div>
    <div class="card" id="scEd"></div>
    <div class="card" id="scRes"></div>`;
  const dv = root.querySelector('#scDraw'), pv = root.querySelector('#scPlot'), ed = root.querySelector('#scEd'), out = root.querySelector('#scRes');
  const mm = (f, l, lim) => slider(f, l, ltr(`${num(st[f], f === 't' ? 1 : 0)} mm`), lim, f === 't' ? 0.5 : 1, st[f]);
  const editor = () => `${chips([['rod', 'מוט מלא'], ['tube', 'צינור'], ['rect', 'פס']], st.kind, 'kind')}${st.kind === 'rod' ? mm('d', 'קוטר', [5, 100]) : st.kind === 'tube' ? mm('D', 'קוטר חיצוני', [10, 150]) + mm('t', 'עובי דופן', [1, 15]) : mm('b', 'רוחב', [10, 150]) + mm('h', 'עובי', [3, 50])}
    ${chips(Object.entries(ENDS).map(([k, v]) => [k, `${v.name} (K ${v.K})`]), st.ends, 'ends')}${chips(Object.entries(MATS).map(([k, v]) => [k, v.name]), st.mat, 'mat')}
    ${mm('L', 'אורך', [100, 4000])}${slider('e', 'אקסצנטריות e', ltr(`${num(st.e, 1)} mm`), [0, 30], 0.1, st.e)}${slider('fP', 'עומס יחסית ל-Euler', ltr(`P = ${num(st.fP * 100, 0)}% מ-Pcr`), [0.01, 0.99], 0.01, st.fP)}${slider('Sy', 'Sy', ltr(`${num(st.Sy, 0)} MPa`), [150, 1000], 10, st.Sy)}`;
  const results = (c, r) => {
    const Pa = loadAt(c.p, c.Le, c.E, st.e, st.Sy), ratio = (st.e * c.p.c) / (c.p.r * c.p.r);
    return `<div class="pg-status ${r.sigma > st.Sy ? 'bad' : 'good'}">${r.sigma > st.Sy ? `הסיב החיצוני נכנע: ${ltr(`σmax = ${num(r.sigma, 0)} MPa > Sy`)}.` : `מתחת לכניעה. הסיב החיצוני ייכנע ב-${ltr(`P = ${si(Pa, 'N')}`)}, שהם ${ltr(`${num((Pa / c.Pe) * 100, 0)}%`)} מעומס Euler.`}</div>
      <div class="pg-max"><div><span>יחס האקסצנטריות</span><b>${ltr(`e·c/r² = ${num(ratio, 3)}`)}</b></div><div><span>עומס Euler</span><b>${ltr(`Pcr = π²EI/(KL)² = ${si(c.Pe, 'N')}`)}</b></div>
        <div><span>כיפוף באמצע</span><b>${ltr(`y = e·(sec − 1) = ${Number.isFinite(r.y) ? num(r.y, 2) : '∞'} mm`)}</b></div><div><span>עומס מותר (σmax = Sy)</span><b>${ltr(si(Pa, 'N'))}</b></div></div>
      <p class="small">${ltr('σmax = P/A·[1 + (e·c/r²)·sec((KL/2r)·√(P/AE))]')}: ה-${ltr('sec')} מגדיל את המומנט כי העמוד המכופף מרחיק את העומס עוד יותר מהציר. ליד Euler הוא שואף לאינסוף. לכן בתכן לא מסתפקים בבדיקת Euler, ומשתמשים במקדם ביטחון גדול או באקסצנטריות הנחה (תקנים מניחים חוסר ישרות התחלתי).</p>
      <p class="small"><b>מה כדאי לנסות:</b> הגדל את העומס לכיוון 99% מ-Euler וראה את הכיפוף מתפוצץ. אפס את e: העמוד נשאר ישר עד Euler (מצב אידיאלי שלא קיים). בעמוד קצר האקסצנטריות קובעת, ובעמוד ארוך הקריסה. השווה ל-${go('buck', '⇩ קריסה')}.</p>
      <p class="small muted">כיפוף במישור החלש, עומס עם אותה אקסצנטריות בשני הקצוות, חומר אלסטי. ${ltr('E')} לפי מסך הקריסה. המקור: ${SRC_SC}.</p>`;
  };
  const refresh = (full = true) => {
    st.t = Math.min(st.t, st.D / 2 - 0.5); const c = ctx(), r = secant({ p: c.p, Le: c.Le, E: c.E, e: st.e, P: c.P });
    dv.innerHTML = drawing(c, r);
    const xs = [], series = []; for (let i = 1; i <= 60; i++) xs.push(i / 61);
    for (const [ev, col, dash] of [[st.e, COL.v, ''], [st.e * 3 || 1, COL.q, '4 3'], [st.e / 3 || 0.1, COL.p, '2 2']]) series.push({ ys: xs.map((f) => Math.min(st.Sy * 2, secant({ p: c.p, Le: c.Le, E: c.E, e: ev, P: f * c.Pe }).sigma)), col, label: `e = ${num(ev, 1)}`, dash, w: dash ? 1.3 : 2.2 });
    series.push({ ys: xs.map(() => st.Sy), col: COL.s, label: 'Sy', dash: '5 3', w: 1.2 });
    pv.innerHTML = plot({ xs, series, units: { x: 'P / Pcr', l: 'σmax [MPa]' }, marks: [{ x: st.fP, label: 'עכשיו', col: COL.i }], H: 140 });
    out.innerHTML = results(c, r);
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  refresh();
  root.addEventListener('click', (ev) => { const b = ev.target.closest('[data-act]'); if (!b || !['kind', 'ends', 'mat'].includes(b.dataset.act)) return; st[b.dataset.act] = b.dataset.v; save(); refresh(); });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['d', 'D', 't', 'b', 'h', 'L', 'e', 'fP', 'Sy'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
