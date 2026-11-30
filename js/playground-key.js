// playground-key.js: the playground's key (keyway) mode. A parallel key between a shaft and a hub: a cross-section
// with the forces and the shear line, a side view of the key length, the shear and crushing safety factors, the
// length needed for a target safety factor, and n against key length. Math: js/key.js (tests/key-cases.mjs).
import { key, SRC_KY } from './key.js';
import { ltr, num, si, text, arrow, slider, plot, COL, go } from './elec-ui.js';

const KEY = 'mh-pg-key-v1';
const defaults = () => ({ T: 200, d: 40, w: 12, h: 8, l: 40, SyKey: 350, SyHub: 250, nT: 2 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const clamp = () => { st.w = Math.min(st.w, st.d * 0.6); st.h = Math.min(st.h, st.d * 0.5); };
const K = (o = {}) => key({ T: st.T, d: st.d, w: st.w, h: st.h, l: st.l, SyKey: st.SyKey, SyHub: st.SyHub, ...o });

function drawing(k) {
  const W = 360, H = 220, cx = 92, cy = 122, R = 58, Ro = 86, wp = (st.w / st.d) * 2 * R, hp = (st.h / st.d) * 2 * R;
  const cs = k.mode === 'shear' && k.ns < st.nT ? COL.s : 'var(--text)', cc = k.mode === 'crush' && k.nc < st.nT ? COL.s : COL.i;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="חתך של ציר, טבעת ושגם">`;
  s += `<circle cx="${cx}" cy="${cy}" r="${Ro}" fill="${COL.q}" opacity="0.18" stroke="${COL.q}"/><circle cx="${cx}" cy="${cy}" r="${R}" fill="${COL.v}" opacity="0.3" stroke="${COL.v}"/>`;
  s += `<rect x="${(cx - wp / 2).toFixed(1)}" y="${(cy - R - hp / 2).toFixed(1)}" width="${wp.toFixed(1)}" height="${hp.toFixed(1)}" fill="${cc}" opacity="0.85" stroke="var(--text)"/>`;
  s += `<line x1="${(cx - wp / 2 - 8).toFixed(1)}" y1="${cy - R}" x2="${(cx + wp / 2 + 8).toFixed(1)}" y2="${cy - R}" stroke="${cs}" stroke-width="2" stroke-dasharray="4 3"/>`;
  s += arrow(cx - wp / 2 - 26, cy - R - hp / 4, cx - wp / 2 - 2, cy - R - hp / 4, COL.s, 2.2, 6) + arrow(cx + wp / 2 + 26, cy - R + hp / 4, cx + wp / 2 + 2, cy - R + hp / 4, COL.s, 2.2, 6);
  s += text(cx, cy + 4, 'ציר', '', 'middle') + text(cx, cy + R + 18, 'טבעת (hub)', COL.q, 'middle') + text(cx - wp / 2 - 28, cy - R - hp / 4 - 6, 'F', COL.s, 'end');
  s += `<path d="M${cx + 30},${cy + 18} A 34 34 0 0 1 ${cx - 30},${cy + 18}" fill="none" stroke="${COL.p}" stroke-width="2"/>` + arrow(cx - 26, cy + 22, cx - 32, cy + 16, COL.p, 2, 6);
  // side view of the key
  const x0 = 200, x1 = 348, Lmax = Math.max(st.l, 1.5 * st.d) * 1.05, lp = ((x1 - x0) * st.l) / Lmax, y0 = 70, kh = 26;
  s += text(x0, 30, 'מבט צד על השגם', 'var(--muted)', 'start');
  s += `<rect x="${x0}" y="${y0}" width="${lp.toFixed(1)}" height="${kh}" rx="${kh / 2}" fill="${cc}" opacity="0.8" stroke="var(--text)"/><line x1="${x0}" y1="${y0 + kh / 2}" x2="${(x0 + lp).toFixed(1)}" y2="${y0 + kh / 2}" stroke="${cs}" stroke-width="2" stroke-dasharray="4 3"/>`;
  const x15 = x0 + ((x1 - x0) * 1.5 * st.d) / Lmax;
  s += `<line x1="${x15.toFixed(1)}" y1="${y0 - 10}" x2="${x15.toFixed(1)}" y2="${y0 + kh + 10}" stroke="var(--muted)" stroke-dasharray="3 3"/>` + text(x15, y0 + kh + 24, '1.5d', 'var(--muted)', 'middle');
  s += text(x0, y0 + kh + 24, `l = ${num(st.l, 0)} mm`, '', 'start');
  s += text(x1, 160, 'גזירה', '', 'end') + text(x0, 160, `n = ${num(k.ns, 2)}`, k.ns < st.nT ? COL.s : '', 'start') + text(x1, 182, 'מעיכה', '', 'end') + text(x0, 182, `n = ${num(k.nc, 2)}`, k.nc < st.nT ? COL.s : '', 'start');
  return s + '</svg>';
}

export function renderKey(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>🗝 שגם (key) בציר</h2><p class="small muted">השגם מעביר מומנט מהציר לגלגל או לטבעת. הוא נכשל באחת משתי דרכים: נגזר לאורך קו המגע בין הציר לטבעת (הקו המקווקו), או נמעך בצד שלו (מאמץ מגע). מתכננים כך שהוא ייכשל לפני הציר, כחלק זול ו"נתיך".</p></div>
    <div class="card pg-stage"><div id="kyDraw" style="margin-top:22px"></div><div id="kyPlot"></div></div>
    <div class="card" id="kyEd"></div>
    <div class="card" id="kyRes"></div>`;
  const dv = root.querySelector('#kyDraw'), pv = root.querySelector('#kyPlot'), ed = root.querySelector('#kyEd'), out = root.querySelector('#kyRes');
  const editor = () => `${slider('T', 'מומנט T', ltr(`${num(st.T, 0)} N·m`), [10, 2000], 5, st.T)}${slider('d', 'קוטר הציר d', ltr(`${num(st.d, 0)} mm`), [10, 100], 1, st.d)}${slider('w', 'רוחב השגם w', ltr(`${num(st.w, 0)} mm`), [2, 30], 1, st.w)}${slider('h', 'גובה השגם h', ltr(`${num(st.h, 0)} mm`), [2, 20], 1, st.h)}${slider('l', 'אורך השגם l', ltr(`${num(st.l, 0)} mm`), [5, 200], 1, st.l)}
    ${slider('SyKey', 'Sy של השגם', ltr(`${num(st.SyKey, 0)} MPa`), [150, 900], 10, st.SyKey)}${slider('SyHub', 'Sy של הטבעת', ltr(`${num(st.SyHub, 0)} MPa`), [100, 900], 10, st.SyHub)}${slider('nT', 'מקדם ביטחון נדרש', ltr(num(st.nT, 1)), [1, 4], 0.1, st.nT)}`;
  const results = (k) => {
    const need = Math.max(k.lShear(st.nT), k.lCrush(st.nT)), long = need > 1.5 * st.d;
    return `<div class="pg-status ${k.n >= st.nT ? 'good' : 'bad'}">${k.n >= st.nT ? `עומד: ${ltr(`n = ${num(k.n, 2)}`)}, הקובע הוא ${k.mode === 'shear' ? 'גזירה' : 'מעיכה'}.` : `לא עומד: ${ltr(`n = ${num(k.n, 2)} < ${num(st.nT, 1)}`)}, נכשל ב${k.mode === 'shear' ? 'גזירה' : `מעיכה${k.weak === 'hub' ? ' של הטבעת' : ''}`}.`}</div>
    <div class="pg-max"><div><span>כוח על השגם</span><b>${ltr(`F = 2T/d = ${si(k.F, 'N')}`)}</b></div><div><span>גזירה</span><b>${ltr(`τ = F/(w·l) = ${num(k.tau, 0)} MPa`)}</b></div>
      <div><span>מעיכה</span><b>${ltr(`σ = F/(l·h/2) = ${num(k.sc, 0)} MPa`)}</b></div><div><span>אורך נדרש</span><b>${ltr(`${num(need, 0)} mm (n = ${num(st.nT, 1)})`)}</b></div></div>
    ${long ? `<div class="pg-status warn">האורך הנדרש מעל ${ltr('1.5d')}. שגם ארוך מדי לא נושא אחיד, כי הציר מתפתל לאורכו. עדיף שני שגמים, ספליין (${ltr('spline')}), או ציר עבה יותר.</div>` : ''}
    <p class="small">בגזירה מחשבים עם ${ltr('Ssy = 0.577·Sy')}, ובמעיכה עם ${ltr('Sy')} של החומר החלש מבין השגם והטבעת. בשגם ריבועי מאותו חומר, המעיכה כמעט תמיד קובעת. לכן מחשבים את שניהם ולוקחים את הקטן.</p>
    <p class="small"><b>מה כדאי לנסות:</b> הגדל את קוטר הציר באותו מומנט: הכוח קטן. הורד את ה-${ltr('Sy')} של הטבעת (אלומיניום, ברזל יציקה): המעיכה בטבעת הופכת לקובעת. השווה ל-${go('pressfit', '⊙ התאמות')}, שמעבירות מומנט בחיכוך בלי שגם.</p>
    <p class="small muted">חלוקה אחידה של הכוח לאורך השגם, בלי ריכוזי מאמצים ובלי עייפות. חריץ השגם מחליש גם את הציר (ריכוז מאמצים), וזה נבדק בתכן הציר. גודל השגם לפי קוטר הציר נקבע בתקן (טבלאות). כאן הוא חופשי ללימוד. המקור: ${SRC_KY}.</p>`;
  };
  const refresh = (full = true) => {
    clamp(); const k = K(); dv.innerHTML = drawing(k);
    const Lm = Math.max(200, 2 * st.d), xs = [], a = [], b = []; const cap = Math.max(4, 2.5 * st.nT); for (let i = 0; i <= 60; i++) { const l = (Lm * i) / 60; xs.push(l); a.push(Math.min(cap, K({ l }).ns)); b.push(Math.min(cap, K({ l }).nc)); }
    pv.innerHTML = plot({ xs, series: [{ ys: a, col: COL.v, label: 'גזירה' }, { ys: b, col: COL.i, label: 'מעיכה' }, { ys: xs.map(() => st.nT), col: COL.s, label: 'נדרש', dash: '5 3', w: 1.2 }], units: { x: 'l [mm]', l: 'n' }, marks: [{ x: st.l, label: 'עכשיו', col: COL.p }], H: 130 });
    out.innerHTML = results(k);
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  refresh();
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['T', 'd', 'w', 'h', 'l', 'SyKey', 'SyHub', 'nT'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; save(); refresh(false);
  });
}
