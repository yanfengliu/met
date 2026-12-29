/**
 * Every leaf the page draws outside the build's timeline: the crowns of the plaza, park and roof garden, on the stems that stand in the model, and the
 * shrubs of the beds. The renderer tells it of the camera at each picture (./sight.ts) and it sorts the crowns for it.
 * Only the roof garden is cut along with the building. Nothing here can be walked into or picked.
 */
import { LOD, Mesh } from 'three';
import type { BufferGeometry, Camera, Material, Object3D } from 'three';

import { CANTOR_PLANTS } from '../model/roofscape/roof-garden.js';
import { PARK_PLANTS } from '../model/site/park-trees.js';
import { ALLEE_PLANTS, GROVE_PLANTS, MAGNOLIA_PLANTS } from '../model/site/plaza-trees.js';
import { BED_PLANTS } from '../model/site/plaza.js';
import { siteMaterials } from '../model/site/materials.js';
import type { CrownMesh } from './crown.js';
import { LeafLayer, SHARES, StemLayer } from './leaf-layer.js';
import type { Tint } from './leaf-layer.js';
import { PARK_LEAVES, STEMS_TO, leafMaterial } from './leaf-material.js';
import type { Thinning } from './leaf-material.js';
import type { LeafClock } from './leaf-material.js';
import { OPEN } from './park-kinds.js';
import type { PlantedShape } from './plants.js';
import { LEAVES } from './presence.js';
import { rootOf } from './sight.js';
import type { Sight } from './sight.js';
import { ALLEE_LINDENS, BED_SHRUBS, CANTOR_TREES, FRONT_MAGNOLIAS, GROVE_PLANES, PARK_WOOD } from './species.js';
import type { Shape } from './species.js';

/**
 * The bark of a park tree outside the model, whose crown writes into no shadow map: about half as light as in the open, as a trunk stands under a closed wood,
 * each a little apart from its neighbours.
 */
const shadedBark: Tint = ({ x, z }) => {
  const light = 0.38 + 0.3 * Math.abs((x * 0.137 + z * 0.271) % 1);
  return [light, 0.97 * light, 0.92 * light];
};

/** The wind stirs a leaf by 2 cm, which a lens of 1 no longer shows from farther than this, metres. */
const STIRS_TO = 42;

/** The beds' leaves are a third of a tree's sprays, and thin out so much nearer. */
const SMALL = 2.4;
/** The two magnolias stand beside the steps, where the eye rests: they keep all their leaves to 39 m, and lose them faster beyond. */
const LASTING: Thinning = { nearer: 2.2, power: 2 };

/** The leaves of each shape of each kind. */
export interface Leaves {
  readonly planes: readonly CrownMesh[];
  readonly lindens: readonly CrownMesh[];
  readonly magnolias: readonly CrownMesh[];
  readonly park: readonly CrownMesh[];
  readonly cantor: readonly CrownMesh[];
  readonly beds: readonly CrownMesh[];
}

/** The crowns of one shape: the first `own` stand in the model, in step `step`, as the mesh drawn from `mass`; the rest outside it. */
interface Kind {
  readonly layer: LeafLayer;
  readonly own: number;
  readonly step: string;
  readonly mass: BufferGeometry;
  model: Object3D | null;
}

const masses = (shapes: readonly Shape[]): BufferGeometry[] => shapes.map(({ mass }) => mass);

export class Planting extends LOD {
  readonly clock: LeafClock = { time: { value: 0 } };
  readonly cantorLeaves = leafMaterial({ name: 'leaves-cantor', rough: 0.52 }, this.clock);
  private readonly sight: Sight;
  private readonly kinds: Kind[] = [];
  private readonly stems: StemLayer[] = [];
  private sorted = '';

