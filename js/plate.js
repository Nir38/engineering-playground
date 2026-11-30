// plate.js: a solid circular plate of radius a and thickness t under uniform pressure q (small deflection,
// Kirchhoff plate theory). Flexural rigidity D = E·t³/(12(1 − ν²)). With r from the centre:
//   clamped edge:  w = q(a² − r²)²/(64D);  Mr = q[a²(1+ν) − r²(3+ν)]/16;  Mt = q[a²(1+ν) − r²(1+3ν)]/16
//   simply supported: w = q(a² − r²)/(64D)·((5+ν)/(1+ν)·a² − r²);  Mr = q(3+ν)(a² − r²)/16;
//                     Mt = q[a²(3+ν) − r²(1+3ν)]/16
//   bending stress at the surface σ = 6M/t².  Maxima: clamped σ = 3qa²/(4t²) at the edge (radial);
//   simply supported σ = 3(3+ν)qa²/(8t²) at the centre.
// The theory holds while the deflection stays small compared with the thickness.
// Source: Timoshenko & Woinowsky-Krieger, Theory of Plates and Shells, chapter 3 (symmetrical bending of
// circular plates). Units: N, mm, MPa. Tests: tests/plate-cases.mjs.
export const SRC_PL = 'Timoshenko & Woinowsky-Krieger, Theory of Plates and Shells, פרק 3 (לוחות עגולים)';
export function plate({ q, a, t, E, nu, edge }) {
  const D = (E * t ** 3) / (12 * (1 - nu * nu));
  const w = edge === 'clamped' ? (r) => (q * (a * a - r * r) ** 2) / (64 * D) : (r) => ((q * (a * a - r * r)) / (64 * D)) * (((5 + nu) / (1 + nu)) * a * a - r * r);
  const Mr = edge === 'clamped' ? (r) => (q * (a * a * (1 + nu) - r * r * (3 + nu))) / 16 : (r) => (q * (3 + nu) * (a * a - r * r)) / 16;
  const Mt = edge === 'clamped' ? (r) => (q * (a * a * (1 + nu) - r * r * (1 + 3 * nu))) / 16 : (r) => (q * (a * a * (3 + nu) - r * r * (1 + 3 * nu))) / 16;
  const sr = (r) => (6 * Mr(r)) / (t * t), stn = (r) => (6 * Mt(r)) / (t * t);
  const smax = edge === 'clamped' ? (3 * q * a * a) / (4 * t * t) : (3 * (3 + nu) * q * a * a) / (8 * t * t);
  return { D, w, Mr, Mt, sr, st: stn, wmax: w(0), smax };
}
