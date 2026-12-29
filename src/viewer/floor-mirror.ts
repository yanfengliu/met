/**
 * A room as its polished floor shows it (src/model/floor-gloss.ts). Each frame draws the room the visitor is in (src/model/polished-floors.ts), whoever is in it and
 * what it opens to outdoors, from under the floor and small; then filters that picture once the way ground stone does (./stone-lobe.ts), for a finer and a coarser
 * grind. Nothing is kept from the last frame, so a cut or a turn leaves no trail. The rooms next to it are not drawn: a plain screen stands in each one's place, as
 * light as the room (`screensOf`), and what lies past the walls' feet is covered (`feetOf`).
 */
import { AlwaysDepth, Box3, BufferGeometry, Color, DepthTexture, DoubleSide, Float32BufferAttribute, Frustum, Group, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, MathUtils, Matrix4, Mesh, MeshBasicMaterial, NearestFilter, PerspectiveCamera, PlaneGeometry, Vector3, WebGLRenderTarget } from 'three';
import type { Scene, WebGLRenderer } from 'three';

import { floorMirror } from '../model/floor-gloss.js';
import { POLISHED } from '../model/polished-floors.js';
import type { PolishedFloor } from '../model/polished-floors.js';
import { CourtReflection } from './court-reflection.js';
import type { FieldReader } from './light/field.js';
import { reflectedView } from './pool-light.js';
import { StoneLobe } from './stone-lobe.js';

/** Past where the eye sees a floor well enough for its polish to count, that fades out over these metres. */
const FADES = 7;
/** A floor's own strips and thresholds stand lower than this and are not things it mirrors. */
const CLEAR = 0.012;
/** The picture reaches this much farther out than the eye's, for what the stone turns in from beside it. */
const WIDER = 1.12;
const WIDTH = 640;
const HEIGHT = 360;

/** Between two polished rooms the mirror goes from one to the other over this much of the way past the door, metres. */
const CROSSES = 2;

const surfaceOf = ({ level, x, z }: PolishedFloor): Box3 => new Box3(new Vector3(x[0], level - 0.01, z[0]), new Vector3(x[1], level + 0.01, z[1]));

function strengthOn({ level, height, x, z }: PolishedFloor, eye: Vector3): number {
  if (eye.y <= level) return 0;
  const past = Math.hypot(Math.max(x[0] - 1 - eye.x, 0, eye.x - x[1] - 1), Math.max(0, eye.y - level - height), Math.max(z[0] - 2 - eye.z, 0, eye.z - z[1] - 2.2));
  return MathUtils.smoothstep(eye.y - level, 0.02, 0.3) * (1 - MathUtils.smoothstep(past, 0, FADES));
}

/** How far `eye` is past the edges of a floor in plan; less than nothing within them. */
function beside({ x, z }: PolishedFloor, eye: Vector3): number {
  const dx = Math.max(x[0] - eye.x, eye.x - x[1]), dz = Math.max(z[0] - eye.z, eye.z - z[1]);
  return dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz);
}

/** The floor that mirrors for an eye at `eye`, and how strongly. In a door between two of them neither does, so that no picture changes for another in view. */
export function mirrorFor(eye: Vector3, floors: readonly PolishedFloor[] = POLISHED): { readonly floor: PolishedFloor | null; readonly strength: number } {
  let floor: PolishedFloor | null = null, strength = 0, nearest = Infinity, next = Infinity;
  for (const one of floors) {
    const shines = strengthOn(one, eye);
    if (shines === 0) continue;
    const off = beside(one, eye);
    if (off < nearest) {
      [next, nearest] = [nearest, off];
      [floor, strength] = [one, shines];
    } else next = Math.min(next, off);
  }
  return { floor, strength: floor === null ? 0 : strength * MathUtils.smoothstep(next - nearest, 0, CROSSES) };
}

/** What a floor shows, made when a visitor first comes near. */
interface Shown {
  readonly surface: Box3;
  readonly list: CourtReflection;
  readonly screens: Group;
  readonly feet: Mesh;
}

/** How far down the walls go on under a floor, and how far apart the room's light is read along them, metres. */
const DEEP = 60;
const STRIDE = 3;

/**
 * Drawn from under the floor, the picture also shows what lies past the walls' feet and under the horizon: the street and the sky, ten and more times as bright as a
 * room. No ray off the floor goes there, yet stone reads the picture softened (./stone-lobe.ts) and would take some of it in. So the walls go on down there, in front
 * of everything, as light as the room before them.
 */
export function feetOf({ level, clear = CLEAR, x, z, walls }: PolishedFloor, light: Pick<FieldReader, 'irradiance'>): Mesh {
  const outline = walls ?? [[x[0], z[0]], [x[1], z[0]], [x[1], z[1]], [x[0], z[1]]];
  const places: number[] = [], lights: number[] = [], faces: number[] = [];
  const falls = new Float32Array(3);
  outline.forEach((from, i) => {
    const to = outline[(i + 1) % outline.length] ?? from;
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
    const long = Math.hypot(dx, dz), steps = Math.ceil(long / STRIDE);
    for (let k = 0; k <= steps; k++) {
      const [px, pz] = [from[0] + (dx * k) / steps, from[1] + (dz * k) / steps];
      const at = places.length / 3;
      places.push(px, level + clear, pz, px, level - DEEP, pz);
      // The wall sends half of the light on that falls on its foot.
      const [nx, nz] = [-dz / long, dx / long];
      light.irradiance(px + nx / 4, level + 0.5, pz + nz / 4, nx, 0, nz, falls);
      for (let end = 0; end < 2; end++) lights.push(...falls.map((part) => part / 2));
      if (k > 0) faces.push(at - 2, at - 1, at, at, at - 1, at + 1);
    }
  });
  const sheet = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(places, 3)).setAttribute('color', new Float32BufferAttribute(lights, 3)).setIndex(faces);
  // Seen from the room alone: from outside one looks past them at its floor. They lie under it, which is the picture's near plane, and go over all else.
  const material = new MeshBasicMaterial({ name: 'wall-feet', vertexColors: true, fog: false, depthFunc: AlwaysDepth });
  material.onBeforeCompile = (shader) => { shader.vertexShader = shader.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n  gl_Position.z = -.99999 * gl_Position.w;'); };
  material.customProgramCacheKey = () => 'met-wall-feet';
  const feet = new Mesh(sheet, material);
  feet.frustumCulled = false;
  feet.renderOrder = 1;
  return feet;
}

