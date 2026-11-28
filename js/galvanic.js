// galvanic.js: galvanic corrosion between two metals in contact. The order is the galvanic series in seawater
// (Callister, Materials Science and Engineering, Table 17.2), from the most active (anodic, corrodes) to the
// most noble (cathodic, protected); "active" and "passive" stainless are separate entries. Only the ORDER is
// used — no potentials — and the risk from the distance in the list is a rough guide; design standards use
// measured potential differences (for example MIL-STD-889). The area rule: the attack on the anode grows with
// the cathode-to-anode area ratio. Tests: tests/galvanic-cases.mjs.
export const SRC_GV = 'Callister, Materials Science and Engineering, פרק 17 (טבלה 17.2)';
export const SERIES = [
  ['mg', 'מגנזיום'], ['zn', 'אבץ'], ['al', 'אלומיניום'], ['cd', 'קדמיום'], ['steel', 'פלדה וברזל'], ['ci', 'ברזל יציקה'],
  ['ss_a', 'נירוסטה 304 (פעילה)'], ['pb', 'עופרת'], ['sn', 'בדיל'], ['brass', 'פליז'], ['cu', 'נחושת'], ['bronze', 'ברונזה'],
  ['ss_p', 'נירוסטה 304 (פסיבית)'], ['ti', 'טיטניום'], ['gr', 'גרפיט וסיבי פחמן'], ['au', 'זהב'],
];
export const LEVELS = ['none', 'low', 'medium', 'high', 'severe'];
export const idx = (id) => SERIES.findIndex(([k]) => k === id);
// a, b: metal ids; Aa, Ab: their wetted areas (any unit); env: 'dry' | 'humid' | 'sea'
export function couple(a, b, Aa = 1, Ab = 1, env = 'humid') {
  const ia = idx(a), ib = idx(b), gap = Math.abs(ia - ib);
  if (gap === 0) return { anode: null, cathode: null, gap, ratio: 1, level: 'none' };
  const anode = ia < ib ? a : b, cathode = anode === a ? b : a, ratio = (anode === a ? Ab : Aa) / (anode === a ? Aa : Ab);
  const envF = env === 'dry' ? 0 : env === 'humid' ? 1 : 2;
  let score = (gap >= 8 ? 2 : gap >= 4 ? 1 : 0) + (ratio >= 10 ? 1 : 0) + (envF - 1);
  if (envF === 0) score = -1;
  const level = LEVELS[Math.max(0, Math.min(4, score + 1))];
  return { anode, cathode, gap, ratio, level };
}
export const nameOf = (id) => SERIES[idx(id)][1];
