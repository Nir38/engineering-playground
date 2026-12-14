// Interview-prep tracks (data/prep): structure like the domains (with optional equations), every worked
// example recomputed, LaTeX parsed by KaTeX, and the same multiple-choice fairness rules.
import { tracks } from '../data/prep/index.js';
import { domains } from '../data/catalog.js';
import { registry, draw } from '../js/diagrams.js';
import { overshootPct, settling2 } from '../js/pid.js';
import { cp, cpk } from '../js/formulas.js';

const segs = (text) => { const out = []; const re = /\$([^$]+)\$/g; let m; while ((m = re.exec(text))) out.push(m[1]); if ((String(text).match(/\$/g) || []).length % 2) out.push('\\unbalanced{'); return out; };

export function prepChecks(check, near, katex) {
  const ids = new Set(); domains.filter((d) => d.module).forEach((d) => d.module.subtopics.forEach((s) => s.questions.forEach((q) => ids.add(q.id))));
  const subIds = new Set(domains.filter((d) => d.module).flatMap((d) => d.module.subtopics.map((s) => s.id)));
  check('prep: at least one track', tracks.length >= 1);
  for (const t of tracks) {
    const o = t.overview;
    check(`prep ${t.id}: header fields`, !!(t.id && t.company && t.role && t.title && t.icon && (t.date === null || /^\d{4}-\d\d-\d\d$/.test(t.date))));
    check(`prep ${t.id}: overview parts`, !!(o && o.pitch && o.posting.length && o.facts.every((f) => f.length === 3 && f[2]) && o.selfIntro && o.stories.length && o.ask.length && o.checklist.length && o.plan.length && o.sources.length));
    check(`prep ${t.id}: study weights add up to 100%`, o.weights.reduce((a, w) => a + w[1], 0) === 100);
    const own = new Set(t.subtopics.map((s) => s.id));
    check(`prep ${t.id}: plan points to its own subtopics`, o.plan.every(([, , subs]) => subs.every((x) => own.has(x))));
    check(`prep ${t.id}: every subtopic is in the plan`, [...own].every((x) => o.plan.some(([, , subs]) => subs.includes(x))));
    check(`prep ${t.id}: related domains exist`, o.related.domains.every(([d]) => domains.some((x) => x.id === d && x.module)));
    let mcq = 0, longest = 0; const tooLong = [];
    for (const s of t.subtopics) {
      const L = s.lesson;
      check(`prep ${s.id}: id not used by a domain`, !subIds.has(s.id));
      check(`prep ${s.id}: lesson parts`, !!(L.intuition && Array.isArray(L.equations) && L.implications.length && L.sources.length));
      if (L.diagram) check(`prep ${s.id}: diagram renders`, !!registry[L.diagram.fn] && draw(L.diagram).startsWith('<svg'));
      (L.terms || []).forEach((row, i) => check(`prep ${s.id}: term ${i} has two parts`, row.length === 2 && row[0] && row[1]));
      const texts = [L.intuition, L.tip || '', ...L.implications, ...L.equations.map((e) => e.label), L.example?.q || '', ...(L.terms || []).flat()];
      const pure = [...L.equations.map((e) => e.tex), ...(L.example?.steps || [])];
      for (const q of s.questions) {
        check(`prep unique id ${q.id}`, !ids.has(q.id)); ids.add(q.id);
        check(`prep ${q.id}: source and difficulty`, !!q.source && [1, 2, 3].includes(q.difficulty));
        if (q.type === 'mcq') {
          check(`prep ${q.id}: mcq answer in range`, Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length && q.options.length >= 3);
          const len = (x) => String(x).replace(/\$[^$]*\$/g, 'xxxx').length, Ls = q.options.map(len), right = Ls[q.answer], others = Ls.filter((_, i) => i !== q.answer), avg = others.reduce((a, b) => a + b, 0) / others.length;
          mcq++; if (right > Math.max(...others)) longest++; if (right > 1.6 * avg && right - avg > 12) tooLong.push(q.id);
        }
        if (q.type === 'tf') check(`prep ${q.id}: tf boolean`, typeof q.answer === 'boolean');
        if (q.type === 'open') check(`prep ${q.id}: model answer`, !!q.model); else check(`prep ${q.id}: explanation`, !!q.explain);
        texts.push(q.q, q.explain || '', q.model || '', ...(q.options || []));
      }
      let ok = true, bad = '';
      for (const p of pure) { try { katex.renderToString(p, { throwOnError: true, displayMode: true }); } catch (e) { ok = false; bad = p + ' :: ' + e.message; break; } }
      for (const x of texts) { if (!ok) break; for (const m of segs(x)) { try { katex.renderToString(m, { throwOnError: true }); } catch (e) { ok = false; bad = m + ' :: ' + e.message; break; } } }
      check(`prep ${s.id}: all LaTeX renders`, ok, bad);
      const lost = [...pure, ...texts.flatMap(segs)].find((x) => /[\t\n\r\f\v]/.test(x) || /(^|[^\\a-zA-Z])(cdot|frac|sqrt|sigma|tau|omega|lambda|theta|zeta|approx|times|text|Delta|pi)(?![a-zA-Z])/.test(x));
      check(`prep ${s.id}: no lost backslashes`, !lost, JSON.stringify(lost || '').slice(0, 80));
    }
    check(`prep ${t.id}: right MCQ option is the longest in at most 35% (${longest}/${mcq})`, longest / mcq <= 0.35);
    check(`prep ${t.id}: no right option far longer than the distractors`, !tooLong.length, tooLong.join(', '));
  }

  // ---------- worked examples and numbers in the Applied Materials track ----------
  const h = 6.62607015e-34, me = 9.1093837e-31, e = 1.602176634e-19, c = 299792458;
  const lam = (V) => h / Math.sqrt(2 * me * e * V * (1 + (e * V) / (2 * me * c * c)));
  check('am-ebeam: λ(10 kV) = 12.2 pm (relativistic)', near(lam(1e4) * 1e12, 12.2, 3e-3), String(lam(1e4)));
  check('am-ebeam: λ(1 kV) = 38.8 pm', near(lam(1e3) * 1e12, 38.8, 2e-3), String(lam(1e3)));
  check('am-ebeam: 10 keV ≪ 511 keV (correction ≈ 1%)', near(me * c * c / e / 1000, 511, 1e-3) && Math.abs(lam(1e4) / (h / Math.sqrt(2 * me * e * 1e4)) - 1) < 0.006);
  check('am-sem: N = It/e = 624 (100 pA, 1 µs)', Math.round(100e-12 * 1e-6 / e) === 624);
  check('am-sem: 200 pA × 0.5 µs = same 624', Math.round(200e-12 * 0.5e-6 / e) === 624);
  check('am-sem: √624 ≈ 25', near(Math.sqrt(624), 25, 0.002));
  check('am-fab: R(EUV) = 0.3·13.5/0.33 = 12.3 nm', near(0.3 * 13.5 / 0.33, 12.3, 3e-3));
  check('am-fab: R(DUV imm.) = 0.3·193/1.35 = 42.9 nm', near(0.3 * 193 / 1.35, 42.9, 2e-3));
  check('am-company: 23 vs 20 nm = 15%', near((23 - 20) / 20, 0.15, 1e-12));
  const kB = 1.380649e-23, mfp = (PmBar, d = 3.7e-10, T = 293) => (kB * T) / (Math.SQRT2 * Math.PI * d * d * PmBar * 100);
  check('am-vacuum: mean free path ≈ 70 nm at 1 bar, 70 µm at 1 mbar, ~70 m at 1e-6 mbar', near(mfp(1000) * 1e9, 70, 0.06) && near(mfp(1) * 1e6, 70, 0.06) && near(mfp(1e-6), 70, 0.06), `${mfp(1000)} ${mfp(1)} ${mfp(1e-6)}`);
  check('am-vacuum: rate of rise Q = 50·2e-5/100 = 1e-5 mbar·L/s', near(50 * 2e-5 / 100, 1e-5, 1e-12));
  check('am-vacuum: S_eff = (1/300 + 1/150)^-1 = 100 L/s', near(1 / (1 / 300 + 1 / 150), 100, 1e-12));
  check('am-vacuum: P∞ = 1e-5/100 = 1e-7 mbar', near(1e-5 / 100, 1e-7, 1e-12));
  check('am-optics: 0.61·266/0.9 = 180 nm', near(0.61 * 266 / 0.9, 180, 3e-3));
  check('am-optics: DOF ≈ 266/0.81 = 328 nm', near(266 / 0.81, 328, 2e-3));
  check('am-laser: 1000 fringes of 632.8 nm = 316.4 µm; 500 = 158.2 µm', near(1000 * 632.8 / 2 / 1000, 316.4, 1e-9) && near(500 * 632.8 / 2 / 1000, 158.2, 1e-9));
  check('am-laser: 300 mm · 0.93 ppm/K · 0.5 K = 0.14 µm', near(300e3 * 0.93e-6 * 0.5, 0.14, 0.004));
  check('am-laser: 1 ppm ≈ 3.7 hPa at 0.27 ppm/hPa', near(1 / 0.27, 3.7, 0.002));
  check('am-laser: cosine error 300 mm, 1 mrad = 0.15 µm', near(300e3 * (1 - Math.cos(1e-3)), 0.15, 1e-4));
  check('am-motion: Abbe 100 mm × 10 µrad = 1 µm; 50 mm × 20 µrad = 1 µm', near(100e3 * 10e-6, 1, 1e-12) && near(50e3 * 20e-6, 1, 1e-12));
  check('am-motion: 20 µm / 4000 = 5 nm', near(20e3 / 4000, 5, 1e-12));
  check('am-vib: 3000 rpm = 50 Hz', near(3000 / 60, 50, 1e-12));
  check('am-vib: TR(r=10) = 1/99 ≈ 1%', near(1 / (10 ** 2 - 1), 0.0101, 1e-3));
  for (const [n, a, want] of [['Al', 23, 6.9], ['steel', 12, 3.6], ['Si', 2.6, 0.78], ['Invar', 1.2, 0.36]]) check(`am-vib: ΔL ${n} 300 mm 1 K = ${want} µm`, near(a * 1e-6 * 300e3, want, 1e-9));
  check('am-cleanroom: ISO 5 at 0.5 µm ≈ 3,520 /m³', near(1e5 * (0.1 / 0.5) ** 2.08, 3520, 1e-3), String(1e5 * (0.1 / 0.5) ** 2.08));
  check('am-cleanroom: piston 20 mm at 6 bar = 188.5 N', near(6e5 * Math.PI * 0.02 ** 2 / 4, 188.5, 1e-3));
  check('am-metrics: yield 450/500 = 90%', near(450 / 500, 0.9, 1e-12));
  check('am-metrics: availability 1000/1005 = 99.5%', near(1000 / 1005, 0.995, 1e-4));
  check('am-metrics: Cp = 4/2.4 = 1.67, Cpk = 1.33', near(cp(22, 18, 0.4), 1.667, 1e-3) && near(cpk(22, 18, 20.4, 0.4), 1.333, 1e-3));
  check('am-metrics: P/T = 6·0.033/2 ≈ 0.1', near(6 * 0.033 / 2, 0.1, 0.02));
  check('am-control: P = 5 N/mm × 2 mm = 10 N', 5 * 2 === 10);
  check('am-cleanroom: 12-bit ADC over 10 V → 2.44 mV (8 bit 39 mV, 14 bit 0.61 mV)', near(10 / 4096 * 1000, 2.44, 0.002) && near(10 / 256 * 1000, 39, 0.002) && near(10 / 16384 * 1000, 0.61, 0.002));
  check('am-drill: 20 questions × 30 s = 10 min; Al 300 mm 1 K = 6.9 µm', 20 * 30 === 600 && near(23e-6 * 300e3, 6.9, 1e-9));
  check('prep: ζ = 0.7 gives about 5% overshoot (quoted in the control lesson)', near(overshootPct(0.7), 4.6, 0.01));
  check('prep: ts = 4/(ζωn) helper', near(settling2(0.5, 20), 0.4, 1e-12));

  // ---------- worked examples in the IAI track ----------
  check('ia-company: 7.38/6.11 = +21%, 4.88/7.38 = 66%', near(7.38 / 6.11 - 1, 0.21, 0.02) && near(4.88 / 7.38, 0.66, 0.005));
  check('ia-products: 3 × 8 = 24 missiles, 8 × 3 min = 24 min', 3 * 8 === 24 && 8 * 3 === 24);
  check('ia-process: 216/240 = 90%', near(216 / 240, 0.9, 1e-12));
  check('ia-interfaces: 6 subsystems → 15 interfaces', (6 * 5) / 2 === 15);
  check('ia-interfaces: 4 × ±0.1 → WC ±0.4, RSS ±0.2', near(4 * 0.1, 0.4, 1e-12) && near(Math.sqrt(4 * 0.01), 0.2, 1e-12));
  {
    const M = 3000 * 9.81 * 4, F = M / 1.2, A = F / 20e6, D = Math.sqrt((4 * A) / Math.PI);
    check('ia-launcher: M = 117.7 kN·m, F = 98.1 kN, D = 79 mm', near(M / 1000, 117.7, 1e-3) && near(F / 1000, 98.1, 1e-3) && near(A, 4.9e-3, 2e-3) && near(D * 1000, 79, 3e-3), `${M} ${F} ${D}`);
    const Fw = 0.5 * 1.225 * 30 ** 2 * 1.2 * 12, Mo = Fw * 6, Mr = 30000 * 9.81 * 2;
    check('ia-launcher: wind 7.9 kN, 47.6 vs 588.6 kN·m, SF ≈ 12', near(Fw, 7938, 1e-3) && near(Mo / 1000, 47.6, 2e-3) && near(Mr / 1000, 588.6, 1e-3) && near(Mr / Mo, 12.4, 0.01), `${Fw} ${Mo} ${Mr}`);
  }
  {
    const A = 2 * (6 * 2.4) * 2 + 2 * (2.4 * 2.4), Qc = 0.5 * A * 25, Q = Qc / 1000 + 6 + 1.5 + 0.4, P = Q / 2.5 + 6.5;
    check('ia-shelter: A = 69.1 m², Qcond = 864 W, Q = 8.76 kW', near(A, 69.12, 1e-4) && near(Qc, 864, 1e-3) && near(Q, 8.76, 2e-3), `${A} ${Qc} ${Q}`);
    check('ia-shelter: P = 10 kW, ×1.25 = 12.5 kW, /0.8 = 15.6 kVA', near(P, 10, 0.01) && near(12.5 / 0.8, 15.6, 3e-3), String(P));
  }
  check('ia-mech: 24,500 × 1.1 = 26,950; margin 1,050 kg', near(24500 * 1.1, 26950, 1e-12) && near(28000 - 26950, 1050, 1e-12));
  check('ia-mech: k = 20·(2π·100)² = 7.9e6 N/m', near(20 * (2 * Math.PI * 100) ** 2, 7.9e6, 2e-3));
  check('ia-mech: vortex 0.2·15/0.3 = 10 Hz', near((0.2 * 15) / 0.3, 10, 1e-12));
  check('ia-env: A = 500/502 = 99.6%, R(24 h) = 0.953, RPN = 108', near(500 / 502, 0.996, 1e-3) && near(Math.exp(-24 / 500), 0.953, 1e-3) && 9 * 3 * 4 === 108);
  check('ia-production: FPY = 0.98·0.95·0.99·0.96 = 88.5%', near(0.98 * 0.95 * 0.99 * 0.96, 0.885, 1e-3));
  check('ia-risk: 4×5 = 20; 0.3 × 200k = 60k', 4 * 5 === 20 && near(0.3 * 200000, 60000, 1e-12));
}
