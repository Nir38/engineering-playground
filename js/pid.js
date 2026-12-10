// pid.js: closed-loop simulation with a PID controller, for the playground's control mode and the
// control lessons. Three plants: a wafer-stage-like mass on a linear motor (position), a heated plate
// (three first-order lags in series, temperature) and a normalised mass-spring-damper.
// The controller runs every time step (dt is small next to the plant's time constants, so it behaves
// like the continuous PID of the textbooks): P on the error, I with optional clamping anti-windup,
// D on the error or on the measurement, with an optional first-order filter. The actuator saturates.
// The plant is integrated with RK4, the input held over each step.
// Formulas: Ogata, Modern Control Engineering (second-order step response, Ziegler-Nichols);
// Åström & Hägglund, Advanced PID Control (windup, derivative kick, filtering).
// Tests: tests/control-cases.mjs.

export const SRC_PID = 'Ogata, Modern Control Engineering; Åström & Hägglund, Advanced PID Control';

// ---------- complex numbers as [re, im] ----------
export const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
export const cdiv = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
const cabs = (a) => Math.hypot(a[0], a[1]);

// ---------- plants ----------
// each: n states, f(x, u, d) -> dx/dt, y(x) in display units, and the defaults shown in the playground
export const PLANTS = {
  stage: {
    name: 'במת מיקום (מנוע ליניארי)', y: 'mm', u: 'N', r0: 0, r1: 10, T: 1, dt: 2e-4, umin: -40, umax: 40, noise: 0.02, dist: -6, tf: 0.002,
    m: 2, b: 8, // kg, N·s/m (viscous friction of the guides and the motor's back-EMF together)
    gains: { Kp: 4, Ki: 40, Kd: 0.15 }, unitKp: 'N/mm', unitKi: 'N/(mm·s)', unitKd: 'N·s/mm',
    lim: { Kp: [0, 10], Ki: [0, 150], Kd: [0, 0.4] }, step: { Kp: 0.1, Ki: 1, Kd: 0.005 },
    n: 2,
    // x = [position m, velocity m/s]; u, d in N
    f(x, u, d) { return [x[1], (u + d - this.b * x[1]) / this.m]; },
    out(x) { return x[0] * 1000; },
    ff(r, rd, rdd) { return (this.m * rdd + this.b * rd) / 1000; }, // r in mm: F = m·a + b·v
    distName: 'כוח הפרעה (כבל נגרר)',
    // G(jω) from force [N] to position [mm]: 1000 / (jω (m jω + b))
    G(w) { return cdiv([1000, 0], cmul([0, w], [this.b, this.m * w])); },
  },
  thermal: {
    name: 'לוח מחומם (3 השהיות)', y: '°C', u: '%', r0: 0, r1: 8, T: 600, dt: 0.1, umin: 0, umax: 100, noise: 0.05, dist: -10, tf: 2,
    K: 0.5, tau: 20, base: 22, // °C per % of heater power, s, ambient
    gains: { Kp: 5, Ki: 0.07, Kd: 60 }, unitKp: '%/°C', unitKi: '%/(°C·s)', unitKd: '%·s/°C',
    lim: { Kp: [0, 20], Ki: [0, 0.6], Kd: [0, 200] }, step: { Kp: 0.1, Ki: 0.005, Kd: 1 },
    n: 3,
    // three equal lags: heater element -> plate -> sensor. x in °C above ambient, u and d in %
    f(x, u, d) { const a = 1 / this.tau; return [a * (this.K * (u + d) - x[0]), a * (x[0] - x[1]), a * (x[1] - x[2])]; },
    out(x) { return x[2]; },
    ff(r) { return r / this.K; }, // the steady heater power for this temperature
    distName: 'איבוד חום (דלת נפתחה)',
    G(w) { const d = [1, w * this.tau]; return cdiv([this.K, 0], cmul(d, cmul(d, d))); },
  },
  msd: {
    name: 'מסה-קפיץ-מרסן (מנורמל)', y: '', u: '', r0: 0, r1: 1, T: 20, dt: 0.005, umin: -20, umax: 20, noise: 0.005, dist: -0.5, tf: 0.05,
    m: 1, c: 0.4, k: 1,
    gains: { Kp: 4, Ki: 2, Kd: 2.5 }, unitKp: '', unitKi: '', unitKd: '',
    lim: { Kp: [0, 20], Ki: [0, 10], Kd: [0, 8] }, step: { Kp: 0.1, Ki: 0.1, Kd: 0.05 },
    n: 2,
    f(x, u, d) { return [x[1], (u + d - this.c * x[1] - this.k * x[0]) / this.m]; },
    out(x) { return x[0]; },
    ff(r, rd, rdd) { return this.m * rdd + this.c * rd + this.k * r; },
    distName: 'כוח הפרעה קבוע',
    G(w) { return cdiv([1, 0], [this.k - this.m * w * w, this.c * w]); },
  },
};

