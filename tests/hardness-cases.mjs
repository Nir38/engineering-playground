// Hardness formulas and the quench product by cooling rate.
import { hb, hv, hrc, hrb, depthHRC, brinellOk, tsFromHB, cctProduct } from '../js/hardness.js';
export function hardnessChecks(check, near) {
  check('hardness: Brinell 3000 kgf, 10 mm ball, 4 mm indent ≈ 229 HB', Math.abs(hb(3000, 10, 4) - 228.8) < 0.2);
  check('hardness: a larger indent means a softer material', hb(3000, 10, 5) < hb(3000, 10, 4));
  check('hardness: Brinell valid only for 0.24·D ≤ d ≤ 0.6·D', brinellOk(4, 10) && !brinellOk(2, 10) && !brinellOk(6.5, 10));
  check('hardness: Vickers HV = 1.8544·F/d², 30 kgf and 0.5 mm → 222.5 HV', Math.abs(hv(30, 0.5) - 222.5) < 0.1);
  check('hardness: Rockwell C: 0.08 mm → 60 HRC, and back', near(hrc(0.08), 60, 1e-9) && near(depthHRC(60), 0.08, 1e-12));
  check('hardness: Rockwell B: 0.08 mm → 90 HRB (130 − e)', near(hrb(0.08), 90, 1e-9));
  check('hardness: Sut ≈ 3.45·HB (Callister): 200 HB → 690 MPa', near(tsFromHB(200), 690, 1e-9));
  check('quench: ≥ 140 °C/s martensite, ≤ 35 °C/s pearlite, in between both', cctProduct(200).key === 'm' && cctProduct(140).key === 'm' && cctProduct(20).key === 'p' && cctProduct(80).key === 'pm');
}
