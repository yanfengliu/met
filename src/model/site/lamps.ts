/**
 * Chapter `site`: the park's cast-iron lamp posts along its paths and East Drive (the parts library's lamp post, a single acorn globe on a 4 m post),
 * and its benches (the library's park bench, cast-iron frames and wooden slats) where OpenStreetMap has bench nodes in the park ([S1]; Peel 2024 shows
 * them along Wallach Walk) and where the photograph from the air shows rows of them (exterior-images.md #74). The lamps stand about every 30 m, beside the footpaths
 * on alternate sides (E). The drive's own are taller, with an arm over the road, on its far side from the museum: 8 m high and the arm 3.2 m by that photograph.
 */
import { Matrix4 } from 'three';
import type { BufferGeometry } from 'three';

import type { StepDef } from '../../build/types.js';
import { SITE_MAX_X, SITE_MIN_X, SITE_MIN_Z } from '../frame.js';
import { MeshBuilder, ProfilePen, bench, lampPost, lathe, sweep } from '../lib/index.js';
import { seenAt } from '../lib/shown.js';
import { footprintClearance } from './footprint.js';
import type { Point } from './footprint.js';
import { parkY, zoneAt } from './ground.js';
import { siteMaterials } from './materials.js';
import { EAST_DRIVE, EAST_DRIVE_WIDTH, FOOTPATHS, FOOTPATH_WIDTH, NEEDLE, TRANSVERSE, TRANSVERSE_WIDTH, polylineDistance } from './path-lines.js';

/** The post's iron is plain enough at eight sides, and seen by whoever walks past it; its pale globe stands against the sky, so it is rounder. */
const LAMP = { post: seenAt(lampPost({ height: 4, detail: 'low' }).post, { eyes: 1.6, out: 0.4 }), lamp: lampPost({ height: 4, detail: 'medium' }).lamp } as const;
/** The drive's lamp, its arm along +Z: a tapered pole of eight sides, a square arm that rises to it, a flat head. The parts stand a finger apart, so that each is a solid of its own. */
const TALL_LAMP = ((): BufferGeometry => {
  const b = new MeshBuilder();
  b.append(lathe(new ProfilePen(0, 0).to(0.17, 0).to(0.17, 0.35).to(0.1, 0.5).to(0.055, 7.7).to(0, 7.74).open(), { segments: 8 }));
  const bar = new ProfilePen(-0.035, -0.035).to(0.035, -0.035).to(0.035, 0.035).to(-0.035, 0.035).close();
  b.append(sweep(bar, [[0, 7.45, 0.08], [0, 7.8, 0.75], [0, 8, 1.7], [0, 8.05, 2.6]], { up: [1, 0, 0] }));
  b.box([-0.14, 7.99, 2.61], [0.14, 8.12, 3.3]);
  return b.build();
})();
const BENCH = bench({ length: 2, detail: 'low' });

/** OSM bench nodes in the park within the site (world frame, 1 cm), but for the eight round Cleopatra's Needle, whose places COURT_BENCHES gives. */
const OSM_BENCHES: readonly Point[] = [
  [-198.57, -84.58], [-187.48, -86.38], [-132.72, -178.2], [-132.55, -185.33], [-120.96, -188.14], [-111.64, -244.34], [-11.45, -256.54],
];

/** A row of benches along the middle of each side of the Needle's court, as the photograph from the air shows them (exterior-images.md #74), but where a path comes in. */
const COURT_BENCHES: readonly Point[] = Array.from({ length: 24 }, (_, k): Point => {
  const [way, along_, out] = [NEEDLE.turn + (Math.floor(k / 3) + 0.5) * (Math.PI / 4), 2.15 * ((k % 3) - 1), NEEDLE.terrace * Math.cos(Math.PI / 8) - 0.75];
  return [NEEDLE.x + out * Math.cos(way) - along_ * Math.sin(way), NEEDLE.z + out * Math.sin(way) + along_ * Math.cos(way)];
}).filter((p) => FOOTPATHS.every((line) => polylineDistance(p, line) > FOOTPATH_WIDTH / 2 + 1));

/** Two rows of benches along the walk behind the museum, on its side away from the building (the same photograph): X from and to. */
const WALK_BENCHES: readonly (readonly [from: number, to: number])[] = [[62, 77], [134, 149]];
const WALK: readonly Point[] = FOOTPATHS[1] ?? [];

/** The nearest point of some ways to p, so that a bench or a lamp can face it. */
function nearestOn(ways: readonly (readonly Point[])[], p: Point): Point {
  let best: Point = p;
  let bestD = Number.POSITIVE_INFINITY;
  for (const line of ways) {
    for (let k = 1; k < line.length; k += 1) {
      const a = line[k - 1] ?? p;
      const b = line[k] ?? a;
      const ex = b[0] - a[0];
      const ez = b[1] - a[1];
      const t = Math.min(1, Math.max(0, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ez) / (ex * ex + ez * ez || 1)));
      const q: Point = [a[0] + t * ex, a[1] + t * ez];
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (d < bestD) {
        bestD = d;
        best = q;
      }
    }
  }
  return best;
}