// small seeded normal generator, so the noise is the same every time the sliders move
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// opts: { plant: id, Kp, Ki, Kd, aw (anti-windup), dMode: 'meas' | 'err', filter (bool), noise (bool),
//         dist (bool), sat (bool), ramp (s, 0 = step), ff (bool, feedforward from the plant model), delay (s, sensor dead time), T, dt, stepAt (fraction of T), distAt (fraction of T), seed }
export function simulate(opts) {
  const P = PLANTS[opts.plant] || PLANTS.stage;
  const T = opts.T || P.T, dt = opts.dt || P.dt, N = Math.round(T / dt);
  const { Kp = 0, Ki = 0, Kd = 0 } = opts;
  const umin = opts.sat === false ? -Infinity : (opts.umin ?? P.umin), umax = opts.sat === false ? Infinity : (opts.umax ?? P.umax);
  const tStep = (opts.stepAt ?? 0.05) * T, tDist = (opts.distAt ?? 0.65) * T, dVal = opts.dist ? (opts.distVal ?? P.dist) : 0;
  const Tf = opts.filter ? (opts.tf ?? P.tf) : 0, sig = opts.noise ? (opts.noiseVal ?? P.noise) : 0;
  const r0 = opts.r0 ?? P.r0, r1 = opts.r1 ?? P.r1, ramp = opts.ramp || 0;
  const rnd = rng(opts.seed || 7), gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  let x = new Array(P.n).fill(0);
  const deriv = (s, u, d) => P.f.call(P, s, u, d);
  const out = { t: [], y: [], ym: [], r: [], u: [], uP: [], uI: [], uD: [], uF: [], sat: [], plant: P, tStep, tDist: opts.dist ? tDist : null, r0, r1, ramp };
  let I = 0, dF = 0, ePrev = null, ymPrev = null;
  // sensor (transport) delay: the controller sees the output `delay` seconds late
  const nDel = Math.max(0, Math.round((opts.delay || 0) / dt)), hist = [];
  for (let k = 0; k <= N; k++) {
    const t = k * dt, d = t >= tDist ? dVal : 0;
    // setpoint: a step, or a ramp of `ramp` seconds (a motion profile, as a stage really moves)
    // the profile is an S-curve, (1 − cos πs)/2: velocity starts and ends at zero, so the acceleration stays finite
    const sP = t < tStep ? 0 : ramp > 0 ? Math.min(1, (t - tStep) / ramp) : 1, A = r1 - r0;
    const r = r0 + (ramp > 0 ? (A * (1 - Math.cos(Math.PI * sP))) / 2 : A * sP);
    const rd = ramp > 0 && sP > 0 && sP < 1 ? ((A * Math.PI) / (2 * ramp)) * Math.sin(Math.PI * sP) : 0;
    const rdd = ramp > 0 && sP > 0 && sP < 1 ? ((A * Math.PI ** 2) / (2 * ramp ** 2)) * Math.cos(Math.PI * sP) : 0;
    const uff = opts.ff && P.ff ? P.ff(r, rd, rdd) : 0; // feedforward: the input the model says this motion needs
    const y = P.out(x); hist.push(y);
    const yd = hist.length > nDel ? hist[hist.length - 1 - nDel] : 0;
    if (hist.length > nDel + 1) hist.shift();
    const ym = yd + sig * gauss(), e = r - ym;
    // derivative of the error, or "on the measurement": the setpoint's own (known, smooth) rate minus the measured
    // rate, so a jump in the setpoint gives no kick but a motion profile is still followed
    const raw = ePrev === null ? 0 : opts.dMode === 'err' ? (e - ePrev) / dt : rd - (ym - ymPrev) / dt;
    dF = Tf > 0 ? dF + (dt / (Tf + dt)) * (raw - dF) : raw;
    const uP = Kp * e, uD = Kd * dF;
    let u = uff + uP + I + uD;
    const us = Math.min(umax, Math.max(umin, u)), saturated = us !== u;
    // clamping anti-windup: stop integrating while the actuator is saturated and the error pushes further into it
    const push = (u > umax && e > 0) || (u < umin && e < 0);
    out.t.push(t); out.y.push(y); out.ym.push(ym); out.r.push(r); out.u.push(us); out.uP.push(uP); out.uI.push(I); out.uD.push(uD); out.uF.push(uff); out.sat.push(saturated);
    if (!(opts.aw && push)) I += Ki * e * dt;
    ePrev = e; ymPrev = ym;
    // plant: RK4 with u held over the step
    const k1 = deriv(x, us, d), x2 = x.map((v, i) => v + 0.5 * dt * k1[i]), k2 = deriv(x2, us, d);
    const x3 = x.map((v, i) => v + 0.5 * dt * k2[i]), k3 = deriv(x3, us, d), x4 = x.map((v, i) => v + dt * k3[i]), k4 = deriv(x4, us, d);
    x = x.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    if (!x.every(Number.isFinite) || Math.abs(P.out(x)) > 1e6) { out.unstable = true; break; }
  }
  return out;
}

