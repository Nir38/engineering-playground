// playground.js: the "מגרש משחקים" tab. Stage 1: beams and supports, solved live.
// Build a beam with supports and loads, drag them along the beam, and see reactions,
// shear, moment and deflection update immediately. The solver is js/beam.js
// (checked against textbook tables in tests/beam-cases.mjs).
import { solveBeam, rectSection, bendingStress, REACTION_COUNT } from './beam.js';
import { esc } from './text.js';
import { renderPulleys, pulleyScene } from './playground-pulleys.js';
import { renderTruss, trussScene } from './playground-truss.js';
import { renderFluid, fluidScene } from './playground-fluid.js';
import { renderVib, vibScene } from './playground-vib.js';
import { renderAir } from './playground-air.js';
import { renderTunnel } from './playground-tunnel.js';
import { renderMohr } from './playground-mohr.js';
import { renderTol } from './playground-tol.js';
import { renderFat } from './playground-fat.js';
import { renderBuck } from './playground-buck.js';
import { renderMoody } from './playground-moody.js';
import { renderHunt } from './playground-hunt.js';
import { renderKt } from './playground-kt.js';
import { renderBolt } from './playground-bolt.js';
import { renderGears } from './playground-gears.js';
import { renderSprings } from './playground-springs.js';
import { renderShaft } from './playground-shaft.js';
import { renderFec } from './playground-fec.js';
import { renderTensile } from './playground-tensile.js';
import { renderHard } from './playground-hard.js';
import { renderGdt } from './playground-gdt.js';
import { renderBearing } from './playground-bearing.js';
import { renderVessel } from './playground-vessel.js';
import { renderHeat } from './playground-heat.js';
import { renderWeld } from './playground-weld.js';
import { renderFea } from './playground-fea.js';
import { renderPressfit } from './playground-pressfit.js';
import { renderSpc } from './playground-spc.js';
import { renderFourbar } from './playground-fourbar.js';
import { renderFmea } from './playground-fmea.js';
import { renderExpand } from './playground-expand.js';
import { renderGalv } from './playground-galv.js';
import { renderGauge } from './playground-gauge.js';
import { renderCam } from './playground-cam.js';
import { renderCool } from './playground-cool.js';
import { renderHx } from './playground-hx.js';
import { renderHertz } from './playground-hertz.js';
import { renderBelt } from './playground-belt.js';
import { renderClutch } from './playground-clutch.js';
import { renderBrayton } from './playground-brayton.js';
import { renderTwist } from './playground-twist.js';
import { renderCurved } from './playground-curved.js';
import { renderFly } from './playground-fly.js';
import { renderSecant } from './playground-secant.js';
import { renderOtto } from './playground-otto.js';
import { renderScrew } from './playground-screw.js';
import { renderImpact } from './playground-impact.js';
import { renderSnapfit } from './playground-snapfit.js';
import { renderKey } from './playground-key.js';
import { renderWhirl } from './playground-whirl.js';
import { renderSheet } from './playground-sheet.js';
import { renderMolding } from './playground-molding.js';
import { renderGlue } from './playground-glue.js';
import { renderCylinder } from './playground-cylinder.js';
import { renderClevis } from './playground-clevis.js';
import { renderBgroup } from './playground-bgroup.js';
import { renderCrack } from './playground-crack.js';
import { renderInertia } from './playground-inertia.js';
import { renderPlate } from './playground-plate.js';
import { renderModes } from './playground-modes.js';
import { renderDew } from './playground-dew.js';
import { renderCircuit } from './playground-circuit.js';
import { renderAC } from './playground-ac.js';
import { renderTrans } from './playground-trans.js';
import { renderXfmr } from './playground-xfmr.js';
import { render3ph } from './playground-3ph.js';
import { renderHome } from './playground-home.js';
import { renderWiring } from './playground-wiring.js';
import { renderFaults } from './playground-faults.js';
import { renderMotors } from './playground-motors.js';
import { renderPump } from './playground-pump.js';
import { renderAppliances } from './playground-appliances.js';
import { renderFbd } from './playground-fbd.js';
import { LABS, LAB_KEYS } from './playground-labs.js';
import { renderPid } from './playground-pid.js';
import { renderSaved } from './playground-saved.js';

const KEY = 'mh-pg-v1';
const W = 360, X0 = 34, X1 = 326, BY = 94; // canvas geometry (px in viewBox units)
const SUP_NAME = { pin: 'סמך נייח', roller: 'סמך גלגלת', fixed: 'ריתום', spring: 'סמך קפיץ' };

const TEMPLATES = [
  { id: 'ss', name: 'קורה פשוטה', make: () => ({ L: 6, supports: [S('pin', 0), S('roller', 6)], loads: [D(0, 6, 10, 10)] }) },
  { id: 'cant', name: 'זיז', make: () => ({ L: 4, supports: [S('fixed', 0)], loads: [P(4, 20, 270)] }) },
  { id: 'prop', name: 'זיז עם גלגלת', make: () => ({ L: 6, supports: [S('fixed', 0), S('roller', 6)], loads: [D(0, 6, 10, 10)] }) },
  { id: 'over', name: 'קורה עם שלוחה', make: () => ({ L: 6, supports: [S('pin', 0), S('roller', 4)], loads: [D(0, 4, 10, 10), P(6, 15, 270)] }) },
  { id: 'cont', name: 'קורה רציפה', make: () => ({ L: 8, supports: [S('pin', 0), S('roller', 4), S('roller', 8)], loads: [D(0, 8, 10, 10)] }) },
  { id: 'ff', name: 'ריתום משני הצדדים', make: () => ({ L: 6, supports: [S('fixed', 0), S('fixed', 6)], loads: [P(3, 20, 270)] }) },
  { id: 'tri', name: 'עומס משולש', make: () => ({ L: 6, supports: [S('pin', 0), S('roller', 6)], loads: [D(0, 6, 0, 12)] }) },
  { id: 'gerber', name: 'קורת גרבר (ציר)', make: () => ({ L: 6, supports: [S('fixed', 0), S('roller', 6)], hinges: [H(2)], loads: [D(0, 6, 10, 10)] }) },
  { id: 'spring', name: 'סמך קפיץ', make: () => ({ L: 6, supports: [S('pin', 0), S('roller', 6), S('spring', 3)], loads: [D(0, 6, 10, 10)] }) },
  { id: 'empty', name: 'ריק', make: () => ({ L: 6, supports: [], loads: [] }) },
];
let uid = 1;
function S(type, x) { return type === 'spring' ? { id: uid++, type, x, k: 1000 } : { id: uid++, type, x }; }
function H(x) { return { id: uid++, type: 'hinge', x }; }
function P(x, P, angle) { return { id: uid++, type: 'point', x, P, angle }; }
function D(a, b, w1, w2) { return { id: uid++, type: 'dist', a, b, w1, w2 }; }
function Mo(x, M) { return { id: uid++, type: 'moment', x, M }; }

const defaultScene = () => ({ ...TEMPLATES[0].make(), b: 100, h: 200, E: 200, sel: null });
let sc = null;
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.L > 0 && Array.isArray(s.supports) && Array.isArray(s.loads)) sc = s; } catch (e) { /* ignore */ }
  if (!sc) sc = defaultScene();
  if (!Array.isArray(sc.hinges)) sc.hinges = [];
  if (!Number.isFinite(sc.dT)) sc.dT = 0; if (!Number.isFinite(sc.dTg)) sc.dTg = 0; if (!(sc.alpha > 0)) sc.alpha = 12;
  uid = 1 + Math.max(0, ...sc.supports.map((e) => e.id), ...sc.loads.map((e) => e.id), ...sc.hinges.map((e) => e.id));
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(sc)); } catch (e) { /* ignore */ } };

// ---------- helpers ----------
const num = (n, d = 3) => {
  if (!Number.isFinite(n)) return '—';
  const a = Math.abs(n); if (a < 1e-7) return '0';
  const s = a >= 1000 ? n.toFixed(0) : a >= 100 ? n.toFixed(1) : a >= 10 ? n.toFixed(2) : n.toFixed(d);
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
};
const ltr = (s) => `<span class="ltr">${esc(s)}</span>`;
const step = () => (sc.L <= 12 ? 0.05 : 0.1);
const snap = (x) => Math.min(sc.L, Math.max(0, Math.round(x / step()) * step()));
const fix2 = (x) => Math.round(x * 1000) / 1000;
const X = (m) => X0 + ((X1 - X0) * m) / sc.L;
const all = () => [...sc.supports.map((e) => ['s', e]), ...sc.loads.map((e) => ['l', e])];
const find = (id) => sc.supports.find((e) => e.id === id) || sc.loads.find((e) => e.id === id) || (sc.hinges || []).find((e) => e.id === id);
function section() { const { I, EI } = rectSection(sc.b, sc.h, sc.E); return { I, EI }; }
function solve() {
  const { EI } = section();
  return solveBeam({ L: sc.L, EI, EA: sc.E * sc.b * sc.h, supports: sc.supports, hinges: sc.hinges || [], loads: sc.loads, thermal: thermalOf(sc) });
}
// E [GPa]·A [mm²] = kN; α is stored in 10⁻⁶ 1/°C, h in mm
export const thermalOf = (q) => (q.dT || q.dTg ? { dT: q.dT || 0, dTg: q.dTg || 0, alpha: (q.alpha || 12) * 1e-6, h: q.h / 1000 } : null);

