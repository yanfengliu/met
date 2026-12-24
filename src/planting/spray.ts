/**
 * The fountains' water as the page draws it: the pool and the film on the block (./pool.ts), 48 streams (./stream-shader.ts) and the drops they part into
 * (./drop-shader.ts), each of which flies the arc of its jet's push at the moment it left (src/model/site/jets.ts), so when the swell runs on round the ring,
 * the water already up keeps its old way. The shaders work everything out from the clock, so nothing is stored from picture to picture.
 */
import { Color, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, LOD, MathUtils, Mesh, MeshBasicMaterial, Sphere, Vector2, Vector3 } from 'three';
import type { Camera, Matrix4, WebGLRenderer } from 'three';

import { FOUNTAIN_JETS } from '../model/frame.js';
import { fountainParts } from '../model/site/fountain.js';
import { jetAngle } from '../model/site/jets.js';
import { lookBehind } from './behind.js';
import { dropMaterial } from './drop-shader.js';
import { DROPS } from './drops.js';
import { poolWater } from './pool.js';
import type { Sight } from './sight.js';
import { ropeMaterial } from './stream-shader.js';

/** Within this distance every drop is drawn; farther off fewer, each larger. */
const FULL = 10;
const LEAST = 0.07;
/** The pool looks for what it mirrors in the page's frame up to the first of these distances from its rim, metres, and past the second no more. */
const MIRRORS = [22, 32] as const;
/** The pieces of one stream's ribbon. */
const PIECES = 36;

/** A strip from the nozzle (x = 0) to the landing (x = 1), its sides at y = -1 and 1, once for each jet. */
function ribbons(): InstancedBufferGeometry {
  const geometry = new InstancedBufferGeometry();
  const at = Array.from({ length: PIECES + 1 }, (_, k) => [k / PIECES, -1, 0, k / PIECES, 1, 0]).flat();
  geometry.setAttribute('position', new Float32BufferAttribute(at, 3));
  geometry.setIndex(Array.from({ length: PIECES }, (_, k) => [2 * k, 2 * k + 2, 2 * k + 3, 2 * k, 2 * k + 3, 2 * k + 1]).flat());
  geometry.setAttribute('jet', new InstancedBufferAttribute(new Float32Array(Array.from({ length: FOUNTAIN_JETS }, (_, k) => [jetAngle(k), k]).flat()), 2));
  geometry.instanceCount = FOUNTAIN_JETS;
  return geometry;
}

/** A card for each drop. */
function cards(drops: Float32Array<ArrayBuffer>): InstancedBufferGeometry {
  const geometry = new InstancedBufferGeometry();
  // One triangle round the square from -1 to 1: what lies outside it the shader leaves out.
  geometry.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  geometry.setAttribute('drop', new InstancedBufferAttribute(drops, 4));
  return geometry;
}

interface Basin {
  readonly lid: Mesh;
  readonly pool: Mesh;
  readonly near: { value: number };
  readonly streams: Mesh;
  readonly drops: Mesh<InstancedBufferGeometry>;
  readonly ball: Sphere;
  /** How much larger each drop is where fewer are drawn. */
  readonly grow: { value: number };
}

/** The water of every fountain, three calls each: fewer and larger drops the farther the eye. */
export class Spray extends LOD {
  private readonly sight: Sight;
  private readonly basins: readonly Basin[];
  private readonly pixelAt = { value: 1e-3 };
  private readonly size = new Vector2();
  private sorted = -1;

  /** `frames` place each fountain: its middle on the paving; `drops` are one's drops (./drops.ts). */
  constructor(sight: Sight, frames: readonly Matrix4[], drops: Float32Array<ArrayBuffer>) {
    super();
    this.name = 'fountain-spray';
    this.sight = sight;
    const [strips, rope] = [ribbons(), ropeMaterial()];
    // Drawn first of all, so that nothing is painted that the water then covers. Its own colour, the water's from far off, only shows blurred into what the
    // water mirrors at its farther edge.
    const under = new MeshBasicMaterial({ name: 'fountain-lid', color: new Color(0.14, 0.13, 0.11) });
    this.basins = frames.map((frame, k) => {
      const [grow, near] = [{ value: 1 }, { value: 1 }];
      const lid = new Mesh(fountainParts().water, under);
      const pool = new Mesh(fountainParts().water, poolWater(Math.sign(frame.elements[12]), near));
      const streams = new Mesh(strips, rope);
      const parted = new Mesh(cards(drops), dropMaterial(this.pixelAt, grow));
      lid.name = `lid-${String(k)}`;
      lid.renderOrder = -1000;
      pool.name = `pool-${String(k)}`;
      streams.name = `streams-${String(k)}`;
      parted.name = `drops-${String(k)}`;
      // After everything solid and before anything one looks through.
      pool.renderOrder = -1;
      pool.receiveShadow = true;
      parted.renderOrder = 1;
      pool.onBeforeRender = (renderer) => { if (near.value > 0) lookBehind(renderer, false); };
      streams.onBeforeRender = parted.onBeforeRender = (renderer, _scene, camera) => { this.before(renderer, camera); };
      for (const mesh of [lid, pool, streams, parted]) {
        mesh.matrixAutoUpdate = false;
        mesh.matrix.copy(frame);
        mesh.frustumCulled = false;
        this.add(mesh);
      }
      return { lid, pool, near, streams, drops: parted, ball: new Sphere(new Vector3(0, 1.9, 0).applyMatrix4(frame), 6.6), grow };
    });
  }

  /** Whether the last picture shows a fountain. */
  get stirs(): boolean {
    return this.basins.some(({ streams }) => streams.visible);
  }

  private before(renderer: WebGLRenderer, camera: Camera): void {
    lookBehind(renderer, true);
    const height = renderer.getRenderTarget()?.height ?? renderer.getDrawingBufferSize(this.size).y;
    this.pixelAt.value = 2 / (height * camera.projectionMatrix.elements[5]);
  }

  override update(camera: Camera): void {
    const turn = this.sight.look(camera);
    if (turn === this.sorted) return;
    this.sorted = turn;
    for (const { lid, pool, near, streams, drops, ball, grow } of this.basins) {
      const away = Math.max(1, ball.center.distanceTo(this.sight.eye) - 6);
      const share = Math.min(1, Math.max(LEAST, FULL / away));
      const seen = this.sight.sees(ball);
      pool.visible = seen;
      near.value = 1 - MathUtils.smoothstep(away, ...MIRRORS);
      lid.visible = seen && near.value > 0;
      streams.visible = drops.visible = away < 420 && seen;
      drops.geometry.instanceCount = Math.ceil(FOUNTAIN_JETS * DROPS * share);
      grow.value = 1 / Math.sqrt(share);
    }
  }
}
