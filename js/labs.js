// labs.js: the math behind the playground "labs" (control, run-to-run, optics & lasers, semiconductors).
// Pure functions, no DOM. Checked in tests/labs-cases.mjs.

// ---------------- second-order poles and step response ----------------
// G(s) = ωn² / (s² + 2ζωn s + ωn²), optionally times an extra real pole a/(s + a)
export function poles2(zeta, wn) {
  if (zeta < 1) { const wd = wn * Math.sqrt(1 - zeta * zeta); return [{ re: -zeta * wn, im: wd }, { re: -zeta * wn, im: -wd }]; }
  const r = wn * Math.sqrt(zeta * zeta - 1); return [{ re: -zeta * wn + r, im: 0 }, { re: -zeta * wn - r, im: 0 }];
}
// RK4 step response of the (optionally third-order) system; returns { t, y }
export function step2({ zeta, wn, p3 = 0, T, n = 600 }) {
  const dt = T / n, t = [0], y = [0];
  // states: x1 = output of the 2nd-order part, x2 = its derivative, x3 = output of the extra pole
  let s = [0, 0, 0];
  const f = (x) => [x[1], wn * wn * (1 - x[0]) - 2 * zeta * wn * x[1], p3 ? p3 * (x[0] - x[2]) : 0];
  for (let k = 1; k <= n; k++) {
    const k1 = f(s), k2 = f(s.map((v, i) => v + (dt / 2) * k1[i])), k3 = f(s.map((v, i) => v + (dt / 2) * k2[i])), k4 = f(s.map((v, i) => v + dt * k3[i]));
    s = s.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    t.push(k * dt); y.push(p3 ? s[2] : s[0]);
  }
  return { t, y };
}
// read overshoot (%), peak time, 10–90% rise and 2% settling from a unit step response
export function stepInfo({ t, y }, final = 1) {
  let pk = 0, tp = 0; y.forEach((v, i) => { if (v > pk) { pk = v; tp = t[i]; } });
  const t10 = t[y.findIndex((v) => v >= 0.1 * final)], t90 = t[y.findIndex((v) => v >= 0.9 * final)];
  let ts = 0; for (let i = y.length - 1; i >= 0; i--) if (Math.abs(y[i] - final) > 0.02 * final) { ts = t[Math.min(i + 1, t.length - 1)]; break; }
  const settled = Math.abs(y[y.length - 1] - final) <= 0.02 * final;
  return { os: Math.max(0, (pk / final - 1) * 100), tp: pk > final ? tp : null, rise: t10 !== undefined && t90 !== undefined ? t90 - t10 : null, ts: settled ? ts : null };
}
export const osFromZeta = (z) => (z >= 1 ? 0 : 100 * Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z)));

// ---------------- digital control: P/PI on a first-order plant through a zero-order hold ----------------
// plant τ·ẏ = −y + K·u, controller updates every Ts; delay = 1 → the new u is applied one sample later
export function digital({ tau = 1, K = 1, Kp, Ki = 0, Ts, delay = 0, T = 6, sub = 40 }) {
  const out = { t: [0], y: [0], u: [0], tk: [], uk: [] }, a = Math.exp(-Ts / tau);
  let y = 0, I = 0, uHeld = 0, uNext = 0, t = 0;
  const N = Math.ceil(T / Ts);
  for (let k = 0; k < N; k++) {
    const e = 1 - y; I += Ki * e * Ts; const uc = Kp * e + I;
    if (delay) { uHeld = uNext; uNext = uc; } else uHeld = uc;
    out.tk.push(t); out.uk.push(uHeld);
    // exact solution over the hold interval, sampled finely for the plot
    const y0 = y;
    for (let j = 1; j <= sub; j++) { const h = (Ts * j) / sub; const yy = K * uHeld + (y0 - K * uHeld) * Math.exp(-h / tau); out.t.push(t + h); out.y.push(yy); out.u.push(uHeld); }
    y = K * uHeld + (y0 - K * uHeld) * a; t += Ts;
    if (!Number.isFinite(y) || Math.abs(y) > 1e6) { out.unstable = true; break; }
  }
  return out;
}
// largest stable Kp for P control (Ki = 0) on the ZOH first-order plant
export function kpMaxDigital({ tau = 1, K = 1, Ts, delay = 0 }) {
  const a = Math.exp(-Ts / tau), b = K * (1 - a);
  // no delay: pole a − b·Kp; |.| < 1 ⇒ Kp < (1 + a)/b
  if (!delay) return (1 + a) / b;
  // one-sample delay: z² − a z + b Kp = 0; for a ≥ 0 the limit is the product of roots = 1 ⇒ Kp < 1/b
  return 1 / b;
}

