/**
 * The outer walls of the Great Hall's balcony, bay by bay behind the long walls' vaults: on each a second stone arch like the one before it, on flat piers,
 * round a shallow recess of dark terracotta (P2 through the north bay's west arch; interior-images.md #151 and #160 along and across the balcony). In the
 * recess the west walls have a low moulded ring round a lighter field, and the east walls the facade's windows in frames of stone. A case front stands
 * under each arch (./hall-cases.ts). The west wall of the middle bay opens on the Grand Staircase and has a file of its own (./stair-bay.ts).
 */
import * as THREE from 'three';

import type { Kit } from '../../build/types.js';
import { MeshBuilder, type V2 } from '../lib/index.js';
import { ARCH_SPRING_Y, BAY_X, SECOND } from './dims.js';
import { archivolt, dressed, plainer, WALL_ARCH } from './hall-arches.js';
import { against, arc, archFill, archSweep, lazy, plate } from './hall-build.js';
import { caseFront } from './hall-cases.js';
import { BAND, BAYS, BAY_HALF, CROWN, EAST, IMPOST_TOP, PLINTH, SIDE_CASES, SIDES, SPRING, WALL_ARCH_HALF, WEST, type Side } from './hall-dims.js';
import { hall } from './hall-materials.js';
import { BASE_PROFILE } from './hall-niche.js';
import { IMPOST_PROFILE } from './hall-piers.js';
import { print } from './hall-print.js';
import { at } from './shapes.js';
import { stairBay } from './stair-bay.js';

/** The outer wall of one bay: a frame on its face at the arches' centres, +z into the hall, and how much narrower than drawn the bay is. */
interface OuterBay {
  readonly side: Side;
  readonly frame: THREE.Matrix4;
  readonly wide: number;
  /** The middle of the facade's window, on the frame's own x: the windows stand 0.26 m nearer the entrance axis than the vaults' middles. */
  readonly window: number;
}
const isStair = (side: Side, x: number): boolean => side === WEST && x === 0;
const OUTER_BAYS: readonly OuterBay[] = SIDES.flatMap((side) => BAYS.filter(({ x }) => !isStair(side, x)).map((bay): OuterBay => {
  const near = BAY_X.find((x) => Math.sign(x) === Math.sign(bay.x)) ?? 0;
  return { side, frame: at(bay.x, SPRING, side.back, side.out > 0 ? Math.PI : 0), wide: bay.half / BAY_HALF, window: side.out * (bay.x - near) };
}));

/** How far the arches' near edge and the terracotta stand out from the wall (P2), and how far under the arches' centres that ends, behind the cases. */
const ARRIS = 0.42;
const FIELD = 0.13;
const DROP = 0.9;
/** The ring on the west walls, about its inner line, and its section as (out from there, out from the wall). */
const RING = { r: 3.86, face: [[0.13, 0], [0.13, 0.15], [0.105, 0.178], [0.06, 0.178], [0.035, 0.155], [0.015, 0.12], [0, 0.105], [0, 0]] as readonly V2[] } as const;
/**
 * The stone round the head of a facade window (interior-images.md #160: 3.46 m to the glass and 4.05 to the ring's outer edge), about the glass's edge as
 * (out from there, out from the wall): the ring, and behind it the splay that lines the arch in the wall as deep as the facade's own stonework.
 */
const WINDOW = {
  r: 3.5, y: ARCH_SPRING_Y - SPRING, wide: 0.57,
  face: [[0.7, -1.7], [0.7, -0.02], [0.57, -0.02], [0.57, 0.19], [0.53, 0.21], [0.5, 0.18], [0.46, 0.16], [0.2, 0.15], [0.19, 0.115], [0.05, 0.11], [0.02, 0.09], [0, 0.05], [0, -1.7]] as readonly V2[],
} as const;

/** Runs `draw` for every bay and turns what it built into the bay's place. */
function eachBay(b: MeshBuilder, draw: (bay: OuterBay) => void): void {
  for (const bay of OUTER_BAYS) {
    const mark = b.vertexCount;
    draw(bay);
    b.transform(mark, bay.frame);
  }
}

