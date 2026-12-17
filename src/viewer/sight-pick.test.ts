/**
 * What the sight filter hides, the camera does not meet (src/viewer/sight-view.ts; docs/design/spec.md, Page: Sight distance). The zoom's pick and the
 * hit query (./pick.ts), the walking eye's look target (src/walk/look.ts), the artwork's card (./art-label.ts) and the cut's cap pass (./cap-pass.ts)
 * read what the camera draws through its layers, and none of them was changed for the filter: this is the proof that they need not be. On a room
 * built by the real timeline, an artwork of a material seen within 4 m with a plain artwork 3 m behind it: hidden, the first is not the zoom's
 * surface, the click's answer or the look target, the ray going on to the one behind, its piece is not drawn for its card, which goes, and the face a
 * cut leaves on it is on no layer the camera draws; shown, it is each of them again.
 * Red proofs: docs/learning/gate-proofs.md, under this file's name.
 * Bound: the modules' reading of a mask the filter set. The page hides nothing in the orbit view, where a click's card lives, so the card is asked
 * here as the picker is, with the filter set for a walking eye.
 */
import { Layers, MeshBasicMaterial, MeshStandardMaterial, Ray, Vector3 } from 'three';
import type { InstancedMesh } from 'three';
import { describe, expect, it } from 'vitest';

import { Timeline } from '../build/timeline.js';
import type { PieceTag } from '../build/types.js';
import { GeometryBvhs } from '../walk/bvh-cache.js';
import { lookTarget } from '../walk/look.js';
import { ARTWORK_QUERY, ArtLabel, drawnPiece } from './art-label.js';
import type { DrawnView } from './art-label.js';
import { artworkPiecesIn } from './art-pieces.js';
import { CapPass } from './cap-pass.js';
import { ModelPicker } from './pick.js';
import type { HitQuery, PickHit } from './pick.js';
import { capsMesh } from './section-cut.js';
import { allMeshes, box, detailed, step } from './sight-testing.js';
import { SightView } from './sight-view.js';

/** The camera draws layer 0, and the cut is off. */
const VIEW: DrawnView = { cut: { enabled: false, height: 0 }, layers: new Layers() };
const seven: PieceTag = { kind: 'artwork', id: '7' };
const eight: PieceTag = { kind: 'artwork', id: '8' };

/**
 * Artwork 7, of a material seen within 4 m, its near face 5 m before an eye at (0, 1.6, 0) that looks down −Z; artwork 8, of plain bronze, 3 m behind
 * it; and the page's picker, label and cap pass over them.
 */
function room(): { view: SightView; picker: ModelPicker; label: ArtLabel; caps: CapPass; fine: InstancedMesh } {
  const timeline = new Timeline([step('room', [
    { geometry: box('seven'), material: detailed('fine', 4), at: [0, 1.6, -5.5], tag: seven },
    { geometry: box('eight'), material: new MeshStandardMaterial({ name: 'bronze' }), at: [0, 1.6, -8.5], tag: eight },
  ])]);
  const picker = new ModelPicker(allMeshes(timeline), new GeometryBvhs(), -5, VIEW.cut, VIEW.layers, (mesh, i) => timeline.tagOf(mesh, i));
  const view = new SightView(timeline.steps);
  const fine = view.meshes[0];
  if (fine === undefined || view.meshes.length !== 1) throw new Error('The room is to have one mesh with a sight distance.');
  const caps = new CapPass(allMeshes(timeline).filter(capsMesh), new MeshBasicMaterial({ name: 'cut colour' }));
  return { view, picker, label: new ArtLabel(artworkPiecesIn(timeline.steps)), caps, fine };
}

const ahead = new Vector3(0, 0, -1);
const from = (z: number): Vector3 => new Vector3(0, 1.6, z);

