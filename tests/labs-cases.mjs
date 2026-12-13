// labs-cases.mjs: checks for js/labs.js against closed forms
import * as L from '../js/labs.js';

export function labsChecks(check, near) {
  const s = L.step2({ zeta: 0.4, wn: 10, T: 2, n: 4000 }), inf = L.stepInfo(s);
  check('labs poles: overshoot matches e^(−πζ/√(1−ζ²))', near(inf.os, L.osFromZeta(0.4), 0.01), inf.os);
  check('labs poles: peak time = π/ωd', near(inf.tp, Math.PI / (10 * Math.sqrt(0.84)), 0.01), inf.tp);
  const s3 = L.step2({ zeta: 0.4, wn: 10, p3: 2, T: 6, n: 3000 }), i3 = L.stepInfo(s3);
  check('labs poles: a slow third pole removes the overshoot and slows the response', i3.os < 1 && i3.ts > 1.5, JSON.stringify(i3));
  const p = L.poles2(0.5, 4); check('labs poles: pole location −ζωn ± jωd', near(p[0].re, -2, 1e-9) && near(p[0].im, 4 * Math.sqrt(0.75), 1e-9));
  for (const d of [0, 1]) {
    const km = L.kpMaxDigital({ Ts: 0.2, delay: d });
    const stable = L.digital({ Kp: km * 0.95, Ts: 0.2, delay: d, T: 200 }), bad = L.digital({ Kp: km * 1.05, Ts: 0.2, delay: d, T: 200 });
    check(`labs digital: Kp limit ${d ? 'with' : 'without'} one-sample delay is the stability edge`, !stable.unstable && bad.unstable, km);
  }
  check('labs digital: P-only steady error 1/(1+Kp)', near(1 - L.digital({ Kp: 3, Ts: 0.05, T: 20 }).y.at(-1), 0.25, 0.01));
  check('labs digital: the delay lowers the Kp limit', L.kpMaxDigital({ Ts: 0.1, delay: 1 }) < L.kpMaxDigital({ Ts: 0.1, delay: 0 }));
  const tr = L.profile({ D: 0.3, vmax: 1, amax: 10 }), sc = L.profile({ D: 0.3, vmax: 1, amax: 10, jerk: 200 });
  check('labs motion: trapezoid reaches D and stops (time 2·v/a + (D − v²/a)/v)', near(tr.x.at(-1), 0.3, 1e-3) && Math.abs(tr.v.at(-1)) < 1e-6 && near(tr.T, 0.4, 1e-9), tr.x.at(-1));
  check('labs motion: S-curve also reaches D, longer by a/j', near(sc.x.at(-1), 0.3, 1e-3) && near(sc.T, 0.45, 1e-9));
  const short = L.profile({ D: 0.02, vmax: 1, amax: 10 }); check('labs motion: short move is triangular (no cruise)', short.tc === 0 && near(short.T, 2 * Math.sqrt(0.002), 1e-9));
  check('labs motion: S-curve cuts the residual vibration', L.residual(sc, 20).res < 0.1 * L.residual(tr, 20).res);
  const quasi = L.residual(L.profile({ D: 0.3, vmax: 1, amax: 10 }), 200, 0.02); check('labs motion: stiff structure deflects about a/ω² during acceleration', near(quasi.peak, 10 / (2 * Math.PI * 200) ** 2, 1.2), quasi.peak);
  const r = L.r2r({ drift: 0.3, sigma: 0, lambda: 0.3, N: 200 }); check('labs r2r: EWMA steady error under drift = δ/λ', near(r.y.at(-1) - 100, 1, 0.01), r.y.at(-1));
  const sh = L.r2r({ drift: 0, shift: 6, sigma: 0, lambda: 0.5, N: 60 }); check('labs r2r: a step shift is removed (error ×(1−λ) per wafer)', Math.abs(sh.y.at(-1) - 100) < 1e-6 && near(sh.y[30] - 100, 6, 1e-9) && near(sh.y[31] - 100, 3, 1e-9));
  const un = L.r2r({ drift: 0, shift: 6, sigma: 0, lambda: 0.9, gm: -2 / 3, N: 60 }); check('labs r2r: model gain too small ×3 with λ = 0.9 is unstable (λg/ĝ > 2)', Math.abs(un.y.at(-1) - 100) > 6);
  check('labs lens: do = 3f gives di = 1.5f and m = −0.5', near(L.thinLens(100, 300).di, 150, 1e-9) && near(L.thinLens(100, 300).m, -0.5, 1e-9));
  check('labs lens: inside the focus the image is virtual and magnified', L.thinLens(100, 50).di < 0 && near(L.thinLens(100, 50).m, 2, 1e-9));
  check('labs lens: diverging lens image is virtual, upright, smaller', L.thinLens(-100, 200).di < 0 && L.thinLens(-100, 200).m > 0 && L.thinLens(-100, 200).m < 1);
  const b = L.focusSpot({ lambda: 1064e-9, f: 0.1, win: 3e-3 });
  check('labs beam: 2w0 = 4λf/(πD)', near(2 * b.w0, (4 * 1064e-9 * 0.1) / (Math.PI * 6e-3), 1e-9) && near(b.zR, (Math.PI * b.w0 ** 2) / 1064e-9, 1e-9));
  check('labs beam: radius at z_R is √2·w0', near(L.beamRadius(b.w0, b.zR, b.zR), Math.SQRT2 * b.w0, 1e-12));
  const q = L.pulseNumbers({ P: 10, f: 1e5, tp: 10e-9, d: 30e-6, v: 1 });
  check('labs process: E = P/f, Ppk = E/τ, pitch = v/f', near(q.E, 1e-4, 1e-9) && near(q.Ppk, 1e4, 1e-9) && near(q.pitch, 1e-5, 1e-9) && near(q.F / 1e4, 1e-4 / (Math.PI * (15e-4) ** 2), 1e-9));
  check('labs process: thermal length 2√(Dτ)', near(L.diffLength(0.04, 10e-9), 2 * Math.sqrt(4e-10), 1e-12));
  check('labs safety: visible MPE at 0.25 s = 2.55 mW/cm² (as in the lesson)', near(L.mpe('vis', 0.25) * 1000, 2.546, 0.005));
  check('labs safety: CO₂ 10 s MPE ≈ 0.1 W/cm²', near(L.mpe('co2', 10), 0.0996, 0.01));
  const M = L.mpe('vis', 0.25), N = L.nohd(0.005, 0.2, 1e-3, M);
  check('labs safety: at the NOHD the irradiance equals the MPE', near(L.irradiance(0.005, 0.2, 1e-3, N), M, 1e-9) && near(L.odNeeded(10 * M, M), 1, 1e-12));
  const dd = L.diodeOp({ Vs: 5, R: 1000, Is: 1e-14 });
  check('labs diode: KVL at the operating point', near(dd.I * 1000 + dd.Vd, 5, 1e-9) && near(L.diodeI(dd.Vd, 1e-14, 1, 300), dd.I, 1e-6) && dd.Vd > 0.6 && dd.Vd < 0.75, dd.Vd);
  check('labs diode: V_T at 300 K ≈ 25.85 mV', near(L.VT(300), 0.025852, 1e-3));
  const hot = L.diodeOp({ Vs: 5, R: 1000, Is: L.isAtT(1e-14, 350), Tk: 350 }), tc = ((hot.Vd - dd.Vd) / 50) * 1000;
  check('labs diode: forward voltage falls ~1–2.5 mV/K', tc < -1 && tc > -2.5, tc);
  const ms = L.mosId({ Vgs: 2, Vds: 3, Vth: 0.7, k: 2e-3 }), ml = L.mosId({ Vgs: 2, Vds: 0.5, Vth: 0.7, k: 2e-3 });
  check('labs mosfet: saturation ½k·Vov² and linear k(Vov·Vds − Vds²/2)', ms.region === 'sat' && near(ms.Id, 0.5 * 2e-3 * 1.69, 1e-9) && ml.region === 'lin' && near(ml.Id, 2e-3 * (1.3 * 0.5 - 0.125), 1e-9));
  check('labs mosfet: continuous at Vds = Vov', near(L.mosId({ Vgs: 2, Vds: 1.3 - 1e-9, Vth: 0.7, k: 2e-3 }).Id, L.mosId({ Vgs: 2, Vds: 1.3, Vth: 0.7, k: 2e-3 }).Id, 1e-6) && L.mosId({ Vgs: 0.5, Vds: 3, Vth: 0.7, k: 2e-3 }).Id === 0);
  const li = L.litho({ lambda: 193, NA: 1.35, k1: 0.3 });
  check('labs litho: ArF immersion k1 = 0.3 → 42.9 nm, DOF 106 nm', near(li.CD, 42.9, 0.01) && near(li.DOF, 105.9, 0.01));
  check('labs yield: 300 mm, 100 mm² → 640 gross dies', L.diesPerWafer(300, 100) === 640);
  check('labs yield: Poisson e^(−AD0), Murphy ≥ Poisson', near(L.yieldPoisson(1, 0.1), Math.exp(-0.1), 1e-12) && L.yieldMurphy(2, 0.5) > L.yieldPoisson(2, 0.5) && near(L.yieldMurphy(1e-12, 1), 1, 1e-9));

  check('labs interf: λ/4 mirror move = half a fringe (dark), λ/2 = one fringe', near(L.michelsonI(0.633 / 4, 0.633), 0, 1e-9) || Math.abs(L.michelsonI(0.633 / 4, 0.633)) < 1e-12);
  check('labs interf: N = 2d/λ', near(L.fringes(0.6328, 0.6328), 2, 1e-12) && near(L.michelsonI(0.6328 / 2, 0.6328), 1, 1e-12));
  check('labs interf: visibility 1 at zero path difference, e⁻¹ at Lc', near(L.visibility(0, 20), 1, 1e-12) && near(L.visibility(20, 20), Math.exp(-1), 1e-12));
  check('labs interf: 1 K over 1 m of air ≈ 0.93 µm', near(L.airError(1, 1), 0.93e-6, 1e-9));
  check('labs sem: electron wavelength 3.70 pm at 100 kV, 12.2 pm at 10 kV', near(L.lambdaE(1e5) * 1e12, 3.701, 0.002) && near(L.lambdaE(1e4) * 1e12, 12.20, 0.002));
  check('labs sem: Kanaya range shrinks with Z·ρ and grows like E^1.67', L.kanaya(20, 196.97, 79, 19.3) < L.kanaya(20, 28.09, 14, 2.33) && near(L.kanaya(20, 28.09, 14, 2.33) / L.kanaya(10, 28.09, 14, 2.33), 2 ** 1.67, 1e-9));
  const pp = (a) => L.probeSize({ V: 20000, alpha: a, I: 1e-11, beta20: 1e12, Cs: 2e-3, Cc: 2e-3, dE: 0.5 });
  check('labs sem: probe size has an optimum aperture (smaller and larger α are worse)', pp(10e-3).d < pp(3e-3).d && pp(10e-3).d < pp(20e-3).d && near(pp(10e-3).ds, 0.5 * 2e-3 * 1e-6, 1e-9));

  const pr = L.principal(80, -40, 30);
  check('labs vm: principal stresses 20 ± √(60² + 30²)', near(pr.s1, 20 + Math.hypot(60, 30), 1e-12) && near(pr.s2, 20 - Math.hypot(60, 30), 1e-12));
  check('labs vm: von Mises equals the principal-stress form', near(L.vonMises(80, -40, 30), Math.sqrt(pr.s1 ** 2 - pr.s1 * pr.s2 + pr.s2 ** 2), 1e-12));
  check('labs vm: pure shear yields at Sy/√3 (VM) and Sy/2 (Tresca)', near(L.vonMises(0, 0, 100 / Math.sqrt(3)), 100, 1e-12) && near(L.tresca(0, 0, 50), 100, 1e-12));
  check('labs vm: uniaxial stress gives σ for both criteria', near(L.vonMises(250, 0, 0), 250, 1e-12) && near(L.tresca(250, 0, 0), 250, 1e-12));
  const Tm = (n) => L.motorTorque(1e-4, 9e-4, n, 100);
  check('labs imatch: optimum ratio √(JL/Jm) = 3 minimises torque', near(L.nOpt(1e-4, 9e-4), 3, 1e-12) && Tm(3) < Tm(2.9) && Tm(3) < Tm(3.1) && near(Tm(3), 2 * 3 * 1e-4 * 100, 1e-12));
  check('labs grr: erf(1) = 0.8427, Φ(1.96) = 0.975', near(L.erf(1), 0.842701, 1e-5) && near(L.normCdf(1.96), 0.975, 1e-4));
  const m0 = L.misclass({ mu: 0, sp: 1, sm: 0, LSL: -3, USL: 3 }), m1 = L.misclass({ mu: 0, sp: 1, sm: 0.5, LSL: -3, USL: 3 });
  check('labs grr: a perfect gage misclassifies nothing; a noisy one does', m0.falseReject < 1e-9 && m0.falseAccept < 1e-9 && m1.falseReject > 1e-4 && m1.falseAccept > 1e-4);
  const lp = L.lumped({ D: 0.02, k: 200, rho: 2700, c: 900, h: 50 });
  check('labs lumped: sphere Lc = D/6, τ = ρcLc/h, Bi = hLc/k', near(lp.Lc, 0.02 / 6, 1e-12) && near(lp.tau, 2700 * 900 * (0.02 / 6) / 50, 1e-12) && near(lp.Bi, 50 * (0.02 / 6) / 200, 1e-12));
  check('labs lumped: after one τ, 63.2% of the difference is gone', near(L.lumpedT(lp.tau, lp.tau, 100, 0), 100 / Math.E, 1e-12));
  const steel = { E: 210, sy: 350, rho: 7850, cost: 1 }, alu = { E: 70, sy: 250, rho: 2700, cost: 3 };
  check('labs ashby: for a tie steel ≈ aluminium (E/ρ), for a beam aluminium wins (E^½/ρ)', near(L.INDICES.tie[1](steel) / L.INDICES.tie[1](alu), 1.03, 0.02) && L.INDICES.beam[1](alu) > 1.5 * L.INDICES.beam[1](steel));
  check('labs battery: at the rated current Peukert gives the rated time', near(L.peukert(100, 20, 5, 1.25), 20, 1e-12) && L.peukert(100, 20, 20, 1.25) < 100 / 20);
}
