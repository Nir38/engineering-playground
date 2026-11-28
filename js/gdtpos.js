// gdtpos.js: checking holes against a position tolerance (ASME Y14.5-2018), with the material condition
// modifier: at MMC the tolerance grows by the bonus (actual size − MMC size for a hole), at LMC by
// (LMC size − actual size), RFS has no bonus. The measured zone is 2·√(dx² + dy²). Size is checked on its own.
// Formulas: positionDia, mmcAllowed, virtualConditionHole, floatingFastenerT in formulas.js. Tests: tests/gdtpos-cases.mjs.
import { positionDia, virtualConditionHole, floatingFastenerT } from './formulas.js';

export const SRC_GP = 'ASME Y14.5-2018';
// call: { tol, mod: 'M' | 'S' | 'L', dmin, dmax }; hole: { dx, dy, d } (mm)
export function checkHole(call, h) {
  const sizeOk = h.d >= call.dmin - 1e-12 && h.d <= call.dmax + 1e-12;
  const bonus = call.mod === 'M' ? Math.max(0, h.d - call.dmin) : call.mod === 'L' ? Math.max(0, call.dmax - h.d) : 0;
  const allowed = call.tol + bonus, meas = positionDia(h.dx, h.dy), posOk = meas <= allowed + 1e-12;
  return { sizeOk, posOk, ok: sizeOk && posOk, bonus, allowed, meas };
}
export const vcHole = (call) => virtualConditionHole(call.dmin, call.tol); // at MMC
export const fastenerT = floatingFastenerT;
// a CMM report for practice: 4 holes with realistic deviations (seeded)
export function randomPart(call, seed) {
  let a = seed >>> 0; const r = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
  return Array.from({ length: 4 }, () => {
    const d = Math.round((call.dmin - 0.03 + r() * (call.dmax - call.dmin + 0.06)) * 1000) / 1000;
    const rad = r() * call.tol * 0.8, ang = r() * 2 * Math.PI;
    return { dx: Math.round(rad * Math.cos(ang) * 1000) / 1000, dy: Math.round(rad * Math.sin(ang) * 1000) / 1000, d };
  });
}