describe('what the sight filter hides, the camera does not meet', () => {
  it('a hidden artwork is not the zoom’s surface, the click’s answer or the look target, the ray going on to what is behind; shown, it is each again', () => {
    const { view, picker } = room();
    const hit = (ray: Ray, query: HitQuery): PickHit | null => picker.hit(ray, query);
    /** From Z `z` looking down −Z: the zoom's distance to a surface, the artwork a click meets, and the look target. */
    const read = (z: number): { zoom: string; click: string | null; look: string | null } => {
      const ray = new Ray(from(z), ahead.clone());
      const target = lookTarget(hit, from(z), ahead);
      return { zoom: `${picker.distance(ray)?.toFixed(3) ?? 'none'} m`, click: picker.hit(ray, ARTWORK_QUERY)?.tag?.id ?? null, look: target === null ? null : `${target.id} at ${target.distance.toFixed(3)} m` };
    };
    // The orbit view draws it: its near face, 5 m off, is what a ray meets.
    view.apply(null);
    expect(read(0)).toEqual({ zoom: '5.000 m', click: '7', look: '7 at 5.000 m' });
    // Walking 5 m from it, a metre past its sight distance: not drawn, so the ray passes to artwork 8, 8 m off and out of the look target's 6 m.
    expect(view.apply(from(0))).toBe(true);
    expect(read(0)).toEqual({ zoom: '8.000 m', click: '8', look: null });
    // 10 cm short of its sight distance still, and within the look target's reach: not met.
    view.apply(from(-0.9));
    expect(read(-0.9)).toEqual({ zoom: '7.100 m', click: '8', look: null });
    // At its sight distance: drawn, and met again.
    expect(view.apply(from(-1))).toBe(true);
    expect(read(-1)).toEqual({ zoom: '4.000 m', click: '7', look: '7 at 4.000 m' });
    // Out of sight again, and back in the orbit view.
    view.apply(from(0));
    expect(read(0)).toEqual({ zoom: '8.000 m', click: '8', look: null });
    view.apply(null);
    expect(read(0)).toEqual({ zoom: '5.000 m', click: '7', look: '7 at 5.000 m' });
  });

  it('a hidden artwork’s piece is not drawn for its card, which goes; shown and clicked again, the card is back', () => {
    const { view, picker, label, fine } = room();
    const piece = { mesh: fine, instance: 0 };
    const click = (): void => { label.click(picker.hit(new Ray(from(0), ahead.clone()), ARTWORK_QUERY)); };
    /** The card after a frame of the orbit view. */
    const card = (): string | null => {
      label.frame(false, VIEW);
      return label.id;
    };
    view.apply(null);
    click();
    expect([drawnPiece(piece, VIEW), card()]).toEqual([true, '7']);
    view.apply(from(0));
    expect([drawnPiece(piece, VIEW), card()], 'hidden: no piece of artwork 7 is drawn').toEqual([false, null]);
    click();
    expect(card(), 'a click on it meets the artwork behind').toBe('8');
    view.apply(null);
    click();
    expect([drawnPiece(piece, VIEW), card()], 'shown again').toEqual([true, '7']);
  });

  it('the face a cut leaves on a hidden artwork is on no layer the camera draws, the one behind it still drawn; shown, it is drawn again', () => {
    const { view, caps, fine } = room();
    /** The cap pass set, as before each draw, for a cut at the eye's height, through both artworks: each stand-in that holds a piece, and whether the camera draws it. */
    const drawn = (): Record<string, boolean> => {
      expect(caps.update(1.6), 'both artworks are cut through').toBe(2);
      return Object.fromEntries(caps.scene.children.filter((standIn) => standIn.visible).map((standIn) => [standIn.name, standIn.layers.test(VIEW.layers)]));
    };
    const seen = { [`cap:${fine.name}`]: true, 'cap:room#1': true };
    view.apply(null);
    expect(drawn()).toEqual(seen);
    view.apply(from(0));
    expect(drawn(), 'hidden').toEqual({ ...seen, [`cap:${fine.name}`]: false });
    view.apply(from(-1));
    expect(drawn(), 'at its sight distance').toEqual(seen);
    view.apply(from(0));
    view.apply(null);
    expect(drawn(), 'back in the orbit view').toEqual(seen);
  });
});