// ---------------- motion profiles and residual vibration ----------------
// trapezoid (jerk = 0 means infinite jerk) or S-curve with a jerk limit; returns time samples of a, v, x
export function profile({ D, vmax, amax, jerk = 0, n = 800 }) {
  // S-curve built by convolving the trapezoidal acceleration with a box of length Tj = amax/jerk
  const Tj = jerk > 0 ? amax / jerk : 0;
  // trapezoidal velocity profile first (for the smoothed one the move is longer by Tj)
  let ta = vmax / amax, tc;
  if (amax * ta * ta > D) { ta = Math.sqrt(D / amax); tc = 0; } else tc = (D - amax * ta * ta) / (amax * ta);
  const Ttr = 2 * ta + tc, Tm = Ttr + Tj, Tend = Tm * 1.0;
  const aTr = (t) => (t < 0 ? 0 : t < ta ? amax : t < ta + tc ? 0 : t < Ttr ? -amax : 0);
  const Tsim = Tend * 1.6, dt = Tsim / n, t = [], a = [], v = [], x = [];
  let vv = 0, xx = 0;
  // moving-average of the trapezoid acceleration over Tj (exact via the integral of aTr)
  const intA = (t1) => { if (t1 <= 0) return 0; const c = Math.min(t1, ta) * amax; const d = t1 > ta + tc ? -Math.min(t1 - ta - tc, ta) * amax : 0; return c + d; };
  const acc = (tt) => (Tj > 0 ? (intA(tt) - intA(tt - Tj)) / Tj : aTr(tt));
  for (let k = 0; k <= n; k++) {
    const tt = k * dt, ac = acc(tt);
    t.push(tt); a.push(ac); v.push(vv); x.push(xx);
    // trapezoidal integration with the next sample
    const m = 24, h = dt / m; // fine midpoint steps so the jumps of a trapezoid do not bias v and x
    for (let j = 0; j < m; j++) { const am = acc(tt + (j + 0.5) * h); xx += vv * h + 0.5 * am * h * h; vv += am * h; }
  }
  return { t, a, v, x, T: Tm, ta, tc, Tj };
}
// a flexible mode (fn, ζ) driven by the base acceleration: q̈ + 2ζω q̇ + ω² q = −a(t). Residual = max |q| after the move
export function residual(prof, fn, zeta = 0.02) {
  const w = 2 * Math.PI * fn, { t, a } = prof, dt = t[1] - t[0];
  let q = 0, qd = 0, res = 0, peak = 0; const qs = [0];
  const sub = Math.max(1, Math.ceil((dt * w) / 0.2));
  for (let k = 0; k < t.length - 1; k++) {
    const h = dt / sub;
    for (let j = 0; j < sub; j++) {
      const ai = a[k] + ((a[k + 1] - a[k]) * j) / sub, af = a[k] + ((a[k + 1] - a[k]) * (j + 0.5)) / sub, ae = a[k] + ((a[k + 1] - a[k]) * (j + 1)) / sub;
      const F = (qq, vv, aa) => [vv, -aa - 2 * zeta * w * vv - w * w * qq];
      const k1 = F(q, qd, ai), k2 = F(q + (h / 2) * k1[0], qd + (h / 2) * k1[1], af), k3 = F(q + (h / 2) * k2[0], qd + (h / 2) * k2[1], af), k4 = F(q + h * k3[0], qd + h * k3[1], ae);
      q += (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); qd += (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    }
    qs.push(q); peak = Math.max(peak, Math.abs(q)); if (t[k + 1] > prof.T) res = Math.max(res, Math.abs(q));
  }
  return { q: qs, res, peak };
}

// ---------------- run-to-run (EWMA) ----------------
// process y = b0 + drift·k + shift(k ≥ kShift) + g·u + noise; model gain gm; target T
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (1664525 * s + 1013904223) >>> 0; return s / 4294967296; }; }
export function gauss(r) { let u = 0, v = 0; while (u === 0) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
export function r2r({ N = 60, T = 100, b0 = 110, g = -2, gm = -2, drift = 0.3, shift = 0, kShift = 30, sigma = 1, lambda = 0.3, seed = 7, control = true }) {
  const r = rng(seed), y = [], u = [];
  let bHat = b0; // the controller starts with the right intercept
  for (let k = 0; k < N; k++) {
    const uk = control ? (T - bHat) / gm : (T - b0) / gm;
    const b = b0 + drift * k + (k >= kShift ? shift : 0);
    const yk = b + g * uk + sigma * gauss(r);
    y.push(yk); u.push(uk);
    if (control) bHat = lambda * (yk - gm * uk) + (1 - lambda) * bHat;
  }
  const err = y.map((v) => v - T), rms = Math.sqrt(err.reduce((s, e) => s + e * e, 0) / N), mean = err.reduce((s, e) => s + e, 0) / N;
  return { y, u, rms, mean };
}

// ---------------- optics: thin lens ----------------
// 1/f = 1/do + 1/di (real-is-positive). do > 0. Returns di (negative = virtual) and magnification m = −di/do
export function thinLens(f, dObj) { const di = 1 / (1 / f - 1 / dObj); return { di, m: -di / dObj }; }

// ---------------- Gaussian beam ----------------
// focused waist from an input beam of 1/e² radius win through a lens f (far-field approximation)
export function focusSpot({ lambda, f, win, M2 = 1 }) {
  const w0 = (M2 * lambda * f) / (Math.PI * win), zR = (Math.PI * w0 * w0) / (M2 * lambda);
  return { w0, zR, dof: 2 * zR, theta: (M2 * lambda) / (Math.PI * w0) };
}
export const beamRadius = (w0, zR, z) => w0 * Math.sqrt(1 + (z / zR) ** 2);

// ---------------- laser processing ----------------
// average power P [W], rep rate f [Hz], pulse width tp [s], spot diameter d [m] (1/e²)
export function pulseNumbers({ P, f, tp, d, v = 0 }) {
  const E = P / f, Ppk = E / tp, A = (Math.PI * d * d) / 4, F = E / A, I = Ppk / A, Fpk = 2 * F;
  const overlap = v > 0 ? Math.max(0, 1 - v / (f * d)) : 1;
  return { E, Ppk, A, F, Fpk, I, overlap, pitch: v / f };
}
export const diffLength = (Dcm2s, t) => 2 * Math.sqrt(Dcm2s * t); // [cm]

// ---------------- laser safety (simplified, ANSI Z136.1 style, CW, single exposure) ----------------
// wavelength band: 'vis' 400–700 nm, 'nir' 1050–1150 nm (C_C = 1), 'co2' 10.6 µm; t in s → MPE in W/cm²
export function mpe(band, t) {
  if (band === 'vis') return (1.8e-3 * t ** 0.75) / t;
  if (band === 'nir') return (9e-3 * t ** 0.75) / t;
  return (0.56 * t ** 0.25) / t; // far IR, t ≤ 10 s
}
// irradiance at the eye for a beam of exit diameter a [cm] and full divergence φ [rad] at range r [cm]
export const irradiance = (P, a, phi, r = 0) => (4 * P) / (Math.PI * (a + r * phi) ** 2);
export const odNeeded = (H, M) => Math.max(0, Math.log10(H / M));
export function nohd(P, a, phi, M) { const r = (Math.sqrt((4 * P) / (Math.PI * M)) - a) / phi; return Math.max(0, r); } // [cm]

// ---------------- semiconductors ----------------
export const VT = (Tk) => (1.380649e-23 * Tk) / 1.602176634e-19;
// diode with series resistance R from a source Vs: solve Vs = I·R + n·VT·ln(1 + I/Is)
export function diodeOp({ Vs, R, Is, n = 1, Tk = 300 }) {
  const vt = n * VT(Tk);
  if (Vs <= 0) { return { I: -Is * (1 - Math.exp(Math.max(-50, Vs / vt))), Vd: Vs }; }
  let lo = 0, hi = Vs / R;
  for (let k = 0; k < 200; k++) { const I = (lo + hi) / 2; const g = I * R + vt * Math.log1p(I / Is) - Vs; if (g > 0) hi = I; else lo = I; }
  const I = (lo + hi) / 2; return { I, Vd: Vs - I * R };
}
export const diodeI = (V, Is, n, Tk) => Is * (Math.exp(V / (n * VT(Tk))) - 1);
// Is roughly doubles every 5 K for silicon (an engineering rule of thumb): Is(T) = Is(300)·2^((T−300)/5)
export const isAtT = (Is300, Tk) => Is300 * 2 ** ((Tk - 300) / 5);

// square-law MOSFET with channel-length modulation; k = µCox·W/L [A/V²]
export function mosId({ Vgs, Vds, Vth, k, lam = 0 }) {
  const ov = Vgs - Vth; if (ov <= 0) return { Id: 0, region: 'cut' };
  if (Vds < ov) return { Id: k * (ov * Vds - (Vds * Vds) / 2), region: 'lin' };
  return { Id: 0.5 * k * ov * ov * (1 + lam * (Vds - ov)), region: 'sat' };
}

// lithography: Rayleigh resolution and depth of focus
export const litho = ({ lambda, NA, k1 = 0.4, k2 = 1 }) => ({ CD: (k1 * lambda) / NA, DOF: (k2 * lambda) / (NA * NA) });

// yield: gross dies per wafer and the Poisson / Murphy yield
export const diesPerWafer = (d, A) => Math.floor((Math.PI * d * d) / (4 * A) - (Math.PI * d) / Math.sqrt(2 * A));
export const yieldPoisson = (A, D0) => Math.exp(-A * D0);
export const yieldMurphy = (A, D0) => { const x = A * D0; return x < 1e-9 ? 1 : ((1 - Math.exp(-x)) / x) ** 2; };

// ---------------- Michelson interferometer ----------------
// mirror moved by d → optical path change 2d → phase 4πd/λ. I = ½·(1 + V·cos φ)
export const michelsonI = (d, lam, V = 1) => 0.5 * (1 + V * Math.cos((4 * Math.PI * d) / lam));
export const fringes = (d, lam) => (2 * d) / lam;
// fringe visibility for an optical path difference opd and a source coherence length Lc (Gaussian spectrum model)
export const visibility = (opd, Lc) => Math.exp(-((opd / Lc) ** 2));
// air refractive-index change per kelvin (≈ −0.93·10⁻⁶ /K) and per hPa (≈ +0.27·10⁻⁶): apparent length error over an air path L
export const airError = (L, dT, dP = 0) => L * (0.93e-6 * Math.abs(dT) + 0.27e-6 * Math.abs(dP));

// ---------------- electron beam (SEM) ----------------
// relativistic electron wavelength [m] for accelerating voltage V [V]
export const lambdaE = (V) => 6.62607015e-34 / Math.sqrt(2 * 9.1093837e-31 * 1.602176634e-19 * V * (1 + (1.602176634e-19 * V) / (2 * 9.1093837e-31 * 299792458 ** 2)));
// Kanaya–Okayama electron range [µm]: E in keV, A in g/mol, ρ in g/cm³
export const kanaya = (E, A, Z, rho) => (0.0276 * A * E ** 1.67) / (Z ** 0.89 * rho);
// probe diameter as the quadrature sum of the source image, diffraction, spherical and chromatic blur.
// α half-angle [rad], I probe current [A], β brightness at 20 kV [A/(m²·sr)], Cs, Cc [m], dE energy spread [eV]
export function probeSize({ V, alpha, I, beta20, Cs, Cc, dE }) {
  const beta = beta20 * (V / 20000);
  const dg = Math.sqrt((4 * I) / (Math.PI * Math.PI * beta * alpha * alpha));
  const dd = (1.22 * lambdaE(V)) / alpha, ds = 0.5 * Cs * alpha ** 3, dc = Cc * alpha * (dE / V);
  return { dg, dd, ds, dc, d: Math.sqrt(dg * dg + dd * dd + ds * ds + dc * dc) };
}

// ---------------- combined stress: principal stresses, von Mises and Tresca ----------------
export function principal(sx, sy, txy) { const c = (sx + sy) / 2, r = Math.hypot((sx - sy) / 2, txy); return { s1: c + r, s2: c - r, tmax: r }; }
export const vonMises = (sx, sy, txy) => Math.sqrt(sx * sx - sx * sy + sy * sy + 3 * txy * txy);
export function tresca(sx, sy, txy) { const { s1, s2 } = principal(sx, sy, txy); return Math.max(Math.abs(s1 - s2), Math.abs(s1), Math.abs(s2)); }

// ---------------- servo sizing: inertia matching through a gearbox ----------------
// motor torque to accelerate the load at αL through ratio n (motor turns n times per load turn), no friction
export const motorTorque = (Jm, JL, n, aL) => (Jm * n + JL / n) * aL;
export const nOpt = (Jm, JL) => Math.sqrt(JL / Jm);

// ---------------- measurement system: gage R&R and misclassification ----------------
const phi = (x) => 0.5 * (1 + erf(x / Math.SQRT2));
export function erf(x) { // Abramowitz–Stegun 7.1.26, |error| < 1.5e-7
  const s = Math.sign(x); x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x);
  return s * (1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x));
}
export const normCdf = phi;
// true value x ~ N(mu, sp), measured y = x + N(0, sm); spec [LSL, USL]. Returns the chance a good part is rejected
// and a bad part is accepted (each as a fraction of all parts), by integrating over x.
export function misclass({ mu, sp, sm, LSL, USL, n = 2000 }) {
  let fr = 0, fa = 0; const a = mu - 7 * sp, b = mu + 7 * sp, dx = (b - a) / n;
  for (let i = 0; i < n; i++) {
    const x = a + (i + 0.5) * dx, w = (Math.exp(-0.5 * ((x - mu) / sp) ** 2) / (sp * Math.sqrt(2 * Math.PI))) * dx;
    const pAcc = sm > 0 ? phi((USL - x) / sm) - phi((LSL - x) / sm) : x >= LSL && x <= USL ? 1 : 0;
    if (x >= LSL && x <= USL) fr += w * (1 - pAcc); else fa += w * pAcc;
  }
  return { falseReject: fr, falseAccept: fa };
}

