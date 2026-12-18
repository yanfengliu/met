/**
 * The detail layer (docs/design/spec.md, Page: Detail layer): near the eye, an object with a detailed form (src/build/detail.ts) is drawn in that form
 * instead of its cheap one. It stands outside the timeline, as the door layer does: its own meshes under `root`, its own material and the fold's
 * state texture, and it writes nothing the timeline built.
 * - Each frame, `frame` takes the near set (./detail-near.ts) for the eye the frame is drawn from, asks the form pool (./detail-builds.ts) for the forms
 *   wanted, then those ahead, and draws the wanted objects whose forms are here: each a mesh of its form placed by its piece's turn and move, while its
 *   byte in the state texture folds its cheap form out of the frame. ENTERS a frame enter, so a form's upload is spread over frames; a still page
 *   (`shot=1`) takes every one at once. An object no longer wanted leaves at once, its cheap form back in the same frame.
 * - Forms are kept by their record's key, one geometry for equal records, while drawn and after that while the cache has room (CACHE_BYTES): the
 *   least recently wanted goes first.
 * - `settled`: every wanted object is drawn in detail or its form failed, which the page's first ready frame waits for (Query contract).
 * - A form whose build fails, or that has more triangles than an object of it declares, is warned of once; its objects keep their cheap forms.
 * Its meshes cast no shadow and the layer never asks for the shadows to be drawn again: the cheap forms stay the casters (./detail-material.ts).
 * - Programs: given `compile`, as the page gives the viewer's (./viewer.ts `compile`), the layer has three.js link the program of each of its
 *   materials for every way a frame draws the scene, on stand-ins made as its forms' meshes are, when its first form arrives. Until they are linked
 *   no form enters, its objects keeping their cheap forms, and the page is not ready while one is wanted (`settled`), so no frame of a walk links a
 *   program to draw a form (work unit 35: one took 167 to 183 ms). Linked as the layer was made instead, before any form was asked for, they cost
 *   the ready time of a walking start in the Arms and Armor Court about 200 ms.
 */
import { Box3, BufferAttribute, BufferGeometry, DataTexture, Group, Mesh, NearestFilter, RedFormat, Sphere, UnsignedByteType, Vector3 } from 'three';
import type { MeshStandardMaterial, Object3D } from 'three';

import { foldState, STATE_WIDTH } from '../build/detail.js';
import type { DetailObject } from '../build/detail.js';
import { FORMS } from '../build/form-kinds.js';
import { formBytes, formKey } from '../build/forms.js';
import type { FormData, FormRegistry } from '../build/forms.js';
import type { FormAsk, FormBuilds } from './detail-builds.js';
import { FORM_COLOUR, FORM_FINISH, detailMaterial } from './detail-material.js';
import { FORM_PATTERN, patternTile } from './detail-pattern.js';
import { NEAR, nearSet } from './detail-near.js';
import type { NearObject, NearRule, NearSet } from './detail-near.js';

/** Forms that enter the frame in one frame, unless the page is still. */
export const ENTERS = 2;
/** Bytes of forms kept, beyond those drawn: the prototype's walks through the galleries held their forms in this. */
export const CACHE_BYTES = 48 * 1024 * 1024;

/** The layer for `window.__met.detail` (docs/design/spec.md, Query contract). */
export interface DetailFacts {
  /** Objects with a detailed form in the model. */
  readonly objects: number;
  /** Objects the near set wants drawn in detail, and those drawn. */
  readonly wanted: number;
  readonly drawn: number;
  /** Triangles and draw calls of the forms drawn. */
  readonly triangles: number;
  readonly calls: number;
  /** Forms being built, kept and failed, and the bytes kept. */
  readonly building: number;
  readonly kept: number;
  readonly failed: number;
  readonly bytes: number;
}

export interface DetailOptions {
  readonly registry?: FormRegistry;
  readonly rule?: NearRule;
  readonly cacheBytes?: number;
  readonly warn?: (message: string) => void;
  /**
   * Links the programs of the stand-ins `make` gives, one for each way the page draws (./viewer.ts `compile`); called once, when the first form
   * arrives, and until it resolves no form enters. Without it, as in a test with no renderer, the layer takes its programs as linked.
   */
  readonly compile?: (make: () => Object3D) => Promise<unknown>;
}

interface Kept {
  readonly form: FormData;
  readonly bytes: number;
  geometry: BufferGeometry | null;
  /** Objects drawn in it now. */
  users: number;
  /** The last frame it was wanted, ahead or drawn. */
  used: number;
}

