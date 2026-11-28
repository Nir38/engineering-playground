// hertz.js: Hertz contact between two spheres or two parallel cylinders (a flat is a diameter of ∞, the
// inside of a ring a negative diameter). Source: Shigley's Mechanical Engineering Design, 10th ed., section 3-19:
//   spheres:   a = ∛[ (3F/8)·((1−ν1²)/E1 + (1−ν2²)/E2) / (1/d1 + 1/d2) ],  pmax = 3F/(2πa²)       (Eq. 3-72, 3-73)
//   cylinders: b = √[ (2F/(πl))·((1−ν1²)/E1 + (1−ν2²)/E2) / (1/d1 + 1/d2) ], pmax = 2F/(πbl)      (Eq. 3-75, 3-76)
//   stresses below the centre of contact along the depth z (Eq. 3-74 and 3-77), and the largest shear
//   τ = (σ1 − σ3)/2 below the surface. Units: N, mm, MPa. Tests: tests/hertz-cases.mjs.
export const SRC_HZ = "Shigley's Mechanical Engineering Design, 10th ed., סעיף 3-19";
const inv = (d) => (Number.isFinite(d) ? 1 / d : 0);
export function contact({ shape, F, d1, d2, E1, nu1, E2, nu2, l = 1 }) {
  const m = (1 - nu1 * nu1) / E1 + (1 - nu2 * nu2) / E2, B = inv(d1) + inv(d2);
  if (B <= 0) return null; // the outer body is not larger than the inner one
  if (shape === 'sph') { const a = Math.cbrt(((3 * F) / 8) * (m / B)); return { a, pmax: (3 * F) / (2 * Math.PI * a * a), half: a }; }
  const b = Math.sqrt(((2 * F) / (Math.PI * l)) * (m / B)); return { b, pmax: (2 * F) / (Math.PI * b * l), half: b };
}
// principal stresses at depth z below the centre (compressive negative); nu of the body examined
export function stressAt(shape, pmax, half, nu, z) {
  const s = z / half;
  if (shape === 'sph') {
    const as = Math.abs(s), t = as < 1e-12 ? 0 : as * Math.atan(1 / as);
    const sx = -pmax * ((1 - t) * (1 + nu) - 1 / (2 * (1 + s * s))), sz = -pmax / (1 + s * s);
    return { sx, sy: sx, sz, tau: Math.abs(sx - sz) / 2 };
  }
  const r = Math.sqrt(1 + s * s), sx = -2 * nu * pmax * (r - s), sy = -pmax * ((1 + 2 * s * s) / r - 2 * s), sz = -pmax / r;
  const ps = [sx, sy, sz].sort((p, q) => p - q);
  return { sx, sy, sz, tau: (ps[2] - ps[0]) / 2 };
}
// the largest shear below the surface and its depth (scan)
export function maxShear(shape, pmax, half, nu) {
  let best = { tau: 0, z: 0 };
  for (let i = 0; i <= 3000; i++) { const z = (3 * half * i) / 3000, t = stressAt(shape, pmax, half, nu, z).tau; if (t > best.tau) best = { tau: t, z }; }
  return best;
}
