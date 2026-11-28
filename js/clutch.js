// clutch.js: an axial disc clutch or brake with an annular friction face (outer D, inner d), per friction
// surface times N surfaces. Source: Shigley's Mechanical Engineering Design, 10th ed., section 16-5:
//   uniform wear (worn-in, p·r constant, pmax = pa at r = d/2): F = π·pa·d·(D − d)/2, T = π·f·pa·d·(D² − d²)/8
//   uniform pressure (new):                                       F = π·pa·(D² − d²)/4, T = π·f·pa·(D³ − d³)/12
//   so T = F·f·(D + d)/4 (wear) and T = F·f·(D³ − d³)/(3(D² − d²)) (pressure); for a given D the wear model
//   gives the most torque at d = D/√3. Stopping a rotating inertia I from ω with a constant torque:
//   t = I·ω/T, energy E = ½·I·ω². Units: mm, N, MPa → torque in N·mm (shown in N·m). Tests: tests/clutch-cases.mjs.
export const SRC_CL2 = "Shigley's Mechanical Engineering Design, 10th ed., סעיף 16-5";
export function disc({ D, d, pa, f, N = 1, model = 'wear' }) {
  let F, T;
  if (model === 'wear') { F = (Math.PI * pa * d * (D - d)) / 2; T = (Math.PI * f * pa * d * (D * D - d * d)) / 8; }
  else { F = (Math.PI * pa * (D * D - d * d)) / 4; T = (Math.PI * f * pa * (D ** 3 - d ** 3)) / 12; }
  return { F, T: (T * N) / 1000, Tsurf: T / 1000 }; // N, N·m
}
// pressure at radius r [mm]
export const pressure = (model, pa, d, r) => (model === 'wear' ? (pa * d) / (2 * r) : pa);
export const bestRatio = 1 / Math.sqrt(3);
// stopping: I [kg·m²], n [rpm], T [N·m]
export function stop(I, n, T) { const w = (2 * Math.PI * n) / 60; return { t: (I * w) / T, E: 0.5 * I * w * w, turns: ((I * w * w) / (2 * T)) / (2 * Math.PI) }; }
