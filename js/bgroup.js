// bgroup.js: a group of bolts (or rivets) loaded in shear by a force P (downward) whose line of action is a
// horizontal distance e from the group's centroid.
//   primary shear (direct):    F'  = P/n on every bolt, along P
//   secondary shear (moment):  F''_i = M·r_i/Σr_j², perpendicular to r_i, M = P·e
//   resultant: vector sum; the worst bolt is the one where both add up.
// Source: Shigley's Mechanical Engineering Design, section 8-12 (shear joints with eccentric loading).
// Units: N, mm, MPa. Tests: tests/bgroup-cases.mjs.
export const SRC_BG = 'Shigley\'s Mechanical Engineering Design, סעיף 8-12 (עומס אקסצנטרי על קבוצת ברגים)';
export function pattern(kind, s) {
  if (kind === 'line3') return [[-s, 0], [0, 0], [s, 0]];
  if (kind === 'sq4') return [[-s / 2, -s / 2], [s / 2, -s / 2], [-s / 2, s / 2], [s / 2, s / 2]];
  if (kind === 'r23') return [-1, 0, 1].flatMap((i) => [[i * s, -s / 2], [i * s, s / 2]]);
  return Array.from({ length: 6 }, (_, i) => [s * Math.cos((i * Math.PI) / 3), s * Math.sin((i * Math.PI) / 3)]); // circle of 6, radius s
}
export function group(pts, P, e) {
  const n = pts.length, cx = pts.reduce((a, p) => a + p[0], 0) / n, cy = pts.reduce((a, p) => a + p[1], 0) / n;
  const rel = pts.map(([x, y]) => [x - cx, y - cy]), J = rel.reduce((a, [x, y]) => a + x * x + y * y, 0), M = P * e;
  // P acts downward (−y) at x = cx + e: moment about the centroid M = −P·e (clockwise for e > 0).
  const bolts = rel.map(([x, y]) => {
    const p1 = [0, -P / n], k = -M / J, p2 = J > 0 ? [-k * y, k * x] : [0, 0], R = [p1[0] + p2[0], p1[1] + p2[1]];
    return { x, y, r: Math.hypot(x, y), p1, p2, R, F: Math.hypot(R[0], R[1]) };
  });
  const worst = bolts.reduce((w, b, i) => (b.F > bolts[w].F ? i : w), 0);
  return { bolts, J, M, worst, Fmax: bolts[worst].F };
}