// step metrics of the true output between the setpoint step and the disturbance (or the end)
export function metrics(s) {
  const { t, y, r0, r1 } = s, A = r1 - r0, i0 = t.findIndex((v) => v >= s.tStep), tEnd = s.tDist ?? t[t.length - 1];
  let i1 = t.findIndex((v) => v >= tEnd); if (i1 < 0) i1 = t.length - 1;
  const seg = (a, b) => y.slice(a, b + 1);
  const ys = seg(i0, i1), f = (v) => (v - r0) / A; // normalised 0 → 1
  const cross = (lvl) => { for (let i = i0; i <= i1; i++) if (f(y[i]) >= lvl) return t[i]; return null; };
  const t10 = cross(0.1), t90 = cross(0.9);
  const peak = Math.max(...ys.map(f)), overshoot = Math.max(0, (peak - 1) * 100);
  let last = null; for (let i = i0; i <= i1; i++) if (Math.abs(f(y[i]) - 1) > 0.02) last = t[i];
  const settled = last === null || last < tEnd - 0.02 * (tEnd - s.tStep);
  // steady state: the average over the last 5% before the disturbance
  const n5 = Math.max(1, Math.round(0.05 * (i1 - i0))), tail = seg(i1 - n5, i1), yss = tail.reduce((a, b) => a + b, 0) / tail.length;
  const res = {
    rise: t10 !== null && t90 !== null ? t90 - t10 : null, peakTime: t[i0 + ys.map(f).indexOf(peak)] - s.tStep,
    overshoot, settling: settled ? (last === null ? 0 : last - s.tStep) : null, sse: r1 - yss, sseRel: (r1 - yss) / A,
    uMax: Math.max(...s.u.map(Math.abs)), satFrac: s.sat.filter(Boolean).length / s.sat.length,
  };
  if (s.tDist != null) { // the disturbance: biggest deviation and the error left at the end
    const j = t.findIndex((v) => v >= s.tDist), after = y.slice(j), m = Math.round(0.05 * after.length) || 1, end = after.slice(-m).reduce((a, b) => a + b, 0) / m;
    res.distDev = Math.max(...after.map((v) => Math.abs(r1 - v))); res.distErr = r1 - end;
  }
  return res;
}

// oscillation after the step: average period and the ratio between successive peaks (for Ziegler-Nichols)
export function oscillation(s, from = 0.3) {
  const { t, y } = s, i0 = Math.floor(from * t.length), mean = y.slice(i0).reduce((a, b) => a + b, 0) / (y.length - i0);
  const peaks = [];
  for (let i = i0 + 1; i < y.length - 1; i++) if (y[i] > y[i - 1] && y[i] >= y[i + 1] && y[i] > mean) { if (!peaks.length || t[i] - peaks[peaks.length - 1].t > (t[t.length - 1] - t[0]) * 0.01) peaks.push({ t: t[i], a: y[i] - mean }); }
  if (peaks.length < 3) return { peaks: peaks.length, period: null, ratio: null, kind: 'none' };
  const n = peaks.length, period = (peaks[n - 1].t - peaks[0].t) / (n - 1), ratio = peaks[n - 1].a / peaks[n - 2].a;
  return { peaks: n, period, ratio, kind: ratio > 1.015 ? 'growing' : ratio > 0.985 ? 'sustained' : 'decaying' };
}

