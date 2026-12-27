/**
 * Grows whatever is heavy in the planting layer, as plain arrays: workers do it while the page builds the model (./grow-worker.ts), and
 * src/viewer/avenue.ts only wraps the result. It makes no geometry, texture or material and reads nothing of the page's. The same every time.
 */
import { PARK_PLANTS } from '../model/site/park-trees.js';
import { grassFaces } from '../model/site/grid.js';
import { SUN_AZIMUTH_DEG, SUN_ELEVATION_DEG, sunDirection } from '../viewer/sun.js';
import { STRETCHES, stretchLeaves } from './beds.js';
import { bladeTexels } from './blade-tile.js';
import { cityPlan } from './city-plan.js';
import type { City as CityPlan } from './city-plan.js';
import { skylines } from './city-screen.js';
import { castShade } from './city-sun.js';
import { inShade } from './city-trees.js';
import type { Town } from './city.js';
import { crown } from './crown.js';
import type { CrownMesh } from './crown.js';
import { farCrowns, parkBody, streetBody } from './crowns-far.js';
import type { FarTree } from './crowns-far.js';
import { sprayDrops } from './drops.js';
import { houseField, tankField, treeField } from './fields.js';
import { foliageTexels } from './foliage-tile.js';
import { CANTOR, LINDENS, MAGNOLIAS, PLANES } from './kinds.js';
import type { Kind } from './kinds.js';
import { outerGround } from './land-ground.js';
import { landTexels } from './land-map.js';
import { lawnLevels } from './lawn-levels.js';
import { leafTexels } from './leaf-atlas.js';
import type { Round } from './outskirts.js';
import { PARK_KINDS } from './park-kinds.js';
import type { PictureName, Texels } from './pictures.js';
import type { Leaves } from './planting.js';
import type { PlantedShape } from './plants.js';
import { gather } from './shares.js';
import { streetMeshes } from './street-meshes.js';
import type { StreetMeshes } from './street-meshes.js';
import { STREET_TREES } from './street-plan.js';

/** What the layer is made of. Only typed arrays, numbers and plain objects, so that a message carries it. */
export interface Planted {
  readonly leaves: Leaves;
  readonly round: Round;
  /** The trees that stand just outside the site and have leaves of their own. */
  readonly ring: readonly PlantedShape[];
  /** The lawns' levels (./lawn-levels.ts). */
  readonly levels: Float32Array<ArrayBuffer>;
  readonly street: StreetMeshes;
  /** The fountains' water in the air (./drops.ts). */
  readonly drops: Float32Array<ArrayBuffer>;
}

export interface Grown extends Planted {
  readonly pictures: Readonly<Record<PictureName, Texels>>;
}

const leavesOf = ({ tree, foliage, habit }: Kind): CrownMesh => crown(tree(), foliage, habit.seed);

const turn = (k: number): number => (k * 0.618034) % 1;

/** Past this line the sun's own shadow maps end, and the shade is the city's. */
const CITY_Z = 64;

/** The city's houses, and all the trees that stand among them in their shade: its own, and the side streets' `planes` with leaves. */
function town({ houses, tanks, green }: CityPlan, planes: readonly FarTree[]): { readonly town: Town; readonly trees: readonly FarTree[] } {
  const [field, trees] = [houseField(houses), [...green, ...planes]];
  const { texels, sunOn } = castShade(houses, trees, sunDirection(SUN_AZIMUTH_DEG, SUN_ELEVATION_DEG));
  return { town: { houses: field, tanks: tankField(tanks), shade: texels, cuts: skylines(field) }, trees: inShade(trees, sunOn) };
}

/** The growing in three parts of about the same length (./shares.ts). */
export const SHARES = {
  leaves: () => ({ atlas: leafTexels(), blades: bladeTexels() }),
  park: () => {
    const land = landTexels();
    const { table, ring, far } = farCrowns(land);
    // Every tree has a body: the plants with leaves of their own, whose crowns it fills from afar, and the farther ones of the park and the city.
    const planes = STREET_TREES.map((p, k) => streetBody(p, turn(k)));
    const city = town(cityPlan(), planes.filter((t) => t.z > CITY_Z));
    const bodies = [...[...PARK_PLANTS, ...ring].map((p, k) => parkBody(p, turn(k))), ...planes.filter((t) => t.z <= CITY_Z), ...far, ...city.trees];
    return { land, crowns: table, foliage: foliageTexels(), ring, trees: treeField(bodies), town: city.town };
  },
  plants: () => {
    const ground = outerGround();
    const leaves: Leaves = {
      planes: PLANES.map(leavesOf), lindens: LINDENS.map(leavesOf), magnolias: MAGNOLIAS.map(leavesOf), park: PARK_KINDS.map(leavesOf),
      cantor: CANTOR.map(leavesOf), beds: Array.from({ length: STRETCHES }, (_, k) => stretchLeaves(k)),
    };
    return { leaves, ground, levels: lawnLevels({ position: ground.land.parts.position.array, index: ground.land.index }, grassFaces()), street: streetMeshes(), drops: sprayDrops() };
  },
} as const;

/** All of it, one part after another. */
export const grow = (): Grown => gather({ leaves: SHARES.leaves(), park: SHARES.park(), plants: SHARES.plants() });

/** The buffers of all its arrays, each once, for a message to hand over instead of copying. */
export function transferables(grown: object): ArrayBuffer[] {
  const found = new Set<ArrayBuffer>();
  const search = (value: unknown): void => {
    if (ArrayBuffer.isView(value)) {
      if (value.buffer instanceof ArrayBuffer) found.add(value.buffer);
    } else if (typeof value === 'object' && value !== null) Object.values(value).forEach(search);
  };
  search(grown);
  return [...found];
}
