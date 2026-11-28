// Strain gauges: resistance change, bridge outputs, temperature compensation, rosette.
import { dRR, bridge, bridgeLinear, rosette } from '../js/gauge.js';
export function gaugeChecks(check, near) {
  check('gauge: ΔR/R = GF·ε: GF 2 and 1000 µε → 0.2% (0.24 Ω on 120 Ω)', near(dRR(2, 1e-3), 0.002, 1e-15) && near(dRR(2, 1e-3) * 120, 0.24, 1e-12));
  check('gauge: quarter bridge ≈ GF·ε/4 = 0.5 mV/V at 1000 µε (slightly less: non-linear)', bridge('quarter', 2, 1e-3) < 0.0005 && Math.abs(bridge('quarter', 2, 1e-3) / 0.0005 - 1) < 0.002);
  check('gauge: half bridge (bending) gives 2×, full bridge 4× the linear quarter output', near(bridge('half', 2, 1e-3), 2 * 0.0005, 1e-15) && near(bridge('full', 2, 1e-3), 4 * 0.0005, 1e-15));
  check('gauge: the same temperature change in two adjacent arms cancels', near(bridgeLinear(0.001, 0.001, 0, 0), 0, 1e-15) && near(bridgeLinear(0.003, 0.001, 0, 0), 0.0005, 1e-15));
  const u = rosette(1000e-6, 500e-6, 0, 200e3, 0.3);
  check('rosette: pure axial strain along a (εb = εa/2, εc = 0): ε1 = εa, ε2 = 0, θp = 0', near(u.e1, 1e-3, 1e-12) && Math.abs(u.e2) < 1e-12 && Math.abs(u.th) < 1e-9);
  const r = rosette(400e-6, 700e-6, -200e-6);
  check('rosette: ε1 + ε2 = εa + εc (invariant)', near(r.e1 + r.e2, 200e-6, 1e-15));
  check('rosette: plane stress σ1 = E/(1 − ν²)(ε1 + νε2)', near(r.s1, (200e3 / 0.91) * (r.e1 + 0.3 * r.e2), 1e-9));
  check('rosette: uniaxial stress 200 MPa in x → εa = 1000 µε, εc = −300 µε, εb = 350 µε gives σ1 = 200, σ2 = 0', (() => { const q = rosette(1000e-6, 350e-6, -300e-6, 200e3, 0.3); return Math.abs(q.s1 - 200) < 1e-6 && Math.abs(q.s2) < 1e-6; })());
}
