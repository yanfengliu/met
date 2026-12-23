/**
 * The street's life outside the model: the far curb's furniture, parked cars, the signals' lamps, and the traffic. What stands on the museum's side is in the
 * model itself (src/model/site/plaza.ts), where walkers meet it. `animate` moves the traffic on the page's own clock; at 0 it stands in the still picture's place,
 * and where it is depends on that clock alone.
 */
import { LOD, Mesh, Sphere, Vector3 } from 'three';
import type { Camera, Material } from 'three';

import { CROSS_STREETS_X } from '../model/site/ground.js';
import { geometryOf, sphereOf } from './arrays.js';
import { coatMaterial } from './coat-material.js';
import { Fleet, onRoad, shadeMaterial } from './fleet.js';
import { avenueRoadY, cityY } from './land.js';
import { Signals } from './signals.js';
import type { Sight } from './sight.js';
import type { StreetMeshes } from './street-meshes.js';
import { PARKED } from './street-plan.js';
import { StreetShade } from './street-shade.js';
import { STEP, Traffic } from './traffic.js';

/** The side streets' roadways lie a curb below the sidewalk that `cityY` gives. */
const sideRoadY = (x: number, z: number): number => cityY(x, z) - 0.15;

/** The far curb's things are drawn to this distance along it, metres; past it none is a pixel wide. */
const FURNITURE_TO = 260;

/** Half the length of the longest car, with some to spare, metres. */
const CAR_REACH = 6.6;

/** The far curb's furniture and the covers in the roadway, of which only the stretch in sight is drawn. */
class FarCurb extends Mesh {
  private readonly balls: readonly Sphere[];
  private readonly starts: readonly number[];

  constructor({ curb, starts, balls }: StreetMeshes, material: Material) {
    super(geometryOf(curb), material);
    this.name = 'far-curb';
    this.matrixAutoUpdate = false;
    this.receiveShadow = true;
    this.frustumCulled = false;
    this.starts = starts;
    this.balls = balls.map(sphereOf);
  }

  update(sight: Sight): void {
    let first = -1;
    let last = -1;
    this.balls.forEach((ball, k) => {
      if (ball.center.distanceTo(sight.eye) > FURNITURE_TO || !sight.sees(ball)) return;
      if (first < 0) first = k;
      last = k;
    });
    this.visible = first >= 0;
    const from = this.starts[first] ?? 0;
    this.geometry.setDrawRange(from, (this.starts[last + 1] ?? from) - from);
  }
}

export class Street extends LOD {
  /** What the far curb throws on the ground, which the page keeps in its scene wherever the camera is. */
  readonly shade: StreetShade;
  private readonly sight: Sight;
  private readonly furniture: FarCurb;
  /** The parked cars, then the traffic's. */
  private readonly cars: Fleet;
  private readonly traffic = new Traffic();
  private readonly signals: Signals;
  /** How far the picture stands from the traffic's last step but one to its last, and where each car was last put by X. */
  private part = 1;
  private readonly put: number[] = [];
  private stale = true;
  private sorted = -1;

  constructor(sight: Sight, toSun: Vector3, meshes: StreetMeshes) {
    super();
    this.name = 'street';
    this.sight = sight;
    const material = coatMaterial('street');
    const shade = shadeMaterial(toSun);
    this.furniture = new FarCurb(meshes, material);
    this.shade = new StreetShade(this.furniture.geometry, meshes, material);
    this.signals = new Signals(meshes);
    this.cars = new Fleet('cars', [...PARKED, ...this.traffic.cars], meshes, material, shade);
    PARKED.forEach((car, k) => {
      onRoad(car.x, car.z, car.turn, CROSS_STREETS_X.some((c) => Math.abs(car.x - c) < 6) && car.z > 50 ? sideRoadY : avenueRoadY, this.cars.place(k));
    });
    this.stand();
    this.add(this.furniture, this.signals, this.cars);
  }

  /** Puts the traffic where it is now. */
  private stand(): void {
    const at = { x: 0, z: 0 };
    this.traffic.cars.forEach((_, k) => {
      this.traffic.place(k, this.part, at);
      this.put[k] = at.x;
      onRoad(at.x, at.z, Math.PI, avenueRoadY, this.cars.place(PARKED.length + k));
    });
  }

  /** Runs the traffic to `seconds` on the page's clock, from the start again when the clock went back. Returns whether a car that moved or a lamp that changed is in sight. */
  animate(seconds: number): boolean {
    if (seconds < this.traffic.time - STEP) this.traffic.restart();
    while (this.traffic.time < seconds) this.traffic.tick();
    this.part = Math.min(1, Math.max(0, 1 - (this.traffic.time - seconds) / STEP));
    this.stale = true;
    const lamps = this.signals.show(seconds, this.sight);
    const at = { x: 0, z: 0 };
    const ball = new Sphere(new Vector3(), CAR_REACH);
    const seen = (x: number, z: number): boolean => {
      ball.center.set(x, avenueRoadY(x, z) + 1.5, z);
      return this.sight.sees(ball);
    };
    // A car that leaves the picture changes it as much as one that enters.
    const cars = this.traffic.cars.some((_, k) => {
      const before = this.put[k] ?? 0;
      this.traffic.place(k, this.part, at);
      return Math.abs(at.x - before) > 1e-4 && (seen(at.x, at.z) || seen(before, at.z));
    });
    return this.visible && (lamps || cars);
  }

  override update(camera: Camera): void {
    const turn = this.sight.look(camera);
    const moved = turn !== this.sorted;
    this.sorted = turn;
    if (moved) this.furniture.update(this.sight);
    if (this.stale) this.stand();
    if (moved || this.stale) this.cars.update(this.sight);
    this.stale = false;
  }
}
