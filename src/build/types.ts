/**
 * The build-step contract (docs/design/spec.md, Build-step API). Area modules export `StepDef`s; the engine builds them into the timeline.
 * World frame: 1 unit = 1 metre, +Y up, +X Manhattan north, +Z Manhattan east (docs/design/spec.md, World frame).
 * It names three.js types alone, so a worker that imports a type from it loads nothing.
 */
import type { BufferGeometry, Material, Matrix4, PointLight, SpotLight } from 'three';

import type { ChapterId } from './chapters.js';

/** A world-space vector or offset in metres. */
export type Vec3 = readonly [number, number, number];

/**
 * A piece's own colour, linear RGB from 0 to 1 (docs/design/spec.md, Build-step API: Instance colours): its instanced mesh holds it per instance
 * (`InstancedMesh.instanceColor`), and a material that reads instance colours (three.js multiplies its colour by it) draws each piece in its own. Within
 * one mesh every piece has a colour or none does.
 */
export type InstanceColour = readonly [number, number, number];

/**
 * What a tagged piece is part of, for the page to find it by (docs/design/spec.md, Build-step API: Piece tags): a door or an artwork, and its id,
 * stable and unique within its kind (a door's own id; an artwork's Met object ID).
 */
export interface PieceTag {
  readonly kind: 'door' | 'artwork';
  readonly id: string;
}

/** A value a detailed form's record holds: JSON's own, its numbers finite (docs/design/spec.md, Build-step API: Detailed forms). */
export type FormValue = string | number | boolean | null | readonly FormValue[] | { readonly [key: string]: FormValue };

/**
 * What a detailed form is built from (./forms.ts): the name of its builder in the registry (./form-kinds.ts) and the parameters that builder takes. A
 * worker receives it as it is, and two equal records build the same bytes.
 */
export interface FormRecord {
  readonly kind: string;
  readonly [parameter: string]: FormValue;
}

/** One form of an object's the detail layer draws (`DetailForm`): what builds it, the most triangles it has, and how near the eye it is drawn. */
export interface DetailTier {
  /** What the form is built from. */
  readonly record: FormRecord;
  /** The most triangles the form has: the layer counts them against its budget before the form is built. */
  readonly triangles: number;
  /** Metres from the eye to the piece's world box within which the page draws the form. */
  readonly reach: number;
}

/**
 * An object's detailed form, declared on the piece that is its cheap form (`Kit.addDetailed`; docs/design/spec.md, Page: Detail layer). Near the eye
 * the page draws the form the record builds in the piece's place; everywhere else, and for everything that reads the timeline, the piece stands.
 * It may have a mid form, `mid`: a coarser form of fewer triangles that the page draws past the detailed form's reach and within its own, longer one.
 */
export interface DetailForm extends DetailTier {
  readonly mid?: DetailTier;
}

/**
 * What a step's `build` receives.
 * Materials: a material whose `userData.castShadow === false`, or any `transparent` material, never casts shadows.
 * The engine adds the section-cut clipping plane to every material it receives, so builders never set `clippingPlanes` themselves.
 * A material with a sight distance (`userData.sight`, a finite number of metres above zero; ./sight.ts `seenWithin`) has its meshes drawn in walk
 * mode only while the eye is within that distance of them; it is walked through and casts no shadow, and is no landscape's and no door leaf's.
 */
export interface Kit {
  /** One piece: a shared geometry, a shared material and its final world matrix. */
  add(geometry: BufferGeometry, material: Material, matrix: Matrix4, colour?: InstanceColour): void;
  /**
   * One piece of a door or an artwork, as `add` but tagged: the timeline keeps the tag with the piece's instance (`Timeline.tagOf`), and the look
   * target and the hit query report it. A door's pieces get meshes of their own, one door per mesh; an artwork's batch as untagged pieces do.
   */
  addTagged(geometry: BufferGeometry, material: Material, matrix: Matrix4, tag: PieceTag, colour?: InstanceColour): void;
  /**
   * One piece that is an object's cheap form, tagged with `tag` as `addTagged` tags or untagged with null, and the object's detailed form, which the
   * page draws in its place near the eye (docs/design/spec.md, Build-step API: Detailed forms). The form stands in the piece's own frame without its
   * scale: by its matrix's turn and move. The piece batches as `addTagged` or `add` would batch it. A door's piece and landscape have no detailed form.
   */
  addDetailed(geometry: BufferGeometry, material: Material, matrix: Matrix4, tag: PieceTag | null, detail: DetailForm, colour?: InstanceColour): void;
  /** A light the step adds, shining at its own intensity; at most 8 in the whole sequence, never shadow-casting. */
  light(light: PointLight | SpotLight): void;
}

export interface StepDef {
  /** Unique, stable, kebab-case: tests and `window.__met` name it. */
  readonly id: string;
  /** From `src/build/chapters.ts`. */
  readonly chapter: ChapterId;
  /** What the step builds, at most 48 characters. */
  readonly title: string;
  /** More on what it builds, at most 200 characters. */
  readonly detail?: string;
  /** When it was built, inside its chapter's years, e.g. '1975'. */
  readonly year?: string;
  /** Omit a step that depends on the whole building when viewing one chapter in isolation. */
  readonly requiresCompleteBuilding?: boolean;
  /** Adds this step's pieces. Called once, when the timeline is built. */
  build(kit: Kit): void;
}

/** One historical era of the building, in `src/build/chapters.ts`. */
export interface Chapter {
  /** Unique, stable, kebab-case. */
  readonly id: string;
  /** The era's name. */
  readonly title: string;
  /** The years it spans, e.g. '1874–1880'; a step's `year` lies inside them. */
  readonly years: string;
  /** One sentence on what the chapter builds. */
  readonly summary: string;
}
