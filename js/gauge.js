// gauge.js: strain gauges for the playground.
// - Gauge: ΔR/R = GF·ε.
// - Wheatstone bridge output per volt of excitation (equal arms, small resistance changes in the active arms):
//   quarter bridge Vo/Vex = GF·ε/4 · 1/(1 + GF·ε/2) (the exact quarter-bridge form, slightly non-linear),
//   half bridge for bending (two active gauges, one in tension and one in compression) = GF·ε/2,
//   full bridge (four active, two in tension and two in compression) = GF·ε.
//   A dummy gauge in the adjacent arm cancels temperature (the same ΔR in both adjacent arms gives no output).
// - Rectangular rosette (0°, 45°, 90°): ε1,2 = (εa + εc)/2 ± √(((εa − εb)² + (εb − εc)²)/2),
//   tan 2θp = (2εb − εa − εc)/(εa − εc); plane-stress σ1,2 = E/(1 − ν²)·(ε1,2 + ν·ε2,1).
// Source: Dally & Riley, Experimental Stress Analysis (bridge and rosette relations). Tests: tests/gauge-cases.mjs.
export const SRC_SG = 'Dally & Riley, Experimental Stress Analysis';

export const dRR = (GF, eps) => GF * eps;
export function bridge(kind, GF, eps) {
  if (kind === 'quarter') return ((GF * eps) / 4) / (1 + (GF * eps) / 2);
  if (kind === 'half') return (GF * eps) / 2;
  return GF * eps;
}
// general bridge: arm resistance changes r1..r4 (ΔR/R), arms 1–2 and 3–4 adjacent; output per volt (linearised)
export const bridgeLinear = (r1, r2, r3, r4) => (r1 - r2 + r3 - r4) / 4;

export function rosette(ea, eb, ec, E = 200e3, nu = 0.3) {
  const c = (ea + ec) / 2, R = Math.sqrt(((ea - eb) ** 2 + (eb - ec) ** 2) / 2);
  const e1 = c + R, e2 = c - R, th = (0.5 * Math.atan2(2 * eb - ea - ec, ea - ec) * 180) / Math.PI;
  const k = E / (1 - nu * nu), s1 = k * (e1 + nu * e2), s2 = k * (e2 + nu * e1);
  return { e1, e2, th, s1, s2, gmax: e1 - e2 };
}
