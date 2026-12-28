/**
 * The detail layer (docs/design/spec.md, Page: Detail layer): near the eye, an object with a detailed form (src/build/detail.ts) is drawn in that form
 * instead of its cheap one. It stands outside the timeline, as the door layer does: its own meshes under `root`, its own material and the fold's
 * state texture, and it writes nothing the timeline built.
 * - Each frame, `frame` takes the near set (./detail-near.ts) for the eye the frame is drawn from, asks the form pool (./detail-builds.ts) for the forms
 *   wanted, then those ahead, and draws the wanted objects whose forms are here, each in the form the near set gives it, its detailed form or its mid
 *   form: a mesh of the form placed by its piece's turn and move, while its byte in the state texture folds its cheap form out of the frame. ENTERS
 *   forms a frame enter, so a form's upload is spread over frames; a still page (`shot=1`) takes every one at once. An object no longer wanted
 *   leaves at once, its cheap form back in the same frame; one wanted in its mid form while drawn in its detailed form takes its mid form in the same
 *   frame, or leaves while that is not here, so the layer never draws more than the near set counted; one wanted in its detailed form while that is
 *   not here is drawn in its mid form meanwhile, when that is.
 * - Forms are kept by their record's key, one geometry for equal records, while drawn and after that while the cache has room (CACHE_BYTES): the
 *   least recently wanted goes first.
 * - `settled`: every wanted object is drawn in the form the near set gives it, or that form failed, which the page's first ready frame waits for.
 * - A form whose build fails, or that has more triangles than an object of it declares, is warned of once; an object wanted in it is drawn in its
 *   mid form where it is the object's detailed form and the mid form is built, as while a detailed form is built, and keeps its cheap form otherwise.
 * Its meshes cast no shadow and the layer never asks for the shadows to be drawn again: the cheap forms stay the casters (./detail-material.ts).
 * - The tile: made over an object of a patterned kind, the layer asks the pool for its patterned material's tile at once, as the page starts, and a
 *   worker draws it (./detail-builds.ts), never the page's thread. No form with a pattern enters before its bytes are here, so none samples a missing
 *   tile, and the page is not ready while one is wanted (`settled`). A tile that fails, or comes the wrong size, fails every patterned form, warned
 *   of once: an object of one keeps its cheap form, or its mid form where that has no pattern.
 * - Programs: given `compile`, as the page gives the viewer's (./viewer.ts `compile`), the layer has three.js link the program of each of its
 *   materials for every way a frame draws the scene, on stand-ins made as its forms' meshes are, when its first form arrives. Until they are linked
 *   no form enters, its objects keeping their cheap forms, and the page is not ready while one is wanted (`settled`), so no frame of a walk links a
 *   program to draw a form (work unit 35: one took 167 to 183 ms). Linked as the layer was made instead, before any form was asked for, they cost
 *   the ready time of a walking start in the Arms and Armor Court about 200 ms.
 */
import { DataTexture, Group, Mesh, NearestFilter, RedFormat, UnsignedByteType, Vector3 } from 'three';
import type { BufferGeometry, MeshStandardMaterial, Object3D } from 'three';

import { foldState, STATE_WIDTH } from '../build/detail.js';
import type { DetailObject } from '../build/detail.js';
import { FORMS } from '../build/form-kinds.js';
import { formBytes, formKey } from '../build/forms.js';
import type { FormData, FormRegistry } from '../build/forms.js';
import type { FormRecord } from '../build/types.js';
import { mountField } from '../model/collection/sculpture/slab-light.js';
import { blendsFor } from './detail-blend.js';
import type { DetailBlend } from './detail-blend.js';
import type { FormAsk, FormBuilds, TileAnswer } from './detail-builds.js';
import { geometryOf, standInForm } from './detail-geometry.js';
import { Dissolve, dissolves } from './detail-dissolve.js';
import { detailMaterial } from './detail-material.js';
import { featuredCounts, type DetailFacts } from './detail-featured.js';
import { fillTile, patternTile } from './detail-pattern.js';
import { NEAR, nearObject, nearSet } from './detail-near.js';
import type { NearObject, NearRule, NearSet, NearTier, Screened } from './detail-near.js';
import { opensUnderCut } from './section-cut.js';

