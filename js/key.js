// key.js: a parallel key transmitting torque T between a shaft of diameter d and a hub.
// Force at the shaft surface F = 2T/d. Shear across the key at the shaft/hub line: τ = F/(w·l), n = Ssy/τ with
// Ssy = 0.577·Sy (distortion energy). Crushing (bearing) on the half height in the hub or keyseat:
// σ = F/(l·h/2), n = Sy/σ with the weaker of key and hub. Source: Shigley's Mechanical Engineering Design,
// section 7-7 (Keys and Pins). Units: N·m for T, mm, MPa, N. Tests: tests/key-cases.mjs.
export const SRC_KY = 'Shigley\'s Mechanical Engineering Design, סעיף 7-7 (Keys and Pins)';
export function key({ T, d, w, h, l, SyKey, SyHub }) {
  const F = (2000 * T) / d, tau = F / (w * l), sc = (2 * F) / (l * h), Sc = Math.min(SyKey, SyHub);
  const ns = (0.577 * SyKey) / tau, nc = Sc / sc;
  return { F, tau, sc, ns, nc, n: Math.min(ns, nc), mode: ns <= nc ? 'shear' : 'crush', weak: SyHub < SyKey ? 'hub' : 'key',
    lShear: (n) => (n * F) / (0.577 * SyKey * w), lCrush: (n) => (2 * n * F) / (Sc * h) };
}
