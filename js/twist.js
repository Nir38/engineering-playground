// twist.js: torsion of thin-walled sections, wall thickness t uniform. Source: Shigley's Mechanical
// Engineering Design, 10th ed., section 3-12:
//   closed section (Bredt): τ = T/(2·Am·t), angle of twist θ = T·L·s/(4·Am²·G·t), i.e. J = 4·Am²·t/s
//   (Am = area inside the wall's mid-line, s = mid-line length);
//   open section (made of thin strips of length b): J = Σ b·t³/3, τmax = T·t/J, θ = T·L/(G·J).
// A slit tube is the same tube cut open along its length: J drops by 3(r/t)². Units: N·mm, mm, MPa, rad.
// Tests: tests/twist-cases.mjs.
export const SRC_TW = "Shigley's Mechanical Engineering Design, 10th ed., סעיף 3-12";
// shape: 'tube' (mean diameter dm), 'box' (mean width b, height h); open = slit along the length
export function section(shape, dims, t, open) {
  let Am, s;
  if (shape === 'tube') { Am = (Math.PI * dims.dm * dims.dm) / 4; s = Math.PI * dims.dm; }
  else { Am = dims.b * dims.h; s = 2 * (dims.b + dims.h); }
  const J = open ? (s * t ** 3) / 3 : (4 * Am * Am * t) / s;
  return { Am, s, J, open };
}
export function twist({ shape, dims, t, open, T, L, G }) {
  const sc = section(shape, dims, t, open), tau = open ? (T * t) / sc.J : T / (2 * sc.Am * t), theta = (T * L) / (G * sc.J);
  return { ...sc, tau, theta, deg: (theta * 180) / Math.PI, area: sc.s * t };
}