// ---------------- lumped-capacitance cooling ----------------
// sphere of diameter D: Lc = V/A = D/6. Bi = h·Lc/k, τ = ρ·c·Lc/h
export function lumped({ D, k, rho, c, h }) { const Lc = D / 6; return { Lc, Bi: (h * Lc) / k, tau: (rho * c * Lc) / h }; }
export const lumpedT = (t, tau, T0, Tinf) => Tinf + (T0 - Tinf) * Math.exp(-t / tau);

// ---------------- material selection (Ashby performance indices) ----------------
export const INDICES = {
  tie: ['מוט מתיחה קשיח וקל', (m) => m.E / m.rho, 'E/ρ'],
  beam: ['קורה קשיחה וקלה', (m) => Math.sqrt(m.E) / m.rho, 'E^½/ρ'],
  panel: ['לוח קשיח וקל', (m) => Math.cbrt(m.E) / m.rho, 'E^⅓/ρ'],
  sbeam: ['קורה חזקה וקלה', (m) => m.sy ** (2 / 3) / m.rho, 'σy^⅔/ρ'],
  cheap: ['קורה קשיחה וזולה', (m) => Math.sqrt(m.E) / (m.rho * m.cost), 'E^½/(ρ·C)'],
};

// ---------------- battery runtime (Peukert) and terminal voltage ----------------
// capacity C [Ah] rated over H hours; current I [A]; Peukert exponent k. Returns runtime [h]
export const peukert = (C, H, I, k) => H * (C / (I * H)) ** k;
