/**
 * Two late fifteenth-century marble portraits in gallery 602. The youth's round socle, gathered tunic and close collar, and the cardinal's short
 * semicircular cope with pleats radiating from its clasp, follow interior-images.md #221. Only their heights are measured.
 */
import { I3, mix, rotY, smooth } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import { painted } from './palette.js';
import type { Maker } from './work.js';
import { inner, paintsOf } from './work.js';

const TAU = 2 * Math.PI;

/** Height, half width, half depth and the drop at the centre of the cope. */
type Section = readonly [number, number, number, number];
const YOUTH: readonly Section[] = [
  [0.263, 0.02, 0.02, 0], [0.278, 0.207, 0.105, 0], [0.308, 0.264, 0.126, 0],
  [0.37, 0.291, 0.13, 0], [0.476, 0.256, 0.12, 0], [0.555, 0.207, 0.11, 0],
  [0.598, 0.135, 0.096, 0], [0.628, 0.085, 0.082, 0], [0.638, 0.025, 0.025, 0],
];
const CARDINAL: readonly Section[] = [
  [0.244, 0.38, 0, 0.244], [0.265, 0.397, 0.167, 0.256], [0.28, 0.44, 0.19, 0.267],
  [0.315, 0.455, 0.2, 0.248], [0.36, 0.388, 0.2, 0.2], [0.39, 0.309, 0.195, 0.148],
  [0.407, 0.214, 0.184, 0.068], [0.43, 0.174, 0.155, 0.036], [0.444, 0.025, 0.025, 0],
];

const florentine: Maker = (cast, words, told) => {
  const cardinal = words.has('cardinal'), p = paintsOf(words, told, 'marble'), sections = cardinal ? CARDINAL : YOUTH;
  const cols = cardinal ? 112 : 86;
  const pleat = (i: number, j: number): number => {
    const a = j * TAU / cols, spread = cardinal ? 31 : 19, t = i / (sections.length - 1);
    const bundle = spread * a + 0.75 * Math.cos(7 * a) + t * Math.sin(13 * a);
    return (1 - smooth(0.54, 0.86, t)) * smooth(0.04, 0.25, t) * (Math.cos(bundle) + 0.38 * Math.cos(Math.round(spread * 0.41) * a + Math.cos(3 * a)));
  };
  cast.use(p.skin);
  cast.lattice(sections.length, cols, (i, j): V3 => {
    const k = Math.min(sections.length - 2, Math.floor(i)), t = i - k, a = j * TAU / cols;
    const start = sections[k] ?? sections[0], end = sections[k + 1] ?? start;
    if (!start || !end) throw new Error('Missing portrait profile.');
    const at = (key: 0 | 1 | 2 | 3): number => mix(start[key], end[key], t);
    // The front and back of the cope meet at the cut lower edge.
    const r = (cardinal ? 0.005 : 0.008) * pleat(i, j), down = Math.cos(a) ** 2;
    return [(at(1) + r) * Math.sin(a), at(0) - down * at(3), (at(2) + r) * Math.cos(a) - 0.016];
  }, { wrap: true, shade: (i, j) => 0.94 + 0.075 * pleat(i, j) });
  if (cardinal) {
    cast.put([0, 0, -0.016], I3, [1, 1, 1.04], () => {
      cast.turn([[0, 0.342], [0.178, 0.365], [0.186, 0.383, 1], [0.18, 0.399], [0.169, 0.403], [0.172, 0.452], [0.163, 0.46, 1], [0, 0.465]], 44);
    });
    cast.ball([0, 0.389, 0.175], [0.013, 0.015, 0.011], 10, 6);
    cast.put([0, 0.752, 0.014], rotY(-12), [0.00235, 0.00225, 0.0021], () => { inner(cast, 'head @portrait ~short age:0.92 on:none', told); });
  } else {
    cast.as(painted('#312e32', '#181518', 0.29), () => {
      cast.turn([[0, 0], [0.151, 0], [0.156, 0.017, 1], [0.143, 0.04], [0.142, 0.052, 1], [0.121, 0.066], [0.106, 0.114], [0.108, 0.162], [0.126, 0.188], [0.121, 0.207], [0.103, 0.224], [0, 0.23]], 38);
    });
    cast.turn([[0.086, 0.216], [0.078, 0.282], [0, 0.284]], 32);
    cast.put([0, 0, -0.018], I3, [1, 1, 0.9], () => {
      cast.turn([[0, 0.585], [0.108, 0.6], [0.115, 0.618, 1], [0.111, 0.627], [0.099, 0.657], [0.094, 0.664, 1], [0, 0.669]], 44);
    });
    cast.put([0, 0.844, 0.023], rotY(-6), [0.00143, 0.00134, 0.00134], () => { inner(cast, 'head @portrait ~waves age:0.08 on:none', told); });
  }
};
export const FLORENTINE: Readonly<Record<string, Maker>> = { florentine };
