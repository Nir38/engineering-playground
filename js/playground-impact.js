// playground-impact.js: the playground's impact-loading mode. A weight dropped from a height onto a rod or a
// beam, with an optional rubber pad: a drop animation, the impact factor, peak deflection, force and stress
// against the yield strength, and stress against drop height. Math: js/impact.js (tests/impact-cases.mjs).
import { impact, MEMBERS, SRC_IM } from './impact.js';
import { MATS } from './columns.js';
import { ltr, num, si, text, arrow, slider, chips, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-impact-v1';
const defaults = () => ({ member: 'ss', mat: 'steel', d: 30, L: 1000, W: 200, h: 50, pad: false, kp: 200, Sy: 250 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') for (const k of Object.keys(st)) if (typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; } catch (e) { /* ignore */ }
  if (!MEMBERS[st.member]) st.member = 'ss'; if (!MATS[st.mat]) st.mat = 'steel';
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const R = (o = {}) => impact({ member: st.member, d: st.d, L: st.L, E: MATS[st.mat].E / 1e6, W: st.W, h: st.h, kp: st.pad ? st.kp : 0, ...o });

// fall: 0..1 fraction of the drop still to go (1 = at rest at h); x: member deflection now [mm]
function drawing(r, fall = 0, x = r.dmax) {
  const W = 360, H = 230, bad = r.sigma > st.Sy, colM = bad ? COL.s : COL.v;
  const amp = Math.min(46, 8 + 30 * Math.min(1, r.dMember / 10)), sc = r.dMember > 0 ? amp / r.dMember : 0, xm = Math.max(-amp, Math.min(amp * 1.2, x * (r.keff / r.k) * sc));
  const hPix = 30 + Math.min(60, st.h * 0.6), bw = 34, bh = 24;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="משקולת נופלת על ${MEMBERS[st.member].name}">`;
  let contactY, cx;
  if (st.member === 'rod') {
    cx = 120; const top = 18, len = 110 + xm * 0.6, yb = top + 14 + len;
    s += `<rect x="${cx - 50}" y="${top}" width="100" height="10" fill="var(--muted)"/><line x1="${cx}" y1="${top + 10}" x2="${cx}" y2="${yb}" stroke="${colM}" stroke-width="9"/><rect x="${cx - 24}" y="${yb}" width="48" height="8" fill="${colM}"/>`;
    s += text(cx, yb + 26, 'המכה מותחת את המוט', 'var(--muted)', 'middle');
    // weight slides on the rod (collar) and hits the end plate
    const yTop = yb - hPix * fall; s += `<rect x="${cx - bw / 2 - 8}" y="${(yTop - bh).toFixed(1)}" width="${bw + 16}" height="${bh}" rx="3" fill="${COL.i}" opacity="0.85"/>`;
    if (st.pad) s += `<rect x="${cx - 22}" y="${yb - 6}" width="44" height="6" fill="${COL.p}"/>`;
    s += text(cx + 40, yTop - 6, `W = ${num(st.W, 0)} N`, '', 'start');
    if (fall > 0.05) s += arrow(cx - 46, yb - hPix * fall, cx - 46, yb, 'var(--muted)', 1.4, 5) + text(cx - 50, yb - hPix * fall / 2, `h = ${num(st.h, 0)}`, 'var(--muted)', 'end');
    return s + '</svg>';
  }
  const x0 = 40, x1 = 300, yb = 150, n = 40; cx = st.member === 'ss' ? (x0 + x1) / 2 : x1;
  let p = ''; for (let i = 0; i <= n; i++) { const u = i / n, X = x0 + (x1 - x0) * u; const shape = st.member === 'ss' ? (u <= 0.5 ? (3 * u - 4 * u ** 3) : (3 * (1 - u) - 4 * (1 - u) ** 3)) : (u * u * (3 - u)) / 2; p += `${X.toFixed(1)},${(yb + xm * shape).toFixed(1)} `; }
  s += `<polyline points="${p}" fill="none" stroke="${colM}" stroke-width="8" stroke-linecap="round"/>`;
  if (st.member === 'ss') s += `<polygon points="${x0},${yb + 4} ${x0 - 10},${yb + 20} ${x0 + 10},${yb + 20}" fill="none" stroke="var(--muted)" stroke-width="2"/><circle cx="${x1}" cy="${yb + 12}" r="7" fill="none" stroke="var(--muted)" stroke-width="2"/>`;
  else s += `<rect x="${x0 - 16}" y="${yb - 40}" width="12" height="80" fill="var(--muted)"/>`;
  contactY = yb + xm - 4;
  if (st.pad) { s += `<rect x="${cx - 18}" y="${(contactY - 6).toFixed(1)}" width="36" height="6" fill="${COL.p}"/>`; contactY -= 6; }
  const yTop = contactY - hPix * fall;
  s += `<rect x="${cx - bw / 2}" y="${(yTop - bh).toFixed(1)}" width="${bw}" height="${bh}" rx="3" fill="${COL.i}" opacity="0.85"/>` + text(cx + (st.member === 'cant' ? -bw / 2 - 6 : bw / 2 + 6), yTop - bh / 2 + 4, `W = ${num(st.W, 0)} N`, '', st.member === 'cant' ? 'end' : 'start');
  if (fall > 0.05) s += arrow(cx - bw / 2 - 10, contactY - hPix * fall, cx - bw / 2 - 10, contactY, 'var(--muted)', 1.4, 5);
  s += text(300, 200, 'שקיעה מרבית (מצויר מוגדל)', 'var(--muted)', 'end') + text(300, 218, `δmax = ${num(r.dMember, 2)} mm`, 'var(--muted)', 'end');
  return s + '</svg>';
}

export function renderImpact(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>⬇ עומס הלם</h2><p class="small muted">משקולת שנופלת על מוט או קורה מעמיסה הרבה יותר מהמשקל שלה. האנרגיה של הנפילה ${ltr('W·(h + δ)')} נאגרת כאנרגיה אלסטית ${ltr('½·k·δ²')}, ולכן הכוח הרגעי יכול להיות פי כמה וכמה מהמשקל. גם בלי גובה בכלל (עומס שמונח פתאום) הכוח כפול.</p></div>
    <div class="card pg-stage"><div style="margin-top:22px"><button class="btn" data-act="drop">⬇ שחרר את המשקולת</button></div><div id="imDraw"></div><div id="imPlot"></div></div>
    <div class="card" id="imEd"></div>
    <div class="card" id="imRes"></div>`;
  const dv = root.querySelector('#imDraw'), pv = root.querySelector('#imPlot'), ed = root.querySelector('#imEd'), out = root.querySelector('#imRes');
  let anim = 0;
  const editor = () => `${chips(Object.entries(MEMBERS).map(([k, v]) => [k, v.name]), st.member, 'member')}${chips(Object.entries(MATS).map(([k, v]) => [k, v.name]), st.mat, 'mat')}${chips([['0', 'בלי ריפוד'], ['1', 'עם ריפוד גומי']], st.pad ? '1' : '0', 'pad')}
    ${slider('W', 'משקל W', ltr(`${num(st.W, 0)} N`), [10, 2000], 10, st.W)}${slider('h', 'גובה נפילה h', ltr(`${num(st.h, 0)} mm`), [0, 500], 1, st.h)}${slider('d', 'קוטר המוט', ltr(`${num(st.d, 0)} mm`), [6, 80], 1, st.d)}${slider('L', 'אורך', ltr(`${num(st.L, 0)} mm`), [200, 3000], 10, st.L)}
    ${st.pad ? slider('kp', 'קשיחות הריפוד', ltr(`${num(st.kp, 0)} N/mm`), [20, 5000], 10, st.kp) : ''}${slider('Sy', 'Sy', ltr(`${num(st.Sy, 0)} MPa`), [100, 1000], 10, st.Sy)}`;
  const results = (r) => `<div class="pg-status ${r.sigma > st.Sy ? 'bad' : r.sigma > 0.7 * st.Sy ? 'warn' : 'good'}">${r.sigma > st.Sy ? `נכנע: ${ltr(`σmax = ${num(r.sigma, 0)} MPa > Sy`)}. החישוב האלסטי כבר לא תקף, והחלק יתעקם לצמיתות.` : `אלסטי: ${ltr(`σmax = ${num(r.sigma, 0)} MPa`)}, מקדם ביטחון ${ltr(num(st.Sy / r.sigma, 2))}.`}</div>
    <div class="pg-max"><div><span>מקדם ההלם</span><b>${ltr(`n = 1 + √(1 + 2h/δst) = ${num(r.n, 1)}`)}</b></div><div><span>כוח שיא</span><b>${ltr(`${si(r.P, 'N')} (פי ${num(r.P / st.W, 1)} מהמשקל)`)}</b></div>
      <div><span>שקיעה סטטית</span><b>${ltr(`δst = ${num(r.dst, 3)} mm`)}</b></div><div><span>מאמץ סטטי / בהלם</span><b>${ltr(`${num(r.sigmaSt, 1)} / ${num(r.sigma, 0)} MPa`)}</b></div></div>
    <p class="small">הנקודה החשובה: מקדם ההלם תלוי ביחס בין גובה הנפילה לשקיעה הסטטית. חלק קשיח שוקע מעט, ולכן "בולם" את האנרגיה במרחק קצר עם כוח עצום. לכן בהלם, דווקא גמישות מצילה: ריפוד גומי, קפיץ, או חלק ארוך ודק יותר. במוט, מוט ארוך יותר מקטין את המאמץ, כי יש יותר נפח שאוגר את האנרגיה.</p>
    <p class="small"><b>מה כדאי לנסות:</b> שים ${ltr('h = 0')}: המקדם 2 בדיוק (עומס פתאומי). עבור למוט: אותו משקל ואותו גובה נותנים מקדם הלם גדול בהרבה. הוסף ריפוד גומי וראה את המאמץ צונח. הגדל את קוטר המוט במוט: המאמץ בהלם יורד פחות ממה שהיית מצפה.</p>
    <p class="small muted">שיטת האנרגיה: המסה של המוט או הקורה מוזנחת, אין איבודים בפגיעה, והמשקולת נשארת צמודה. זו הערכה שמרנית (המאמץ האמיתי בדרך כלל נמוך יותר). מוט עגול, ${ltr('E')} לפי מסך הקריסה. המקור: ${SRC_IM}.</p>`;
  const refresh = (full = true) => {
    const r = R(); if (!anim) dv.innerHTML = drawing(r, 1, 0);
    const xs = [], s1 = [], s2 = []; for (let i = 0; i <= 50; i++) { const h = 500 * i / 50; xs.push(h); s1.push(R({ h, kp: 0 }).sigma); s2.push(R({ h, kp: st.kp }).sigma); }
    const top = Math.max(st.Sy * 2, r.sigma * 1.3, 1);
    pv.innerHTML = plot({ xs, series: [{ ys: s1.map((v) => Math.min(v, top)), col: COL.v, label: 'בלי ריפוד' }, { ys: s2.map((v) => Math.min(v, top)), col: COL.p, label: 'עם ריפוד', dash: '4 3' }, { ys: xs.map(() => st.Sy), col: COL.s, label: 'Sy', dash: '5 3', w: 1.2 }], units: { x: 'h [mm]', l: 'σmax [MPa]' }, marks: [{ x: st.h, label: 'עכשיו', col: COL.i }], H: 130 });
    out.innerHTML = results(r);
    if (full) ed.innerHTML = editor(); else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  const drop = () => {
    const r = R(), A = r.dmax - r.dst, phi = Math.asin(Math.min(1, r.dst / A)), tf = 0.25 + Math.min(0.5, Math.sqrt(st.h) * 0.03), t0 = performance.now(), id = ++anim;
    const step = (now) => {
      if (!root.isConnected || id !== anim) return;
      const t = (now - t0) / 1000;
      if (t < tf) dv.innerHTML = drawing(r, 1 - (t / tf) ** 2, 0);
      else { const tau = t - tf; dv.innerHTML = drawing(r, 0, r.dst + A * Math.sin(9 * tau - phi) * Math.exp(-0.9 * tau)); if (tau > 4) { anim = 0; dv.innerHTML = drawing(r, 0, r.dst); return; } }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  refresh();
  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'drop') { drop(); return; }
    if (!['member', 'mat', 'pad'].includes(b.dataset.act)) return;
    if (b.dataset.act === 'pad') st.pad = b.dataset.v === '1'; else st[b.dataset.act] = b.dataset.v;
    anim = 0; save(); refresh();
  });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!['W', 'h', 'd', 'L', 'kp', 'Sy'].includes(f)) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    st[f] = v; anim = 0; save(); refresh(false);
  });
}
