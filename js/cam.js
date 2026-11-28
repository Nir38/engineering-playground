// cam.js: follower motion for a rise–dwell–fall–dwell (RDFD) cam. For a rise h over a cam angle β (x = θ/β):
//   constant velocity s = h·x; simple harmonic s = h/2·(1 − cos πx); cycloidal s = h·(x − sin 2πx/(2π));
//   3-4-5 polynomial s = h·(10x³ − 15x⁴ + 6x⁵). Velocity, acceleration and jerk are the derivatives with
//   respect to θ (per radian); times ω, ω², ω³ they become per second. The fall is the mirror of the rise.
// The "fundamental law of cam design": the acceleration must be continuous over the whole cycle (finite jerk).
// Source: Norton, Design of Machinery, chapter 8. Tests: tests/cam-cases.mjs.
export const SRC_CAM = 'Norton, Design of Machinery, פרק 8';
const PI = Math.PI;
// [s, v, a, j] per unit rise, in terms of x ∈ [0, 1] and β (rad)
export const LAWS = {
  cv: { name: 'מהירות קבועה', f: (x, b) => [x, 1 / b, 0, 0] },
  shm: { name: 'הרמוני פשוט', f: (x, b) => [0.5 * (1 - Math.cos(PI * x)), (PI / (2 * b)) * Math.sin(PI * x), ((PI * PI) / (2 * b * b)) * Math.cos(PI * x), (-(PI ** 3) / (2 * b ** 3)) * Math.sin(PI * x)] },
  cyc: { name: 'ציקלואידי', f: (x, b) => [x - Math.sin(2 * PI * x) / (2 * PI), (1 - Math.cos(2 * PI * x)) / b, ((2 * PI) / (b * b)) * Math.sin(2 * PI * x), ((4 * PI * PI) / b ** 3) * Math.cos(2 * PI * x)] },
  p345: { name: 'פולינום 3-4-5', f: (x, b) => [10 * x ** 3 - 15 * x ** 4 + 6 * x ** 5, (30 * x * x - 60 * x ** 3 + 30 * x ** 4) / b, (60 * x - 180 * x * x + 120 * x ** 3) / (b * b), (60 - 360 * x + 360 * x * x) / b ** 3] },
};
// full cycle: rise β1, dwell d1, fall β2, dwell d2 (degrees, summing to 360); h rise; θ in degrees
export function follower(law, h, b1, d1, b2, theta) {
  const t = ((theta % 360) + 360) % 360, r = (d) => (d * PI) / 180, L = LAWS[law].f;
  if (t < b1) { const [s, v, a, j] = L(t / b1, r(b1)); return { s: h * s, v: h * v, a: h * a, j: h * j, seg: 'rise' }; }
  if (t < b1 + d1) return { s: h, v: 0, a: 0, j: 0, seg: 'dwell' };
  if (t < b1 + d1 + b2) { const [s, v, a, j] = L((t - b1 - d1) / b2, r(b2)); return { s: h * (1 - s), v: -h * v, a: -h * a, j: -h * j, seg: 'fall' }; }
  return { s: 0, v: 0, a: 0, j: 0, seg: 'dwell' };
}
// acceleration jump at the start of the rise (a discontinuity means infinite jerk)
export const accelJump = (law, h, b1) => Math.abs(follower(law, h, b1, 0, 360 - b1, 1e-9).a - 0);
