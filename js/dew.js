// dew.js: moist air near atmospheric pressure: saturation pressure, dew point, humidity ratio.
// Saturation vapour pressure over water (Magnus form, coefficients of Alduchov & Eskridge 1996):
//   es(T) = 6.1094·exp(17.625·T/(T + 243.04)) hPa, T in °C (fit for about −40…+50 °C)
// Dew point from T and RH: γ = ln(RH/100) + 17.625·T/(T + 243.04),  Td = 243.04·γ/(17.625 − γ).
// Humidity ratio ω = 0.622·pv/(p − pv) (kg water per kg dry air), pv = RH·es.
// Sources: Alduchov & Eskridge (1996), J. Applied Meteorology 35; Çengel & Boles, Thermodynamics, chapter 14
// (humidity ratio, dew point). Units: °C, %, hPa, kg/kg. Tests: tests/dew-cases.mjs.
export const SRC_DW = 'Alduchov & Eskridge (1996) לנוסחת Magnus; Çengel & Boles, Thermodynamics, פרק 14';
const A = 17.625, B = 243.04, C0 = 6.1094;
export const es = (T) => C0 * Math.exp((A * T) / (T + B));
export function dewPoint(T, RH) { const g = Math.log(RH / 100) + (A * T) / (T + B); return (B * g) / (A - g); }
export const omegaOf = (T, RH, p = 1013.25) => { const pv = (RH / 100) * es(T); return (0.622 * pv) / (p - pv); };
export const rhAt = (T, Td) => (100 * es(Td)) / es(T); // RH of air at T with dew point Td