  /** `ring` are the trees that stand just outside the site (./crowns-far.ts), `street` the avenue's (./street-plan.ts). */
  constructor(sight: Sight, leaves: Leaves, ring: readonly PlantedShape[], street: readonly PlantedShape[]) {
    super();
    this.name = 'planting';
    this.sight = sight;
    const broad = leafMaterial({ name: 'leaves', rough: 0.52 }, this.clock);
    const evergreen = leafMaterial({ name: 'leaves-evergreen', rough: 0.33, under: [0.062, 0.042, 0.026], thin: 0.12, gloss: 1.6, crowned: 0.2, thins: LASTING }, this.clock);
    this.plant('grove-planes', leaves.planes, masses(GROVE_PLANES), 'plaza-grove-trees', GROVE_PLANTS, street, broad, SHARES.street);
    this.plant('allee-lindens', leaves.lindens, masses(ALLEE_LINDENS), 'plaza-allees', ALLEE_PLANTS, [], broad, SHARES.close);
    this.plant('cantor-trees', leaves.cantor, masses(CANTOR_TREES), 'roof-garden', CANTOR_PLANTS, [], this.cantorLeaves, SHARES.close);
    this.plant('park-trees', leaves.park, masses(PARK_WOOD), 'site-trees-park', PARK_PLANTS, ring, leafMaterial({ name: 'leaves-park', rough: 0.56, ends: PARK_LEAVES, own: true }, this.clock), SHARES.wide, 1, PARK_LEAVES.to);
    this.plant('front-magnolias', leaves.magnolias, masses(FRONT_MAGNOLIAS), 'plaza-grove-trees', MAGNOLIA_PLANTS, [], evergreen, SHARES.street, 1, Infinity, LASTING);
    this.plant('beds', leaves.beds, BED_SHRUBS, 'plaza-groves', BED_PLANTS, [], leafMaterial({ name: 'leaves-low', rough: 0.52, small: SMALL }, this.clock), SHARES.low, SMALL);
    this.stand('ring-stems', PARK_WOOD, ring, siteMaterials.bark, shadedBark);
    this.stand('street-stems', GROVE_PLANES, street, siteMaterials.barkPlane);
    LEAVES.shown.value = 1;
  }

  /** One layer for each shape of a kind, whose masses in the model are `masses`: the model's own trees, then those outside it. */
  private plant(name: string, leaves: readonly CrownMesh[], masses: readonly BufferGeometry[], step: string, model: readonly PlantedShape[], outside: readonly PlantedShape[], material: Material, shares: readonly number[], small = 1, end = Infinity, thins?: Thinning): void {
    masses.forEach((mass, k) => {
      const [own, mesh] = [model.filter((p) => p.shape === k), leaves[k]];
      if (mesh === undefined) return;
      const layer = new LeafLayer(`${name}-${String(k)}`, mesh, material, [...own, ...outside.filter((p) => p.shape === k)], shares, small, end, thins, mass === PARK_WOOD[OPEN]?.mass);
      this.kinds.push({ layer, own: own.length, step, mass, model: null });
      this.add(layer);
    });
  }

  /** Whether a leaf that the last picture shows stirs to the eye. */
  get stirs(): boolean {
    return this.kinds.some(({ layer }) => layer.visible && layer.nearest < STIRS_TO * this.sight.lens);
  }

  /** The stems of trees that are not in the model. */
  private stand(name: string, shapes: readonly Shape[], plants: readonly PlantedShape[], bark: Material, tint?: Tint): void {
    shapes.forEach((shape, k) => {
      const own = plants.filter((p) => p.shape === k);
      if (own.length === 0) return;
      const stems = new StemLayer(`${name}-${String(k)}`, shape.stem(), bark, own, STEMS_TO, tint);
      this.stems.push(stems);
      this.add(stems);
    });
  }

  /** Finds the model's own mesh of each kind's crowns, once the page has both. */
  private meet(): void {
    const top = rootOf(this);
    for (const kind of this.kinds) {
      kind.model ??= top.getObjectByName(kind.step)?.children.find((o) => o instanceof Mesh && o.geometry === kind.mass) ?? null;
    }
  }

  override update(camera: Camera): void {
    const { sight } = this;
    const turn = sight.look(camera);
    if (this.kinds.some((kind) => kind.model === null)) this.meet();
    // A floor's plan takes the crowns over it off by their meshes' layers (src/viewer/floor-view.ts); their leaves go with them.
    const gone = this.kinds.map(({ model }) => model?.layers.mask === 0);
    const wanted = `${String(turn)} ${gone.join()}`;
    if (wanted === this.sorted) return;
    this.sorted = wanted;
    this.kinds.forEach(({ layer, own }, k) => {
      layer.visible = gone[k] !== true;
      if (layer.visible) layer.update(sight, sight.standing, own);
    });
    for (const layer of this.stems) {
      layer.visible = sight.standing;
      if (layer.visible) layer.update(sight);
    }
  }
}