/** What the near set reads of object `o` (./detail-near.ts): its cheap piece's box, its forms, and whether the cut leaves its cheap form open. */
export const nearObjectOf = (o: DetailObject): NearObject => nearObject(o.box, o.detail, opensUnderCut(o.mesh));

/** Forms that enter the frame in one frame, unless the page is still. */
export const ENTERS = 2;
/** Bytes of forms kept, beyond those drawn: the prototype's walks through the galleries held their forms in this. */
export const CACHE_BYTES = 48 * 1024 * 1024;

export type { DetailFacts };

export interface DetailOptions {
  readonly registry?: FormRegistry;
  readonly rule?: NearRule;
  readonly screened?: Screened;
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
  bytes: number;
  geometry: BufferGeometry | null;
  /** Objects drawn in it now. */
  users: number;
  /** The last frame it was wanted, ahead or drawn. */
  used: number;
}

const EMPTY: NearSet = { wanted: [], tiers: [], ahead: [], triangles: 0, calls: 0 };
// Allow for the distance the eye can move before the near set is computed again.
const EYE_TOLERANCE = .001;

export class DetailLayer {
  readonly root = new Group();
  readonly material: MeshStandardMaterial = detailMaterial();
  /** What passes the galleries' works from their cheap forms to their detailed ones. */
  private readonly dissolve: Dissolve;
  /** The patterned forms' material and its tile, made with the layer when an object names a patterned kind (./detail-pattern.ts); null with none. */
  readonly patterned: MeshStandardMaterial | null;
  private readonly tile: DataTexture | null;
  /** Whether the tile's bytes are here, so that a form with a pattern may enter; true with no tile to wait for. */
  private tileHere: boolean;
  /** The keys of the forms of a patterned kind, which a tile that fails fails. */
  private readonly patternedKeys: ReadonlySet<string>;
  /** The fold's state (src/build/detail.ts): a byte an object, 255 while it is drawn in detail; null with no object. */
  readonly state: DataTexture | null;
  private readonly bytesOfState: Uint8Array;
  /** Each object's forms' keys: its detailed form's, and its mid form's or null. */
  private readonly keys: readonly { readonly near: string; readonly mid: string | null }[];
  /** Per form key, the fewest triangles an object of it declares. */
  private readonly declared = new Map<string, number>();
  private readonly near: readonly NearObject[];
  private readonly featured: readonly number[];
  private readonly rule: NearRule;
  private readonly screened: Screened | undefined;
  private readonly cacheBytes: number;
  private readonly warn: (message: string) => void;
  /** The objects drawn now, and the form each is drawn in. */
  private readonly drawn = new Map<number, NearTier>();
  private readonly meshes = new Map<number, Mesh>();
  private readonly kept = new Map<string, Kept>();
  private readonly failed = new Map<string, string>();
  private chosen: NearSet = EMPTY;
  private readonly lastEye = new Vector3(Number.NaN, Number.NaN, Number.NaN);
  private readonly lastLook = new Vector3();
  private lastCut: number | null = null;
  private lastRadius = 0;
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
    this.screened = options.screened;
    this.cacheBytes = options.cacheBytes ?? CACHE_BYTES;
    this.warn = options.warn ?? ((message) => { console.warn(message); });
    this.root.name = 'detail-layer';
    objects.forEach((o, i) => {
      const named = `Object ${String(i)} with a detailed form (step ${String(o.step)}, mesh ${o.mesh.name}, instance ${String(o.instance)})`;
      if (o.index !== i) throw new Error(`${named} has the index ${String(o.index)}; the timeline numbers its objects from 0 in order.`);
      for (const record of [o.detail.record, ...(o.detail.mid === undefined ? [] : [o.detail.mid.record])]) {
        if (!Object.hasOwn(registry, record.kind)) throw new Error(`${named} names the kind "${record.kind}", which src/build/form-kinds.ts does not register.`);
      }
      if (o.detail.triangles > this.rule.triangles) {
        throw new Error(`${named} declares ${String(o.detail.triangles)} triangles, more than the ${String(this.rule.triangles)} the layer draws at once, so it would never be drawn.`);
      }
    });
    const records = objects.flatMap((o): FormRecord[] => [o.detail.record, ...(o.detail.mid === undefined ? [] : [o.detail.mid.record])]);
    this.patternedKeys = new Set(records.filter((record) => registry[record.kind]?.patterned === true).map(formKey));
    this.tile = this.patternedKeys.size > 0 ? patternTile() : null;
    this.patterned = this.tile === null ? null : detailMaterial(this.tile);
    this.tileHere = this.tile === null;
    // Asked now, as the page starts (src/main.ts makes the layer as it loads): a worker draws it long before a patterned form is near.
    if (this.tile !== null) builds.askTile();
    this.keys = objects.map((o) => ({ near: formKey(o.detail.record), mid: o.detail.mid === undefined ? null : formKey(o.detail.mid.record) }));
    const declare = (key: string, triangles: number): void => {
      this.declared.set(key, Math.min(this.declared.get(key) ?? Infinity, triangles));
    };
    objects.forEach((o, i) => {
      const keys = this.keys[i];
      if (keys === undefined) return;
      declare(keys.near, o.detail.triangles);
      if (keys.mid !== null && o.detail.mid !== undefined) declare(keys.mid, o.detail.mid.triangles);
    });
    this.dissolve = new Dissolve(this.material, objects.some(dissolves));
    this.near = objects.map(nearObjectOf);
    this.featured = objects.flatMap((o, i) => dissolves(o) ? [] : [i]);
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
    for (const material of this.programs) {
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
  frame(eye: Vector3, cut: number | null, still: boolean, forward?: Vector3, radius = 0): boolean {
    if (this.objects.length === 0) return false;
    this.frames += 1;
    const tile = this.builds.takeTile();
    if (tile !== null) this.tileCame(tile);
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
        if (!this.failed.has(answer.key)) this.warn(`Detail layer: the form ${answer.key} is not drawn: ${error}. Its objects are drawn in their mid forms where it is their detailed form and those are built, and keep their cheap forms otherwise.`);
        this.failed.set(answer.key, error);
      } else if (!('error' in answer) && !this.kept.has(answer.key) && !this.failed.has(answer.key)) {
        const bytes = formBytes(answer.form);
        this.kept.set(answer.key, { form: answer.form, bytes, geometry: null, users: 0, used: this.frames });
        this.bytes += bytes;
      }
    }
    if (this.kept.size > 0) this.startLinking();
    const turned = forward ? forward.distanceToSquared(this.lastLook) > 1e-6 : this.lastLook.lengthSq() > 0;
    if (this.stale || turned || cut !== this.lastCut || radius !== this.lastRadius || !(eye.distanceToSquared(this.lastEye) <= EYE_TOLERANCE * EYE_TOLERANCE)) {
      this.chosen = nearSet(this.near, eye, this.drawn, cut, this.rule, forward, this.screened, still ? undefined : this.lastEye, radius + EYE_TOLERANCE);
      if (forward) this.lastLook.copy(forward);
      else this.lastLook.set(0, 0, 0);
      this.lastEye.copy(eye);
      this.lastCut = cut;
      this.lastRadius = radius;
      this.stale = false;
      this.builds.ask(this.asks());
    }
    const changed = this.place(still), eased = this.dissolve.set(this.objects, this.meshes, this.chosen, this.rule.calls, this.bytesOfState, eye, still);
    if (changed) this.stale = true;
    if ((changed || eased) && this.state !== null) this.state.needsUpdate = true;
    this.evict();
    return changed || eased;
  }

  /**
   * The tile's answer: its bytes to the patterned material's texture, which lets forms with a pattern enter in the same frame that takes it; or, failed or
   * the wrong size, every form of a patterned kind failed, warned of once, its kept forms dropped (none drawn: none could enter).
   */
  private tileCame(answer: TileAnswer): void {
    this.stale = true;
    let error = 'error' in answer ? answer.error : 'the layer has no texture for it';
    if (!('error' in answer) && this.tile !== null) {
      try {
        fillTile(this.tile, answer.tile);
        this.tileHere = true;
        return;
      } catch (thrown) {
        error = thrown instanceof Error ? thrown.message : String(thrown);
      }
    }
    const why = `the pattern's tile was not drawn: ${error}`;
    this.warn(`Detail layer: ${why}. No form with a pattern is drawn: an object of one keeps its cheap form, or its mid form where that has no pattern.`);
    for (const key of this.patternedKeys) {
      this.failed.set(key, why);
      const kept = this.kept.get(key);
      if (kept === undefined) continue;
      this.kept.delete(key);
      this.bytes -= kept.bytes;
    }
  }

  /** The materials it draws with, the patterned one too when it has one: what the section cut clips (src/main.ts). */
  get materials(): readonly MeshStandardMaterial[] {
    return [...this.programs, ...this.dissolve.materials];
  }

  /** One material for each of its programs: the dissolve's share the plain one's. */
  private get programs(): readonly MeshStandardMaterial[] {
    return this.patterned === null ? [this.material] : [this.material, this.patterned];
  }

  /** The key of object `i`'s form `tier`, or '' when it has no such form. */
  private key(i: number, tier: NearTier): string {
    const keys = this.keys[i];
    return (tier === 'near' ? keys?.near : keys?.mid) ?? '';
  }

  /** Whether every object the eye wants is drawn in the form the near set gives it, or that form failed, with the near set up to date: what the first ready frame waits for. */
  get settled(): boolean {
    if (this.objects.length === 0) return true;
    return !this.stale && this.chosen.wanted.every((i, k) => {
      const tier = this.chosen.tiers[k] ?? 'near';
      return this.drawn.get(i) === tier || this.failed.has(this.key(i, tier));
    });
  }

  get blends(): readonly DetailBlend[] {
    return blendsFor(this.objects, this.lastEye, this.meshes, this.bytesOfState, this.state);
  }

  get featuredFacts(): DetailFacts {
    return featuredCounts(this.featured, this.keys, this.chosen, this.drawn, this.kept, this.failed, this.builds.active);
  }

  get facts(): DetailFacts {
    let triangles = 0;
    let mid = 0;
    for (const [i, tier] of this.drawn) {
      triangles += this.kept.get(this.key(i, tier))?.form.triangles ?? 0;
      if (tier === 'mid') mid += 1;
    }
    return {
      objects: this.objects.length,
      wanted: this.chosen.wanted.length,
      drawn: this.drawn.size,
      mid,
      triangles,
      calls: this.drawn.size,
      building: this.builds.busy,
      kept: this.kept.size,
      failed: this.failed.size,
      bytes: this.bytes,
    };
  }

  /** The wanted forms, then those ahead, in the near set's order: each object's and form's. */
  private steps(): { readonly index: number; readonly tier: NearTier }[] {
    return [...this.chosen.wanted.map((index, k) => ({ index, tier: this.chosen.tiers[k] ?? 'near' })), ...this.chosen.ahead];
  }

  /** Object `i`'s form `tier` when it is here and may be drawn: one with a pattern only once the tile is here. */
  private ready(i: number, tier: NearTier): Kept | undefined {
    const kept = this.kept.get(this.key(i, tier));
    return kept !== undefined && (kept.form.pattern === undefined || this.tileHere) ? kept : undefined;
  }

  /** The forms to build, most wanted first: the wanted, then those ahead, each once, none kept or failed. */
  private asks(): FormAsk[] {
    const asks: FormAsk[] = [];
    const asked = new Set<string>();
    for (const { index, tier } of this.steps()) {
      const key = this.key(index, tier);
      const detail = this.objects[index]?.detail;
      const record = tier === 'near' ? detail?.record : detail?.mid?.record;
      if (key === '' || record === undefined || asked.has(key) || this.kept.has(key) || this.failed.has(key)) continue;
      asked.add(key);
      asks.push({ key, record });
    }
    return asks;
  }

  /**
   * Lets the wanted objects whose forms are here in, ENTERS forms a frame unless `still` and none before its programs are linked, each in the form
   * the near set gives it or, while that is its detailed form and not here, its mid form; takes an object drawn finer than wanted down to its mid form
   * at once, or out while that is not here; and every other object out. Returns whether any form came or went.
   */
  private place(still: boolean): boolean {
    const wanted = new Map(this.chosen.wanted.map((index, k) => [index, this.chosen.tiers[k] ?? 'near']));
    let changed = false;
    for (const [i, tier] of [...this.drawn]) {
      const want = wanted.get(i);
      if (want === tier) continue;
      if (want === undefined) {
        this.leave(i);
        changed = true;
      } else if (tier === 'near') {
        // Wanted in its mid form: down to it now, its upload or not, or out, so the frame draws no more than the near set counted.
        const mid = this.ready(i, 'mid');
        this.leave(i);
        if (mid !== undefined && this.linked) this.enter(i, 'mid', mid);
        changed = true;
      }
    }
    let enters = !this.linked ? 0 : still ? Infinity : ENTERS;
    for (const { index, tier } of this.steps()) {
      const kept = this.kept.get(this.key(index, tier));
      if (kept !== undefined) kept.used = this.frames;
    }
    for (const [i, want] of wanted) {
      if (enters <= 0) break;
      const now = this.drawn.get(i);
      if (now === want) continue;
      // Its wanted form, or while that is its detailed form and not here, its mid form.
      const form = this.ready(i, want);
      const tier: NearTier | null = form !== undefined ? want : want === 'near' && now === undefined && this.ready(i, 'mid') !== undefined ? 'mid' : null;
      const kept = tier === null ? undefined : this.ready(i, tier);
      if (tier === null || kept === undefined || tier === now) continue;
      if (now !== undefined) this.leave(i);
      this.enter(i, tier, kept);
      enters -= 1;
      changed = true;
    }
    return changed;
  }

  private enter(i: number, tier: NearTier, kept: Kept): void {
    const object = this.objects[i];
    if (object === undefined) return;
    if (!kept.geometry) {
      kept.geometry = geometryOf(kept.form, object.detail.record);
      if (kept.form.relief) mountField(this.material, kept.geometry, kept.form.relief);
      const bytes = kept.geometry.hasAttribute('uv') ? kept.geometry.getAttribute('uv').array.byteLength : 0;
      this.bytes += bytes;
      kept.bytes += bytes;
    }
    kept.users += 1;
    const mesh = new Mesh(kept.geometry, kept.form.pattern === undefined ? this.material : (this.patterned ?? this.material));
    mesh.name = `detail:${String(i)}${tier === 'mid' ? ':mid' : ''}`;
    mesh.matrixAutoUpdate = false;
    mesh.matrix.copy(object.place);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    this.root.add(mesh);
    // Its matrix is set once, by hand: three.js computes the world matrix of an object that does not update its own only when told to.
    mesh.matrixWorldNeedsUpdate = true;
    mesh.updateMatrixWorld();
    this.meshes.set(i, mesh);
    this.drawn.set(i, tier);
    this.bytesOfState[i] = 255;
  }

  private leave(i: number): void {
    const tier = this.drawn.get(i);
    const mesh = this.meshes.get(i);
    if (mesh !== undefined) this.root.remove(mesh);
    this.meshes.delete(i);
    this.drawn.delete(i);
    const kept = tier === undefined ? undefined : this.kept.get(this.key(i, tier));
    if (kept !== undefined) kept.users -= 1;
    this.bytesOfState[i] = 0;
  }

  /** Ends the layer: its workers, meshes, forms and state; the fold reads no state after it. */
  dispose(): void {
    this.builds.dispose();
    for (const i of [...this.drawn.keys()]) this.leave(i);
    for (const kept of this.kept.values()) kept.geometry?.dispose();
    this.kept.clear();
    this.bytes = 0;
    this.material.dispose();
    this.dissolve.dispose();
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
