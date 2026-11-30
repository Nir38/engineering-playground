// playground-bgroup.js: the playground's bolt-group mode. A bracket bolted with several bolts and loaded off to
// the side: per-bolt force vectors (direct, from the moment, resultant), the worst bolt, its shear stress and
// safety factor, against how far the load is from the group. Math: js/bgroup.js (tests/bgroup-cases.mjs).
import { pattern, group, SRC_BG } from './bgroup.js';
import { ltr, num, si, text, arrow, slider, chips, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-bgroup-v1';
const KINDS = { sq4: '4 בריבוע', r23: '6 (2×3)', line3: '3 בשורה', circ6: '6 במעגל' };
const defaults = () => ({ kind: 'sq4', s: 80, P: 10000, e: 200, d: 12, Sy: 640, nT: 2 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!KINDS[st.kind]) st.kind = 'sq4';
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const G = (o = {}) => { const q = { ...st, ...o }; return group(pattern(q.kind, q.s), q.P, q.e); };
const Ab = () => (Math.PI / 4) * st.d * st.d;

function drawing(g) {
  const W = 360, H = 220, pts = g.bolts, ext = Math.max(...pts.map((b) => Math.max(Math.abs(b.x), Math.abs(b.y)))) || 1;
  const span = ext * 1.3 + Math.max(ext * 1.3, st.e + 10), sc = Math.min(1.6, 300 / span), cx = 30 + ext * 1.3 * sc, cy = 110;
  const fsc = 55 / g.Fmax, X = (x) => cx + x * sc, Y = (y) => cy - y * sc;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="קבוצת ברגים בעומס אקסצנטרי">`;
  s += `<rect x="${X(-ext * 1.3).toFixed(1)}" y="${Y(ext * 1.3).toFixed(1)}" width="${(ext * 2.6 * sc).toFixed(1)}" height="${(ext * 2.6 * sc).toFixed(1)}" rx="6" fill="${COL.v}" opacity="0.15" stroke="${COL.v}"/>`;
  const xl = X(st.e); s += `<line x1="${X(0)}" y1="${cy}" x2="${xl.toFixed(1)}" y2="${cy}" stroke="${COL.v}" stroke-width="10" opacity="0.25"/>`;
  s += arrow(xl, 24, xl, 64, COL.s, 3, 8) + text(xl > 250 ? xl - 6 : xl + 6, 22, `P = ${si(st.P, 'N')}`, COL.s, xl > 250 ? 'end' : 'start');
  s += `<line x1="${X(0)}" y1="${cy + 4}" x2="${X(0)}" y2="${cy - 4}" stroke="var(--text)"/><line x1="${X(0) - 4}" y1="${cy}" x2="${X(0) + 4}" y2="${cy}" stroke="var(--text)"/>`;
  s += `<line x1="${X(0)}" y1="${H - 18}" x2="${xl.toFixed(1)}" y2="${H - 18}" stroke="var(--muted)"/>` + text((X(0) + xl) / 2, H - 4, `e = ${num(st.e, 0)} mm`, 'var(--muted)', 'middle');
  pts.forEach((b, i) => {
    const bx = X(b.x), by = Y(b.y), hot = i === g.worst;
    s += `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="${Math.max(4, st.d * sc * 0.5).toFixed(1)}" fill="${hot ? COL.s : 'var(--muted)'}"/>`;
    s += arrow(bx, by, bx + b.p1[0] * fsc, by - b.p1[1] * fsc, COL.v, 1.4, 5) + arrow(bx, by, bx + b.p2[0] * fsc, by - b.p2[1] * fsc, COL.q, 1.4, 5) + arrow(bx, by, bx + b.R[0] * fsc, by - b.R[1] * fsc, hot ? COL.s : COL.i, 2.4, 6);
  });
  return s + '</svg>';
}

export function renderBgroup(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>⁘ קבוצת ברגים בעומס אקסצנטרי</h2><p class="small muted">זרוע מוברגת לקיר בכמה ברגים, והעומס תלוי בקצה. כל בורג נושא חלק שווה מהעומס (חץ כחול), ובנוסף העומס מסובב את כל הקבוצה סביב המרכז שלה, וכל בורג מתנגד בכוח ניצב לרדיוס שלו (חץ סגול). איפה ששני הכוחות מצטרפים, שם הבורג הכי עמוס (אדום).</p></div>
    <div class="card pg-stage"><div style="margin-top:22px">${chips(Object.entries(KINDS), st.kind, 'kind')}</div><div id="bgDraw"></div><div id="bgPlot"></div></div>
    <div class="card" id="bgEd"></div>
    <div class="card" id="bgRes"></div>`;
  const dv = root.querySelector('#bgDraw'), pv = root.querySelector('#bgPlot'), ed = root.querySelector('#bgEd'), out = root.querySelector('#bgRes');
  const editor = () => `${slider('P', 'עומס P', ltr(si(st.P, 'N')), [500, 100000], 500, st.P)}${slider('e', 'מרחק העומס מהמרכז e', ltr(`${num(st.e, 0)} mm`), [0, 600], 5, st.e)}${slider('s', st.kind === 'circ6' ? 'רדיוס המעגל' : 'מרווח בין ברגים', ltr(`${num(st.s, 0)} mm`), [20, 300], 5, st.s)}
    ${slider('d', 'קוטר הבורג (בחתך הגזירה)', ltr(`${num(st.d, 0)} mm`), [4, 36], 1, st.d)}${slider('Sy', 'Sy של הבורג', ltr(`${num(st.Sy, 0)} MPa`), [200, 1100], 10, st.Sy)}${slider('nT', 'מקדם ביטחון נדרש', ltr(num(st.nT, 1)), [1, 4], 0.1, st.nT)}`;
  const results = (g) => {
    const n = g.bolts.length, tau = g.Fmax / Ab(), ns = (0.577 * st.Sy) / tau, b = g.bolts[g.worst];
    return `<div class="pg-status ${ns >= st.nT ? 'good' : 'bad'}">הבורג הכי עמוס נושא ${ltr(si(g.Fmax, 'N'))}, פי ${ltr(num(g.Fmax / (st.P / n), 2))} מהחלק השווה ${ltr(`P/n = ${si(st.P / n, 'N')}`)}. ${ltr(`n = ${num(ns, 2)}`)}${ns >= st.nT ? '.' : `, מתחת לנדרש.`}</div>
    <div class="pg-max"><div><span>מומנט על הקבוצה</span><b>${ltr(`M = P·e = ${num(g.M / 1000, 0)} N·m`)}</b></div><div><span>Σr²</span><b>${ltr(`${num(g.J, 0)} mm²`)}</b></div>
      <div><span>בבורג הכי עמוס</span><b>${ltr(`F' = ${si(Math.hypot(...b.p1), 'N')}, F'' = ${si(Math.hypot(...b.p2), 'N')}`)}</b></div><div><span>גזירה בבורג</span><b>${ltr(`τ = F/A = ${num(tau, 0)} MPa`)}</b></div></div>
    <p class="small">${ltr("F'' = M·r/Σr²")}: הבורג הרחוק ביותר מהמרכז נושא את רוב המומנט. לכן מרווח גדול בין הברגים יעיל הרבה יותר מעוד בורג באמצע: בורג במרכז הקבוצה לא תורם כלום נגד הסיבוב.</p>
    <p class="small"><b>מה כדאי לנסות:</b> אפס את ${ltr('e')}: כל הברגים שווים. הרחק את העומס: הבורג הימני העליון והתחתון "מתעוררים". עבור ל-3 בשורה: הבורג האמצעי נושא רק את החלק השווה. הכפל את המרווח: הכוח מהמומנט יורד בחצי.</p>
    <p class="small muted">הלוח קשיח והברגים זהים, וכל הברגים נושאים בגזירה (ללא חיכוך מפריסה מוקדמת). בדוק גם מעיכה בלוח וקריעה לקצה במסך חיבור פין. המקור: ${SRC_BG}.</p>`;
  };
  const refresh = (full = true) => {
    const g = G(); dv.innerHTML = drawing(g);
    const xs = [], ys = []; for (let i = 0; i <= 60; i++) { const e = (600 * i) / 60; xs.push(e); ys.push(G({ e }).Fmax / 1000); }
    pv.innerHTML = plot({ xs, series: [{ ys, col: COL.s, label: 'הבורג הכי עמוס' }, { ys: xs.map(() => st.P / g.bolts.length / 1000), col: COL.v, label: 'P/n', dash: '5 3', w: 1.2 }], units: { x: 'e [mm]', l: 'F [kN]' }, marks: [{ x: st.e, label: 'עכשיו', col: COL.i }], H: 110 });
    out.innerHTML = results(g);
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  refresh();
  root.addEventListener('click', (ev) => { const b = ev.target.closest('[data-act="kind"]'); if (!b) return; st.kind = b.dataset.v; root.querySelectorAll('[data-act="kind"]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.v === st.kind))); save(); refresh(); });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['P', 'e', 's', 'd', 'Sy', 'nT'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