/** Points every `spacing` metres along a polyline from `first` on, `offset` metres to alternate sides, or all to one: 1 for the right of someone who walks along it, -1 for the left. */
function along(line: readonly Point[], spacing: number, offset: number, only = 0, first = spacing / 2): Point[] {
  const out: Point[] = [];
  let next = first;
  let travelled = 0;
  let side = only === 0 ? 1 : only;
  for (let k = 1; k < line.length; k += 1) {
    const a = line[k - 1] ?? [0, 0];
    const b = line[k] ?? a;
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (length < 1e-9) continue;
    const ux = (b[0] - a[0]) / length;
    const uz = (b[1] - a[1]) / length;
    while (next <= travelled + length) {
      const s = next - travelled;
      out.push([a[0] + ux * s - uz * offset * side, a[1] + uz * s + ux * offset * side]);
      if (only === 0) side = -side;
      next += spacing;
    }
    travelled += length;
  }
  return out;
}

const fits = ([x, z]: Point): boolean => x > SITE_MIN_X + 1 && x < SITE_MAX_X - 1 && z > SITE_MIN_Z + 1 && zoneAt(x, z) === 'park' && footprintClearance(x, z) > 3;

/** No post stands in a way that another one runs into, nor within 30 cm of its edge. */
const besideWays = (p: Point): boolean =>
  polylineDistance(p, EAST_DRIVE) > EAST_DRIVE_WIDTH / 2 + 0.3 && polylineDistance(p, TRANSVERSE) > TRANSVERSE_WIDTH / 2 + 0.3 && FOOTPATHS.every((line) => polylineDistance(p, line) > FOOTPATH_WIDTH / 2 + 0.3);

/** Where the lamp posts stand along the paths, and the tall ones along the drive's far side from the museum. */
const PATH_LAMPS: readonly Point[] = FOOTPATHS.flatMap((line) => along(line, 30, 2.7)).filter((p) => fits(p) && besideWays(p));
/** Four of them in the photograph stand 184, 215, 247 and 273 m along it. */
const DRIVE_LAMPS: readonly Point[] = along(EAST_DRIVE, 29.4, EAST_DRIVE_WIDTH / 2 + 0.9, -1, 8.1).filter((p) => fits(p) && besideWays(p));

const NEEDLE_AT: Point = [NEEDLE.x, NEEDLE.z];
const WAYS: readonly (readonly Point[])[] = [EAST_DRIVE, ...FOOTPATHS];
/** Every bench, and the point it looks at. */
const BENCHES: readonly (readonly [at: Point, to: Point])[] = [
  ...OSM_BENCHES.map((p) => [p, nearestOn(WAYS, p)] as const),
  ...COURT_BENCHES.map((p) => [p, NEEDLE_AT] as const),
  ...WALK_BENCHES.flatMap(([from, to]) => along(WALK, 2.3, FOOTPATH_WIDTH / 2 + 0.55, 1).filter(([x]) => x > from && x < to).map((p) => [p, nearestOn(WAYS, p)] as const)),
].filter(([p]) => fits(p));

export const parkLampsStep: StepDef = {
  id: 'site-park-lamps',
  chapter: 'site',
  title: 'Set the park’s lamps and benches',
  detail: 'Cast-iron lamp posts with acorn globes line the paths, taller lamps reach over East Drive, and slatted benches face the walks.',
  build(kit) {
    PATH_LAMPS.forEach(([x, z]) => {
      const m = new Matrix4().makeTranslation(x, parkY(x, z) - 0.05, z);
      kit.add(LAMP.post, siteMaterials.metalDark, m);
      kit.add(LAMP.lamp, siteMaterials.lampGlobe, m);
    });
    DRIVE_LAMPS.forEach(([x, z]) => {
      const [qx, qz] = nearestOn([EAST_DRIVE], [x, z]);
      kit.add(TALL_LAMP, siteMaterials.metalDark, new Matrix4().makeRotationY(Math.atan2(qx - x, qz - z)).setPosition(x, parkY(x, z) - 0.05, z));
    });
    BENCHES.forEach(([[x, z], [qx, qz]]) => {
      // The sitter looks along +Z.
      const m = new Matrix4().makeRotationY(Math.atan2(qx - x, qz - z)).setPosition(x, parkY(x, z) - 0.03, z);
      kit.add(BENCH.frame, siteMaterials.metalDark, m);
      kit.add(BENCH.seat, siteMaterials.wood, m);
    });
  },
};
