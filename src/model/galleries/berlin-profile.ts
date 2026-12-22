/**
 * Met 56.171.38, in the same unit box as the other ceramics. Dimensions below are in the
 * side elevation of DP-16774-003, with radius to the right and height down from the top
 * of the photograph. See docs/research/berlin-painter.md for the scale and assumptions.
 */
import type { BufferGeometry } from 'three';

import { lathe, MeshBuilder, sweep } from '../lib/index.js';
import type { V2 } from '../lib/index.js';

export const MUSICIAN = 254896;
const DIAMETER = 1712;
const BASE = 3060;
const HEIGHT = 2500;

/** Cubic arcs meet tangentially along the body. The glaze shows even a small kink in the shoulder. */
function curve(path: V2[], n: number, b: V2, c: V2, end: V2): void {
  const a = path.at(-1);
  if (!a) throw new Error('An arc needs a starting point.');
  for (let i = 1; i <= n; i++) {
    const t = i / n, s = 1 - t;
    const coordinate = (k: 0 | 1): number => s ** 3 * a[k] + 3 * s * s * t * b[k] + 3 * s * t * t * c[k] + t ** 3 * end[k];
    path.push([coordinate(0), coordinate(1)]);
  }
}

function profile(): V2[] {
  // Recessed underneath, a rounded foot, then a small return under the belly.
  const p: V2[] = [[0, 2992], [280, 3010], [309, 3055], [313, BASE], [365, BASE], [371, 3054]];
  curve(p, 6, [368, 2964], [302, 2872], [254, 2893]);
  p.push([247, 2889]);
  curve(p, 4, [265, 2856], [338, 2822], [424, 2741]);
  curve(p, 14, [674, 2506], [DIAMETER / 2, 2160], [DIAMETER / 2, 1771]);
  curve(p, 9, [856, 1483], [761, 1322], [544, 1152]);
  curve(p, 8, [417, 1052], [378, 938], [378, 854]);
  curve(p, 4, [378, 804], [384, 756], [401, 711]);
  // Thick rolled mouth and the inner wall returning to the hollow of the jar.
  p.push([432, 707]);
  curve(p, 5, [485, 701], [524, 686], [524, 626]);
  curve(p, 5, [524, 582], [492, 560], [448, 560]);
  curve(p, 5, [392, 560], [331, 684], [326, 836]);
  curve(p, 5, [321, 980], [420, 1130], [517, 1200]);
  curve(p, 7, [738, 1360], [802, 1552], [802, 1771]);
  curve(p, 9, [802, 2250], [488, 2700], [206, 2810]);
  p.push([0, 2810]);
  return p.map(([r, y]) => [r, BASE - y]);
}

/** A single round loop on either side, turning in under the lip. Both ends die into the wall. */
function handles(builder: MeshBuilder): void {
  const section = Array.from({ length: 20 }, (_, i): V2 => [66 * Math.cos(i * Math.PI / 10), 76 * Math.sin(i * Math.PI / 10)]);
  const path: V2[] = [[656, 1290]];
  curve(path, 6, [708, 1240], [703, 1183], [723, 1040]);
  curve(path, 8, [743, 895], [686, 781], [566, 781]);
  curve(path, 8, [450, 781], [477, 907], [369, 938]);
  for (const sign of [-1, 1]) {
    builder.append(sweep({ closed: true, points: section }, path.map(([r, y]) => [sign * r, BASE - y, 0]), { up: [0, 0, 1] }));
  }
}

export function berlinProfile(): BufferGeometry {
  const builder = new MeshBuilder();
  builder.append(lathe({ closed: false, points: profile() }, { segments: 96 }));
  handles(builder);
  return builder.build().scale(1 / DIAMETER, 1 / HEIGHT, 1 / DIAMETER);
}
