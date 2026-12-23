/**
 * The Great Hall as its floor shows it, for the floor's polish (src/model/hunt/floor-gloss.ts). Each frame draws the hall and its vestibule, the visitors, and the
 * steps and avenue through the doors, from under the floor and small; then filters that picture once the way ground stone does (./stone-lobe.ts), for a finer and a
 * coarser grind. Nothing is kept from the last frame, so a cut or a turn leaves no trail. The rooms next to the hall are not drawn: a plain screen stands in each
 * one's place, as light as the room (`Beyond`).
 */
import { Box3, Color, DepthTexture, DoubleSide, Frustum, Group, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, MathUtils, Matrix4, Mesh, MeshBasicMaterial, NearestFilter, PerspectiveCamera, PlaneGeometry, Vector3, WebGLRenderTarget } from 'three';
import type { Scene, WebGLRenderer } from 'three';

import { MAIN_FLOOR_Y } from '../model/frame.js';
import { HALL_WEST_Z, HALL_X, SCREEN_Z } from '../model/hunt/dims.js';
import { hallMirror } from '../model/hunt/floor-gloss.js';
import { CourtReflection } from './court-reflection.js';
import type { FieldReader } from './light/field.js';
import { reflectedView } from './pool-light.js';
import { StoneLobe } from './stone-lobe.js';

/** What the mirror shows of the building: the hall up to its domes, the entrance and the head of the stair's lower flight. */
const SEEN = new Box3(new Vector3(-HALL_X - 3, MAIN_FLOOR_Y - 0.3, HALL_WEST_Z - 6), new Vector3(HALL_X + 3, 27, 4));
const FLOOR = new Box3(new Vector3(-HALL_X, MAIN_FLOOR_Y - 0.01, HALL_WEST_Z), new Vector3(HALL_X, MAIN_FLOOR_Y + 0.01, SCREEN_Z));
/** Where the eye sees the floor well enough for its polish to count, balcony included; it fades out over the next metres. */
const NEAR = new Box3(new Vector3(-HALL_X - 1, MAIN_FLOOR_Y, HALL_WEST_Z - 2), new Vector3(HALL_X + 1, MAIN_FLOOR_Y + 11, 1));
const FADES = 7;
/** The floor's own strips and thresholds stand lower than this and are not things it mirrors. */
const CLEAR = 0.012;
/** The picture reaches this much farther out than the eye's, for what the stone turns in from beside it. */
const WIDER = 1.12;
const WIDTH = 640;
const HEIGHT = 360;

/** The rooms the hall opens into, as screens across them. */
function beyond(light: FieldReader): Group {
  const group = new Group();
  const { min, max } = SEEN;
  const tall = 12;
  const y = MAIN_FLOOR_Y + tall / 2;
  const screens = [
    { x: 0, z: min.z, width: max.x - min.x, turn: 0, outX: 0, outZ: -1 },
    { x: min.x, z: (min.z - 3) / 2, width: -3 - min.z, turn: Math.PI / 2, outX: -1, outZ: 0 },
    { x: max.x, z: (min.z - 3) / 2, width: -3 - min.z, turn: Math.PI / 2, outX: 1, outZ: 0 },
  ];
  for (const { x, z, width, turn, outX, outZ } of screens) {
    // The mean light a little way into the room, sent on by walls that keep half of it.
    const l = light.read(x + 3 * outX, MAIN_FLOOR_Y + 2, z + 3 * outZ, 0, 0, 0);
    const wall = new Mesh(new PlaneGeometry(width, tall), new MeshBasicMaterial({ color: new Color((l[0] ?? 0) / 2, (l[4] ?? 0) / 2, (l[8] ?? 0) / 2), side: DoubleSide, fog: false }));
    wall.position.set(x, y, z);
    wall.rotation.y = turn;
    group.add(wall);
  }
  return group;
}

export class HallMirror {
  private readonly camera = new PerspectiveCamera();
  private readonly wide = new PerspectiveCamera();
  private readonly frustum = new Frustum();
  private readonly projection = new Matrix4();
  private made: { readonly target: WebGLRenderTarget; readonly lobe: StoneLobe; readonly room: CourtReflection; readonly beyond: Group } | null = null;

  constructor(private readonly scene: Scene, private readonly light: FieldReader) {}

  /** How strongly the floor mirrors for an eye at `eye`. */
  static strength(eye: Vector3): number {
    return eye.y <= MAIN_FLOOR_Y ? 0 : MathUtils.smoothstep(eye.y - MAIN_FLOOR_Y, 0.02, 0.3) * (1 - MathUtils.smoothstep(NEAR.distanceToPoint(eye), 0, FADES));
  }

  /** Lets go of the picture; call before any mirror is drawn, since the floor shows in the others' pictures. */
  clear(): void {
    hallMirror.strength.value = 0;
    hallMirror.fine.value = null;
    hallMirror.coarse.value = null;
  }

  reflect(renderer: WebGLRenderer, eye: PerspectiveCamera): void {
    const strength = HallMirror.strength(eye.position);
    if (strength === 0) return;
    eye.updateMatrixWorld();
    this.projection.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
    if (!this.frustum.setFromProjectionMatrix(this.projection).intersectsBox(FLOOR)) return;
    const wide = this.wide.copy(eye, false);
    const { elements } = wide.projectionMatrix;
    elements[0] /= WIDER;
    elements[5] /= WIDER;
    wide.projectionMatrixInverse.copy(wide.projectionMatrix).invert();
    if (!reflectedView(wide, this.camera, MAIN_FLOOR_Y, CLEAR)) return;
    const { scene } = this;
    const { target, lobe, room, beyond: screens } = this.made ??= { target: this.picture(), lobe: new StoneLobe(WIDTH, HEIGHT), room: new CourtReflection(scene, SEEN), beyond: beyond(this.light) };
    const before = renderer.getRenderTarget();
    const { fog } = scene;
    scene.fog = null;
    try {
      const list = room.drawList();
      list.children.push(screens);
      renderer.setRenderTarget(target);
      renderer.render(list, this.camera);
      hallMirror.clip.value.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
      lobe.filter(renderer, target, this.camera, MAIN_FLOOR_Y);
    } finally {
      scene.fog = fog;
      renderer.setRenderTarget(before);
    }
    hallMirror.fine.value = lobe.fine;
    hallMirror.coarse.value = lobe.coarse;
    hallMirror.strength.value = strength;
  }

  private picture(): WebGLRenderTarget {
    const target = new WebGLRenderTarget(WIDTH, HEIGHT, {
      type: HalfFloatType, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, samples: 4, depthTexture: new DepthTexture(WIDTH, HEIGHT),
    });
    target.texture.name = 'hall-mirror';
    if (target.depthTexture) target.depthTexture.minFilter = target.depthTexture.magFilter = NearestFilter;
    return target;
  }
}
