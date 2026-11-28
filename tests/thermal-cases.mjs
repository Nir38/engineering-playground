// Thermal expansion: fit change with temperature, the zero-fit temperature, restrained bar stress.
import { fitAt, tZero, bar } from '../js/thermal.js';
import { thermalMismatch } from '../js/formulas.js';
export function expansionChecks(check, near) {
  check('thermal: steel shaft Ø20 in aluminium, 15 µm interference at 20 °C: at 80 °C the hub grows 13.2 µm more', near(fitAt('steel', 'al', 20, -15, 80) - -15, (23 - 12) * 20 * 60 * 1e-3, 1e-9) && Math.abs(fitAt('steel', 'al', 20, -15, 80) - -1.8) < 1e-9);
  check('thermal: the same as thermalMismatch over the diameter', near(fitAt('steel', 'al', 20, 0, 80) / 1000, thermalMismatch(23e-6, 12e-6, 60, 20), 1e-12));
  check('thermal: the interference is lost at 20 + 15/(11·0.02) = 88 °C', Math.abs(tZero('steel', 'al', 20, -15) - 88.18) < 0.01);
  check('thermal: same materials → no change and no zero temperature', fitAt('steel', 'steel', 20, -15, 150) === -15 && tZero('steel', 'steel', 20, -15) === null);
  check('thermal: cooling an aluminium hub on a steel shaft tightens the fit', fitAt('steel', 'al', 20, -15, -40) < -15);
  check('thermal: fully restrained steel bar heated 50 K: σ = −E·α·ΔT = −124 MPa', Math.abs(bar('steel', 1000, 0, 50).sigma - -124.2) < 0.05);
  check('thermal: with a gap the bar is free until δ = g, then stressed', !bar('steel', 1000, 0.5, 30).touch && bar('steel', 1000, 0.5, 30).sigma === 0 && bar('steel', 1000, 0.5, 60).touch && near(bar('steel', 1000, 0.5, 1).dTtouch, 0.5 / (12e-6 * 1000), 1e-9));
}
