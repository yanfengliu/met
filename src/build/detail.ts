/**
 * Detailed forms in the timeline (docs/design/spec.md, Build-step API: Detailed forms; Page: Detail layer). A piece `kit.addDetailed` declared is an
 * object's cheap form, and its declaration names the object's detailed form. The timeline builds it as any piece and keeps the object here:
 * - Its index: the sequence's objects in the order the steps declared them, from 0.
 * - Its slot: every mesh whose material a detailed piece uses draws a geometry of its own, a stand-in for its source that shares the source's buffers
 *   and adds one value an instance, `detailSlot`: the object's index plus 1 where the instance is an object's cheap form, 0 everywhere else. Every such
 *   mesh has it, so the fold's program never reads an attribute its geometry lacks, whose value WebGL would take from whatever was set last.
 * - The fold, part of each such material from the build: its vertex shader reads one byte an object from the state texture the page's detail layer
 *   writes (`foldState`, STATE_WIDTH bytes a row, the object at its index) and moves an instance whose byte is set past the far plane, so the
 *   detailed form the layer draws in its place stands alone. The shadow pass draws with three.js's own depth materials, which the fold does not reach,
 *   so the cheap forms keep casting the sun's shadow and the shadow map is never drawn again for the layer.
 * Nothing here changes a piece's matrix, colour or tag: the picker, the look target and the card answer from the cheap forms, which stay where the
 * build put them. The stand-in keeps its source's name, uuid, user data, groups and bounds, and `sourceOf` gives back the source, so what knows a piece
 * by its geometry knows it the same.
 */
import { BufferGeometry, InstancedBufferAttribute, Matrix4, Vector3 } from 'three';
import type { Box3, InstancedMesh, Material, Texture, WebGLProgramParametersWithUniforms, WebGLRenderer } from 'three';

import { recordProblem } from './forms.js';
import { materialName, sightOf } from './sight.js';
import type { DetailForm, DetailTier, PieceTag } from './types.js';

/** The per-instance attribute of the fold. */
export const DETAIL_SLOT = 'detailSlot';
/** Bytes a row of the state texture. */
export const STATE_WIDTH = 1024;
/** What a program-cache key gains when its material folds. */
export const FOLD_KEY = 'detail-fold';

/**
 * The state texture's uniform, one for the page: the detail layer sets its texture, and every folding material's program reads it. While it holds
 * none, three.js binds an empty texture, which reads 0, so nothing folds.
 */
export const foldState: { value: Texture | null } = { value: null };

/** One object with a detailed form, where the timeline built it (`Timeline.details`). */
export interface DetailObject {
  /** Its index (see the header); its slot is this plus 1. */
  readonly index: number;
  /** The index of the step that declared it. */
  readonly step: number;
  /** The mesh that holds its cheap form, and the instance there. */
  readonly mesh: InstancedMesh;
  readonly instance: number;
  /** The cheap piece's tag, or null. */
  readonly tag: PieceTag | null;
  readonly detail: DetailForm;
  /** Where its form stands: the cheap piece's matrix without its scale (`placeOf`). */
  readonly place: Matrix4;
  /** The cheap piece's world box at its matrix. */
  readonly box: Box3;
}

/** How far a matrix's axes may be from square to one another, as a cosine. */
const SQUARE = 1e-6;

/** The turn and move of `matrix`, its scale along its own axes dropped; null when its axes are not square to one another, are mirrored or are lost. */
export function placeOf(matrix: Matrix4): Matrix4 | null {
  // Read column by column: three.js's extractBasis gives a singular matrix the identity's axes.
  const axes = [new Vector3().setFromMatrixColumn(matrix, 0), new Vector3().setFromMatrixColumn(matrix, 1), new Vector3().setFromMatrixColumn(matrix, 2)] as const;
  if (axes.some((axis) => !(axis.length() > 1e-9))) return null;
  for (const axis of axes) axis.normalize();
  if (Math.abs(axes[0].dot(axes[1])) > SQUARE || Math.abs(axes[1].dot(axes[2])) > SQUARE || Math.abs(axes[0].dot(axes[2])) > SQUARE) return null;
  if (axes[0].clone().cross(axes[1]).dot(axes[2]) <= 0) return null;
  const place = new Matrix4().makeBasis(axes[0], axes[1], axes[2]);
  place.setPosition(new Vector3().setFromMatrixPosition(matrix));
  return place;
}

