// FEA tapered bar: converges to the exact solution at order 2; Richardson; uniform bar is exact.
import { feaBar, exactTip, extrapolate } from '../js/feabar.js';
export function feabarChecks(check, near) {
  const o = { P: 10000, L: 500, E: 200e3, A1: 400, A2: 100 };
  const e4 = Math.abs(feaBar({ ...o, N: 4 }).err), e8 = Math.abs(feaBar({ ...o, N: 8 }).err), e16 = Math.abs(feaBar({ ...o, N: 16 }).err);
  check('fea: error falls about 4× when the mesh is halved (order 2)', Math.abs(e4 / e8 - 4) < 0.5 && Math.abs(e8 / e16 - 4) < 0.3, `${e4} ${e8} ${e16}`);
  check('fea: with 64 elements the tip displacement is within 0.01% of exact', Math.abs(feaBar({ ...o, N: 64 }).err) < 0.01);
  check('fea: exact δ = P·L·ln(A2/A1)/(E(A2 − A1))', near(exactTip(10000, 500, 200e3, 400, 100), (10000 * 500 * Math.log(100 / 400)) / (200e3 * (100 - 400)), 1e-12));
  check('fea: Richardson from N = 4 and 8 is closer than N = 16 alone', Math.abs(extrapolate({ ...o, N: 8 }) - exactTip(10000, 500, 200e3, 400, 100)) < Math.abs(feaBar({ ...o, N: 16 }).u - exactTip(10000, 500, 200e3, 400, 100)));
  check('fea: a uniform bar is exact with one element', Math.abs(feaBar({ ...o, A2: 400, N: 1 }).err) < 1e-9);
  check('fea: element stress is constant per element, and the peak at the thin end is underestimated on a coarse mesh', feaBar({ ...o, N: 2 }).sMaxFE < feaBar({ ...o, N: 2 }).sMaxEx && feaBar({ ...o, N: 32 }).sMaxFE > feaBar({ ...o, N: 2 }).sMaxFE);
}
