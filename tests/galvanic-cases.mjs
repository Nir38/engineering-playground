// Galvanic corrosion: series order, which metal is the anode, the area rule and the electrolyte.
import { couple, idx, SERIES, LEVELS } from '../js/galvanic.js';
export function galvanicChecks(check) {
  check('galvanic: the series runs magnesium (active) … gold (noble), with aluminium below steel and steel below copper', idx('mg') === 0 && idx('au') === SERIES.length - 1 && idx('al') < idx('steel') && idx('steel') < idx('cu'));
  check('galvanic: passive stainless is more noble than active stainless', idx('ss_p') > idx('ss_a'));
  check('galvanic: aluminium with stainless → the aluminium is the anode (it corrodes)', couple('al', 'ss_p').anode === 'al' && couple('ss_p', 'al').anode === 'al');
  check('galvanic: zinc protects steel (zinc is the anode): galvanising', couple('steel', 'zn').anode === 'zn');
  check('galvanic: the area ratio is cathode/anode: a small aluminium rivet in a big stainless plate → ratio 50', couple('al', 'ss_p', 1, 50).ratio === 50);
  check('galvanic: a small anode in a big cathode is worse than the reverse', LEVELS.indexOf(couple('al', 'ss_p', 1, 50).level) > LEVELS.indexOf(couple('al', 'ss_p', 50, 1).level));
  check('galvanic: no electrolyte (dry) → no galvanic attack; same metal → none', couple('al', 'ss_p', 1, 50, 'dry').level === 'none' && couple('al', 'al').level === 'none');
  check('galvanic: seawater is worse than humid air', LEVELS.indexOf(couple('al', 'cu', 1, 1, 'sea').level) > LEVELS.indexOf(couple('al', 'cu', 1, 1, 'humid').level));
}
