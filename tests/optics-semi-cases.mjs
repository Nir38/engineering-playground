// Optics, semiconductors and run-to-run control: every number in the worked examples and questions recomputed,
// plus an EWMA run-to-run simulation checked against its closed form.
const h = 6.62607015e-34, c = 299792458, q = 1.602176634e-19, kB = 1.380649e-23, e0 = 8.8541878128e-12;
const deg = (x) => (x * 180) / Math.PI;
export function opticsSemiChecks(check, near) {
  // ---------- optics ----------
  const di = 1 / (1 / 50 - 1 / 75);
  check('op-geo: thin lens f=50, do=75 → di=150, M=−2', near(di, 150, 1e-9) && near(-di / 75, -2, 1e-9));
  check('op-geo: critical angle glass→air = 41.8°', near(deg(Math.asin(1 / 1.5)), 41.8, 1e-3));
  check('op-geo: normal reflection of glass = 4%', near(((1.5 - 1) / 2.5) ** 2, 0.04, 1e-12));
  check('op-geo question: 1/50 + 1/75 would give 30 mm (the distractor)', near(1 / (1 / 50 + 1 / 75), 30, 1e-9));
  const d = 1e-3 / 1200;
  check('op-wave: 1200 l/mm = 833 nm; sinθ1 = 0.760, θ1 = 49.4°; 2nd order impossible', near(d * 1e9, 833.3, 1e-3) && near(633e-9 / d, 0.76, 1e-3) && near(deg(Math.asin(633e-9 / d)), 49.4, 2e-3) && (2 * 633e-9) / d > 1);
  const eV = (lam) => (h * c) / (lam * q);
  check('op-wave: photon 193 nm = 6.42 eV, 13.5 nm = 91.8 eV; 1240/λ rule', near(eV(193e-9), 6.42, 2e-3) && near(eV(13.5e-9), 91.8, 2e-3) && near((h * c) / q * 1e9, 1240, 1e-3));
  check('op-imaging: NA 0.5 → 325 nm, DOF 1064 nm; NA 0.9 → 180 nm, 328 nm; DOF ratio 3.24', near((0.61 * 266) / 0.5, 325, 2e-3) && near(266 / 0.25, 1064, 1e-9) && near((0.61 * 266) / 0.9, 180, 3e-3) && near(266 / 0.81, 328, 2e-3) && near((0.9 / 0.5) ** 2, 3.24, 1e-9));
  check('op-polar: Malus cos²60° = 25%; Brewster atan(1.5) = 56.3°; MgF2 quarter wave = 99.6 nm', near(Math.cos(Math.PI / 3) ** 2, 0.25, 1e-12) && near(deg(Math.atan(1.5)), 56.3, 1e-3) && near(550 / (4 * 1.38), 99.6, 1e-3));
  check('op-polar: one-layer MgF2 on glass leaves ≈1.4% reflection', near(((1.5 - 1.38 ** 2) / (1.5 + 1.38 ** 2)) ** 2, 0.014, 0.02));
  const w0 = 0.5e-3, lam = 633e-9;
  check('op-laser: θ = 0.40 mrad, zR = 1.24 m, focus 40 µm, 3.2e15 photons/s', near(lam / (Math.PI * w0), 0.403e-3, 2e-3) && near((Math.PI * w0 ** 2) / lam, 1.24, 2e-3) && near((lam * 0.1) / (Math.PI * w0), 40.3e-6, 2e-3) && near((1e-3 * lam) / (h * c), 3.19e15, 3e-3));
  check('op-interf: 1000 fringes = 316.4 µm; 10 hPa on 300 mm = 0.81 µm; Michelson: λ of travel = 2 fringes', near((1000 * 632.8) / 2 / 1000, 316.4, 1e-9) && near(300e3 * 0.27e-6 * 10, 0.81, 1e-9) && 632.8 / (632.8 / 2) === 2);
  // ---------- semiconductors ----------
  const ni = 1e10, ND = 1e16, sigma = 1.6e-19 * ND * 1350;
  check('sm-bands: p = ni²/n = 1e4; σ = 2.16 S/cm; ρ = 0.46 Ω·cm; λc(Si) = 1107 nm', near((ni * ni) / ND, 1e4, 1e-12) && near(sigma, 2.16, 1e-9) && near(1 / sigma, 0.463, 2e-3) && near(1240 / 1.12, 1107, 1e-3));
  const VT = (kB * 300) / q;
  check('sm-pn: VT(300 K) = 25.9 mV; +60 mV → ×10.1; VT·ln10 ≈ 60 mV', near(VT * 1e3, 25.85, 1e-3) && near(Math.exp(0.06 / 0.0259), 10.1, 0.01) && near(VT * Math.log(10) * 1e3, 59.5, 0.01));
  const iph = (1.6e-19 * 1e-6 * 633e-9) / (6.626e-34 * 3e8);
  check('sm-pn: photodiode 1 µW at 633 nm → 0.51 µA × 0.8 = 0.41 µA', near(iph * 1e6, 0.51, 0.01) && near(0.8 * iph * 1e6, 0.41, 0.01));
  const cox = (3.9 * e0) / 2e-9;
  check('sm-mos: Cox(2 nm) = 0.0173 F/m² = 1.73 µF/cm²; EOT(HfO2 3 nm) = 0.59 nm; (0.8)² = 0.64', near(cox, 0.0173, 2e-3) && near(cox * 1e2, 1.73, 2e-3) && near((3 * 3.9) / 20, 0.585, 1e-9) && near(0.8 ** 2, 0.64, 1e-12));
  check('sm-process: 100/2 = 50 s; 300/5 = 60 nm; non-uniformity (103−98)/(2·100.33) = 2.5%', near(100 / 2, 50, 1e-12) && near(300 / 5, 60, 1e-12) && near((103 - 98) / (2 * ((98 + 100 + 103) / 3)), 0.0249, 3e-3));
  check('sm-litho: DUV 42.9, EUV 12.3, High-NA 7.4 nm; DOF 124 → 45 nm', near((0.3 * 193) / 1.35, 42.9, 2e-3) && near((0.3 * 13.5) / 0.33, 12.27, 2e-3) && near((0.3 * 13.5) / 0.55, 7.36, 2e-3) && near(13.5 / 0.33 ** 2, 124, 2e-3) && near(13.5 / 0.55 ** 2, 44.6, 2e-3));
  const dpw = (Math.PI * 150 ** 2) / 100 - (Math.PI * 300) / Math.sqrt(200);
  check('sm-yield: DPW = 706.9 − 66.6 ≈ 640; Y = 90.5% → ≈579 good; 8 cm² → 44.9%; D 0.05 → 67%', near(dpw, 640, 2e-3) && near(Math.exp(-0.1), 0.905, 1e-3) && Math.round(dpw * Math.exp(-0.1)) === 579 && near(Math.exp(-0.8), 0.449, 1e-3) && near(Math.exp(-0.4), 0.670, 1e-3));
  // the wafer drawing's own count is a real geometric count (sanity, not the formula)
  // ---------- run-to-run (EWMA) ----------
  const ewma = (lambda, b, T, offsets, noise = () => 0) => { let a = 0, u = (T - a) / b; const ys = []; for (const off of offsets) { const y = off + b * u + noise(); ys.push(y); a = lambda * (y - b * u) + (1 - lambda) * a; u = (T - a) / b; } return ys; };
  check('ct-r2r: â1 = 0.3·4 = 1.2 nm, u2 = 49.4 s', near(0.3 * (104 - 100), 1.2, 1e-12) && near((100 - 1.2) / 2, 49.4, 1e-12));
  {
    const ys = ewma(0.3, 2, 100, new Array(12).fill(4)); // a step offset of 4 nm appears before the first run
    const errs = ys.map((y) => y - 100);
    check('ct-r2r: after a step offset, the error decays as (1−λ)^k', errs.every((e, k) => near(e, 4 * 0.7 ** k, 1e-9)), errs.map((e) => e.toFixed(3)).join(' '));
    check('ct-r2r: 0.7^5 = 0.168 (< 20%), 0.7^4 = 0.24', near(0.7 ** 5, 0.168, 1e-3) && 0.7 ** 4 > 0.2);
    const ramp = ewma(0.3, 2, 100, Array.from({ length: 60 }, (_, k) => 0.5 * k)); // drift 0.5 nm per run
    const tail = ramp.slice(-5).map((y) => y - 100);
    check('ct-r2r: under a linear drift, plain EWMA keeps a constant error δ/λ', tail.every((e) => near(e, 0.5 / 0.3, 1e-6)), tail.join(' '));
    // noise: large λ passes more measurement noise; variance of the output ≈ σ²·2/(2−λ) for white noise and no drift
    let seed = 3; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; const g = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
    const varOf = (lam) => { seed = 3; const y = ewma(lam, 2, 100, new Array(20000).fill(0), g).slice(100); const m = y.reduce((a, b) => a + b, 0) / y.length; return y.reduce((a, b) => a + (b - m) ** 2, 0) / y.length; };
    const v2 = varOf(0.2), v8 = varOf(0.8);
    check('ct-r2r: λ = 0.8 passes more noise than λ = 0.2, and both match 2/(2−λ)', v8 > v2 && near(v2, 2 / 1.8, 0.04) && near(v8, 2 / 1.2, 0.04), `${v2} ${v8}`);
  }

  {
    const c = 3e8, L = Math.log, S = Math.sqrt, P = Math.PI;
    check('op-laser: threshold gain, quantum defect, slope output', near(L(1 / 0.98) / 0.2, 0.101, 0.01) && near(1 - 808 / 1064, 0.24, 0.01) && near(0.4 * 8, 3.2, 1e-9));
    check('op-lz-cavity: FSR, peak/average power, bandwidth', near(c / 0.6, 5e8, 1e-6) && near(1e-2 / 1e-8, 1e6, 1e-9) && near(1e-2 * 1e4, 100, 1e-9) && near(0.441 / 1e-13, 4.41e12, 1e-6) && near(c / 3, 1e8, 1e-6));
    const eV = (nm) => 1239.84 / nm;
    check('op-lz-types: harmonics and photon energies', near(1064 / 2, 532, 1e-9) && near(1064 / 3, 354.7, 1e-3) && near(1064 / 4, 266, 1e-9) && near(eV(1064), 1.17, 0.01) && near(eV(532), 2.33, 0.01) && near(eV(354.7), 3.50, 0.01) && near(eV(266), 4.66, 0.01) && near(1 / (1 / 1064 + 1 / 532), 354.7, 1e-3));
    const zr = (w, l) => P * w * w / l;
    check('op-lz-beam: Rayleigh length, focus and depth with an expander', near(zr(0.5e-3, 633e-9), 1.24, 0.01) && near(2 * zr(40.3e-6, 633e-9), 0.016, 0.03) && near(2 * zr(10e-6, 633e-9), 1e-3, 0.03) && near(100 / 25, 4, 1e-9));
    check('op-lz-matter: fluence and thermal diffusion length', near(P * 0.0025 ** 2, 1.96e-5, 0.01) && near(1e-3 / (P * 0.0025 ** 2), 51, 0.01) && near(2 * S(0.8e-8), 1.8e-4, 0.01) && near(2 * S(0.8e-13), 5.7e-7, 0.01));
    const mpe = 1.8 * 0.25 ** 0.75 / 0.25, H0 = 1 / (P * 0.35 ** 2);
    check('op-lz-safety: MPE, exposure, OD and NOHD', near(mpe, 2.55, 0.01) && near(H0, 2.6, 0.01) && near(Math.log10(2600 / 2.55), 3.0, 0.01) && near((S(4 / (P * 25.5)) - 0.002) / 0.001, 221, 0.02));
    check('op-lz-sense: time of flight, triangulation, Doppler and averaging', near(2 * 0.15 / c, 1e-9, 1e-6) && near(2e-3 / c, 6.7e-12, 0.01) && near(200 * Math.sin(70 * P / 180), 188, 0.01) && near(188 * 50 / 1000, 9.4, 0.01) && near(0.2 / 633e-9, 316e3, 0.01) && 2 ** 6 === 64 && 2 ** 4 === 16);
  }
}