const EMPTY: NearSet = { wanted: [], ahead: [], triangles: 0, calls: 0 };

/** A form of one triangle with a form's attributes, the pattern's too when `patterned`: a stand-in's, whose program is the one a form of it draws with. */
function standInForm(patterned: boolean): FormData {
  return {
    position: new Float32Array([0, 0, 0, 0.01, 0, 0, 0, 0.01, 0]),
    normal: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
    colour: new Uint8Array(9),
    finish: new Uint8Array(9),
    index: new Uint16Array([0, 1, 2]),
    ...(patterned ? { pattern: new Float32Array(12) } : {}),
    triangles: 1,
    min: [0, 0, 0],
    max: [0.01, 0.01, 0],
  };
}

function geometryOf(form: FormData): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(form.position, 3));
  geometry.setAttribute('normal', new BufferAttribute(form.normal, 3));
  geometry.setAttribute(FORM_COLOUR, new BufferAttribute(form.colour, 3, true));
  geometry.setAttribute(FORM_FINISH, new BufferAttribute(form.finish, 3, true));
  if (form.pattern !== undefined) geometry.setAttribute(FORM_PATTERN, new BufferAttribute(form.pattern, 4));
  geometry.setIndex(new BufferAttribute(form.index, 1));
  geometry.boundingBox = new Box3(new Vector3(...form.min), new Vector3(...form.max));
  geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(new Sphere());
  return geometry;
}

export class DetailLayer {
  readonly root = new Group();
  readonly material: MeshStandardMaterial = detailMaterial();
  /** The patterned forms' material and its tile, made with the layer when an object names a patterned kind (./detail-pattern.ts); null with none. */
  readonly patterned: MeshStandardMaterial | null;
  private readonly tile: DataTexture | null;
  /** The fold's state (src/build/detail.ts): a byte an object, 255 while it is drawn in detail; null with no object. */
  readonly state: DataTexture | null;
  private readonly bytesOfState: Uint8Array;
  private readonly keys: readonly string[];
  /** Per form key, the fewest triangles an object of it declares. */
  private readonly declared = new Map<string, number>();
  private readonly near: readonly NearObject[];
  private readonly rule: NearRule;
  private readonly cacheBytes: number;
  private readonly warn: (message: string) => void;
  private readonly drawn = new Set<number>();
  private readonly meshes = new Map<number, Mesh>();
  private readonly kept = new Map<string, Kept>();
  private readonly failed = new Map<string, string>();
  private chosen: NearSet = EMPTY;
  private readonly lastEye = new Vector3(Number.NaN, Number.NaN, Number.NaN);
  private lastCut: number | null = null;
  private stale = true;
  private frames = 0;
  private bytes = 0;
  /** What links its materials' programs, until the first form arrives and it is called; null after, or with none. */
  private compile: ((make: () => Object3D) => Promise<unknown>) | null;
  /** Whether its materials' programs are linked: no form enters before. */
  private linked: boolean;
  /** The stand-ins' materials, kept while the layer lives, since three.js releases a program with the last material that holds it. */
  private readonly twins: MeshStandardMaterial[] = [];

  constructor(
    readonly objects: readonly DetailObject[],
    private readonly builds: FormBuilds,
    options: DetailOptions = {},
  ) {
    const registry = options.registry ?? FORMS;
    this.rule = options.rule ?? NEAR;
    this.cacheBytes = options.cacheBytes ?? CACHE_BYTES;
    this.warn = options.warn ?? ((message) => { console.warn(message); });
    this.root.name = 'detail-layer';
    objects.forEach((o, i) => {
      const named = `Object ${String(i)} with a detailed form (step ${String(o.step)}, mesh ${o.mesh.name}, instance ${String(o.instance)})`;
      if (o.index !== i) throw new Error(`${named} has the index ${String(o.index)}; the timeline numbers its objects from 0 in order.`);
      if (!Object.hasOwn(registry, o.detail.record.kind)) throw new Error(`${named} names the kind "${o.detail.record.kind}", which src/build/form-kinds.ts does not register.`);
      if (o.detail.triangles > this.rule.triangles) {
        throw new Error(`${named} declares ${String(o.detail.triangles)} triangles, more than the ${String(this.rule.triangles)} the layer draws at once, so it would never be drawn.`);
      }
    });
    this.tile = objects.some((o) => registry[o.detail.record.kind]?.patterned === true) ? patternTile() : null;
    this.patterned = this.tile === null ? null : detailMaterial(this.tile);
    this.keys = objects.map((o) => formKey(o.detail.record));
    this.keys.forEach((key, i) => this.declared.set(key, Math.min(this.declared.get(key) ?? Infinity, objects[i]?.detail.triangles ?? 0)));
    this.near = objects.map((o) => ({ box: o.box, reach: o.detail.reach, triangles: o.detail.triangles }));
    this.bytesOfState = new Uint8Array(STATE_WIDTH * Math.ceil(objects.length / STATE_WIDTH));
    if (objects.length === 0) this.state = null;
    else {
      this.state = new DataTexture(this.bytesOfState, STATE_WIDTH, this.bytesOfState.length / STATE_WIDTH, RedFormat, UnsignedByteType);
      this.state.name = 'detail-fold-state';
      this.state.magFilter = NearestFilter;
      this.state.minFilter = NearestFilter;
      this.state.generateMipmaps = false;
      this.state.unpackAlignment = 1;
      this.state.needsUpdate = true;
      foldState.value = this.state;
    }
    this.compile = objects.length === 0 ? null : (options.compile ?? null);
    this.linked = this.compile === null;
  }