/** The arches with the flat piers under them, and the windows' frames. */
const stone = lazy(() => {
  const b = new MeshBuilder();
  const lines = (wide: number): typeof WALL_ARCH => ({ inner: [WALL_ARCH.inner[0] * wide, WALL_ARCH.inner[1]], outer: [WALL_ARCH.outer[0] * wide, WALL_ARCH.outer[1]] });
  eachBay(b, ({ wide }) => { archSweep(b, { points: [[1.08, 0], ...archivolt(ARRIS).slice(1), [0, 0]], closed: false }, lines(wide), BAND, 30, { stilt: PLINTH }); });
  const plain = b.vertexCount;
  const post: V2[] = [...plainer(BASE_PROFILE).map(([d, y]): V2 => [d * 0.8, SECOND - SPRING + y]), ...plainer(IMPOST_PROFILE).map(([d, y]): V2 => [d * 0.74, Math.min(y, IMPOST_TOP - 0.003) - SPRING])];
  eachBay(b, ({ side, wide, window }) => {
    for (const s of [-1, 1]) {
      const [x0, x1] = [s * WALL_ARCH_HALF * wide, s * (BAY_HALF * wide + 0.02)].sort((p, q) => p - q);
      against(b, x0 ?? 0, x1 ?? 0, ARRIS, post);
    }
    if (side !== EAST) return;
    const { r, y, wide: ring, face } = WINDOW;
    const head = b.vertexCount;
    archSweep(b, { points: face, closed: true }, { inner: [r, r], outer: [r + ring, r + ring] }, ring, 24);
    b.transform(head, at(window, y, 0));
  });
  return dressed(b, plain);
});

/** Half a circle's or an arch's outline from its right foot over to its left one, both `DROP` under the arches' centres. */
const outline = (x: number, y: number, rx: number, ry: number, steps: number): V2[] => [[x + rx, -DROP], ...arc(x, y, rx, ry, 0, Math.PI, steps), [x - rx, -DROP]];

/** The dark terracotta round the west rings and the east windows, its edges in the stone. */
const surround = lazy(() => {
  const b = new MeshBuilder();
  eachBay(b, ({ side, wide, window }) => {
    const outer = outline(0, 0, (WALL_ARCH_HALF + 0.03) * wide, CROWN.inner + 0.03, 30);
    const inner = side === EAST ? outline(window, WINDOW.y, WINDOW.r + 0.52, WINDOW.r + 0.52, 20) : outline(0, 0, RING.r + 0.06, RING.r + 0.06, 24);
    plate(b, [...outer, ...inner.reverse()], [], 0, FIELD, false);
  });
  return b.build();
});
/** The west walls' lighter fields and their rings. */
const fields = lazy(() => {
  const b = new MeshBuilder();
  eachBay(b, ({ side }) => {
    if (side === EAST) return;
    const { r, face } = RING;
    archFill(b, r + 0.05, DROP, 0, FIELD - 0.02, 24);
    archSweep(b, { points: face, closed: false }, { inner: [r, r], outer: [r + 0.13, r + 0.13] }, 0.13, 24, { stilt: DROP });
  });
  return b.build();
});

/** The cases under the arches, their cloth an even cream, paler than the ends' (interior-images.md #160). */
const cases = lazy(() => caseFront({ ...SIDE_CASES, back: 0.01, cloth: ['#f4e0bf', 0.036] }).build());

export function outerWalls(kit: Kit): void {
  const here = at(0, 0, 0);
  kit.add(stone(), hall.arch, here);
  kit.add(surround(), hall.terracottaDark, here);
  kit.add(fields(), hall.terracotta, here);
  for (const { side, frame } of OUTER_BAYS) {
    // The west ones are lower and shallower (interior-images.md #151).
    const { high, deep } = side === WEST ? SIDE_CASES.west : { high: 1, deep: 1 };
    kit.add(cases(), print, frame.clone().multiply(at(0, SECOND - SPRING, 0)).multiply(new THREE.Matrix4().makeScale(1, high, deep)));
  }
  stairBay(kit);
}