// ---------- SVG pieces ----------
function arrow(x1, y1, x2, y2, cls, head = 7) {
  const a = Math.atan2(y2 - y1, x2 - x1), h1 = [x2 - head * Math.cos(a - 0.45), y2 - head * Math.sin(a - 0.45)], h2 = [x2 - head * Math.cos(a + 0.45), y2 - head * Math.sin(a + 0.45)];
  return `<line x1="${x1}" y1="${y1}" x2="${x2 - 0.6 * head * Math.cos(a)}" y2="${y2 - 0.6 * head * Math.sin(a)}" class="${cls}"/><polygon points="${x2},${y2} ${h1} ${h2}" class="${cls} pg-head"/>`;
}
const text = (x, y, s, cls = '', anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" class="pg-t ${cls}">${esc(s)}</text>`;
const hatch = (x1, y, x2) => { let s = `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" class="pg-ground"/>`; for (let x = x1 + 3; x <= x2; x += 6) s += `<line x1="${x}" y1="${y}" x2="${x - 5}" y2="${y + 6}" class="pg-ground"/>`; return s; };

function drawSupport(s) {
  const x = X(s.x); let g = '';
  if (s.type === 'spring') {
    let d = `M${x},${BY + 6} L${x},${BY + 9}`; for (let i = 0; i < 6; i++) d += ` L${x + (i % 2 ? -7 : 7)},${BY + 11 + i * 3.2}`;
    g = `<path d="${d} L${x},${BY + 31} L${x},${BY + 33}" class="pg-spring"/>${hatch(x - 14, BY + 33, x + 14)}<text x="${x + 10}" y="${BY + 24}" class="pg-t pg-tm">k</text>`;
  } else if (s.type === 'pin') {
    g = `<polygon points="${x},${BY + 6} ${x - 11},${BY + 25} ${x + 11},${BY + 25}" class="pg-sup"/>${hatch(x - 16, BY + 25, x + 16)}`;
  } else if (s.type === 'roller') {
    g = `<polygon points="${x},${BY + 6} ${x - 10},${BY + 20} ${x + 10},${BY + 20}" class="pg-sup"/><circle cx="${x - 5}" cy="${BY + 23.5}" r="3.2" class="pg-sup"/><circle cx="${x + 5}" cy="${BY + 23.5}" r="3.2" class="pg-sup"/>${hatch(x - 16, BY + 27, x + 16)}`;
  } else {
    const atL = s.x < 1e-9, atR = s.x > sc.L - 1e-9;
    if (atL || atR) {
      const wx = atL ? x - 2 : x + 2, dir = atL ? -1 : 1;
      g = `<line x1="${wx}" y1="${BY - 24}" x2="${wx}" y2="${BY + 24}" class="pg-wall"/>`;
      for (let y = BY - 22; y <= BY + 24; y += 6) g += `<line x1="${wx}" y1="${y}" x2="${wx + 6 * dir}" y2="${y - 5}" class="pg-ground"/>`;
    } else {
      g = `<rect x="${x - 7}" y="${BY - 15}" width="14" height="30" rx="2" class="pg-clamp"/>${hatch(x - 16, BY + 15, x + 16)}`;
    }
  }
  return `<g data-k="${s.id}" class="${sc.sel === s.id ? 'pg-sel' : ''}"><rect x="${x - 24}" y="${BY - 28}" width="48" height="64" rx="10" class="pg-hit"/>${g}</g>`;
}

function drawHinge(h) {
  const x = X(h.x);
  return `<g data-k="${h.id}" class="${sc.sel === h.id ? 'pg-sel' : ''}"><rect x="${x - 22}" y="${BY - 22}" width="44" height="44" rx="10" class="pg-hit"/><circle cx="${x}" cy="${BY}" r="6.5" class="pg-hinge"/></g>`;
}
function distScale() { return Math.max(1e-9, ...sc.loads.filter((l) => l.type === 'dist').map((l) => Math.max(Math.abs(l.w1), Math.abs(l.w2)))); }
function drawLoad(l) {
  const sel = sc.sel === l.id ? 'pg-sel' : '';
  if (l.type === 'point') {
    const t = (l.angle * Math.PI) / 180, dx = Math.cos(t), dy = -Math.sin(t), top = BY - 7;
    const len = sc.loads.some((q) => q.type === 'dist') ? 66 : 46; // reach above distributed loads and their labels
    const x = X(l.x); let x1, y1, x2, y2;
    if (dy > 0.01) { x2 = x; y2 = top; x1 = x - dx * len; y1 = top - dy * len; } else { x1 = x; y1 = top; x2 = x + dx * len; y2 = top + dy * len; }
    const lx = dy > 0.01 ? x1 : x2, ly = Math.min(y1, y2) - 6;
    return `<g data-k="${l.id}" class="${sel}"><circle cx="${x}" cy="${BY - 30}" r="26" class="pg-hit"/>${arrow(x1, y1, x2, y2, 'pg-load')}${sc.loads.some((q) => q.type === 'dist') ? text(Math.min(W - 40, lx + 6), Math.max(12, ly + 8), `${num(l.P)} kN`, 'pg-tl', 'start') : text(Math.min(W - 24, Math.max(24, lx)), Math.max(10, ly), `${num(l.P)} kN`, 'pg-tl')}</g>`; // beside the arrow when a distributed-load label sits above the beam
  }
  if (l.type === 'moment') {
    const x = X(l.x), r = 15, ccw = l.M >= 0;
    const arc = `<path d="M${x + r},${BY} A${r},${r} 0 1 0 ${x - r},${BY}" class="pg-load pg-nofill"/>`;
    const head = ccw ? arrow(x - r - 0.01, BY - 4, x - r, BY + 2, 'pg-load', 7) : arrow(x + r + 0.01, BY - 4, x + r, BY + 2, 'pg-load', 7);
    return `<g data-k="${l.id}" class="${sel}"><circle cx="${x}" cy="${BY - 6}" r="26" class="pg-hit"/>${arc}${head}${text(x, BY - r - 8, `${num(Math.abs(l.M))} kN·m ${ccw ? '↺' : '↻'}`, 'pg-tl')}</g>`;
  }
  // distributed
  const k = 34 / distScale(), xa = X(l.a), xb = X(l.b), top = BY - 7;
  const ha = 6 + Math.abs(l.w1) * k, hb = 6 + Math.abs(l.w2) * k;
  let g = `<polygon points="${xa},${top} ${xa},${top - ha} ${xb},${top - hb} ${xb},${top}" class="pg-dist"/>`;
  const n = Math.max(1, Math.round((xb - xa) / 22));
  for (let i = 0; i <= n; i++) {
    const x = xa + ((xb - xa) * i) / n, h = ha + ((hb - ha) * i) / n, w = l.w1 + ((l.w2 - l.w1) * i) / n;
    if (h > 8 && Math.abs(w) > 1e-9) g += w > 0 ? arrow(x, top - h, x, top, 'pg-load', 5) : arrow(x, top, x, top - h, 'pg-load', 5);
  }
  const lab = Math.abs(l.w1 - l.w2) < 1e-9 ? `${num(l.w1)} kN/m` : `${num(l.w1)} → ${num(l.w2)} kN/m`;
  g += text(Math.min(W - 40, Math.max(40, (xa + xb) / 2)), top - Math.max(ha, hb) - 5, lab, 'pg-tl');
  const handles = sc.sel === l.id ? `<g data-h="a"><circle cx="${xa}" cy="${top - ha}" r="22" class="pg-hit"/><circle cx="${xa}" cy="${top - ha}" r="5.5" class="pg-handle"/></g><g data-h="b"><circle cx="${xb}" cy="${top - hb}" r="22" class="pg-hit"/><circle cx="${xb}" cy="${top - hb}" r="5.5" class="pg-handle"/></g>` : '';
  return `<g data-k="${l.id}" class="${sel}"><rect x="${xa}" y="${top - Math.max(ha, hb)}" width="${Math.max(6, xb - xa)}" height="${Math.max(ha, hb)}" class="pg-hit"/>${g}${handles}</g>`;
}

function drawReactions(res) {
  if (res.status === 'mechanism') return '';
  let g = '';
  res.reactions.forEach((r) => {
    const x = X(r.x), lines = [];
    if (Math.abs(r.Ry) > 1e-9) { g += r.Ry > 0 ? arrow(x, BY + 66, x, BY + 36, 'pg-react') : arrow(x, BY + 36, x, BY + 66, 'pg-react'); lines.push(`Ry ${num(r.Ry)} kN`); }
    if (Math.abs(r.Rx) > 1e-9) { g += r.Rx > 0 ? arrow(x - 26, BY + 48, x - 8, BY + 48, 'pg-react', 6) : arrow(x + 26, BY + 48, x + 8, BY + 48, 'pg-react', 6); lines.push(`Rx ${num(r.Rx)} kN`); }
    if (r.type === 'fixed' && Math.abs(r.M) > 1e-9) lines.push(`M ${num(r.M)} kN·m`);
    lines.forEach((t, i) => (g += text(Math.min(W - 30, Math.max(30, x)), BY + 80 + 12 * i, t, 'pg-tr')));
  });
  return g;
}

function canvasSvg(res) {
  let s = `<svg viewBox="0 0 ${W} 232" class="pg-svg" id="pgCanvas" role="img" aria-label="הקורה עם הסמכים והעומסים">`;
  // length ruler
  const stepR = sc.L <= 8 ? 1 : sc.L <= 20 ? 2 : 5;
  const RY = BY + 122;
  s += `<line x1="${X0}" y1="${RY}" x2="${X1}" y2="${RY}" class="pg-ruler"/>`;
  for (let m = 0; m <= sc.L + 1e-9; m += stepR) s += `<line x1="${X(m)}" y1="${RY - 3}" x2="${X(m)}" y2="${RY + 3}" class="pg-ruler"/>`;
  s += text(X0, RY + 13, '0', 'pg-tm') + text(X1, RY + 13, `${num(sc.L)} m`, 'pg-tm');
  s += `<rect x="${X0}" y="${BY - 6}" width="${X1 - X0}" height="12" rx="2" class="pg-beam ${sc.dT > 0 ? 'pg-warm' : sc.dT < 0 ? 'pg-cool' : ''}"/>`;
  if (sc.dTg) { const hot = sc.dTg > 0 ? BY + 6 : BY - 6, cold = sc.dTg > 0 ? BY - 6 : BY + 6; s += `<line x1="${X0}" y1="${hot}" x2="${X1}" y2="${hot}" class="pg-hotline"/><line x1="${X0}" y1="${cold}" x2="${X1}" y2="${cold}" class="pg-coldline"/>`; }
  if (sc.dT || sc.dTg) s += text(X0, 12, `🌡 ${sc.dT ? `ΔT = ${sc.dT > 0 ? '+' : ''}${num(sc.dT)}°C` : ''}${sc.dT && sc.dTg ? ' · ' : ''}${sc.dTg ? `Tb − Tt = ${num(sc.dTg)}°C` : ''}`, 'pg-ttemp', 'start');
  s += sc.supports.map(drawSupport).join('') + (sc.hinges || []).map(drawHinge).join('') + (QUIZ ? '' : drawReactions(res)) + ['dist', 'moment', 'point'].map((t) => sc.loads.filter((l) => l.type === t).map(drawLoad).join('')).join('');
  return s + '</svg>';
}

function plot(points, key, scale, cls, unit, mul = 1) {
  const H = 96, mid = H / 2, amp = 36;
  const max = Math.max(1e-12, ...points.map((p) => Math.abs(p[key] * mul)));
  const y = (v) => mid - (v * mul * amp) / max;
  let path = `M${X(points[0].x)},${mid} ` + points.map((p) => `L${X(p.x).toFixed(2)},${y(p[key]).toFixed(2)}`).join(' ') + ` L${X(points[points.length - 1].x)},${mid} Z`;
  if (cls === 'pg-curve') path = 'M' + points.map((p) => `${X(p.x).toFixed(2)},${y(p[key]).toFixed(2)}`).join(' L');
  let s = `<svg viewBox="0 0 ${W} ${H}" class="pg-svg pg-plot">`;
  sc.supports.forEach((q) => (s += `<line x1="${X(q.x)}" y1="4" x2="${X(q.x)}" y2="${H - 4}" class="pg-guide"/>`));
  s += `<line x1="${X0}" y1="${mid}" x2="${X1}" y2="${mid}" class="pg-axis"/><path d="${path}" class="${cls}"/>`;
  // label the largest positive and negative values
  const hi = points.reduce((m, p) => (p[key] > m[key] ? p : m), points[0]), lo = points.reduce((m, p) => (p[key] < m[key] ? p : m), points[0]);
  [hi, lo].forEach((p, i) => {
    const v = p[key] * mul; if (Math.abs(v) < max * 0.02 || (i === 1 && hi === lo)) return;
    const yy = y(p[key]), ty = v > 0 ? Math.max(11, yy - 4) : Math.min(H - 3, yy + 12);
    s += text(Math.min(W - 30, Math.max(30, X(p.x))), ty, `${num(v)} ${unit}`, 'pg-tv');
  });
  return s + '</svg>';
}

// ---------- panels ----------
function mechanismHint() {
  const r = sc.supports.reduce((n, s) => n + REACTION_COUNT[s.type], 0), h = (sc.hinges || []).length;
  if (!sc.supports.length) return 'אין סמכים. הוסף סמך נייח וסמך גלגלת, או ריתום.';
  if (r < 3 + h) return `יש ${r} תגובות, וצריך לפחות ${3 + h}: שלוש משוואות שיווי משקל${h ? ` ועוד משוואה לכל ציר פנימי (M = 0 בציר, ${h} צירים)` : ''}.`;
  if (!sc.supports.some((s) => s.type === 'pin' || s.type === 'fixed')) return 'אין ריסון אופקי: גלגלות וקפיצים לא מונעים החלקה. החלף אחד מהם לסמך נייח.';
  if (h) return 'הצירים יוצרים חלק שיכול להסתובב: כל קטע בין צירים צריך מספיק סמכים כדי לעמוד בעצמו (או להישען על קטע יציב).';
  return 'יש מספיק תגובות, אבל הן מסודרות כך שהקורה יכולה לזוז או להסתובב (למשל שני סמכים באותה נקודה).';
}

function thermalNote(res) {
  const restrained = sc.supports.filter((q) => q.type === 'pin' || q.type === 'fixed').length >= 2;
  const parts = [];
  if (sc.dT) parts.push(restrained ? `הקורה מרוסנת בשני הצדדים ולא יכולה להתארך, ולכן נוצר כוח צירי ${ltr('N = −EAαΔT')} (בחימום: לחיצה).` : `לפחות צד אחד חופשי לזוז אופקית (גלגלת), ולכן הקורה מתארכת ב-${ltr(`αΔT·L = ${num((sc.alpha * 1e-6 * sc.dT * sc.L) * 1000)} mm`)} בלי כוח.`);
  if (sc.dTg) parts.push(`הפרש הטמפרטורה יוצר עקמומיות חופשית ${ltr('κ = αΔT/h')}. בקורה מסוימת היא רק מכופפת (בלי מאמץ), ובקורה לא מסוימת הסמכים מתנגדים ונוצר מומנט.`);
  return parts.join(' ');
}
function resultsHtml(res) {
  if (res.status === 'mechanism') {
    return `<div class="pg-status bad">⚠ מנגנון: המבנה לא יציב</div><p class="small">${esc(mechanismHint())}</p>`;
  }
  const { I } = section();
  const status = res.degree === 0
    ? `<div class="pg-status good">✓ מסוים סטטית: ${res.r} תגובות, ${3 + res.h} משוואות</div>${res.h ? `<p class="small muted">כל ציר פנימי מוסיף משוואה: M = 0 בציר.</p>` : ''}`
    : `<div class="pg-status warn">לא מסוים סטטית מדרגה ${res.degree}</div><p class="small muted">${res.r} תגובות מול ${3 + res.h} משוואות${res.h ? ' (3 + צירים)' : ''}. הפותר משתמש גם בגמישות הקורה${sc.supports.some((q) => q.type === 'spring') ? ' ובקשיחות הקפיצים' : ''} (אלמנטים סופיים).</p>`;
  const reacts = res.reactions.map((r) => {
    const parts = [`Ry = ${num(r.Ry)} kN`];
    if (r.type === 'pin' || r.type === 'fixed') parts.push(`Rx = ${num(r.Rx)} kN`);
    if (r.type === 'spring') parts.push(`δ = ${num((1000 * r.Ry) / r.k)} mm`);
    if (r.type === 'fixed') parts.push(`M = ${num(r.M)} kN·m`);
    return `<li>${esc(SUP_NAME[r.type])} ב-${ltr(`x = ${num(r.x)} m`)}: ${parts.map(ltr).join(' · ')}</li>`;
  }).join('');
  const Mabs = Math.max(Math.abs(res.Mpos), Math.abs(res.Mneg));
  const sigma = bendingStress(Mabs, sc.h, I);
  const dm = res.dmax.v * 1000;
  const pts = res.diag;
  return `${status}
    <h3 class="pg-h">כוחות תגובה</h3><ul class="pg-list">${reacts}</ul>
    <div class="pg-max">
      <div><span>|V| מקסימלי</span><b>${ltr(`${num(Math.abs(res.Vmax.V))} kN`)}</b></div>
      <div><span>M חיובי מקסימלי</span><b>${ltr(`${num(res.Mpos)} kN·m`)}</b></div>
      <div><span>M שלילי מקסימלי</span><b>${ltr(`${num(res.Mneg)} kN·m`)}</b></div>
      <div><span>מאמץ כפיפה מקסימלי</span><b>${ltr(`${num(sigma)} MPa`)}</b></div>
      <div><span>שקיעה מקסימלית</span><b>${ltr(`${num(Math.abs(dm))} mm`)}</b></div>
      <div><span>מיקום השקיעה</span><b>${ltr(`x = ${num(res.dmax.x)} m`)}</b></div>
      ${Math.abs(res.Nmax) > 1e-6 ? `<div><span>כוח צירי N ${res.Nmax < 0 ? '(לחיצה)' : '(מתיחה)'}</span><b>${ltr(`${num(res.Nmax)} kN`)}</b></div><div><span>מאמץ כולל ${ltr('|N|/A + Mc/I')}</span><b>${ltr(`${num((Math.abs(res.Nmax) * 1000) / (sc.b * sc.h) + sigma)} MPa`)}</b></div>` : ''}
    </div>
    <h3 class="pg-h">כוח גזירה V ${ltr('[kN]')}</h3>${plot(pts, 'V', 1, 'pg-area-v', 'kN')}
    <h3 class="pg-h">מומנט כפיפה M ${ltr('[kN·m]')}</h3>${plot(pts, 'M', 1, 'pg-area-m', 'kN·m')}
    ${Math.abs(res.Nmax) > 1e-6 ? `<h3 class="pg-h">כוח צירי N ${ltr('[kN]')}</h3>${plot(pts, 'N', 1, 'pg-area-n', 'kN')}` : ''}
    ${sc.dT || sc.dTg ? `<p class="small">🌡 ${thermalNote(res)}</p>` : ''}
    <h3 class="pg-h">קו הכפיפה ${ltr('[mm]')} <span class="muted small">(מוגדל לתצוגה)</span></h3>${plot(res.defl, 'v', 1, 'pg-curve', 'mm', 1000)}
    <p class="small muted">מוסכמה: כוח כלפי מעלה חיובי, מומנט נגד כיוון השעון חיובי. M חיובי = כפיפה "מחייכת" (sagging). V = סכום הכוחות כלפי מעלה משמאל לחתך.</p>`;
}

const field = (f, label, v, unit, stepv = 'any') => `<label><span>${esc(label)} ${unit ? ltr(`[${unit}]`) : ''}</span><input type="number" inputmode="decimal" step="${stepv}" data-f="${f}" value="${fix2(v)}"></label>`;
function editorHtml() {
  const e = sc.sel != null ? find(sc.sel) : null;
  if (!e) {
    const { I, EI } = section();
    return `<h3 class="pg-h">הקורה</h3><div class="pg-form">
      ${field('L', 'אורך', sc.L, 'm')}${field('E', 'מודול אלסטיות', sc.E, 'GPa')}
      ${field('b', 'רוחב החתך b', sc.b, 'mm')}${field('h', 'גובה החתך h', sc.h, 'mm')}</div>
      <p class="small muted" id="pgSec">חתך מלבני: ${ltr(`I = bh³/12 = ${num(I / 1e4)} cm⁴`)} · ${ltr(`EI = ${num(EI)} kN·m²`)}. פלדה 200, אלומיניום 70 GPa.</p>
      <h3 class="pg-h">🌡 טמפרטורה</h3>
      <div class="pg-form">${field('dT', 'שינוי אחיד ΔT', sc.dT, '°C')}${field('dTg', 'הפרש Tb − Tt', sc.dTg, '°C')}${field('alpha', 'מקדם התפשטות α', sc.alpha, '10⁻⁶/°C')}</div>
      <div class="chips">${[['steel', 'פלדה (200 GPa, 12)'], ['al', 'אלומיניום (69 GPa, 23)'], ['cu', 'נחושת (110 GPa, 17)']].map(([v, t]) => `<button class="chip" data-mat="${v}">${t}</button>`).join('')}</div>
      <p class="small muted">ΔT מאריך או מקצר את כל הקורה. Tb − Tt חיובי = התחתית חמה יותר, והקורה רוצה להתכופף. ערכי α בקירוב (Callister).</p>
      <p class="small muted">טיפ: לחץ על רכיב כדי לערוך אותו, וגרור אותו לאורך הקורה.</p>`;
  }
  const del = '<button class="btn pg-del" data-act="del">🗑 מחק</button>';
  const chips = (items, cur, act) => `<div class="chips">${items.map(([v, t]) => `<button class="chip" data-act="${act}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${t}</button>`).join('')}</div>`;
  if (e.type === 'hinge') {
    return `<h3 class="pg-h">ציר פנימי</h3><div class="pg-form">${field('x', 'מיקום', e.x, 'm', step())}</div>
      <p class="small muted">מחבר שני חלקי קורה בלי להעביר מומנט: M = 0 בציר, אבל כוח גזירה עובר. כל ציר מוסיף משוואה, ולכן מוריד את דרגת אי-המסוימות באחת. בגשרים: "קורת גרבר".</p>${del}`;
  }
  if (e.type in REACTION_COUNT) {
    return `<h3 class="pg-h">${esc(SUP_NAME[e.type])}</h3>${chips(Object.entries(SUP_NAME), e.type, 'stype')}
      <div class="pg-form">${field('x', 'מיקום', e.x, 'm', step())}${e.type === 'spring' ? field('k', 'קשיחות k', e.k, 'kN/m') : ''}</div>
      <p class="small muted">${e.type === 'pin' ? 'סמך נייח: מונע תזוזה אופקית ואנכית, מאפשר סיבוב. 2 תגובות.' : e.type === 'roller' ? 'סמך גלגלת: מונע רק תזוזה אנכית. תגובה אחת.' : e.type === 'spring' ? 'סמך קפיץ: תגובה אנכית R = k·δ שתלויה בשקיעה. k גדול מאוד = גלגלת, k קטן = כמעט בלי סמך. מתאים לקרקע, לגומי או לקורה שנשענת על קורה אחרת.' : 'ריתום: מונע תזוזה וסיבוב. 3 תגובות (כולל מומנט).'}</p>${del}`;
  }
  if (e.type === 'point') {
    return `<h3 class="pg-h">כוח נקודתי</h3><div class="pg-form">${field('P', 'גודל', e.P, 'kN')}${field('x', 'מיקום', e.x, 'm', step())}${field('angle', 'זווית מציר x', e.angle, '°', 5)}</div>
      ${chips([[270, '↓'], [90, '↑'], [315, '↘'], [225, '↙'], [0, '→'], [180, '←']], e.angle, 'angle')}${del}`;
  }
  if (e.type === 'moment') {
    return `<h3 class="pg-h">מומנט מרוכז</h3><div class="pg-form">${field('Mabs', 'גודל', Math.abs(e.M), 'kN·m')}${field('x', 'מיקום', e.x, 'm', step())}</div>
      ${chips([[1, '↺ נגד השעון'], [-1, '↻ עם השעון']], e.M >= 0 ? 1 : -1, 'mdir')}${del}`;
  }
  return `<h3 class="pg-h">עומס מפורס</h3><div class="pg-form">${field('w1', 'עוצמה בהתחלה', e.w1, 'kN/m')}${field('w2', 'עוצמה בסוף', e.w2, 'kN/m')}${field('a', 'התחלה', e.a, 'm', step())}${field('b', 'סוף', e.b, 'm', step())}</div>
    ${chips([['u', 'אחיד'], ['t1', 'משולש ↗'], ['t2', 'משולש ↘']], Math.abs(e.w1 - e.w2) < 1e-9 ? 'u' : '', 'dshape')}
    <p class="small muted">גרור את העיגולים כדי לשנות התחלה וסוף. שקול: ${ltr(`${num(((e.w1 + e.w2) / 2) * Math.abs(e.b - e.a))} kN`)}.</p>${del}`;
}

// ---------- view ----------
const MODE_KEY = 'mh-pg-mode';
// two categories; each mode belongs to one. A category with no modes yet is not shown.
const CATS = [
  { id: 'mech', name: '🏗️ חוזק ומבנים', modes: [['beam', '🏗️ קורות'], ['truss', '△ מסבכים'], ['fbd', '✎ גוף חופשי'], ['mohr', '◯ מעגל Mohr'], ['kt', '✱ ריכוזי מאמץ'], ['hertz', '● מאמצי מגע'], ['fat', '⟳ עייפות'], ['crack', '⚡ גידול סדק'], ['impact', '⬇ עומס הלם'], ['buck', '⇩ קריסה'], ['secant', '⇘ עומס אקסצנטרי'], ['twist', '⟳ פיתול דק דופן'], ['curved', '⊂ קורות מעוקלות'], ['vessel', '🛢 מכלי לחץ'], ['plate', '◯ לוח עגול'], ['vm', '⊕ מאמץ משולב'], ['fea', '▦ FEA'], ['gauge', '〰 מדי מעוות']] },
  { id: 'mach', name: '🔩 רכיבי מכונות', modes: [['shaft', '⌀ תכן ציר'], ['key', '🗝 שגם בציר'], ['whirl', '🌀 מהירות קריטית'], ['bearing', '◎ מיסבים'], ['gears', '⚙ גלגלי שיניים'], ['inertia', '⚙ מנוע ותמסורת'], ['belt', '➰ רצועות'], ['clutch', '◉ מצמדים ובלמים'], ['fly', '◍ גלגל תנופה'], ['bolt', '🔩 מחבר מוברג'], ['clevis', '📎 חיבור פין'], ['bgroup', '⁘ קבוצת ברגים'], ['screw', '🔧 בורג הנעה'], ['snap', '🧷 תפס פלסטיק'], ['weld', '🔥 ריתוך'], ['glue', '🧴 הדבקה'], ['pressfit', '⊙ התאמות'], ['springs', '🌀 קפיצים'], ['fourbar', '⟲ מנגנון 4 חוליות'], ['imatch', '⚙ סרוו והתאמת אינרציה'], ['cam', '◔ זיזים'], ['pulley', '🪢 גלגלות']] },
  { id: 'qual', name: '📐 תכן ואיכות', modes: [['tol', '📏 טולרנסים'], ['sheet', '📐 כיפוף פח'], ['mold', '🧪 הזרקת פלסטיק'], ['gdt', '⌖ GD&T מיקום'], ['spc', '📊 SPC ו-Cpk'], ['grr', '📏 Gage R&R'], ['fmea', '⚠ FMEA'], ['hunt', '🔍 ציד טעויות']] },
  { id: 'flow', name: '💧 זורמים, חום ורטט', modes: [['fluid', '💧 נוזלים'], ['moody', '〽 Moody'], ['hcyl', '🛢 צילינדר הידראולי'], ['heat', '🌡 מעבר חום'], ['cool', '🔌 קירור אלקטרוניקה'], ['lumped', '⏳ קירור חלק'], ['hx', '⇄ מחליף חום'], ['dew', '💧 נקודת טל'], ['brayton', '✈ טורבינת גז'], ['otto', '🚗 מנוע בוכנה'], ['air', '✈ כנף'], ['tunnel', '🌬 מנהרת רוח'], ['vib', '〰 רטט'], ['modes', '〰 אופני קורה']] },
  { id: 'mat', name: '🔬 חומרים', modes: [['tensile', '📈 ניסוי מתיחה'], ['fec', '🔥 ברזל-פחמן'], ['hard', '💎 קשיות והקשיה'], ['expand', '🌡 התפשטות תרמית'], ['galv', '⚡ קורוזיה גלוונית'], ['ashby', '⚖️ בחירת חומר']] },
  { id: 'ctrl', name: '🎛️ בקרה', modes: [['pid', '🎛 בקר PID'], ['poles', '📍 קטבים'], ['digital', '⏱ דגימה'], ['motion', '📈 פרופיל תנועה'], ['r2r', '🔁 Run-to-Run']] },
  { id: 'optic', name: '🔦 אופטיקה ולייזרים', modes: [['lens', '🔍 עדשה'], ['gbeam', '🔦 מיקוד קרן'], ['lproc', '✨ עיבוד בלייזר'], ['lsafe', '🥽 בטיחות לייזר'], ['interf', '〰 אינטרפרומטר']] },
  { id: 'chip', name: '💾 שבבים', modes: [['diode', '➡ דיודה'], ['mosfet', '🔲 MOSFET'], ['litho', '🔆 ליתוגרפיה'], ['yield', '🟢 תשואה'], ['sem', '🔬 קרן אלקטרונים']] },
  { id: 'elec', name: '⚡ חשמל', modes: [['circ', '⚡ מעגלים ומולטימטר'], ['ac', '〜 AC'], ['trans', '⏱ מעברים'], ['xfmr', '🔁 שנאי'], ['three', '⚡⚡⚡ תלת-פאזי'], ['home', '🏠 לוח ודירה'], ['wiring', '🔌 חיבורים'], ['faults', '🔍 איתור תקלות'], ['motors', '⚙ מנועים'], ['battery', '🔋 סוללה'], ['pump', '💧 משאבה'], ['appl', '🧊 מכשירים']] },
];
const ALL_MODES = CATS.flatMap((c) => c.modes.map(([id]) => id));
const catOf = (m) => CATS.find((c) => c.modes.some(([id]) => id === m)) || CATS[0];
// picker: a bar with the current tool; tapping it opens scrolling category cards and a honeycomb of tools
const HUE = { mech: 200, mach: 28, qual: 265, flow: 190, mat: 330, ctrl: 160, optic: 48, chip: 230, elec: 12 };
const splitLabel = (label) => { const m = String(label).match(/^(\S+)\s+(.*)$/); return m ? [m[1], m[2]] : ['•', label]; };
const catName = (c) => splitLabel(c.name)[1];
const catCards = (sel) => CATS.filter((c) => c.modes.length).map((c) => `<button class="pg-cat" data-cat="${c.id}" aria-pressed="${sel === c.id}" style="--h:${HUE[c.id] ?? 170}"><span class="pc-ico">${splitLabel(c.name)[0]}</span><b>${catName(c)}</b><span class="pc-n">${c.modes.length} כלים</span></button>`).join('');
const hive = (catId, mode) => { const c = CATS.find((x) => x.id === catId) || catOf(mode); return c.modes.map(([id, label]) => { const [ico, txt] = splitLabel(label); return `<button class="pg-mode hex" data-mode="${id}" aria-pressed="${id === mode}" style="--h:${HUE[c.id] ?? 170}"><span class="hx-ico">${ico}</span><span class="hx-t">${txt}</span></button>`; }).join(''); };
const currentBar = (mode) => { const c = catOf(mode), [ico, txt] = splitLabel((c.modes.find(([id]) => id === mode) || ['', ''])[1]); return `<span class="pcur-hex" style="--h:${HUE[c.id] ?? 170}">${ico}</span><span class="grow"><span class="pcur-cat">${catName(c)}</span><b>${txt}</b></span><span class="pcur-sw">החלף כלי <i>▾</i></span>`; };
let QUIZ = false; // question mode: draw the scene without the answers
const HIST = {}; // undo history per mode, kept while the app is open
export function renderPlayground(page, ctx) {
  ctx.setTitle('מגרש משחקים');
  let mode = 'beam';
  try { const m = localStorage.getItem(MODE_KEY); mode = ALL_MODES.includes(m) ? m : 'beam'; } catch (e) { /* ignore */ }
  page.innerHTML = `<div id="pgRoot"><div class="pg-head"><button class="pg-current" aria-expanded="false"></button><div class="pg-panel" hidden><div class="pg-cats"></div><div class="pg-modes pg-hive"></div></div><div class="pg-undo"><button class="btn" id="pgRedo" disabled aria-label="חזור על הפעולה" title="חזור">↷</button><button class="btn" id="pgUndo" disabled aria-label="בטל את הפעולה האחרונה" title="בטל">↶</button></div></div><div id="pgBody"></div><div id="pgTrivia"></div><div id="pgSaved"></div></div>`;
  const root = page.querySelector('#pgRoot'); // listeners live on this node, which is replaced when the route changes
  const undoBox = root.querySelector('.pg-undo'); // kept by reference: each mode's drawing card gets it in its corner
  let body = page.querySelector('#pgBody');
  const show = () => {
    page.querySelector('.pg-current').innerHTML = currentBar(mode);
    setPanel(false);
    const fresh = body.cloneNode(false); body.replaceWith(fresh); body = fresh; // drop old listeners
    if (mode === 'pulley') renderPulleys(fresh, ctx); else if (mode === 'truss') renderTruss(fresh, ctx); else if (mode === 'fluid') renderFluid(fresh, ctx); else if (mode === 'vib') renderVib(fresh, ctx); else if (mode === 'fbd') renderFbd(fresh, ctx); else if (mode === 'air') renderAir(fresh, ctx); else if (mode === 'tunnel') renderTunnel(fresh, ctx); else if (mode === 'mohr') renderMohr(fresh, ctx); else if (mode === 'tol') renderTol(fresh, ctx); else if (mode === 'fat') renderFat(fresh, ctx); else if (mode === 'buck') renderBuck(fresh, ctx); else if (mode === 'moody') renderMoody(fresh, ctx); else if (mode === 'hunt') renderHunt(fresh, ctx); else if (mode === 'kt') renderKt(fresh, ctx); else if (mode === 'bolt') renderBolt(fresh, ctx); else if (mode === 'gears') renderGears(fresh, ctx); else if (mode === 'springs') renderSprings(fresh, ctx); else if (mode === 'shaft') renderShaft(fresh, ctx); else if (mode === 'fec') renderFec(fresh, ctx); else if (mode === 'tensile') renderTensile(fresh, ctx); else if (mode === 'hard') renderHard(fresh, ctx); else if (mode === 'gdt') renderGdt(fresh, ctx); else if (mode === 'bearing') renderBearing(fresh, ctx); else if (mode === 'vessel') renderVessel(fresh, ctx); else if (mode === 'heat') renderHeat(fresh, ctx); else if (mode === 'weld') renderWeld(fresh, ctx); else if (mode === 'fea') renderFea(fresh, ctx); else if (mode === 'pressfit') renderPressfit(fresh, ctx); else if (mode === 'spc') renderSpc(fresh, ctx); else if (mode === 'fourbar') renderFourbar(fresh, ctx); else if (mode === 'fmea') renderFmea(fresh, ctx); else if (mode === 'expand') renderExpand(fresh, ctx); else if (mode === 'galv') renderGalv(fresh, ctx); else if (mode === 'gauge') renderGauge(fresh, ctx); else if (mode === 'cam') renderCam(fresh, ctx); else if (mode === 'cool') renderCool(fresh, ctx); else if (mode === 'hx') renderHx(fresh, ctx); else if (mode === 'hertz') renderHertz(fresh, ctx); else if (mode === 'belt') renderBelt(fresh, ctx); else if (mode === 'clutch') renderClutch(fresh, ctx); else if (mode === 'brayton') renderBrayton(fresh, ctx); else if (mode === 'twist') renderTwist(fresh, ctx); else if (mode === 'curved') renderCurved(fresh, ctx); else if (mode === 'fly') renderFly(fresh, ctx); else if (mode === 'secant') renderSecant(fresh, ctx); else if (mode === 'otto') renderOtto(fresh, ctx); else if (mode === 'screw') renderScrew(fresh, ctx); else if (mode === 'impact') renderImpact(fresh, ctx); else if (mode === 'snap') renderSnapfit(fresh, ctx); else if (mode === 'key') renderKey(fresh, ctx); else if (mode === 'whirl') renderWhirl(fresh, ctx); else if (mode === 'sheet') renderSheet(fresh, ctx); else if (mode === 'mold') renderMolding(fresh, ctx); else if (mode === 'glue') renderGlue(fresh, ctx); else if (mode === 'hcyl') renderCylinder(fresh, ctx); else if (mode === 'clevis') renderClevis(fresh, ctx); else if (mode === 'bgroup') renderBgroup(fresh, ctx); else if (mode === 'crack') renderCrack(fresh, ctx); else if (mode === 'inertia') renderInertia(fresh, ctx); else if (mode === 'plate') renderPlate(fresh, ctx); else if (mode === 'modes') renderModes(fresh, ctx); else if (mode === 'dew') renderDew(fresh, ctx); else if (mode === 'circ') renderCircuit(fresh, ctx); else if (mode === 'ac') renderAC(fresh, ctx); else if (mode === 'trans') renderTrans(fresh, ctx); else if (mode === 'xfmr') renderXfmr(fresh, ctx); else if (mode === 'three') render3ph(fresh, ctx); else if (mode === 'home') renderHome(fresh, ctx); else if (mode === 'wiring') renderWiring(fresh, ctx); else if (mode === 'faults') renderFaults(fresh, ctx); else if (mode === 'motors') renderMotors(fresh, ctx); else if (mode === 'pump') renderPump(fresh, ctx); else if (mode === 'appl') renderAppliances(fresh, ctx); else if (mode === 'pid') renderPid(fresh, ctx); else if (LABS[mode]) LABS[mode].render(fresh, ctx); else renderBeams(fresh, ctx);
    const getScene = { beam: () => sc && { ...sc, sel: null }, pulley: pulleyScene, truss: trussScene, fluid: fluidScene, vib: vibScene }[mode];
    renderSaved(page.querySelector('#pgSaved'), { mode, getScene, toast: ctx.toast, practice: ctx.practice });
    const tv = page.querySelector('#pgTrivia'), cat = catOf(mode);
    if (tv && ctx.trivia) {
      tv.innerHTML = `<div class="card pg-trivia"><div class="row"><span class="pt-ico">⏱️</span><div class="grow"><b>שאלות מהירות על ${cat.name.replace(/^\S+\s/, '')}</b><div class="small muted">10 שאלות, 20 שניות לכל אחת. אחרי כל תשובה אפשר לפתוח את הכלי המתאים.</div></div></div>
        <div class="btn-row"><button class="btn primary" data-trivia="${cat.id}">התחל</button><button class="btn" data-trivia="">מכל המגרש</button></div></div>`;
      tv.querySelectorAll('[data-trivia]').forEach((b) => (b.onclick = () => ctx.trivia(b.dataset.trivia)));
    }
    // undo/redo live in the corner of the drawing card, next to what they change
    const stage = body.querySelector('.pg-stage'); if (undoBox && stage) stage.prepend(undoBox);
    if (undoBox) setTimeout(() => { const h = HIST[mode] || (HIST[mode] = { past: [], future: [], cur: undefined }); if (h.cur === undefined) { try { h.cur = localStorage.getItem({ beam: KEY, pulley: 'mh-pg-pul-v1', truss: 'mh-pg-truss-v1', fluid: 'mh-pg-fluid-v1', vib: 'mh-pg-vib-v1', fbd: 'mh-pg-fbd-v1', air: 'mh-pg-air-v1', tunnel: 'mh-pg-tunnel-v1', mohr: 'mh-pg-mohr-v1', tol: 'mh-pg-tol-v1', fat: 'mh-pg-fat-v1', buck: 'mh-pg-buck-v1', moody: 'mh-pg-moody-v1', hunt: 'mh-pg-hunt-v1', kt: 'mh-pg-kt-v1', bolt: 'mh-pg-bolt-v1', gears: 'mh-pg-gears-v1', springs: 'mh-pg-springs-v1', shaft: 'mh-pg-shaft-v1', fec: 'mh-pg-fec-v1', tensile: 'mh-pg-tensile-v1', hard: 'mh-pg-hard-v1', gdt: 'mh-pg-gdt-v1', bearing: 'mh-pg-bearing-v1', vessel: 'mh-pg-vessel-v1', heat: 'mh-pg-heat-v1', weld: 'mh-pg-weld-v1', fea: 'mh-pg-fea-v1', pressfit: 'mh-pg-pressfit-v1', spc: 'mh-pg-spc-v1', fourbar: 'mh-pg-fourbar-v1', fmea: 'mh-pg-fmea-v1', expand: 'mh-pg-expand-v1', galv: 'mh-pg-galv-v1', gauge: 'mh-pg-gauge-v1', cam: 'mh-pg-cam-v1', cool: 'mh-pg-cool-v1', hx: 'mh-pg-hx-v1', hertz: 'mh-pg-hertz-v1', belt: 'mh-pg-belt-v1', clutch: 'mh-pg-clutch-v1', brayton: 'mh-pg-brayton-v1', twist: 'mh-pg-twist-v1', curved: 'mh-pg-curved-v1', fly: 'mh-pg-fly-v1', secant: 'mh-pg-secant-v1', otto: 'mh-pg-otto-v1', screw: 'mh-pg-screw-v1', impact: 'mh-pg-impact-v1', snap: 'mh-pg-snapfit-v1', key: 'mh-pg-key-v1', whirl: 'mh-pg-whirl-v1', sheet: 'mh-pg-sheet-v1', mold: 'mh-pg-molding-v1', glue: 'mh-pg-glue-v1', hcyl: 'mh-pg-hcyl-v1', clevis: 'mh-pg-clevis-v1', bgroup: 'mh-pg-bgroup-v1', crack: 'mh-pg-crack-v1', inertia: 'mh-pg-inertia-v1', plate: 'mh-pg-plate-v1', modes: 'mh-pg-modes-v1', dew: 'mh-pg-dew-v1', circ: 'mh-pg-circ-v1', ac: 'mh-pg-ac-v1', trans: 'mh-pg-trans-v1', xfmr: 'mh-pg-xfmr-v1', three: 'mh-pg-3ph-v1', home: 'mh-pg-home-v1', wiring: 'mh-pg-wiring-v1', faults: 'mh-pg-faults-v1', motors: 'mh-pg-motors-v1', pump: 'mh-pg-pump-v1', appl: 'mh-pg-appl-v1', pid: 'mh-pg-pid-v1', ...LAB_KEYS }[mode]); } catch (e) { h.cur = null; } } undoBox.querySelector('#pgUndo').disabled = !h.past.length; undoBox.querySelector('#pgRedo').disabled = !h.future.length; }, 0);
  };
  // ---- undo / redo: every mode keeps its whole scene in localStorage, so history is a list of
  // snapshots of that key, taken after each interaction (selection changes are ignored)
  const STORE = { beam: KEY, pulley: 'mh-pg-pul-v1', truss: 'mh-pg-truss-v1', fluid: 'mh-pg-fluid-v1', vib: 'mh-pg-vib-v1', fbd: 'mh-pg-fbd-v1', air: 'mh-pg-air-v1', tunnel: 'mh-pg-tunnel-v1', mohr: 'mh-pg-mohr-v1', tol: 'mh-pg-tol-v1', fat: 'mh-pg-fat-v1', buck: 'mh-pg-buck-v1', moody: 'mh-pg-moody-v1', hunt: 'mh-pg-hunt-v1', kt: 'mh-pg-kt-v1', bolt: 'mh-pg-bolt-v1', gears: 'mh-pg-gears-v1', springs: 'mh-pg-springs-v1', shaft: 'mh-pg-shaft-v1', fec: 'mh-pg-fec-v1', tensile: 'mh-pg-tensile-v1', hard: 'mh-pg-hard-v1', gdt: 'mh-pg-gdt-v1', bearing: 'mh-pg-bearing-v1', vessel: 'mh-pg-vessel-v1', heat: 'mh-pg-heat-v1', weld: 'mh-pg-weld-v1', fea: 'mh-pg-fea-v1', pressfit: 'mh-pg-pressfit-v1', spc: 'mh-pg-spc-v1', fourbar: 'mh-pg-fourbar-v1', fmea: 'mh-pg-fmea-v1', expand: 'mh-pg-expand-v1', galv: 'mh-pg-galv-v1', gauge: 'mh-pg-gauge-v1', cam: 'mh-pg-cam-v1', cool: 'mh-pg-cool-v1', hx: 'mh-pg-hx-v1', hertz: 'mh-pg-hertz-v1', belt: 'mh-pg-belt-v1', clutch: 'mh-pg-clutch-v1', brayton: 'mh-pg-brayton-v1', twist: 'mh-pg-twist-v1', curved: 'mh-pg-curved-v1', fly: 'mh-pg-fly-v1', secant: 'mh-pg-secant-v1', otto: 'mh-pg-otto-v1', screw: 'mh-pg-screw-v1', impact: 'mh-pg-impact-v1', snap: 'mh-pg-snapfit-v1', key: 'mh-pg-key-v1', whirl: 'mh-pg-whirl-v1', sheet: 'mh-pg-sheet-v1', mold: 'mh-pg-molding-v1', glue: 'mh-pg-glue-v1', hcyl: 'mh-pg-hcyl-v1', clevis: 'mh-pg-clevis-v1', bgroup: 'mh-pg-bgroup-v1', crack: 'mh-pg-crack-v1', inertia: 'mh-pg-inertia-v1', plate: 'mh-pg-plate-v1', modes: 'mh-pg-modes-v1', dew: 'mh-pg-dew-v1', circ: 'mh-pg-circ-v1', ac: 'mh-pg-ac-v1', trans: 'mh-pg-trans-v1', xfmr: 'mh-pg-xfmr-v1', three: 'mh-pg-3ph-v1', home: 'mh-pg-home-v1', wiring: 'mh-pg-wiring-v1', faults: 'mh-pg-faults-v1', motors: 'mh-pg-motors-v1', pump: 'mh-pg-pump-v1', appl: 'mh-pg-appl-v1', pid: 'mh-pg-pid-v1', ...LAB_KEYS };
  const read = () => { try { return localStorage.getItem(STORE[mode]); } catch (e) { return null; } };
  const norm = (raw) => { try { const o = JSON.parse(raw); delete o.sel; delete o.pend; return JSON.stringify(o); } catch (e) { return raw; } };
  const hist = HIST[mode] || (HIST[mode] = { past: [], future: [], cur: undefined });
  const H = () => HIST[mode] || (HIST[mode] = { past: [], future: [], cur: read() });
  const buttons = () => { const h = H(), u = undoBox.querySelector('#pgUndo'), r = undoBox.querySelector('#pgRedo'); if (!u || !r) return; u.disabled = !h.past.length; r.disabled = !h.future.length; };
  const track = () => {
    const h = H(), raw = read();
    if (h.cur === undefined) h.cur = raw;
    else if (raw !== null && norm(raw) !== norm(h.cur)) { if (h.cur !== null) { h.past.push(h.cur); if (h.past.length > 60) h.past.shift(); } h.future = []; h.cur = raw; }
    else h.cur = raw;
    buttons();
  };
  void hist;
  let typing = 0;
  ['pointerup', 'click', 'change'].forEach((t) => root.addEventListener(t, () => setTimeout(() => root.isConnected && track(), 0)));
  root.addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(() => root.isConnected && track(), 500); });
  const jump = (from, to) => {
    const h = H(); if (!h[from].length) return;
    h[to].push(h.cur); h.cur = h[from].pop();
    try { if (h.cur === null) localStorage.removeItem(STORE[mode]); else localStorage.setItem(STORE[mode], h.cur); } catch (e) { /* ignore */ }
    show(); buttons(); ctx.toast(from === 'past' ? '↶ בוטל' : '↷ חזר');
  };
  undoBox.querySelector('#pgUndo').onclick = (ev) => { ev.stopPropagation(); jump('past', 'future'); };
  undoBox.querySelector('#pgRedo').onclick = (ev) => { ev.stopPropagation(); jump('future', 'past'); };
  root.addEventListener('click', (ev) => {
    const g = ev.target.closest('[data-goto]'); if (!g || !ALL_MODES.includes(g.dataset.goto)) return;
    ev.preventDefault(); mode = g.dataset.goto;
    try { localStorage.setItem(`${MODE_KEY}-${catOf(mode).id}`, mode); localStorage.setItem(MODE_KEY, mode); } catch (e) { /* ignore */ }
    show(); window.scrollTo(0, 0);
  });
  // the picker panel: categories preview their tools; picking a tool switches and closes the panel
  const cur = page.querySelector('.pg-current'), panel = page.querySelector('.pg-panel'), cats = page.querySelector('.pg-cats'), hiveEl = page.querySelector('.pg-hive');
  let shownCat = catOf(mode).id;
  const fillPanel = () => {
    cats.innerHTML = catCards(shownCat); hiveEl.innerHTML = hive(shownCat, mode);
    requestAnimationFrame(() => { const el = cats.querySelector('[aria-pressed="true"]'); if (el) cats.scrollLeft = el.offsetLeft - (cats.clientWidth - el.clientWidth) / 2; });
  };
  function setPanel(open) {
    panel.hidden = !open; cur.setAttribute('aria-expanded', String(open)); root.classList.toggle('pg-picking', open);
    if (open) { shownCat = catOf(mode).id; fillPanel(); }
  }
  cur.onclick = () => setPanel(panel.hidden);
  cats.onclick = (ev) => { const b = ev.target.closest('[data-cat]'); if (!b) return; shownCat = b.dataset.cat; fillPanel(); };
  hiveEl.onclick = (ev) => {
    const b = ev.target.closest('[data-mode]'); if (!b) return;
    if (b.dataset.mode === mode) { setPanel(false); return; }
    mode = b.dataset.mode; try { localStorage.setItem(`${MODE_KEY}-${catOf(mode).id}`, mode); } catch (e) { /* ignore */ } try { localStorage.setItem(MODE_KEY, mode); } catch (e) { /* ignore */ }
    show(); window.scrollTo(0, 0);
  };
  show();
  let seen = true; try { seen = !!localStorage.getItem(MODE_KEY); } catch (e) { /* ignore */ }
  if (!seen) setPanel(true);
}

