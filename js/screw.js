// screw.js: power screws (lead screws, screw jacks). Thread unwrapped into an inclined plane of base π·dm and
// rise l (lead). Thread half-angle α: square 0°, ACME 14.5°, metric trapezoidal 15° (friction × sec α).
//   T_raise = (F·dm/2)·(l + π·f·dm·sec α)/(π·dm − f·l·sec α) + F·fc·dc/2
//   T_lower = (F·dm/2)·(π·f·dm·sec α − l)/(π·dm + f·l·sec α) + F·fc·dc/2
//   self-locking (thread alone) when π·f·dm·sec α > l;  efficiency e = F·l/(2π·T_raise).
// dm = d − p/2, lead l = starts·p. Source: Shigley's Mechanical Engineering Design, section 8-2.
// Units: N, mm, N·mm. Tests: tests/screw-cases.mjs.
export const SRC_PS = 'Shigley\'s Mechanical Engineering Design, סעיף 8-2 (Power Screws)';
export const THREADS = { sq: { name: 'מרובע', a: 0 }, acme: { name: 'ACME (29°)', a: 14.5 }, tr: { name: 'טרפזי מטרי Tr (30°)', a: 15 } };

export function screw({ F, d, p, starts = 1, f, fc = 0, dc = 0, thread = 'sq' }) {
  const dm = d - p / 2, l = starts * p, sec = 1 / Math.cos((THREADS[thread].a * Math.PI) / 180), fs = f * sec;
  const Tc = (F * fc * dc) / 2;
  const TrT = ((F * dm) / 2) * (l + Math.PI * fs * dm) / (Math.PI * dm - fs * l);
  const TlT = ((F * dm) / 2) * (Math.PI * fs * dm - l) / (Math.PI * dm + fs * l);
  const Tr = TrT + Tc, Tl = TlT + Tc;
  return { dm, l, lambda: Math.atan(l / (Math.PI * dm)) * 180 / Math.PI, Tc, TrT, TlT, Tr, Tl, self: TlT > 0, e: (F * l) / (2 * Math.PI * Tr), e0: (F * l) / (2 * Math.PI * TrT) };
}
