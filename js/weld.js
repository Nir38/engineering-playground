// weld.js: a fillet-welded bracket with an eccentric load (weld group in torsion). Units: N, mm, MPa.
// Source: Shigley's Mechanical Engineering Design, 10th ed., chapter 9: throat 0.707h, primary shear τ' = V/A,
// secondary τ'' = M·r/J, J = 0.707·h·Ju, A and Ju from Table 9-1, vector sum at the farthest weld points;
// electrode strengths Table 9-3, the distortion-energy shear allowable 0.577·Sy, and the AISC shear
// allowable on the throat 0.30·Sut (Table 9-4). Tests: tests/weld-cases.mjs.
export const SRC_W = "Shigley's Mechanical Engineering Design, 10th ed., פרק 9";
export const ELECTRODES = { E60: { Sy: 345, Sut: 427 }, E70: { Sy: 393, Sut: 482 }, E80: { Sy: 462, Sut: 551 }, E90: { Sy: 531, Sut: 620 } };
// patterns (b = width, d = height); A in units of h, Ju unit polar moment; weld segments for drawing
export const PATTERNS = {
  v1: { name: 'קו אנכי אחד', A: (b, d) => 0.707 * d, Ju: (b, d) => d ** 3 / 12, pts: (b, d) => [[0, d / 2], [0, -d / 2]], segs: (b, d) => [[[0, -d / 2], [0, d / 2]]] },
  v2: { name: 'שני קווים אנכיים', A: (b, d) => 1.414 * d, Ju: (b, d) => (d * (3 * b * b + d * d)) / 6, pts: (b, d) => [[b / 2, d / 2], [b / 2, -d / 2], [-b / 2, d / 2], [-b / 2, -d / 2]], segs: (b, d) => [[[-b / 2, -d / 2], [-b / 2, d / 2]], [[b / 2, -d / 2], [b / 2, d / 2]]] },
  h2: { name: 'שני קווים אופקיים', A: (b, d) => 1.414 * b, Ju: (b, d) => (b * (b * b + 3 * d * d)) / 6, pts: (b, d) => [[b / 2, d / 2], [b / 2, -d / 2], [-b / 2, d / 2], [-b / 2, -d / 2]], segs: (b, d) => [[[-b / 2, d / 2], [b / 2, d / 2]], [[-b / 2, -d / 2], [b / 2, -d / 2]]] },
  box: { name: 'מסביב (מלבן)', A: (b, d) => 1.414 * (b + d), Ju: (b, d) => (b + d) ** 3 / 6, pts: (b, d) => [[b / 2, d / 2], [b / 2, -d / 2], [-b / 2, d / 2], [-b / 2, -d / 2]], segs: (b, d) => [[[-b / 2, -d / 2], [-b / 2, d / 2]], [[b / 2, -d / 2], [b / 2, d / 2]], [[-b / 2, d / 2], [b / 2, d / 2]], [[-b / 2, -d / 2], [b / 2, -d / 2]]] },
};

// F downward at horizontal distance e (to the right) from the weld group's centroid
export function weldGroup({ pat, b, d, h, F, e, electrode = 'E70' }) {
  const P = PATTERNS[pat], A = P.A(b, d) * h, J = 0.707 * h * P.Ju(b, d), M = F * e;
  const t1 = F / A; // downward
  let best = null;
  for (const [x, y] of P.pts(b, d)) {
    // M clockwise (load to the right, downward): τ'' acts perpendicular to r, magnitude M·r/J; components for a clockwise moment
    const tx = (M * y) / J, ty = (-M * x) / J; // reaction stress in the weld resists the moment: direction from the right-hand rule
    const sx = tx, sy = -t1 + ty, tau = Math.hypot(sx, sy);
    if (!best || tau > best.tau) best = { x, y, tau, sx, sy, t2: Math.hypot(tx, ty), t2x: tx, t2y: ty };
  }
  const E = ELECTRODES[electrode];
  return { A, J, M, t1, ...best, n: (0.577 * E.Sy) / best.tau, allowAISC: 0.3 * E.Sut, okAISC: best.tau <= 0.3 * E.Sut, ...E };
}
