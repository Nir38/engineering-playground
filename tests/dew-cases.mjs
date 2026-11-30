// Moist air: Magnus saturation pressure, dew point, humidity ratio.
import { es, dewPoint, omegaOf, rhAt } from '../js/dew.js';
export function dewChecks(check, near) {
  check('dew: es(0 °C) = 6.1094 hPa (the fit constant), es(20 °C) ≈ 23.4 hPa (steam tables 2.339 kPa)', near(es(0), 6.1094, 1e-12) && Math.abs(es(20) - 23.39) < 0.1);
  check('dew: at 100% RH the dew point equals the air temperature', Math.abs(dewPoint(25, 100) - 25) < 1e-9);
  check('dew: es at the dew point equals the actual vapour pressure', near(es(dewPoint(25, 50)), 0.5 * es(25), 1e-9));
  check('dew: 25 °C, 50% RH → dew point ≈ 13.9 °C', Math.abs(dewPoint(25, 50) - 13.9) < 0.1);
  check('dew: 25 °C, 50% RH → ω ≈ 0.0099 kg/kg (psychrometric chart)', Math.abs(omegaOf(25, 50) - 0.0099) < 0.0002);
  check('dew: rhAt inverts the dew point', Math.abs(rhAt(30, dewPoint(30, 65)) - 65) < 1e-9);
}
