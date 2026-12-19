// Service worker: makes the app work offline and update itself.
// Strategy: network first (so new content arrives when online), cache fallback (offline).
// Bump VERSION on every release so old caches are cleaned.
const VERSION = 'mh-3.73.0';
const CORE = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/app.js', 'js/text.js', 'js/srs.js', 'js/beam.js', 'js/playground.js', 'js/pulleys.js', 'js/playground-pulleys.js', 'js/truss.js', 'js/playground-truss.js', 'js/hydro.js', 'js/playground-fluid.js', 'js/vibration.js', 'js/playground-vib.js', 'js/fbd.js', 'js/playground-fbd.js', 'js/airfoil.js', 'js/playground-air.js', 'js/lbm.js', 'js/playground-tunnel.js', 'js/mohr.js', 'js/fatigue.js', 'js/stack.js', 'js/playground-tol.js', 'js/playground-fat.js', 'js/columns.js', 'js/pipeflow.js', 'js/playground-buck.js', 'js/playground-moody.js', 'js/interview.js', 'js/hunt.js', 'js/playground-hunt.js', 'js/kt.js', 'js/playground-kt.js', 'js/bolt.js', 'js/playground-bolt.js', 'js/gears.js', 'js/playground-gears.js', 'js/springs.js', 'js/playground-springs.js', 'js/shaft.js', 'js/playground-shaft.js', 'js/fec.js', 'js/playground-fec.js', 'js/tensile.js', 'js/playground-tensile.js', 'js/hardness.js', 'js/playground-hard.js', 'js/gdtpos.js', 'js/playground-gdt.js', 'js/bearing.js', 'js/playground-bearing.js', 'js/vessel.js', 'js/playground-vessel.js', 'js/heat.js', 'js/playground-heat.js', 'js/weld.js', 'js/playground-weld.js', 'js/feabar.js', 'js/playground-fea.js', 'js/pressfit.js', 'js/playground-pressfit.js', 'js/spc.js', 'js/playground-spc.js', 'js/fourbar.js', 'js/playground-fourbar.js', 'js/fmea.js', 'js/playground-fmea.js', 'js/thermal.js', 'js/playground-expand.js', 'js/galvanic.js', 'js/playground-galv.js', 'js/gauge.js', 'js/playground-gauge.js', 'js/cam.js', 'js/playground-cam.js', 'js/cooling.js', 'js/playground-cool.js', 'js/hx.js', 'js/playground-hx.js', 'js/hertz.js', 'js/playground-hertz.js', 'js/belt.js', 'js/playground-belt.js', 'js/clutch.js', 'js/playground-clutch.js', 'js/brayton.js', 'js/playground-brayton.js', 'js/twist.js', 'js/playground-twist.js', 'js/curved.js', 'js/playground-curved.js', 'js/flywheel.js', 'js/playground-fly.js', 'js/secant.js', 'js/playground-secant.js', 'js/otto.js', 'js/playground-otto.js', 'js/screw.js', 'js/playground-screw.js', 'js/impact.js', 'js/playground-impact.js', 'js/snapfit.js', 'js/playground-snapfit.js', 'js/key.js', 'js/playground-key.js', 'js/whirl.js', 'js/playground-whirl.js', 'js/sheet.js', 'js/playground-sheet.js', 'js/molding.js', 'js/playground-molding.js', 'js/glue.js', 'js/playground-glue.js', 'js/cylinder.js', 'js/playground-cylinder.js', 'js/clevis.js', 'js/playground-clevis.js', 'js/bgroup.js', 'js/playground-bgroup.js', 'js/crack.js', 'js/playground-crack.js', 'js/inertia.js', 'js/playground-inertia.js', 'js/plate.js', 'js/playground-plate.js', 'js/modes.js', 'js/playground-modes.js', 'js/dew.js', 'js/playground-dew.js', 'js/playground-mohr.js', 'js/circuit.js', 'js/playground-circuit.js', 'js/elec-ui.js', 'js/dmm.js', 'js/playground-ac.js', 'js/playground-trans.js', 'js/playground-xfmr.js', 'js/playground-3ph.js', 'js/home.js', 'js/playground-home.js', 'js/playground-wiring.js', 'js/playground-faults.js', 'js/machines.js', 'js/playground-motors.js', 'js/playground-pump.js', 'js/playground-appliances.js', 'js/pid.js', 'js/playground-pid.js', 'js/labs.js', 'js/playground-labs.js', 'js/scenes.js', 'js/playground-saved.js', 'js/formulas.js', 'js/generators.js', 'js/diagrams.js',
  'data/catalog.js', 'data/strength.js', 'data/fluids.js', 'data/materials.js', 'data/thermo.js', 'data/electric.js', 'data/design.js', 'data/gdt.js', 'data/mfg.js', 'data/dynamics.js', 'data/fea.js', 'data/cad.js', 'data/control.js', 'data/optics.js', 'data/semi.js', 'data/psycho.js', 'data/prep/index.js', 'data/playtrivia.js', 'data/prep/amat.js', 'data/prep/iai.js',
  'vendor/katex/katex.min.css', 'vendor/katex/katex.min.js', 'vendor/katex/auto-render.min.js',
  'vendor/katex/fonts/KaTeX_Main-Regular.woff2', 'vendor/katex/fonts/KaTeX_Math-Italic.woff2',
  'vendor/katex/fonts/KaTeX_Main-Bold.woff2', 'vendor/katex/fonts/KaTeX_Size1-Regular.woff2',
  'vendor/katex/fonts/KaTeX_Size2-Regular.woff2', 'vendor/katex/fonts/KaTeX_AMS-Regular.woff2',
  'icons/icon-192.png', 'icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    // no-cache: ask the server every time (a cheap 304 when nothing changed), so the browser's HTTP cache
    // never serves an old module next to new ones right after a release
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('index.html')))
  );
});
