// playground-heat.js: the playground's heat-transfer mode. Part 1: a wall of up to 4 layers between two
// fluids, the temperature profile through it, the heat flux and each resistance's share. Part 2: an
// insulated pipe or wire, heat loss against insulation thickness and the critical radius.
// Math: js/heat.js (tests/heat-cases.mjs).
import { wall, pipe, KMAT, HRANGE, SRC_HT } from './heat.js';
import { ltr, num, text, slider, chips, plot, COL } from './elec-ui.js';

const KEY = 'mh-pg-heat-v1';
const MCOL = { cu: '#b45309', al: '#94a3b8', steel: '#64748b', ss: '#a1a1aa', brick: '#b91c1c', ins: '#fde68a' };
const defaults = () => ({ part: 'wall', layers: [{ mat: 'brick', L: 200 }, { mat: 'ins', L: 50 }], lhin: Math.log10(8), lhout: Math.log10(25), Tin: 22, Tout: 2, r1: 3, ti: 2, kins: 'ins', lh: 1, Tp: 80, Ta: 20 });
let st = null;
function load() {
  st = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') { for (const k of Object.keys(st)) if (k !== 'layers' && typeof s[k] === typeof st[k] && (typeof s[k] !== 'number' || Number.isFinite(s[k]))) st[k] = s[k]; if (Array.isArray(s.layers) && s.layers.length >= 1 && s.layers.length <= 4 && s.layers.every((l) => l && KMAT[l.mat] && Number.isFinite(l.L))) st.layers = s.layers; } } catch (e) { /* ignore */ }
  if (!['wall', 'pipe'].includes(st.part)) st.part = 'wall'; if (!KMAT[st.kins]) st.kins = 'ins';
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
const W_ = () => wall({ layers: st.layers.map((l) => ({ mat: l.mat, L: l.L / 1000 })), hin: 10 ** st.lhin, hout: 10 ** st.lhout, Tin: st.Tin, Tout: st.Tout });

function wallSvg(w) {
  const W = 360, H = 200, x0 = 40, x1 = 320, film = 24, pt = 30, pb = 30, inner = x1 - x0 - 2 * film;
  const tot = st.layers.reduce((s, l) => s + Math.max(l.L, 4), 0), xs = [x0, x0 + film];
  st.layers.forEach((l) => xs.push(xs[xs.length - 1] + (Math.max(l.L, 4) / tot) * inner)); xs.push(x1);
  const Tmin = Math.min(st.Tin, st.Tout) - 2, Tmax = Math.max(st.Tin, st.Tout) + 2, Y = (T) => H - pb - ((T - Tmin) / (Tmax - Tmin)) * (H - pt - pb);
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="פרופיל הטמפרטורה בקיר">`;
  st.layers.forEach((l, i) => { s += `<rect x="${xs[i + 1].toFixed(1)}" y="${pt}" width="${(xs[i + 2] - xs[i + 1]).toFixed(1)}" height="${H - pt - pb}" fill="${MCOL[l.mat]}" fill-opacity="0.35" stroke="var(--border)"/>` + text((xs[i + 1] + xs[i + 2]) / 2, H - pb + 13, KMAT[l.mat].name, 'var(--muted)'); });
  s += text(x0 + film / 2, H - pb + 13, 'פנים', 'var(--muted)') + text(x1 - film / 2, H - pb + 13, 'חוץ', 'var(--muted)');
  // temperature line: flat in the fluid far away, then across each resistance
  const pts = [[x0 - 20, w.temps[0]], ...w.temps.map((T, i) => [xs[i], T]), [x1 + 20, w.temps[w.temps.length - 1]]];
  s += `<polyline points="${pts.map(([x, T]) => `${x.toFixed(1)},${Y(T).toFixed(1)}`).join(' ')}" fill="none" stroke="${COL.s}" stroke-width="2.5"/>`;
  w.temps.forEach((T, i) => { if (i > 0 && i < w.temps.length - 1) s += `<circle cx="${xs[i].toFixed(1)}" cy="${Y(T).toFixed(1)}" r="3" fill="${COL.s}"/>` + text(xs[i], Y(T) - 6, num(T, 1), COL.s); });
  s += text(x0 - 4, Y(st.Tin) - 6, `${num(st.Tin, 0)}°C`, '', 'start') + text(x1 + 4, Y(st.Tout) - 6, `${num(st.Tout, 0)}°C`, '', 'end');
  s += text(W / 2, 16, `q = ${num(w.q, 1)} W/m²`, COL.i);
  return s + '</svg>';
}
function pipeSvg(p) {
  const W = 360, H = 150, cx = 90, cy = 75, r2 = st.r1 + st.ti, k = 60 / Math.max(r2, 10);
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg" role="img" aria-label="צינור עם בידוד">`;
  s += `<circle cx="${cx}" cy="${cy}" r="${(r2 * k).toFixed(1)}" fill="${MCOL[st.kins]}" fill-opacity="0.45" stroke="var(--text)"/><circle cx="${cx}" cy="${cy}" r="${(st.r1 * k).toFixed(1)}" fill="${MCOL.steel}" stroke="var(--text)"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${(p.rcr * 1000 * k).toFixed(1)}" fill="none" stroke="${COL.s}" stroke-dasharray="4 3"/>`;
  s += text(230, 40, `r1 = ${num(st.r1, 1)} mm`, '', 'middle') + text(230, 60, `r2 = ${num(r2, 1)} mm`, '', 'middle') + text(230, 82, `r_cr = k/h = ${num(p.rcr * 1000, 1)} mm`, COL.s, 'middle') + text(230, 108, `Q = ${num(p.Q, 1)} W/m`, COL.i, 'middle');
  return s + '</svg>';
}

export function renderHeat(root) {
  load();
  root.innerHTML = `
    <div class="card pg-intro"><h2>🌡 מעבר חום</h2><p class="small muted">חום עובר כמו זרם חשמלי: הפרש הטמפרטורות הוא "המתח", וכל שכבה והסעה הן "נגדים" בטור (${ltr('R = L/k')} לשכבה, ${ltr('1/h')} להסעה). רוב הירידה בטמפרטורה קורית בנגד הגדול ביותר.</p></div>
    <div class="card pg-stage"><div style="margin-top:22px">${chips([['wall', 'קיר שכבות'], ['pipe', 'צינור ובידוד']], st.part, 'part')}</div><div id="htDraw"></div><div id="htPlot"></div></div>
    <div class="card" id="htEd"></div>
    <div class="card" id="htRes"></div>`;
  const dv = root.querySelector('#htDraw'), pv = root.querySelector('#htPlot'), ed = root.querySelector('#htEd'), out = root.querySelector('#htRes');
  const hLabel = (lh) => { const h = 10 ** lh, r = Object.values(HRANGE).find(([a, b]) => h >= a && h <= b); return `${num(h, h < 10 ? 1 : 0)} W/m²K${r ? ` (${r[2]})` : ''}`; };
  const editor = () => {
    if (st.part === 'pipe') return `${slider('r1', 'רדיוס חיצוני של הצינור או החוט', ltr(`${num(st.r1, 1)} mm`), [1, 100], 0.5, st.r1)}${slider('ti', 'עובי הבידוד', ltr(`${num(st.ti, 1)} mm`), [0, 100], 0.5, st.ti)}
      ${chips([['ins', 'בידוד (k 0.04)'], ['brick', 'חומר k 0.72']], st.kins, 'kins')}${slider('lh', 'הסעה בחוץ h', ltr(hLabel(st.lh)), [0.3, 2.4], 0.01, st.lh)}${slider('Tp', 'טמפרטורת הצינור', ltr(`${num(st.Tp, 0)} °C`), [30, 300], 1, st.Tp)}${slider('Ta', 'טמפרטורת הסביבה', ltr(`${num(st.Ta, 0)} °C`), [-20, 40], 1, st.Ta)}`;
    return `${st.layers.map((l, i) => `<div class="pg-layer"><h3 class="pg-h">שכבה ${i + 1}${st.layers.length > 1 ? ` <button class="chip" data-act="del" data-i="${i}">✕</button>` : ''}</h3>${chips(Object.entries(KMAT).map(([k, m]) => [k, m.name]), l.mat, `mat${i}`)}${slider(`L${i}`, 'עובי', ltr(`${num(l.L, 0)} mm`), [1, 300], 1, l.L)}</div>`).join('')}
      ${st.layers.length < 4 ? '<div class="chips"><button class="chip" data-act="add">＋ שכבה</button></div>' : ''}
      <h3 class="pg-h">סביבה</h3>${slider('lhin', 'הסעה בפנים h', ltr(hLabel(st.lhin)), [0.3, 4.3], 0.01, st.lhin)}${slider('lhout', 'הסעה בחוץ h', ltr(hLabel(st.lhout)), [0.3, 4.3], 0.01, st.lhout)}${slider('Tin', 'טמפרטורה בפנים', ltr(`${num(st.Tin, 0)} °C`), [-30, 300], 1, st.Tin)}${slider('Tout', 'טמפרטורה בחוץ', ltr(`${num(st.Tout, 0)} °C`), [-30, 300], 1, st.Tout)}`;
  };
  const results = () => {
    if (st.part === 'pipe') {
      const p = pipe({ r1: st.r1 / 1000, r2: (st.r1 + st.ti) / 1000, k: KMAT[st.kins].k, h: 10 ** st.lh, Ti: st.Tp, To: st.Ta }), p0 = pipe({ r1: st.r1 / 1000, r2: st.r1 / 1000, k: KMAT[st.kins].k, h: 10 ** st.lh, Ti: st.Tp, To: st.Ta });
      const worse = p.Q > p0.Q + 1e-9;
      return `<div class="pg-status ${worse ? 'warn' : 'good'}">${worse ? `הבידוד <b>מגדיל</b> את איבוד החום: ${ltr(`${num(p.Q, 1)} W/m`)} במקום ${ltr(`${num(p0.Q, 1)}`)} בלי בידוד. הרדיוס החיצוני קטן מהרדיוס הקריטי.` : `הבידוד חוסך ${ltr(`${num((1 - p.Q / p0.Q) * 100, 0)}%`)}: ${ltr(`${num(p.Q, 1)} W/m`)} במקום ${ltr(`${num(p0.Q, 1)}`)} בלי בידוד.`}</div>
        <p class="small">${ltr('R = ln(r2/r1)/(2πk) + 1/(h·2πr2)')}. בידוד מוסיף התנגדות הולכה, אבל גם מגדיל את שטח הפנים החיצוני, וההתנגדות של ההסעה קטנה. עד ${ltr('r_cr = k/h')} השפעת השטח חזקה יותר, ואיבוד החום דווקא עולה. בצינורות רגילים ${ltr('r1')} כבר גדול מ-${ltr('r_cr')} ואין בעיה, אבל בחוטי חשמל זה מועיל: הבידוד עוזר לפזר חום.</p>
        <p class="small muted">התנגדות דופן הצינור וההסעה בתוכו לא כלולות (הן קטנות בדרך כלל). המקור: ${SRC_HT}.</p>`;
    }
    const w = W_(), top = w.parts.reduce((m, p) => (p.pct > m.pct ? p : m), w.parts[0]);
    return `<div class="pg-max"><div><span>שטף חום</span><b>${ltr(`q = ΔT/ΣR = ${num(w.q, 1)} W/m²`)}</b></div><div><span>התנגדות כוללת</span><b>${ltr(`ΣR = ${num(w.Rt, 3)} m²K/W`)}</b></div></div>
      <table class="pg-table"><thead><tr><th>נגד</th><th>${ltr('R [m²K/W]')}</th><th>${ltr('ΔT')}</th><th>חלק</th></tr></thead><tbody>${w.parts.map((p) => `<tr><td>${p.name}</td><td>${ltr(num(p.R, 4))}</td><td>${ltr(`${num(p.dT, 1)}°`)}</td><td>${ltr(`${num(p.pct, 0)}%`)}</td></tr>`).join('')}</tbody></table>
      <p class="small">הנגד הגדול כאן הוא <b>${top.name}</b> (${ltr(`${num(top.pct, 0)}%`)}): שם רוב הירידה בטמפרטורה, ושם כדאי לשפר. שכבת מתכת כמעט לא משנה, כי ${ltr('k')} שלה גבוה פי אלפים מבידוד.</p>
      <p class="small"><b>מה כדאי לנסות:</b> מחק את הבידוד וראה את השטף קופץ. החלף הסעה חופשית במאולצת (מאוורר) והראה שבקיר מבודד זה כמעט לא משנה. שים רק שכבת אלומיניום: ההסעה היא הכול, ולכן לגוף קירור מוסיפים צלעות (שטח).</p>
      <p class="small muted">מצב יציב, חד-ממדי, ליחידת שטח, ${ltr('k')} קבוע. ערכי ${ltr('k')} כמו בשיעור ההולכה באפליקציה, וטווחי ${ltr('h')} טיפוסיים. המקור: ${SRC_HT}.</p>`;
  };
  const refresh = (full = true) => {
    if (st.part === 'wall') { dv.innerHTML = wallSvg(W_()); pv.innerHTML = ''; }
    else {
      const p = pipe({ r1: st.r1 / 1000, r2: (st.r1 + st.ti) / 1000, k: KMAT[st.kins].k, h: 10 ** st.lh, Ti: st.Tp, To: st.Ta }); dv.innerHTML = pipeSvg(p);
      const xs = [], ys = []; for (let i = 0; i <= 60; i++) { const t = (100 * i) / 60; xs.push(t); ys.push(pipe({ r1: st.r1 / 1000, r2: (st.r1 + t) / 1000, k: KMAT[st.kins].k, h: 10 ** st.lh, Ti: st.Tp, To: st.Ta }).Q); }
      const marks = [{ x: st.ti, label: `${num(p.Q, 1)} W/m`, col: COL.i }]; const tcr = p.rcr * 1000 - st.r1; if (tcr > 0 && tcr < 100) marks.push({ x: tcr, label: 'r_cr', col: COL.s });
      pv.innerHTML = plot({ xs, series: [{ ys, col: COL.i, label: 'Q [W/m]' }], units: { x: 'עובי בידוד [mm]', l: 'W/m' }, marks, H: 140 });
    }
    out.innerHTML = results();
    if (full) ed.innerHTML = editor();
    else { const tmp = document.createElement('div'); tmp.innerHTML = editor(); const nb = tmp.querySelectorAll('.pg-range b'); ed.querySelectorAll('.pg-range b').forEach((x, i) => { if (nb[i]) x.innerHTML = nb[i].innerHTML; }); }
  };
  refresh();
  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'part') { st.part = b.dataset.v; root.querySelectorAll('[data-act="part"]').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.v === st.part))); }
    else if (act === 'add') st.layers.push({ mat: 'steel', L: 5 });
    else if (act === 'del') st.layers.splice(Number(b.dataset.i), 1);
    else if (act === 'kins') st.kins = b.dataset.v;
    else if (act.startsWith('mat')) st.layers[Number(act.slice(3))].mat = b.dataset.v;
    else return;
    save(); refresh();
  });
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f, v = parseFloat(ev.target.value); if (!f || !Number.isFinite(v)) return;
    if (/^L\d$/.test(f)) st.layers[Number(f[1])].L = v; else if (f in st && typeof st[f] === 'number') st[f] = v; else return;
    save(); refresh(false);
  });
}
