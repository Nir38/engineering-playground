// Control (PID): the closed-loop simulator in js/pid.js against closed-form results from the textbooks,
// and the numbers in the control lessons.
import * as p from '../js/pid.js';
export function controlChecks(check, near) {
  const sim = (o) => p.simulate({ dMode: 'meas', sat: false, ...o });
  // 1. PD around the stage mass = standard second-order system: overshoot and peak time from the formulas
  {
    const z = p.pdMass(2, 8, 1800, 40); // Kp 1.8 N/mm = 1800 N/m, Kd 0.04 N·s/mm = 40 N·s/m
    check('pid: PD on a mass gives ωn = 30 rad/s, ζ = 0.4', near(z.wn, 30, 1e-12) && near(z.zeta, 0.4, 1e-12));
    const m = p.metrics(sim({ plant: 'stage', Kp: 1.8, Ki: 0, Kd: 0.04 }));
    check('pid: simulated overshoot = e^(−ζπ/√(1−ζ²)) (25.4%)', Math.abs(m.overshoot - p.overshootPct(0.4)) < 0.3, `${m.overshoot}`);
    check('pid: simulated peak time = π/ωd', near(m.peakTime, p.peakTime(0.4, 30), 0.01), `${m.peakTime} vs ${p.peakTime(0.4, 30)}`);
    check('pid: no steady error with PD on a mass (type 1)', Math.abs(m.sseRel) < 1e-3);
  }
  // 2. P only: steady-state error 1/(1 + Kp K) on type-0 plants
  {
    const m1 = p.metrics(sim({ plant: 'msd', Kp: 4, T: 60 }));
    check('pid: P on mass-spring-damper leaves k/(k+Kp) = 20%', near(m1.sseRel, p.sseType0(4, 1), 5e-3), `${m1.sseRel}`);
    const m2 = p.metrics(sim({ plant: 'thermal', Kp: 3, T: 3000 }));
    check('pid: P on the heated plate leaves 1/(1+Kp·K) = 40%', near(m2.sseRel, p.sseType0(3, 0.5), 5e-3), `${m2.sseRel}`);
    const m3 = p.metrics(sim({ plant: 'thermal', Kp: 3, Ki: 0.03, T: 3000 }));
    check('pid: adding I removes the steady error', Math.abs(m3.sseRel) < 2e-3, `${m3.sseRel}`);
  }
  // 3. constant disturbance: PD leaves d/Kp, PID removes it
  {
    const pd = p.metrics(sim({ plant: 'stage', Kp: 1.8, Kd: 0.06, dist: true, T: 3 }));
    check('pid: PD under a 6 N disturbance leaves 6/1.8 = 3.33 mm', near(pd.distErr, 6 / 1.8, 0.01), `${pd.distErr}`);
    const pid = p.metrics(sim({ plant: 'stage', Kp: 4, Ki: 40, Kd: 0.15, dist: true, T: 3 }));
    check('pid: PID under the same disturbance returns to the setpoint', Math.abs(pid.distErr) < 0.01, `${pid.distErr}`);
  }
  // 4. Ziegler-Nichols on three equal lags: Ku = 8/K, Tu = 2πτ/√3, found by the simulation too
  {
    const u = p.ultimateThreeLags(0.5, 20);
    check('pid: three lags Ku = 16, Tu = 72.6 s', near(u.Ku, 16, 1e-12) && near(u.Tu, 72.55, 1e-3));
    const lo = p.oscillation(sim({ plant: 'thermal', Kp: 0.9 * u.Ku, T: 1500 })), hi = p.oscillation(sim({ plant: 'thermal', Kp: 1.1 * u.Ku, T: 1500 })), at = p.oscillation(sim({ plant: 'thermal', Kp: u.Ku, T: 1500 }));
    check('pid: below Ku the oscillation decays, above it grows, at Ku it is sustained', lo.kind === 'decaying' && hi.kind === 'growing' && at.kind === 'sustained', `${lo.kind} ${at.kind} ${hi.kind}`);
    check('pid: the measured period at Ku = Tu (1%)', near(at.period, u.Tu, 0.01), `${at.period}`);
    const zn = p.zieglerNichols(16, 72.55);
    check('pid: ZN PID = 0.6Ku, Tu/2, Tu/8', near(zn.Kp, 9.6, 1e-12) && near(zn.Ti, 36.275, 1e-9) && near(zn.Td, 9.06875, 1e-9) && near(zn.Ki, zn.Kp / zn.Ti, 1e-12) && near(zn.Kd, zn.Kp * zn.Td, 1e-12));
  }
  // 5. actuator limits: windup makes the overshoot worse; clamping anti-windup fixes it
  {
    const o = { plant: 'thermal', Kp: 5, Ki: 0.2, Kd: 60, sat: true, umax: 30, umin: 0, filter: true };
    const wind = p.metrics(p.simulate({ ...o, aw: false })), aw = p.metrics(p.simulate({ ...o, aw: true }));
    check('pid: with saturation, anti-windup lowers the overshoot', aw.overshoot < wind.overshoot - 5, `${aw.overshoot} vs ${wind.overshoot}`);
    check('pid: the actuator never goes past its limit', p.simulate({ ...o, aw: true }).u.every((v) => v <= 30 + 1e-12 && v >= -1e-12));
  }
  // 6. derivative kick: D on the error spikes the input at the setpoint step, D on the measurement does not
  {
    const e = p.simulate({ plant: 'stage', Kp: 4, Ki: 0, Kd: 0.15, dMode: 'err', sat: false }), m = p.simulate({ plant: 'stage', Kp: 4, Ki: 0, Kd: 0.15, dMode: 'meas', sat: false });
    const peak = (s) => Math.max(...s.u.map(Math.abs));
    check('pid: derivative kick (D on error) is far bigger than D on measurement', peak(e) > 20 * peak(m), `${peak(e)} vs ${peak(m)}`);
    check('pid: D on measurement: the first input after the step is Kp·Δr', near(peak(m), 40, 1e-6));
  }
  // 7. motion profile + feedforward: the stage arrives without overshoot
  {
    const step = p.metrics(p.simulate({ plant: 'stage', Kp: 4, Ki: 40, Kd: 0.15, aw: true, filter: true, sat: true, dMode: 'meas' }));
    const prof = p.metrics(p.simulate({ plant: 'stage', Kp: 4, Ki: 40, Kd: 0.15, aw: true, filter: true, sat: true, dMode: 'meas', ramp: 0.1, ff: true }));
    check('pid: S-curve profile + feedforward removes the overshoot of the step', prof.overshoot < 0.5 && step.overshoot > 15, `${prof.overshoot} vs ${step.overshoot}`);
  }
  // 8. lesson numbers
  check('ct-pid example: Kp = 5 N/mm, e = 2 mm → 10 N', near(5 * 2, 10, 1e-12));
  check('ct-response example: ζ = 0.5 → 16.3%', near(p.overshootPct(0.5), 16.3, 2e-3));
  check('ct-response example: ζ from 10% overshoot = 0.59', near(p.zetaFromOvershoot(10), 0.591, 2e-3));
  check('ct-response example: ts = 4/(ζωn) = 0.4 s', near(p.settling2(0.5, 20), 0.4, 1e-12));
  check('ct-response example: tp = π/(ωn√(1−ζ²)) = 0.181 s', near(p.peakTime(0.5, 20), 0.181, 5e-3));
  check('ct-loop example: P with K·Kp = 9 leaves 10%', near(p.sseType0(9, 1), 0.1, 1e-12));
  check('ct-tuning example: Ku = 10, Tu = 0.5 s', (() => { const z = p.zieglerNichols(10, 0.5); return near(z.Kp, 6, 1e-12) && near(z.Ki, 24, 1e-12) && near(z.Kd, 0.375, 1e-12); })());
  check('ct-practical example: FF = m·a = 2 kg · 5 m/s² = 10 N', near(2 * 5, 10, 1e-12));
  check('ct-practical example: sampling 10× bandwidth: 50 Hz → 500 Hz', near(50 * 10, 500, 1e-12));
  check('zeta↔overshoot inverse', [0.2, 0.4, 0.6, 0.8].every((z) => near(p.zetaFromOvershoot(p.overshootPct(z)), z, 1e-9)));
}
