// playground-gauge.js: the playground's strain-gauge mode. Part 1: a cantilever with gauges on top and
// bottom, the strain at the gauges, the resistance change and the bridge output for a quarter, half or full
// bridge. Part 2: a 0/45/90 rosette: principal strains, their direction and the stresses.
// Math: js/gauge.js (tests/gauge-cases.mjs).
import { dRR, bridge, rosette, SRC_SG } from './gauge.js';
import { ltr, num, text, arrow, slider, chips, COL, go } from './elec-ui.js';

const KEY = 'mh-pg-gauge-v1';
const MAT = { steel: { E: 200, nu: 0.3, name: 'פלדה' }, al: { E: 69, nu: 0.33, name: 'אלומיניום' } };
const defaults = () => ({ part: 'bridge', mat: 'steel', F: 50, L: 200, b: 25, h: 5, GF: 2, R0: 350, Vex: 5, kind: 'quarter', ea: 400, eb: 700, ec: -200 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!MAT[st.mat]) st.mat = 'steel'; if (!['quarter', 'half', 'full'].includes(st.kind)) st.kind = 'quarter'; if (!['bridge', 'rosette'].includes(st.part)) st.part = 'bridge'; if (![120, 350].includes(st.R0)) st.R0 = 350; if (![2.5, 5, 10].includes(st.Vex)) st.Vex = 5;
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
// surface strain of a cantilever at distance L from the load: ε = 6FL/(E·b·h²)
const epsCant = () => (6 * st.F * st.L) / (MAT[st.mat].E * 1e3 * st.b * st.h * st.h);

function bridgeSvg(eps) {
  const W = 360, H = 200, n = st.kind === 'quarter' ? 1 : st.kind === 'half' ? 2 : 4;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="קורת שלוחה עם מדי מעוות וגשר ויטסטון">`;
  // cantilever
  s += `<rect x="16" y="30" width="12" height="70" fill="var(--muted)" opacity="0.6"/><rect x="28" y="56" width="150" height="16" fill="var(--surface-2)" stroke="var(--text)"/>` + arrow(176, 20, 176, 54, COL.i, 2.5, 7) + text(170, 16, `F = ${num(st.F, 0)} N`, COL.i, 'end');
  s += `<rect x="40" y="50" width="22" height="6" fill="${COL.s}"/>` + (n >= 2 ? `<rect x="40" y="72" width="22" height="6" fill="${COL.v}"/>` : '') + (n === 4 ? `<rect x="66" y="50" width="22" height="6" fill="${COL.s}"/><rect x="66" y="72" width="22" height="6" fill="${COL.v}"/>` : '');
  s += text(52, 44, `+${num(eps * 1e6, 0)} µε`, COL.s) + (n >= 2 ? text(52, 92, `−${num(eps * 1e6, 0)} µε`, COL.v) : '');
  // bridge diamond
  const cx = 280, cy = 100, r = 60, P = [[cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]];
  const active = st.kind === 'quarter' ? [0] : st.kind === 'half' ? [0, 1] : [0, 1, 2, 3], col = (i) => (active.includes(i) ? (i % 2 ? COL.v : COL.s) : 'var(--muted)');
  [[0, 1], [1, 2], [2, 3], [3, 0]].forEach(([a, b], i) => { const mx = (P[a][0] + P[b][0]) / 2, my = (P[a][1] + P[b][1]) / 2; s += `<line x1="${P[a][0]}" y1="${P[a][1]}" x2="${P[b][0]}" y2="${P[b][1]}" stroke="${col(i)}" stroke-width="${active.includes(i) ? 3 : 1.5}"/><rect x="${mx - 9}" y="${my - 5}" width="18" height="10" fill="var(--surface)" stroke="${col(i)}"/>` + text(mx + (i < 2 ? 14 : -14), my + (i === 0 || i === 3 ? -6 : 14), `R${i + 1}`, col(i), i < 2 ? 'start' : 'end'); });
  s += text(cx, cy - r - 8, `+${st.Vex} V`, '', 'middle') + text(cx, cy + r + 16, '0 V', '', 'middle') + `<line x1="${cx - r}" y1="${cy}" x2="${cx + r}" y2="${cy}" stroke="${COL.p}" stroke-dasharray="3 3"/>` + text(cx, cy - 6, 'Vo', COL.p);
  return s + '</svg>';
}
function rosetteSvg(r) {
  const W = 360, H = 170, cx = 100, cy = 90, L = 55;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="רוזטה 0, 45, 90">`;
  for (const [ang, lab, v] of [[0, 'a', st.ea], [45, 'b', st.eb], [90, 'c', st.ec]]) { const a = (ang * Math.PI) / 180, x = cx + L * Math.cos(a), y = cy - L * Math.sin(a); s += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${v >= 0 ? COL.s : COL.v}" stroke-width="5" stroke-linecap="round" opacity="0.7"/>` + text(x + 8 * Math.cos(a), y - 8 * Math.sin(a), `${lab}: ${num(v, 0)}`, v >= 0 ? COL.s : COL.v, 'middle'); }
  const t = (r.th * Math.PI) / 180;
  s += arrow(cx, cy, cx + 70 * Math.cos(t), cy - 70 * Math.sin(t), COL.p, 2.5, 7) + text(cx + 76 * Math.cos(t), cy - 76 * Math.sin(t) + 4, 'ε1', COL.p, 'middle');
  s += text(260, 50, `ε1 = ${num(r.e1 * 1e6, 0)} µε`, COL.p, 'middle') + text(260, 72, `ε2 = ${num(r.e2 * 1e6, 0)} µε`, '', 'middle') + text(260, 94, `θp = ${num(r.th, 1)}°`, '', 'middle') + text(260, 126, 'מ-a, נגד כיוון השעון', 'var(--muted)', 'middle');
  return s + '</svg>';
}

export function renderGauge(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>〰 מדי מעוות (strain gauges)</h2><p class="small muted">מד מעוות הוא חוט מתכת דק מודבק לחלק: כשהחלק נמתח, החוט מתארך וההתנגדות שלו עולה מעט (${ltr('ΔR/R = GF·ε')}). השינוי זעיר, ולכן מודדים אותו בגשר ויטסטון שמוציא מתח קטן ביחס לעיבור.</p></div>
    <div class="card pg-stage"><div style="margin-top:22px">${chips([['bridge', 'קורה וגשר'], ['rosette', 'רוזטה']], st.part, 'part')}</div><div id="sgDraw"></div></div>
    <div class="card" id="sgEd"></div>
    <div class="card" id="sgRes"></div>`;
  const dv = root.querySelector('#sgDraw'), ed = root.querySelector('#sgEd'), out = root.querySelector('#sgRes');
  const editor = () => st.part === 'bridge'
    ? `${chips([['quarter', 'רבע גשר (מד אחד)'], ['half', 'חצי גשר (2)'], ['full', 'גשר מלא (4)']], st.kind, 'kind')}${chips(Object.entries(MAT).map(([k, m]) => [k, m.name]), st.mat, 'mat')}
      ${slider('F', 'כוח בקצה F', ltr(`${num(st.F, 0)} N`), [0, 500], 1, st.F)}${slider('L', 'מרחק המד מהכוח L', ltr(`${num(st.L, 0)} mm`), [20, 400], 5, st.L)}${slider('h', 'עובי הקורה h', ltr(`${num(st.h, 1)} mm`), [1, 20], 0.5, st.h)}${slider('b', 'רוחב הקורה b', ltr(`${num(st.b, 0)} mm`), [5, 60], 1, st.b)}
      ${slider('GF', 'מקדם המד GF', ltr(num(st.GF, 2)), [1.8, 2.2], 0.01, st.GF)}${chips([[120, '120 Ω'], [350, '350 Ω']], st.R0, 'R0')}${chips([[2.5, 'עירור 2.5 V'], [5, '5 V'], [10, '10 V']], st.Vex, 'Vex')}`
    : `${chips(Object.entries(MAT).map(([k, m]) => [k, m.name]), st.mat, 'mat')}${slider('ea', 'εa (0°)', ltr(`${num(st.ea, 0)} µε`), [-1500, 1500], 10, st.ea)}${slider('eb', 'εb (45°)', ltr(`${num(st.eb, 0)} µε`), [-1500, 1500], 10, st.eb)}${slider('ec', 'εc (90°)', ltr(`${num(st.ec, 0)} µε`), [-1500, 1500], 10, st.ec)}`;
  const results = () => {
    const m = MAT[st.mat];
    if (st.part === 'rosette') {
      const r = rosette(st.ea * 1e-6, st.eb * 1e-6, st.ec * 1e-6, m.E * 1e3, m.nu);
      return `<div class="pg-max"><div><span>עיבורים ראשיים</span><b>${ltr(`ε1 = ${num(r.e1 * 1e6, 0)}, ε2 = ${num(r.e2 * 1e6, 0)} µε`)}</b></div><div><span>כיוון ε1 מ-a</span><b>${ltr(`θp = ${num(r.th, 1)}°`)}</b></div>
        <div><span>מאמצים ראשיים</span><b>${ltr(`σ1 = ${num(r.s1, 1)}, σ2 = ${num(r.s2, 1)} MPa`)}</b></div><div><span>עיבור גזירה מקסימלי</span><b>${ltr(`γmax = ${num(r.gmax * 1e6, 0)} µε`)}</b></div></div>
        <p class="small">מד אחד מודד עיבור בכיוון אחד בלבד. כשלא יודעים את כיווני המאמצים הראשיים, מדביקים רוזטה של שלושה מדים, ומחשבים מהם את העיבורים הראשיים ואת הכיוון, כמו ${go('mohr', '◯ מעגל Mohr')} אבל לעיבורים. אחר כך חוק הוק במאמץ מישורי נותן את המאמצים (${ltr('E = ' + m.E + ' GPa, ν = ' + m.nu)}).</p>
        <p class="small muted">רוזטה מלבנית (0°, 45°, 90°), מאמץ מישורי על פני החלק. המקור: ${SRC_SG}.</p>`;
    }
    const eps = epsCant(), d = dRR(st.GF, eps), vo = bridge(st.kind, st.GF, eps) * st.Vex * 1000, sig = m.E * 1e3 * eps;
    return `<div class="pg-max"><div><span>עיבור במד</span><b>${ltr(`ε = 6FL/(E·b·h²) = ${num(eps * 1e6, 0)} µε`)}</b></div><div><span>מאמץ בפני הקורה</span><b>${ltr(`σ = E·ε = ${num(sig, 1)} MPa`)}</b></div>
      <div><span>שינוי התנגדות</span><b>${ltr(`ΔR = GF·ε·R = ${num(d * st.R0 * 1000, 1)} mΩ`)}</b></div><div><span>מתח יציאה</span><b>${ltr(`Vo = ${num(vo, 3)} mV`)}</b></div></div>
      <p class="small">השינוי זעיר: ${ltr(`${num(d * 100, 3)}%`)} מההתנגדות. ${st.kind === 'quarter' ? 'ברבע גשר מד פעיל אחד, והיציאה בערך ' + ltr('GF·ε/4') + ' לכל וולט. בלי מד דמה, שינוי טמפרטורה נראה כמו עיבור, ולכן מוסיפים מד דמה (dummy) בזרוע הסמוכה.' : st.kind === 'half' ? 'בחצי גשר מד במתיחה ומד בלחיצה בזרועות סמוכות: היציאה כפולה, והשפעת הטמפרטורה מתבטלת כי היא זהה בשניהם.' : 'בגשר מלא ארבעה מדים פעילים: היציאה פי 4 מרבע גשר, הטמפרטורה מתבטלת, וזה המבנה של רוב תאי העומס (load cells).'}</p>
      <p class="small"><b>מה כדאי לנסות:</b> עבור מרבע גשר לגשר מלא ותראה את המתח מוכפל פי 4. הקטן את עובי הקורה: העיבור גדל בחזקה שנייה. העלה את מתח העירור: היציאה גדלה, אבל גם החימום של המדים.</p>
      <p class="small muted">GF של מדי נייר מתכת (foil) הוא בדרך כלל בערך 2, והערך המדויק מופיע על אריזת המדים. עיבור הקורה לפי תורת הקורות, במרחק L מהכוח. המקור לגשר: ${SRC_SG}.</p>`;
  };
  const refresh = (full = true) => {
    const m = MAT[st.mat]; dv.innerHTML = st.part === 'bridge' ? bridgeSvg(epsCant()) : rosetteSvg(rosette(st.ea * 1e-6, st.eb * 1e-6, st.ec * 1e-6, m.E * 1e3, m.nu)); out.innerHTML = results();
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  refresh();
  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act, v = b.dataset.v;
    if (act === 'part') { st.part = v; root.querySelectorAll('[data-act="part"]').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.v === v))); }
    else if (act === 'kind' || act === 'mat') st[act] = v; else if (act === 'R0' || act === 'Vex') st[act] = Number(v); else return;
    save(); refresh();
  });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['F', 'L', 'h', 'b', 'GF', 'ea', 'eb', 'ec'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
