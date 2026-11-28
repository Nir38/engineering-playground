// spc.js: X̄–R control charts and process capability for the playground.
// Control-chart constants A2, D3, D4, d2 for subgroup sizes 2–5 (Montgomery, Introduction to Statistical
// Quality Control, Appendix VI). σ is estimated as R̄/d2. Out-of-control signals: a point beyond the 3σ
// limits, or 8 points in a row on one side of the centre line (Western Electric rules, as in Montgomery).
// Capability: cp, cpk, ppmOutOfSpec from formulas.js. Data are simulated (seeded normal numbers).
// Tests: tests/spc-cases.mjs.
import { cp, cpk, ppmOutOfSpec } from './formulas.js';

export const SRC_SPC = 'Montgomery, Introduction to Statistical Quality Control';
export const CONST = { 2: { A2: 1.88, D3: 0, D4: 3.267, d2: 1.128 }, 3: { A2: 1.023, D3: 0, D4: 2.574, d2: 1.693 }, 4: { A2: 0.729, D3: 0, D4: 2.282, d2: 2.059 }, 5: { A2: 0.577, D3: 0, D4: 2.114, d2: 2.326 } };

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// k subgroups of size n; event: 'none' | 'shift' (mean jumps by 1.5σ from subgroup 15) | 'drift' (mean creeps up)
export function simulate({ mu, sigma, n, k = 25, event = 'none', seed = 1 }) {
  const r = rng(seed), g = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  return Array.from({ length: k }, (_, j) => {
    const m = mu + (event === 'shift' && j >= 15 ? 1.5 * sigma : 0) + (event === 'drift' ? (0.12 * sigma * j) : 0);
    return Array.from({ length: n }, () => m + sigma * g());
  });
}
export function xbarR(groups) {
  const n = groups[0].length, c = CONST[n];
  const xb = groups.map((g) => g.reduce((a, b) => a + b, 0) / n), R = groups.map((g) => Math.max(...g) - Math.min(...g));
  const xbb = xb.reduce((a, b) => a + b, 0) / xb.length, Rb = R.reduce((a, b) => a + b, 0) / R.length;
  const lim = { UCLx: xbb + c.A2 * Rb, LCLx: xbb - c.A2 * Rb, UCLr: c.D4 * Rb, LCLr: c.D3 * Rb };
  const out = xb.map((v, i) => v > lim.UCLx || v < lim.LCLx || R[i] > lim.UCLr || R[i] < lim.LCLr);
  // 8 in a row on one side of the centre line
  const run = xb.map(() => false); let side = 0, cnt = 0;
  xb.forEach((v, i) => { const s = v > xbb ? 1 : -1; cnt = s === side ? cnt + 1 : 1; side = s; if (cnt >= 8) for (let j = i - cnt + 1; j <= i; j++) run[j] = true; });
  return { xb, R, xbb, Rb, sigma: Rb / c.d2, ...lim, out, run, inControl: !out.some(Boolean) && !run.some(Boolean) };
}
export function capability(USL, LSL, mean, sigma) {
  return { Cp: cp(USL, LSL, sigma), Cpk: cpk(USL, LSL, mean, sigma), ppm: ppmOutOfSpec(USL, LSL, mean, sigma) };
}