/** What keeps `detail` from being the detailed form of a piece of `material` at `matrix`, worded to follow "piece n", or null when nothing does. */
export function detailProblem(detail: unknown, material: Material, matrix: Matrix4): string | null {
  if (typeof detail !== 'object' || detail === null) return 'has no detailed form; kit.addDetailed takes { record, triangles, reach }, and a mid form, { record, triangles, reach }, as `mid`.';
  const { record, triangles, reach, mid } = detail as { record?: unknown; triangles?: unknown; reach?: unknown; mid?: unknown };
  const problem = recordProblem(record);
  if (problem !== null) return `${problem}.`;
  if (typeof triangles !== 'number' || !Number.isInteger(triangles) || triangles <= 0) {
    return `declares ${String(triangles)} triangles for its detailed form; give the most triangles the form has, a whole number above 0.`;
  }
  if (typeof reach !== 'number' || !Number.isFinite(reach) || reach <= 0) return `has a detailed form whose reach is ${String(reach)}; give the metres within which the page draws it, above 0.`;
  let outer = reach;
  if (mid !== undefined) {
    if (typeof mid !== 'object' || mid === null) return `has a mid form that is ${mid === null ? 'null' : `a ${typeof mid}`}; give it as { record, triangles, reach }, or give none.`;
    const m = mid as { record?: unknown; triangles?: unknown; reach?: unknown };
    const midProblem = recordProblem(m.record);
    if (midProblem !== null) return `has a mid form, which ${midProblem}.`;
    if (typeof m.triangles !== 'number' || !Number.isInteger(m.triangles) || m.triangles <= 0 || m.triangles >= triangles) {
      return `declares ${String(m.triangles)} triangles for its mid form; give the most triangles it has, a whole number above 0 and below the detailed form's ${String(triangles)}.`;
    }
    if (typeof m.reach !== 'number' || !Number.isFinite(m.reach) || m.reach <= reach) {
      return `has a mid form whose reach is ${String(m.reach)}; give the metres within which the page draws it, past the detailed form's reach of ${String(reach)} m.`;
    }
    outer = m.reach;
  }
  if (material.userData['sectionCut'] === false) {
    return `is landscape (its material ${materialName(material)} is not cut by the section, src/viewer/section-cut.ts) and has a detailed form; landscape has none, so the floor view hides it whole.`;
  }
  const sight = sightOf(material);
  if (sight !== null && outer > sight) {
    return `has a ${mid === undefined ? 'detailed' : 'mid'} form reaching ${String(outer)} m, past its material ${materialName(material)}'s sight distance of ${String(sight)} m; the form would stand where walk mode hides its piece.`;
  }
  if (placeOf(matrix) === null) {
    return "has a detailed form and a matrix that shears or mirrors; the form stands by the piece's turn and move alone, so give the piece a turn, a move and a scale along its own axes.";
  }
  return null;
}

/** A frozen copy of `detail`, the record copied all the way down, so later changes by the builder do not reach it. */
export function frozenDetail(detail: DetailForm): DetailForm {
  const freeze = <T>(value: T): T => {
    if (typeof value === 'object' && value !== null) {
      for (const inner of Object.values(value)) freeze(inner);
      Object.freeze(value);
    }
    return value;
  };
  const tier = (t: DetailTier): DetailTier => ({ record: structuredClone(t.record), triangles: t.triangles, reach: t.reach });
  return freeze({ ...tier(detail), ...(detail.mid === undefined ? {} : { mid: tier(detail.mid) }) });
}