// ---------- textbook formulas used by the lessons ----------
// second-order step response (no zeros), 0 < ζ < 1
export const overshootPct = (z) => 100 * Math.exp((-z * Math.PI) / Math.sqrt(1 - z * z));
export const zetaFromOvershoot = (Mp) => { const L = Math.log(Mp / 100); return -L / Math.sqrt(Math.PI ** 2 + L * L); };
export const peakTime = (z, wn) => Math.PI / (wn * Math.sqrt(1 - z * z));
export const settling2 = (z, wn) => 4 / (z * wn); // 2% band, approximation
export const riseApprox = (wn) => 1.8 / wn; // 10–90%, ζ ≈ 0.5 (Franklin, Powell & Emami-Naeini)
// P on a type-0 plant with DC gain K: steady-state error of a unit step
export const sseType0 = (Kp, K) => 1 / (1 + Kp * K);
// PD (D on the measurement) around a mass m with viscous friction b: closed loop m s² + (b + Kd) s + Kp
export const pdMass = (m, b, Kp, Kd) => ({ wn: Math.sqrt(Kp / m), zeta: (b + Kd) / (2 * Math.sqrt(Kp * m)) });
// Ziegler-Nichols, closed-loop (ultimate gain) method; returns parallel-form gains Kp, Ki = Kp/Ti, Kd = Kp·Td
export function zieglerNichols(Ku, Tu, type = 'PID') {
  const row = { P: [0.5, Infinity, 0], PI: [0.45, Tu / 1.2, 0], PID: [0.6, 0.5 * Tu, 0.125 * Tu] }[type];
  const Kp = row[0] * Ku, Ti = row[1], Td = row[2];
  return { Kp, Ti, Td, Ki: Number.isFinite(Ti) ? Kp / Ti : 0, Kd: Kp * Td };
}
// three equal lags K/(τs+1)³ under P control: oscillates at ω = √3/τ when Kp·K = 8
export const ultimateThreeLags = (K, tau) => ({ Ku: 8 / K, Tu: (2 * Math.PI * tau) / Math.sqrt(3) });

// ---------- frequency response of the loop L = C·G·e^(−jωT) ----------
// PID with the same filtered derivative as the simulation: C = Kp + Ki/(jω) + Kd·jω/(1 + jωTf)
export function pidC(w, Kp, Ki, Kd, Tf = 0) { return [Kp, -Ki / w].map((v, i) => v + cdiv([0, Kd * w], [1, w * Tf])[i]); }
// phase is accumulated factor by factor so it does not wrap at ±180°
export function loopAt(o, w) {
  const P = PLANTS[o.plant], Tf = o.filter ? (o.tf ?? P.tf) : 0, C = pidC(w, o.Kp, o.Ki || 0, o.Kd || 0, Tf), G = P.G(w);
  const phC = Math.atan2(C[1], C[0]);
  let phG;
  if (o.plant === 'stage') phG = -Math.PI / 2 - Math.atan2(P.m * w, P.b);
  else if (o.plant === 'thermal') phG = -3 * Math.atan(w * P.tau);
  else phG = -Math.atan2(P.c * w, P.k - P.m * w * w);
  return { mag: cabs(C) * cabs(G), phase: phC + phG - w * (o.delay || 0), C, G };
}
export const W_RANGE = { stage: [1, 1e4], thermal: [1e-4, 1], msd: [0.01, 100] };
// gain and phase margins: scan a log grid, refine each crossing by bisection
export function margins(o, n = 1200) {
  const [w0, w1] = W_RANGE[o.plant], ws = [], pts = [];
  for (let i = 0; i <= n; i++) { const w = w0 * (w1 / w0) ** (i / n); ws.push(w); pts.push(loopAt(o, w)); }
  const refine = (a, b, f) => { for (let k = 0; k < 60; k++) { const m = Math.sqrt(a * b); if (Math.sign(f(m)) === Math.sign(f(a))) a = m; else b = m; } return Math.sqrt(a * b); };
  let wc = null, w180 = null;
  for (let i = 1; i <= n; i++) {
    if (wc === null && (pts[i - 1].mag - 1) * (pts[i].mag - 1) <= 0) wc = refine(ws[i - 1], ws[i], (w) => loopAt(o, w).mag - 1);
  }
  // the gain margin is read at the first −180° crossing above the gain crossover (a crossing below it, as with
  // PID around a double integrator, makes the loop conditionally stable but is not the margin that matters)
  for (let i = 1; i <= n; i++) {
    if (wc !== null && ws[i] < wc) continue;
    if ((pts[i - 1].phase + Math.PI) * (pts[i].phase + Math.PI) <= 0) { w180 = refine(ws[i - 1], ws[i], (w) => loopAt(o, w).phase + Math.PI); break; }
  }
  const deg = 180 / Math.PI;
  return {
    wc, w180, ws, pts,
    pm: wc === null ? null : 180 + loopAt(o, wc).phase * deg,
    gm: w180 === null ? Infinity : 1 / loopAt(o, w180).mag,
    gmDb: w180 === null ? Infinity : -20 * Math.log10(loopAt(o, w180).mag),
  };
}
// textbook helpers for the frequency-response lessons
export const pmFromZeta = (z) => (Math.atan((2 * z) / Math.sqrt(Math.sqrt(1 + 4 * z ** 4) - 2 * z * z)) * 180) / Math.PI; // exact for the standard 2nd-order loop
export const delayPhaseDeg = (w, T) => (w * T * 180) / Math.PI;
export const firstOrderAt = (t, tau) => 1 - Math.exp(-t / tau);
