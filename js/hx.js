// hx.js: a double-pipe heat exchanger, parallel flow or counterflow, by the ε-NTU method:
//   C = ṁ·cp, Cmin, Cmax, Cr = Cmin/Cmax, NTU = UA/Cmin, q = ε·Cmin·(Th,in − Tc,in);
//   parallel: ε = (1 − e^(−NTU(1+Cr)))/(1 + Cr); counter: ε = (1 − e^(−NTU(1−Cr)))/(1 − Cr·e^(−NTU(1−Cr))),
//   and ε = NTU/(1 + NTU) when Cr = 1 (Incropera, Table 11.3). The result is checked against the LMTD form
//   q = UA·ΔTlm (lmtd in formulas.js). Temperatures along the exchanger from the local energy balance.
// Units: W, K, kg/s, J/kg·K. Tests: tests/hx-cases.mjs.
import { lmtd } from './formulas.js';

export const SRC_HX = 'Incropera, Fundamentals of Heat and Mass Transfer, פרק 11';
export function effectiveness(type, NTU, Cr) {
  if (type === 'parallel') return (1 - Math.exp(-NTU * (1 + Cr))) / (1 + Cr);
  if (Math.abs(1 - Cr) < 1e-9) return NTU / (1 + NTU);
  const e = Math.exp(-NTU * (1 - Cr));
  return (1 - e) / (1 - Cr * e);
}
export function hx({ type, Thi, Tci, mh, cph, mc, cpc, UA }) {
  const Ch = mh * cph, Cc = mc * cpc, Cmin = Math.min(Ch, Cc), Cmax = Math.max(Ch, Cc), Cr = Cmin / Cmax, NTU = UA / Cmin;
  const eps = effectiveness(type, NTU, Cr), q = eps * Cmin * (Thi - Tci), Tho = Thi - q / Ch, Tco = Tci + q / Cc;
  const d1 = type === 'parallel' ? Thi - Tci : Thi - Tco, d2 = type === 'parallel' ? Tho - Tco : Tho - Tci;
  return { Ch, Cc, Cmin, Cmax, Cr, NTU, eps, q, Tho, Tco, dTlm: lmtd(d1, d2), qmax: Cmin * (Thi - Tci) };
}
// temperature profiles along x ∈ [0, 1] (hot enters at x = 0): solve the two ODEs with small steps
export function profile(o, n = 60) {
  const r = hx(o), xs = [], th = [], tc = [];
  let Th = o.Thi, Tc = o.type === 'parallel' ? o.Tci : r.Tco; // counterflow: cold leaves at x = 0
  const dx = 1 / n;
  for (let i = 0; i <= n; i++) {
    xs.push(i * dx); th.push(Th); tc.push(Tc);
    const dq = o.UA * dx * (Th - Tc);
    Th -= dq / r.Ch; Tc += (o.type === 'parallel' ? 1 : -1) * (dq / r.Cc);
  }
  return { xs, th, tc, r };
}