/** The rooms past what `floor` shows, as screens across them. */
function screensOf({ level, shows, beyond, tall }: PolishedFloor, light: FieldReader): Group {
  const group = new Group();
  for (const { side, along } of beyond) {
    const across = side === 'west' || side === 'east';
    const out = side === 'west' || side === 'south' ? -1 : 1;
    const at = (across ? shows.z : shows.x)[out < 0 ? 0 : 1];
    const middle = (along[0] + along[1]) / 2;
    const x = across ? middle : at, z = across ? at : middle;
    // The mean light a little way into the room, sent on by walls that keep half of it.
    const l = light.read(x + (across ? 0 : 3 * out), level + 2, z + (across ? 3 * out : 0), 0, 0, 0);
    const wall = new Mesh(new PlaneGeometry(along[1] - along[0], tall), new MeshBasicMaterial({ color: new Color((l[0] ?? 0) / 2, (l[4] ?? 0) / 2, (l[8] ?? 0) / 2), side: DoubleSide, fog: false }));
    wall.position.set(x, level + tall / 2, z);
    wall.rotation.y = across ? 0 : Math.PI / 2;
    group.add(wall);
  }
  return group;
}

export class FloorMirror {
  private readonly camera = new PerspectiveCamera();
  private readonly wide = new PerspectiveCamera();
  private readonly frustum = new Frustum();
  private readonly projection = new Matrix4();
  private readonly rooms = new Map<PolishedFloor, Shown>();
  private made: { readonly target: WebGLRenderTarget; readonly lobe: StoneLobe } | null = null;

  constructor(private readonly scene: Scene, private readonly light: FieldReader) {}

  /** Lets go of the picture; call before any mirror is drawn, since the floor shows in the others' pictures. */
  clear(): void {
    floorMirror.strength.value = 0;
    floorMirror.sharp.value = null;
    floorMirror.fine.value = null;
    floorMirror.coarse.value = null;
  }

  reflect(renderer: WebGLRenderer, eye: PerspectiveCamera, needsBuilding: boolean): void {
    const { floor, strength } = mirrorFor(eye.position);
    if (floor === null || strength === 0) return;
    const { surface, list, screens, feet } = this.shown(floor);
    eye.updateMatrixWorld();
    this.projection.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
    if (!this.frustum.setFromProjectionMatrix(this.projection).intersectsBox(surface)) return;
    const { level } = floor;
    const wide = this.wide.copy(eye, false);
    const { elements } = wide.projectionMatrix;
    elements[0] /= WIDER;
    elements[5] /= WIDER;
    wide.projectionMatrixInverse.copy(wide.projectionMatrix).invert();
    if (!reflectedView(wide, this.camera, level, floor.clear ?? CLEAR)) return;
    const { scene } = this;
    const { target, lobe } = this.made ??= { target: this.picture(), lobe: new StoneLobe(WIDTH, HEIGHT) };
    const before = renderer.getRenderTarget();
    const { fog } = scene;
    scene.fog = null;
    try {
      renderer.setRenderTarget(target);
      list.render(renderer, this.camera, needsBuilding, screens, feet);
      floorMirror.clip.value.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
      lobe.filter(renderer, target, this.camera, level);
    } finally {
      scene.fog = fog;
      renderer.setRenderTarget(before);
    }
    floorMirror.sharp.value = target.texture;
    floorMirror.fine.value = lobe.fine;
    floorMirror.coarse.value = lobe.coarse;
    floorMirror.edges.value.set(surface.min.x - 0.1, surface.max.x + 0.1, surface.min.z - 0.1, surface.max.z + 0.1);
    floorMirror.level.value = level;
    floorMirror.strength.value = strength;
  }

  private shown(floor: PolishedFloor): Shown {
    const found = this.rooms.get(floor);
    if (found) return found;
    const { x, y, z } = floor.shows;
    const shown = { surface: surfaceOf(floor), list: new CourtReflection(this.scene, new Box3(new Vector3(x[0], y[0], z[0]), new Vector3(x[1], y[1], z[1])), floor.indoors !== true, floor.name === 'great-hall'), screens: screensOf(floor, this.light), feet: feetOf(floor, this.light) };
    this.rooms.set(floor, shown);
    return shown;
  }

  private picture(): WebGLRenderTarget {
    const target = new WebGLRenderTarget(WIDTH, HEIGHT, {
      type: HalfFloatType, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, samples: 4, depthTexture: new DepthTexture(WIDTH, HEIGHT),
    });
    target.texture.name = 'floor-mirror';
    if (target.depthTexture) target.depthTexture.minFilter = target.depthTexture.magFilter = NearestFilter;
    return target;
  }
}