function renderBeams(view, { toast }) {
  load();
  view.innerHTML = `
    <div class="card pg-intro"><h2>🏗️ קורות ורתימות</h2><p class="small muted">בונים קורה, גוררים סמכים ועומסים, והתוצאות מתעדכנות מיד.</p>
      <div class="pg-templates">${TEMPLATES.map((t) => `<button class="chip" data-tpl="${t.id}">${esc(t.name)}</button>`).join('')}</div></div>
    <div class="card pg-stage"><div id="pgCanvasWrap"></div>
      <div class="pg-tools pg-tools4">
        <button class="pg-tool" data-add="pin"><b>△</b>סמך נייח</button>
        <button class="pg-tool" data-add="roller"><b>⊙</b>גלגלת</button>
        <button class="pg-tool" data-add="fixed"><b>▌</b>ריתום</button>
        <button class="pg-tool" data-add="point"><b>↓</b>כוח</button>
        <button class="pg-tool" data-add="dist"><b>⇊</b>עומס מפורס</button>
        <button class="pg-tool" data-add="moment"><b>↺</b>מומנט</button>
        <button class="pg-tool" data-add="hinge"><b>◦</b>ציר פנימי</button>
        <button class="pg-tool" data-add="spring"><b>⌇</b>סמך קפיץ</button>
      </div></div>
    <div class="card" id="pgEdit"></div>
    <div class="card" id="pgResults"></div>`;
  const wrap = view.querySelector('#pgCanvasWrap'), edit = view.querySelector('#pgEdit'), out = view.querySelector('#pgResults');
  let raf = 0;
  const renderLive = () => { const res = solve(); wrap.innerHTML = canvasSvg(res); out.innerHTML = resultsHtml(res); };
  const renderAll = () => { renderLive(); edit.innerHTML = editorHtml(); };
  const schedule = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; renderAll(); }); };
  renderAll();

  view.querySelector('.pg-templates').onclick = (ev) => {
    const b = ev.target.closest('[data-tpl]'); if (!b) return;
    const t = TEMPLATES.find((q) => q.id === b.dataset.tpl);
    Object.assign(sc, { hinges: [] }, t.make(), { sel: null }); save(); renderAll();
  };
  view.querySelector('.pg-tools').onclick = (ev) => {
    const b = ev.target.closest('[data-add]'); if (!b) return;
    const k = b.dataset.add, L = sc.L, has = (x) => sc.supports.some((s) => Math.abs(s.x - x) < 1e-9);
    let e;
    if (k === 'hinge') { e = H(Math.min(L - step(), Math.max(step(), snap(L / 2)))); sc.hinges.push(e); sc.sel = e.id; save(); renderAll(); return; }
    if (k in REACTION_COUNT) e = S(k, k === 'spring' ? snap(L / 2) : !has(0) ? 0 : !has(L) ? L : snap(L / 2));
    else if (k === 'point') e = P(snap(L / 2), 10, 270);
    else if (k === 'moment') e = Mo(snap(L / 2), 10);
    else e = sc.loads.some((l) => l.type === 'dist') ? D(snap(L / 4), snap((3 * L) / 4), 5, 5) : D(0, L, 5, 5);
    (k in REACTION_COUNT ? sc.supports : sc.loads).push(e);
    sc.sel = e.id; save(); renderAll();
    if (!sessionStorageGet('pgHint')) { toast('גרור את הרכיב לאורך הקורה'); sessionStorageSet('pgHint'); }
  };

  // editor: typed values and chips
  edit.addEventListener('input', (ev) => {
    const f = ev.target.dataset.f; if (!f) return;
    const v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return;
    const e = sc.sel != null ? find(sc.sel) : null;
    if (!e) {
      if (f === 'L' && v > 0.1 && v <= 100) { sc.L = v; clampAll(); } else if (f === 'dT' || f === 'dTg') { if (Math.abs(v) > 1000) return; sc[f] = v; } else if (f !== 'L' && v > 0) sc[f] = v; else return;
    } else if (f === 'Mabs') e.M = (e.M >= 0 ? 1 : -1) * Math.abs(v);
    else if (['x', 'a', 'b'].includes(f)) e[f] = Math.min(sc.L, Math.max(0, v));
    else if (f === 'P') e.P = Math.abs(v);
    else if (f === 'k') { if (v <= 0) return; e.k = v; }
    else e[f] = v;
    save(); renderLive();
    if (!e) { const n = document.createElement('div'); n.innerHTML = editorHtml(); edit.querySelector('#pgSec')?.replaceWith(n.querySelector('#pgSec')); }
  });
  edit.addEventListener('change', () => { if (sc.sel == null) return; edit.innerHTML = editorHtml(); });
  edit.addEventListener('click', (ev) => {
    const mt = ev.target.closest('[data-mat]');
    if (mt) { const [E, al] = { steel: [200, 12], al: [69, 23], cu: [110, 17] }[mt.dataset.mat]; sc.E = E; sc.alpha = al; save(); renderAll(); return; }
    const b = ev.target.closest('[data-act]'); if (!b) return;
    const e = find(sc.sel); if (!e) return;
    const a = b.dataset.act, v = b.dataset.v;
    if (a === 'del') { sc.supports = sc.supports.filter((q) => q !== e); sc.loads = sc.loads.filter((q) => q !== e); sc.hinges = sc.hinges.filter((q) => q !== e); sc.sel = null; }
    else if (a === 'stype') { e.type = v; if (v === 'spring' && !(e.k > 0)) e.k = 1000; }
    else if (a === 'angle') e.angle = Number(v);
    else if (a === 'mdir') e.M = Number(v) * Math.abs(e.M);
    else if (a === 'dshape') { const w = Math.max(Math.abs(e.w1), Math.abs(e.w2)) || 5; [e.w1, e.w2] = v === 'u' ? [w, w] : v === 't1' ? [0, w] : [w, 0]; }
    save(); renderAll();
  });

  // canvas: tap to select, drag to move
  let drag = null;
  const toM = (ev) => {
    const svg = wrap.querySelector('svg'), pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse()); return ((p.x - X0) / (X1 - X0)) * sc.L;
  };
  wrap.addEventListener('pointerdown', (ev) => {
    const g = ev.target.closest('[data-k]');
    if (!g) { if (sc.sel != null) { sc.sel = null; save(); renderAll(); } return; }
    ev.preventDefault();
    const id = Number(g.dataset.k), e = find(id); if (!e) return;
    const h = ev.target.closest('[data-h]')?.dataset.h || '';
    drag = { id, h, x0: toM(ev), orig: { ...e }, pid: ev.pointerId };
    try { wrap.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
    if (sc.sel !== id) { sc.sel = id; renderAll(); }
  });
  wrap.addEventListener('pointermove', (ev) => {
    if (!drag || ev.pointerId !== drag.pid) return;
    const e = find(drag.id); if (!e) return;
    const dx = toM(ev) - drag.x0, o = drag.orig;
    if (e.type === 'dist') {
      if (drag.h === 'a') e.a = snap(o.a + dx);
      else if (drag.h === 'b') e.b = snap(o.b + dx);
      else { const len = o.b - o.a, a = Math.min(sc.L - len, Math.max(0, snap(o.a + dx))); e.a = fix2(a); e.b = fix2(a + len); }
    } else if (e.type === 'hinge') e.x = Math.min(sc.L - step(), Math.max(step(), snap(o.x + dx)));
    else e.x = snap(o.x + dx);
    schedule();
  });
  const end = (ev) => {
    if (!drag || ev.pointerId !== drag.pid) return;
    const e = find(drag.id);
    if (e && e.type === 'dist' && e.a > e.b) [e.a, e.b, e.w1, e.w2] = [e.b, e.a, e.w2, e.w1];
    drag = null; save(); renderAll();
  };
  wrap.addEventListener('pointerup', end);
  wrap.addEventListener('pointercancel', end);
}

function clampAll() {
  sc.supports.forEach((s) => (s.x = Math.min(s.x, sc.L)));
  (sc.hinges || []).forEach((h) => (h.x = Math.min(h.x, sc.L * 0.98)));
  sc.loads.forEach((l) => { if (l.type === 'dist') { l.a = Math.min(l.a, sc.L); l.b = Math.min(l.b, sc.L); } else l.x = Math.min(l.x, sc.L); });
}
function sessionStorageGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return '1'; } }
function sessionStorageSet(k) { try { sessionStorage.setItem(k, '1'); } catch (e) { /* ignore */ } }

// static picture of a beam scene for a saved question (no reactions, no selection)
export function beamSnapshot(scene) {
  const prev = sc; sc = { ...scene, sel: null }; QUIZ = true;
  try { return canvasSvg(solve()); } finally { sc = prev; QUIZ = false; }
}
