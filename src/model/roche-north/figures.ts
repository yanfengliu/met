/** Diana in Engelhard Court. Measurements from 28.101. The mouldings and
 * figure orientation follow P5 and DP170795. See docs/research/diana.md. */
import { Matrix4, Vector3 } from 'three';
import type { BufferGeometry } from 'three';
import type { Kit } from '../../build/types.js';
import { artworkKit, FIT_OUT, fitOutEntryOf } from '../collection/fit-out.js';
import { carvingGeometry } from '../collection/sculpture/far.js';
import { carvingDetail } from '../collection/sculpture/form.js';
import { installedSize } from '../collection/sculpture/installation.js';
import { MAIN_FLOOR_Y as F } from '../frame.js';
import { lathe, MeshBuilder } from '../lib/index.js';
import { areaMaterials } from './materials.js';
import { COURT_AXIS_Z } from './plan.js';
import { memo } from './shapes.js';

const PEDESTAL = 2.4384048;
const SOCKET = 5.1562103 - 2.584 - PEDESTAL;
const AXIS_X = 71;
const AXIS_Z = COURT_AXIS_Z - 2.2;

// A fine arris catches light on the four long edges. A horizontal pair
// of stations gives a level shelf, a diagonal pair the raking moulding.
type Section = readonly [height: number, width: number];

function square(stations: readonly Section[]): BufferGeometry {
  const b = new MeshBuilder();
  let below: Vector3[] | undefined;
  for (const [y, width] of stations) {
    const r = width / 2, q = r - .0018;
    const row = [[r, q], [r, -q], [q, -r], [-q, -r], [-r, -q], [-r, q], [-q, r], [q, r]]
      .map(([x, z]) => new Vector3(x, y, z));
    if (below) {
      for (let i = 0; i < row.length; i++) {
        const j = (i + 1) % row.length;
        const a = below[i], c = below[j], d = row[j], e = row[i];
        if (a && c && d && e) b.polygon([a, c, d, e]);
      }
    } else b.polygon([...row].reverse());
    below = row;
  }
  if (below) b.polygon(below);
  return b.build();
}

const plinth = memo('rn-diana-plinth', () => square([
  [0, 1.207], [.004, 1.207], [.004, 1.2192024], [.123, 1.2192024],
  [.146, 1.1732], [.149, 1.164],
]));

const pier = memo('rn-diana-pier', () => square([
  [.149, .55], [.152, .559], [.33, .559], [.334, .556], [.376, .473],
  [.376, .433], [.38, .433], [.38, .444], [.446, .444], [.452, .44],
  [.479, .387], [.479, .373], [.482, .373], [.483, .381],
  [2.263, .381], [2.267, .374], [2.273, .374],
  [2.286, .405], [2.29, .407], [2.354, .407], [2.357, .399],
  [2.358, .391], [2.369, .391], [2.397, .451], [2.403, .457],
  [PEDESTAL - .004, .457], [PEDESTAL, .45],
]));

const socket = memo('rn-diana-socket', () => lathe({
  closed: false,
  points: [
    [0, 0], [.171, 0], [.173, .002], [.173, .04], [.171, .044], [.166, .047],
    [.152, .047], [.149, .045], [.147, .045], [.147, .048], [.142, .061],
    [.137, .083], [.135, .102], [.135, SOCKET - .002], [.133, SOCKET],
    [.126, SOCKET], [.125, SOCKET - .001], [.121, SOCKET - .001], [.12, SOCKET], [0, SOCKET],
  ],
}, { segments: 56, profileCreaseDeg: 24 }));

export function dianaGeometry(): BufferGeometry {
  const g = carvingGeometry(fitOutEntryOf(FIT_OUT.diana));
  if (!g) throw new Error('Missing Diana');
  return g;
}

export function installDiana(kit: Kit): void {
  const entry = fitOutEntryOf(FIT_OUT.diana);
  const detail = carvingDetail(entry.id, entry.size);
  if (!detail) throw new Error('Missing close form for Diana');
  const { w, h, d } = installedSize(entry.id, entry.size);
  const stand = artworkKit(kit, entry.id);
  const base = new Matrix4().makeTranslation(AXIS_X, F, AXIS_Z);
  stand.add(plinth, areaMaterials.whiteMarble, base);
  stand.add(pier, areaMaterials.whiteMarble, base);
  stand.add(socket, areaMaterials.whiteMarble, new Matrix4().makeTranslation(AXIS_X, F + PEDESTAL, AXIS_Z));
  // In the photo taken towards the bank the bow is on the right (east).
  // The origin is under the box centre. Centre the hemisphere on the socket.
  const at = new Matrix4().makeTranslation(AXIS_X, F + PEDESTAL + SOCKET, AXIS_Z)
    .multiply(new Matrix4().makeRotationY(-Math.PI / 2))
    .multiply(new Matrix4().makeTranslation(.2301, 0, -.0200))
    .scale(new Vector3(w, h, d));
  stand.addDetailed(dianaGeometry(), areaMaterials.gilt, at, null, detail);
}
