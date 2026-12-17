/**
 * Test helpers for the sight filter (imported only by `*.test.ts`; src/viewer/sight-view.ts): unit boxes of their own, a material as one with a sight
 * distance has to be, a step of placed pieces, and the fixture the filter's and the reading's tests share. No material of the model carries a sight
 * distance yet, so the fixture has them: a court and a gallery, two steps built by the real timeline, with five meshes of two materials that carry
 * one (20 m and 5 m) among plain ones, one of them a mesh of two pieces 50 m apart, and eyes whose answers are worked out by hand.
 */
import { BoxGeometry, Matrix4, MeshStandardMaterial, Vector3 } from 'three';
import type { BufferGeometry, InstancedMesh, Material } from 'three';

import { CHAPTERS } from '../build/chapters.js';
import { seenWithin } from '../build/sight.js';
import { Timeline } from '../build/timeline.js';
import type { Kit, PieceTag, StepDef } from '../build/types.js';
import { SightView } from './sight-view.js';

/**
 * A unit box of its own, so that its pieces of one material are a mesh of their own; named for the messages. Its 12 triangles are indexed; `fine` cuts
 * each face in four for 48, and `loose` gives the 12 without an index.
 */
export function box(name: string, how: 'plain' | 'fine' | 'loose' = 'plain'): BufferGeometry {
  const made = how === 'fine' ? new BoxGeometry(1, 1, 1, 2, 2, 2) : new BoxGeometry(1, 1, 1);
  const geometry = how === 'loose' ? made.toNonIndexed() : made;
  geometry.name = name;
  return geometry;
}

/** A material as one with a sight distance has to be: walked through and casting no shadow. */
export function detailed(name: string, metres: number): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name });
  material.userData['solid'] = false;
  material.userData['castShadow'] = false;
  return seenWithin(material, metres);
}

export interface Piece {
  readonly geometry: BufferGeometry;
  readonly material: Material;
  /** The middle of the unit box, metres. */
  readonly at: readonly [number, number, number];
  readonly tag?: PieceTag;
}

/** A step that adds `pieces` where they stand, tagged or not. */
export function step(id: string, pieces: readonly Piece[]): StepDef {
  return {
    id,
    chapter: CHAPTERS[0].id,
    title: id,
    build(kit: Kit) {
      for (const p of pieces) {
        const matrix = new Matrix4().makeTranslation(...p.at);
        if (p.tag === undefined) kit.add(p.geometry, p.material, matrix);
        else kit.addTagged(p.geometry, p.material, matrix, p.tag);
      }
    },
  };
}

export const STEEL_SIGHT = 20;
export const GILT_SIGHT = 5;

/**
 * The fixture: a court and a gallery. Of steel (sight 20 m): a rider, a stander of 48 triangles, a pair of two pieces 50 m apart in one mesh, and in
 * the second step a helm without an index; of gilt (sight 5 m) a cameo. Of plain stone: a plinth sharing the rider's geometry and place, a floor and
 * a wall.
 */
export function court(): { timeline: Timeline; pieces: readonly Piece[]; view: SightView } {
  const steel = detailed('steel', STEEL_SIGHT);
  const gilt = detailed('gilt', GILT_SIGHT);
  const stone = new MeshStandardMaterial({ name: 'stone' });
  const rider = box('rider');
  const pair = box('pair');
  const first: Piece[] = [
    { geometry: rider, material: steel, at: [0, 1, -30] },
    { geometry: rider, material: stone, at: [0, 1, -30] },
    { geometry: box('stander', 'fine'), material: steel, at: [40, 1, 0] },
    { geometry: pair, material: steel, at: [0, 1, 10] },
    { geometry: pair, material: steel, at: [0, 1, 60] },
    { geometry: box('cameo'), material: gilt, at: [0, 1, 3] },
    { geometry: box('floor'), material: stone, at: [0, -0.5, 0] },
  ];
  const second: Piece[] = [
    { geometry: box('helm', 'loose'), material: steel, at: [-50, 5, 0] },
    { geometry: box('wall'), material: stone, at: [-50, 1, 4] },
  ];
  const timeline = new Timeline([step('court', first), step('gallery', second)]);
  return { timeline, pieces: [...first, ...second], view: new SightView(timeline.steps) };
}

export const allMeshes = (timeline: Timeline): InstancedMesh[] => timeline.steps.flatMap((s) => s.meshes);
/** A mesh by its geometry's and its material's names, as `rider/steel`. */
export const label = (mesh: InstancedMesh): string => `${mesh.geometry.name}/${Array.isArray(mesh.material) ? '?' : mesh.material.name}`;
/** The meshes on no layer, by name, in the timeline's order. */
export const masked = (timeline: Timeline): string[] => allMeshes(timeline).filter((m) => m.layers.mask === 0).map(label);

/** Eyes with what the court hides from each, worked out by hand from the boxes (each piece's middle ± 0.5 m; the pair's from Z 9.5 to 60.5). */
export const EYES: readonly { readonly name: string; readonly eye: Vector3; readonly hidden: readonly string[] }[] = [
  // The rider's bounds 29.5 m off, the stander's 39.5 m, the pair's 9.5 m, the cameo's 2.5 m, the helm's 49.6 m.
  { name: 'in the middle of the court', eye: new Vector3(0, 1, 0), hidden: ['rider/steel', 'stander/steel', 'helm/steel'] },
  // The rider's near face exactly 20 m off: drawn. The cameo's 12 m off, over its 5 m.
  { name: 'at the rider’s sight distance exactly', eye: new Vector3(0, 1, -9.5), hidden: ['stander/steel', 'cameo/gilt', 'helm/steel'] },
  { name: '10 cm past the rider’s sight distance', eye: new Vector3(0, 1, -9.4), hidden: ['rider/steel', 'stander/steel', 'cameo/gilt', 'helm/steel'] },
  // 11.5 m across and 16 m along from the rider's box: 19.70 m. A step across, 12.5 m and 16 m: 20.30 m, though neither axis alone reaches 20 m.
  { name: 'oblique to the rider, 19.70 m from its box', eye: new Vector3(12, 1, -46.5), hidden: ['stander/steel', 'pair/steel', 'cameo/gilt', 'helm/steel'] },
  { name: 'oblique to the rider, 20.30 m from its box', eye: new Vector3(13, 1, -46.5), hidden: ['rider/steel', 'stander/steel', 'pair/steel', 'cameo/gilt', 'helm/steel'] },
  // Between the pair's two pieces, each 24.5 m off: inside their mesh's bounds, so it is drawn.
  { name: 'between the two pieces of one mesh', eye: new Vector3(0, 1, 35), hidden: ['rider/steel', 'stander/steel', 'cameo/gilt', 'helm/steel'] },
  { name: 'inside the stander’s bounds', eye: new Vector3(40, 1.2, 0.2), hidden: ['rider/steel', 'pair/steel', 'cameo/gilt', 'helm/steel'] },
  // 2.9 m under the helm's box and 14.5 m along from it: 14.79 m.
  { name: 'under the helm in the gallery', eye: new Vector3(-50, 1.6, 15), hidden: ['rider/steel', 'stander/steel', 'pair/steel', 'cameo/gilt'] },
];
