// modes.js: bending natural frequencies and mode shapes of a uniform Euler–Bernoulli beam.
//   ω_n = (β_n·L)²·√(E·I/(ρ·A·L⁴))
// Characteristic equations (roots β_n·L found by bisection):
//   simply supported: sin(βL) = 0 → βL = nπ;  cantilever: cos(βL)·cosh(βL) = −1;  fixed-fixed: cos(βL)·cosh(βL) = 1.
// Mode shapes (x from the left end, which is the clamped end of the cantilever):
//   SS: sin(βx);  cantilever and fixed-fixed: cosh βx − cos βx − σ(sinh βx − sin βx),
//   σ = (cosh βL + cos βL)/(sinh βL + sin βL) (cantilever), (cosh βL − cos βL)/(sinh βL − sin βL) (fixed-fixed).
// Source: Rao, Mechanical Vibrations, chapter on continuous systems (transverse vibration of beams).
// SI units: m, Pa, kg/m³, rad/s. Tests: tests/modes-cases.mjs.
export const SRC_MO = 'Rao, Mechanical Vibrations, פרק מערכות רציפות (רטט רוחבי של קורות)';
const CH = { ss: (x) => Math.sin(x), cant: (x) => Math.cos(x) * Math.cosh(x) + 1, ff: (x) => Math.cos(x) * Math.cosh(x) - 1 };
export function betaL(bc, n) {
  if (bc === 'ss') return n * Math.PI;
  // roots lie near (n − ½)π (cantilever) and (n + ½)π (fixed-fixed); bracket ±0.45π around that guess
  const c = bc === 'cant' ? (n - 0.5) * Math.PI : (n + 0.5) * Math.PI, f = (x) => CH[bc](x) / Math.cosh(x);
  let a = c - 0.45 * Math.PI, b = c + 0.45 * Math.PI;
  for (let i = 0; i < 200; i++) { const m = (a + b) / 2; if (Math.sign(f(m)) === Math.sign(f(a))) a = m; else b = m; }
  return (a + b) / 2;
}
export function shape(bc, bl) {
  if (bc === 'ss') return (u) => Math.sin(bl * u);
  const s = bc === 'cant' ? (Math.cosh(bl) + Math.cos(bl)) / (Math.sinh(bl) + Math.sin(bl)) : (Math.cosh(bl) - Math.cos(bl)) / (Math.sinh(bl) - Math.sin(bl));
  return (u) => Math.cosh(bl * u) - Math.cos(bl * u) - s * (Math.sinh(bl * u) - Math.sin(bl * u));
}
export const omega = (bl, { E, I, rho, A, L }) => bl * bl * Math.sqrt((E * I) / (rho * A * L ** 4));