  /** Has its materials' programs linked, once: the first form is here. A compile that throws at once is a compile that failed, as one that rejects: warned of, and the forms let in, so nothing it throws leaves the frame. */
  private startLinking(): void {
    const compile = this.compile;
    if (compile === null) return;
    this.compile = null;
    const failed = (error: unknown): void => {
      this.warn(`Detail layer: its programs were not linked ahead (${String(error)}), so a form's first frame may link one.`);
      this.link();
    };
    try {
      void compile(() => this.standIn()).then(() => { this.link(); }, failed);
    } catch (error) {
      failed(error);
    }
  }

  private link(): void {
    this.linked = true;
    this.stale = true;
  }

  /**
   * A stand-in of each of its materials: a mesh of one triangle with a form's attributes and shadow flags, of a new material made as that one is,
   * so that three.js, which shares a program among materials by its key, waits on each way of drawing apart (it waits on a material's latest).
   */
  private standIn(): Group {
    const group = new Group();
    group.name = 'detail-stand-in';
    for (const material of this.materials) {
      const patterned = material === this.patterned;
      const twin = detailMaterial(patterned ? (this.tile ?? undefined) : undefined);
      this.twins.push(twin);
      const mesh = new Mesh(geometryOf(standInForm(patterned)), twin);
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }

  /**
   * Brings the layer up to date for a frame drawn from `eye`, with the section cut at `cut` (null when off); `still` lets every wanted form that is
   * here enter at once. Returns whether what the frame draws changed.
   */
  frame(eye: Vector3, cut: number | null, still: boolean): boolean {
    if (this.objects.length === 0) return false;
    this.frames += 1;
    for (const answer of this.builds.take()) {
      this.stale = true;
      const declared = this.declared.get(answer.key) ?? 0;
      const error =
        'error' in answer
          ? answer.error
          : answer.form.triangles > declared
            ? `it has ${String(answer.form.triangles)} triangles, more than the ${String(declared)} an object of it declares`
            : answer.form.pattern !== undefined && this.patterned === null
              ? 'it has a pattern, but no object the layer was made over names a patterned kind, so the layer has no patterned material'
              : null;
      if (error !== null) {
        if (!this.failed.has(answer.key)) this.warn(`Detail layer: the form ${answer.key} is not drawn: ${error}. Its objects keep their cheap forms.`);
        this.failed.set(answer.key, error);
      } else if (!('error' in answer) && !this.kept.has(answer.key)) {
        const bytes = formBytes(answer.form);
        this.kept.set(answer.key, { form: answer.form, bytes, geometry: null, users: 0, used: this.frames });
        this.bytes += bytes;
      }
    }
    if (this.kept.size > 0) this.startLinking();
    if (this.stale || cut !== this.lastCut || !(eye.distanceToSquared(this.lastEye) <= 1e-6)) {
      this.chosen = nearSet(this.near, eye, this.drawn, cut, this.rule);
      this.lastEye.copy(eye);
      this.lastCut = cut;
      this.stale = false;
      this.builds.ask(this.asks());
    }
    const changed = this.place(still);
    if (changed) {
      this.stale = true;
      if (this.state !== null) this.state.needsUpdate = true;
    }
    this.evict();
    return changed;
  }

  /** The materials it draws with, the patterned one too when it has one: what the section cut clips (src/main.ts). */
  get materials(): readonly MeshStandardMaterial[] {
    return this.patterned === null ? [this.material] : [this.material, this.patterned];
  }

  /** Whether every object the eye wants in detail is drawn so, or its form failed, with the near set up to date: what the first ready frame waits for. */
  get settled(): boolean {
    if (this.objects.length === 0) return true;
    return !this.stale && this.chosen.wanted.every((i) => this.drawn.has(i) || this.failed.has(this.keys[i] ?? ''));
  }

  get facts(): DetailFacts {
    let triangles = 0;
    for (const i of this.drawn) triangles += this.kept.get(this.keys[i] ?? '')?.form.triangles ?? 0;
    return {
      objects: this.objects.length,
      wanted: this.chosen.wanted.length,
      drawn: this.drawn.size,
      triangles,
      calls: this.drawn.size,
      building: this.builds.busy,
      kept: this.kept.size,
      failed: this.failed.size,
      bytes: this.bytes,
    };
  }

  /** The forms to build, most wanted first: the wanted, then those ahead, each once, none kept or failed. */
  private asks(): FormAsk[] {
    const asks: FormAsk[] = [];
    const asked = new Set<string>();
    for (const i of [...this.chosen.wanted, ...this.chosen.ahead]) {
      const key = this.keys[i];
      const record = this.objects[i]?.detail.record;
      if (key === undefined || record === undefined || asked.has(key) || this.kept.has(key) || this.failed.has(key)) continue;
      asked.add(key);
      asks.push({ key, record });
    }
    return asks;
  }

  /** Lets the wanted objects whose forms are here in, ENTERS a frame unless `still` and none before its programs are linked, and every other one out; returns whether any came or went. */
  private place(still: boolean): boolean {
    const wanted = new Set(this.chosen.wanted);
    let changed = false;
    for (const i of [...this.drawn]) {
      if (wanted.has(i)) continue;
      this.leave(i);
      changed = true;
    }
    let enters = !this.linked ? 0 : still ? Infinity : ENTERS;
    for (const i of [...this.chosen.wanted, ...this.chosen.ahead]) {
      const kept = this.kept.get(this.keys[i] ?? '');
      if (kept !== undefined) kept.used = this.frames;
    }
    for (const i of this.chosen.wanted) {
      if (this.drawn.has(i) || enters <= 0) continue;
      const kept = this.kept.get(this.keys[i] ?? '');
      if (kept === undefined) continue;
      this.enter(i, kept);
      enters -= 1;
      changed = true;
    }
    return changed;
  }

  private enter(i: number, kept: Kept): void {
    const object = this.objects[i];
    if (object === undefined) return;
    kept.geometry ??= geometryOf(kept.form);
    kept.users += 1;
    const mesh = new Mesh(kept.geometry, kept.form.pattern === undefined ? this.material : (this.patterned ?? this.material));
    mesh.name = `detail:${String(i)}`;
    mesh.matrixAutoUpdate = false;
    mesh.matrix.copy(object.place);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    this.root.add(mesh);
    // Its matrix is set once, by hand: three.js computes the world matrix of an object that does not update its own only when told to.
    mesh.matrixWorldNeedsUpdate = true;
    mesh.updateMatrixWorld();
    this.meshes.set(i, mesh);
    this.drawn.add(i);
    this.bytesOfState[i] = 255;
  }

  private leave(i: number): void {
    const mesh = this.meshes.get(i);
    if (mesh !== undefined) this.root.remove(mesh);
    this.meshes.delete(i);
    this.drawn.delete(i);
    const kept = this.kept.get(this.keys[i] ?? '');
    if (kept !== undefined) kept.users -= 1;
    this.bytesOfState[i] = 0;
  }

  /** Ends the layer: its workers, meshes, forms and state; the fold reads no state after it. */
  dispose(): void {
    this.builds.dispose();
    for (const i of [...this.drawn]) this.leave(i);
    for (const kept of this.kept.values()) kept.geometry?.dispose();
    this.kept.clear();
    this.bytes = 0;
    this.material.dispose();
    this.patterned?.dispose();
    for (const twin of this.twins) twin.dispose();
    this.tile?.dispose();
    this.state?.dispose();
    if (foldState.value === this.state) foldState.value = null;
  }

  /** Drops kept forms no object is drawn in, least recently wanted first, until the cache is within its bytes. */
  private evict(): void {
    if (this.bytes <= this.cacheBytes) return;
    const idle = [...this.kept].filter(([, kept]) => kept.users === 0).sort((a, b) => a[1].used - b[1].used);
    for (const [key, kept] of idle) {
      if (this.bytes <= this.cacheBytes) return;
      kept.geometry?.dispose();
      this.kept.delete(key);
      this.bytes -= kept.bytes;
    }
  }
}
