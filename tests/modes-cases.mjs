// Beam modes: characteristic roots, frequency ratios, boundary conditions of the mode shapes.
import { betaL, shape, omega } from '../js/modes.js';
export function modesChecks(check, near) {
  check('modes: cantilever βL = 1.8751, 4.6941, 7.8548 (textbook roots)', Math.abs(betaL('cant', 1) - 1.8751) < 1e-4 && Math.abs(betaL('cant', 2) - 4.6941) < 1e-4 && Math.abs(betaL('cant', 3) - 7.8548) < 1e-4);
  check('modes: fixed-fixed βL = 4.7300, 7.8532, 10.9956', Math.abs(betaL('ff', 1) - 4.7300) < 1e-4 && Math.abs(betaL('ff', 2) - 7.8532) < 1e-4 && Math.abs(betaL('ff', 3) - 10.9956) < 1e-4);
  check('modes: cantilever f2/f1 ≈ 6.27; simply supported f2/f1 = 4', Math.abs((betaL('cant', 2) / betaL('cant', 1)) ** 2 - 6.267) < 0.01 && near((betaL('ss', 2) / betaL('ss', 1)) ** 2, 4, 1e-12));
  const p = { E: 207e9, I: 1e-8, rho: 7850, A: 1e-4, L: 1 };
  check('modes: simply supported ω1 = π²·√(EI/(ρAL⁴))', near(omega(Math.PI, p), Math.PI ** 2 * Math.sqrt(207e9 * 1e-8 / (7850 * 1e-4)), 1e-12));
  const c = shape('cant', betaL('cant', 1)), h = 1e-4, d2 = (f, u) => (f(u + h) - 2 * f(u) + f(u - h)) / (h * h), d3 = (f, u) => (f(u + 2 * h) - 2 * f(u + h) + 2 * f(u - h) - f(u - 2 * h)) / (2 * h ** 3);
  check('modes: cantilever shape: zero deflection at the root, zero moment and shear at the free tip', Math.abs(c(0)) < 1e-12 && Math.abs(d2(c, 1 - 2 * h)) < 1e-2 && Math.abs(d3(c, 1 - 3 * h)) < 0.5);
  const ff = shape('ff', betaL('ff', 2));
  check('modes: fixed-fixed shape is zero at both ends; mode 2 has a node in the middle', Math.abs(ff(0)) < 1e-12 && Math.abs(ff(1)) < 1e-6 && Math.abs(ff(0.5)) < 1e-6);
}