const folded = new WeakSet<Material>();
const sources = new WeakMap<BufferGeometry, BufferGeometry>();

/** The geometry `geometry` stands in for, or itself when it stands in for none. */
export function sourceOf(geometry: BufferGeometry): BufferGeometry {
  return sources.get(geometry) ?? geometry;
}

/** Whether `material` folds (`foldMaterial`). */
export const folds = (material: Material): boolean => folded.has(material);

const HEAD = /* glsl */ `
#ifdef USE_INSTANCING
attribute float ${DETAIL_SLOT};
uniform sampler2D detailState;
#endif`;

const BODY = /* glsl */ `
#ifdef USE_INSTANCING
if (${DETAIL_SLOT} > 0.5) {
  int detailObject = int(${DETAIL_SLOT} + 0.5) - 1;
  if (texelFetch(detailState, ivec2(detailObject % ${String(STATE_WIDTH)}, detailObject / ${String(STATE_WIDTH)}), 0).r > 0.5) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
}
#endif`;

/** `shader`'s vertex shader with the fold, after `material`'s own changes; a shader those changes left without the fold's two places throws, naming it. */
export function withFold(vertexShader: string, material: Material): string {
  for (const place of ['#include <common>', '#include <project_vertex>']) {
    if (!vertexShader.includes(place)) {
      throw new Error(`Material ${materialName(material)}: its vertex shader has no "${place}" once its own onBeforeCompile has run, so the detail layer's fold has nowhere to go (src/build/detail.ts).`);
    }
  }
  return vertexShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <project_vertex>', `#include <project_vertex>\n${BODY}`);
}

/**
 * Makes `material` fold (see the header), once however often it is called: its own `onBeforeCompile` runs first, then the fold goes in, and its
 * program-cache key gains FOLD_KEY, so it never shares a program with a material that does not fold.
 */
export function foldMaterial(material: Material): void {
  if (folded.has(material)) return;
  folded.add(material);
  const own = material.onBeforeCompile.bind(material);
  const ownKey = Object.hasOwn(material, 'customProgramCacheKey') ? material.customProgramCacheKey.bind(material) : (() => {
    // three.js's own key is the source of `onBeforeCompile`, which is about to change: keep the one it had.
    const source = material.onBeforeCompile.toString();
    return () => source;
  })();
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms, renderer: WebGLRenderer): void => {
    own(shader, renderer);
    shader.uniforms['detailState'] = foldState;
    shader.vertexShader = withFold(shader.vertexShader, material);
  };
  material.customProgramCacheKey = () => `${ownKey()}|${FOLD_KEY}`;
}

/** A geometry of its own for `mesh`, standing in for its geometry, with the fold's slot for each instance: 0, which `slots` the timeline then fills. */
export function slotGeometry(mesh: InstancedMesh): Float32Array {
  const source = sourceOf(mesh.geometry);
  if (source.boundingBox === null) source.computeBoundingBox();
  if (source.boundingSphere === null) source.computeBoundingSphere();
  const own = new BufferGeometry();
  own.name = source.name;
  own.uuid = source.uuid;
  own.userData = { ...source.userData };
  for (const [name, attribute] of Object.entries(source.attributes)) own.setAttribute(name, attribute);
  own.morphAttributes = { ...source.morphAttributes };
  own.morphTargetsRelative = source.morphTargetsRelative;
  own.setIndex(source.index);
  for (const group of source.groups) own.addGroup(group.start, group.count, group.materialIndex);
  own.setDrawRange(source.drawRange.start, source.drawRange.count);
  own.boundingBox = source.boundingBox?.clone() ?? null;
  own.boundingSphere = source.boundingSphere?.clone() ?? null;
  const slots = new Float32Array(mesh.instanceMatrix.count);
  own.setAttribute(DETAIL_SLOT, new InstancedBufferAttribute(slots, 1));
  sources.set(own, source);
  mesh.geometry = own;
  return slots;
}
