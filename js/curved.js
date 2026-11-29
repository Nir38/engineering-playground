// curved.js: curved beams in bending (crane hook, C-frame). Source: Shigley's Mechanical Engineering Design,
// 10th ed., section 3-18 and Table 3-4: the neutral axis rn = A / ∫dA/r lies toward the centre of curvature,
// e = rc − rn; bending stress σ = M·y/(A·e·(rn − y)), y from the neutral axis toward the centre; at the inner
// and outer fibres σi = M·ci/(A·e·ri), σo = −M·co/(A·e·ro), ci = rn − ri, co = ro − rn.
//   rectangle (depth h = ro − ri): rn = h / ln(ro/ri)
//   circle (radius R, centroid at rc): rn = R² / (2(rc − √(rc² − R²)))
// A hook loaded through the centre of curvature: M = F·rc and a direct tension F/A at every fibre.
// Units: N, mm, MPa. Tests: tests/curved-cases.mjs.
export const SRC_CB = "Shigley's Mechanical Engineering Design, 10th ed., סעיף 3-18";
// shape 'rect' { ri, h, b } or 'circ' { ri, D }
export function geom(shape, g) {
  if (shape === 'rect') { const ro = g.ri + g.h, A = g.b * g.h, rc = g.ri + g.h / 2; return { A, ri: g.ri, ro, rc, rn: g.h / Math.log(ro / g.ri), I: (g.b * g.h ** 3) / 12, c: g.h / 2 }; }
  const R = g.D / 2, rc = g.ri + R, A = Math.PI * R * R; return { A, ri: g.ri, ro: g.ri + g.D, rc, rn: (R * R) / (2 * (rc - Math.sqrt(rc * rc - R * R))), I: (Math.PI * g.D ** 4) / 64, c: R };
}
export function hook(shape, g, F) {
  const s = geom(shape, g), e = s.rc - s.rn, M = F * s.rc, ci = s.rn - s.ri, co = s.ro - s.rn, direct = F / s.A;
  const bi = (M * ci) / (s.A * e * s.ri), bo = (-M * co) / (s.A * e * s.ro), straight = (M * s.c) / s.I;
  return { ...s, e, M, ci, co, direct, bi, bo, si: direct + bi, so: direct + bo, straightI: direct + straight, straightO: direct - straight };
}
// bending stress through the depth: r from ri to ro
export const bendAt = (s, M, r) => { const y = s.rn - r; return (M * y) / (s.A * (s.rc - s.rn) * r); };
