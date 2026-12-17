/**
 * The kit a step's `build` receives: it records pieces and lights and rejects malformed input with a message naming the step, the piece and the fix.
 * Bound: it checks each piece's own inputs (geometry with positions, a single material, a finite affine matrix, a tag's kind and id, a detailed
 * form's declaration, ./detail.ts `detailProblem`) and each light's type and shadow flag; whole-sequence rules (the light cap, site bounds, budgets, a
 * door's material that a detailed piece uses) are checked by the timeline and the sequence tests.
 */
import { BufferGeometry, Material, Matrix4, PointLight, SpotLight } from 'three';

import { detailProblem, frozenDetail } from './detail.js';
import type { DetailForm, InstanceColour, Kit, PieceTag, StepDef } from './types.js';

export interface CollectedPiece {
  readonly geometry: BufferGeometry;
  readonly material: Material;
  /** A copy of the final world matrix, so later changes by the builder do not move the piece. */
  readonly matrix: Matrix4;
  /** A frozen copy of the tag `kit.addTagged` was given, or null for `kit.add`. */
  readonly tag: PieceTag | null;
  /** A frozen copy of the colour the piece was given, or null (types.ts `InstanceColour`). */
  readonly colour: InstanceColour | null;
  /** A frozen copy of the detailed form `kit.addDetailed` declared, or null for every other piece. */
  readonly detail: DetailForm | null;
}

export interface CollectedStep {
  readonly pieces: readonly CollectedPiece[];
  readonly lights: readonly (PointLight | SpotLight)[];
}

const AFFINE_ROW_TOLERANCE = 1e-9;
const TAG_KINDS: readonly PieceTag['kind'][] = ['door', 'artwork'];

function fail(step: StepDef, what: string): never {
  throw new Error(`Step "${step.id}": ${what}`);
}

function checkMatrix(step: StepDef, index: number, matrix: unknown): Matrix4 {
  if (!(matrix instanceof Matrix4)) fail(step, `piece ${String(index)} has no Matrix4 as its matrix; pass the piece's final world matrix as a THREE.Matrix4.`);
  const e = matrix.elements;
  const bad = e.findIndex((value) => !Number.isFinite(value));
  if (bad !== -1) {
    fail(step, `piece ${String(index)} has a non-finite matrix element (${String(e[bad])} at index ${String(bad)}); every element must be a finite number.`);
  }
  if (Math.abs(e[3]) > AFFINE_ROW_TOLERANCE || Math.abs(e[7]) > AFFINE_ROW_TOLERANCE || Math.abs(e[11]) > AFFINE_ROW_TOLERANCE || Math.abs(e[15] - 1) > AFFINE_ROW_TOLERANCE) {
    fail(step, `piece ${String(index)} has a projective matrix (bottom row ${[e[3], e[7], e[11], e[15]].map(String).join(', ')}); pass an affine matrix whose bottom row is 0, 0, 0, 1.`);
  }
  return matrix.clone();
}

/** A frozen copy of `tag`, or a failure naming what is wrong with it. */
function checkTag(step: StepDef, index: number, tag: unknown): PieceTag {
  if (typeof tag !== 'object' || tag === null) fail(step, `piece ${String(index)} has no tag; kit.addTagged takes { kind: 'door' | 'artwork', id }, and an untagged piece goes through kit.add.`);
  const { kind, id } = tag as { kind?: unknown; id?: unknown };
  if (!TAG_KINDS.includes(kind as PieceTag['kind'])) fail(step, `piece ${String(index)} has a tag of kind "${String(kind)}"; use 'door' or 'artwork'.`);
  if (typeof id !== 'string' || id.length === 0) fail(step, `piece ${String(index)} has a ${String(kind)} tag with no id; give each ${String(kind)} a stable, non-empty id.`);
  return Object.freeze({ kind: kind as PieceTag['kind'], id });
}

/** A frozen copy of `colour`, or a failure naming what is wrong with it. */
function checkColour(step: StepDef, index: number, colour: unknown): InstanceColour | null {
  if (colour === undefined) return null;
  if (!Array.isArray(colour) || colour.length !== 3 || ![colour[0], colour[1], colour[2]].every((c) => typeof c === 'number' && Number.isFinite(c) && c >= 0 && c <= 1)) {
    fail(step, `piece ${String(index)} has a colour that is not three linear RGB numbers from 0 to 1 (${JSON.stringify(colour)}).`);
  }
  return Object.freeze([colour[0], colour[1], colour[2]] as const);
}

/** Runs `step.build` against a recording kit and returns what it added. Throws if the step adds no piece. */
export function collectStep(step: StepDef): CollectedStep {
  const pieces: CollectedPiece[] = [];
  const lights: (PointLight | SpotLight)[] = [];
  const piece = (geometry: BufferGeometry, material: Material, matrix: Matrix4, tag: PieceTag | null, colour: unknown, detailed = false, detail?: unknown): void => {
    const index = pieces.length;
    if (!(geometry instanceof BufferGeometry) || !geometry.hasAttribute('position')) {
      fail(step, `piece ${String(index)} has no BufferGeometry with a position attribute; pass a geometry from src/model/lib/ or THREE.`);
    }
    if (!(material instanceof Material)) {
      fail(step, `piece ${String(index)} has no single THREE.Material; a piece of several materials is several add calls at the same matrix.`);
    }
    const checked = checkMatrix(step, index, matrix);
    let form: DetailForm | null = null;
    if (detailed) {
      if (tag?.kind === 'door') fail(step, `piece ${String(index)} is door "${tag.id}"'s and has a detailed form; a door's leaves swing, so its pieces have none.`);
      const problem = detailProblem(detail, material, checked);
      if (problem !== null) fail(step, `piece ${String(index)} ${problem}`);
      form = frozenDetail(detail as DetailForm);
    }
    pieces.push({ geometry, material, matrix: checked, tag, colour: checkColour(step, index, colour), detail: form });
  };
  const kit: Kit = {
    add(geometry: BufferGeometry, material: Material, matrix: Matrix4, colour?: InstanceColour): void {
      piece(geometry, material, matrix, null, colour);
    },
    addTagged(geometry: BufferGeometry, material: Material, matrix: Matrix4, tag: PieceTag, colour?: InstanceColour): void {
      piece(geometry, material, matrix, checkTag(step, pieces.length, tag), colour);
    },
    addDetailed(geometry: BufferGeometry, material: Material, matrix: Matrix4, tag: PieceTag | null, detail: DetailForm, colour?: InstanceColour): void {
      piece(geometry, material, matrix, tag === null ? null : checkTag(step, pieces.length, tag), colour, true, detail);
    },
    light(light: PointLight | SpotLight): void {
      if (!(light instanceof PointLight) && !(light instanceof SpotLight)) {
        fail(step, `light ${String(lights.length)} is neither a THREE.PointLight nor a THREE.SpotLight; only those two kinds are step lights.`);
      }
      if (light.castShadow) {
        fail(step, `light ${String(lights.length)} casts shadows; step lights never cast shadows (docs/design/spec.md, Kit), so set castShadow = false.`);
      }
      lights.push(light);
    },
  };
  try {
    step.build(kit);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith(`Step "${step.id}"`)) throw error;
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Step "${step.id}": build() threw: ${message}`, { cause: error });
  }
  if (pieces.length === 0) fail(step, 'build() added no piece; every step adds at least one piece through kit.add (docs/design/spec.md, Verification).');
  return { pieces, lights };
}
