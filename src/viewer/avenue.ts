/**
 * The museum's surroundings, drawn outside the build's timeline: the land, the city and the park's far trees (src/planting/outskirts.ts), the leaves of the trees
 * near by (src/planting/planting.ts), the lawns' blades at the visitor's feet (src/planting/lawn.ts), the street's cars and signals (src/planting/street.ts),
 * the fountains' spray (src/planting/spray.ts) and the groves' tables and chairs (src/planting/cafe.ts). Nothing in this layer can be picked or walked on.
 * The leaves on the Cantor roof take the cut plane with their branches.
 */
import { Group } from 'three';
import type { Camera, Vector3 } from 'three';

import { siteMaterials } from '../model/site/materials.js';
import { CHAIR_SPOTS, FOUNTAIN_FRAMES, TABLE_SPOTS } from '../model/site/plaza.js';
import { Cafe } from '../planting/cafe.js';
import { grow } from '../planting/grow.js';
import type { Grown, Planted } from '../planting/grow.js';
import { Lawn } from '../planting/lawn.js';
import { Outskirts } from '../planting/outskirts.js';
import { Planting } from '../planting/planting.js';
import { indoors, outlook } from '../planting/outlook.js';
import { PICTURES } from '../planting/pictures.js';
import type { PictureName } from '../planting/pictures.js';
import { FOUNTAINS_AT, LEAVES } from '../planting/presence.js';
import { Sight } from '../planting/sight.js';
import { Spray } from '../planting/spray.js';
import { STREET_TREES } from '../planting/street-plan.js';
import { Street } from '../planting/street.js';
import type { SectionCut } from './section-cut.js';
import { SUN_AZIMUTH_DEG, SUN_ELEVATION_DEG, sunDirection } from './sun.js';

export class Avenue extends Group {
  private readonly sight = new Sight();
  private readonly outskirts: Outskirts;
  private readonly planting: Planting;
  private readonly lawn: Lawn;
  private readonly street: Street;
  private readonly spray: Spray;
  private readonly cafe: Cafe;
  /** Whether the eye could see any of it. */
  private open = true;

  /**
   * `grown` comes from the workers that grew it (src/planting/grow-worker.ts); without it, it is grown here and now, which takes over a second. Built round
   * `SEEDLING` (src/planting/seedling.ts) it has every material on every kind of mesh, to link their programs by, and nothing to show.
   */
  constructor(cut: SectionCut, grown: Grown | Planted = grow()) {
    super();
    this.name = 'fifth-avenue-environment';
    if ('pictures' in grown) for (const name of Object.keys(PICTURES) as PictureName[]) PICTURES[name].give(grown.pictures[name]);
    const { leaves, round, ring, levels, street, drops } = grown;
    const toSun = sunDirection(SUN_AZIMUTH_DEG, SUN_ELEVATION_DEG);
    this.outskirts = new Outskirts(this.sight, toSun, round);
    this.planting = new Planting(this.sight, leaves, ring, STREET_TREES);
    cut.attach([this.planting.cantorLeaves]);
    this.lawn = new Lawn(this.sight, this.planting.clock, levels);
    this.street = new Street(this.sight, toSun, street);
    this.spray = new Spray(this.sight, FOUNTAIN_FRAMES, drops);
    this.cafe = new Cafe(this.sight, siteMaterials.street, TABLE_SPOTS, CHAIR_SPOTS);
    this.add(this.outskirts, this.planting, this.lawn, this.street, this.spray, this.cafe, this.street.shade);
  }

  /**
   * Moves the leaves, the fountains and the traffic to `seconds` on the page's clock, which may go back to 0; what they show is a function of it alone. The still
   * picture is the one at 0. Returns whether the picture has to be drawn again: whether anything that moved could be in sight of the last camera.
   */
  animate(seconds: number): boolean {
    const clock = this.planting.clock.time;
    if (seconds === clock.value) return false;
    clock.value = FOUNTAINS_AT.value = seconds;
    const cars = this.street.animate(seconds);
    return this.open && (cars || this.planting.stirs || this.lawn.stirs || this.spray.stirs);
  }

  /**
   * In a section or on a floor's plan (`cut`) only the ground and the model's own trees stay; for an `eye` in a room with no window, nothing at all but the
   * shade, since the sun's maps may be drawn just then and keep what they have for the whole visit.
   */
  update(eye: Vector3, cut: boolean): void {
    this.open = cut || !indoors(eye.x, eye.y, eye.z) || outlook(eye.x, eye.y, eye.z) !== 0;
    for (const part of [this.outskirts, this.planting, this.lawn, this.spray, this.cafe]) part.visible = this.open;
    this.street.visible = this.open && !cut;
    this.street.shade.visible = !cut;
    this.outskirts.show(!cut);
    LEAVES.parkFar.value = cut ? 1 : 0;
    this.sight.standing = !cut;
  }

  /** Has every part sort what it draws for `camera`, as the renderer does before each picture. */
  look(camera: Camera): void {
    this.outskirts.update(camera);
    this.planting.update(camera);
    this.lawn.update(camera);
    this.street.update(camera);
    this.spray.update(camera);
    this.cafe.update(camera);
  }
}
