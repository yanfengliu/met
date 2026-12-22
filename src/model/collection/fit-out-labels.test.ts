/**
 * Every fit-out piece of the collection can be labelled in the finished model (docs/design/spec.md, Collection: Fit-out pieces and Labels): the whole
 * sequence's Timeline, the page's picker over it (src/viewer/pick.ts, with the timeline's tags) and, for each built part of each piece
 * (./fit-out.ts `FIT_OUT_PIECES`), the views of ./fit-out-testing.ts:
 * - on foot: from an eye 1.6 m over the view's feet, on the part's floor, looking at the view's aim, the walking eye's look target (src/walk/look.ts)
 *   is that artwork, within its 6 m reach: the gate from the terrace, the temple from its forecourt, Diana by her pedestal at the eye's height and by
 *   her figure looked up at, the loggia by a column, the choir screen by a post;
 * - by a click: along the ray from the view's orbit camera through its click point, the orbit view's click query (src/viewer/art-label.ts
 *   `ARTWORK_QUERY`) meets that artwork, the first surface on the ray: the temple, Diana and the screen from the camera presets that show them, the
 *   gate and the loggia, which no preset's view holds, from a camera in their own hall;
 * - what is not the object carries no card: a look at the flagstones of the temple's forecourt, at the base course under the temple, at the rail
 *   before the gate and at a lamp of the court meets an untagged surface within an artwork's reach, and finds no artwork;
 * - the card the page then shows is the record's own (src/ui/art-card.ts `cardContent`, as src/main.ts builds its cards from the catalogue): each
 *   piece's title, maker, date, medium, gallery, size and link, written out here from The Met's records as fetched on 2026-11-11, but for the
 *   temple's date, which its pick corrects to 10 BCE.
 * Every piece has a view of each of its parts, and each view names the part's step, so a part without a view fails here. Each view is a place to
 * stand by the walker's own rule, not by one of this test's (review 0, F7; review 1, F10): walk mode's walker, set down at the view's feet as the
 * page's `spawn=x,y,z,tx,ty,tz` sets it down and checked as walk mode checks it, stays there at rest, its feet at the view's own height and at the
 * level ./fit-out.ts names for the part, to a millimetre, or under it by no more than the view says its floor is sunk (the forecourt's flagstones,
 * up to 2 cm). On 2026-11-11 the walker rests at the height written for five of the six views, under Diana's two on the rims of a joint of the
 * paving that the line through the feet falls into, 5 cm down, and 1.7 cm under it on the forecourt's flagstone. A view moved 0.10 m past the
 * dais's edge, and one raised half a metre with its part's level, are each shown to be refused, the walker resting elsewhere.
 * Red (2026-11-11, each mutation made and undone): Diana's figure added untagged, as it was (the look up at her finds nothing, and the click on her
 * from the court's preset meets an untagged piece at 13.61 m); the court's lamps tagged as Diana, and the gate's rail and the forecourt's flagstones
 * as the temple (each is then met as an artwork within reach); the temple view's feet and its part's level both raised half a metre, which agree
 * with each other (the walker rests 0.517 m under them); and the temple view's feet moved 0.10 m past the dais's north edge, which the check of
 * review 0's repair passed, the highest of nine lines down round the feet still meeting the forecourt (the walker rests on the terrace, 0.790 m
 * under the feet and 0.251 m to the side).
 * Bound: one eye and one camera per view, which are not shown to be ones the walker reaches (src/model/reach.test.ts walks to each part and looks at
 * it); the pixels of a real click and the card's element are the browser's (tests/e2e/labels.spec.ts). The picker holds the timeline's pieces alone,
 * without the door layer's stand-ins, as ./labels.test.ts's does: no door stands on these rays. The walker's world is the finished model's solid
 * pieces, the doors' closed leaves among them and no door layer over them (src/walk/collision.ts `collisionMeshes`), as
 * ../roche-north/walk.test.ts builds it: no door stands by these places.
 */
import { Layers, Ray, Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';

import { sourceOf } from '../../build/detail.js';
import { SEQUENCE } from '../../build/sequence.js';
import { Timeline } from '../../build/timeline.js';
import type { Vec3 } from '../../build/types.js';
import { ART_CREDIT, cardContent } from '../../ui/art-card.js';
import { ARTWORK_QUERY } from '../../viewer/art-label.js';
import { ModelPicker } from '../../viewer/pick.js';
import type { PickHit } from '../../viewer/pick.js';
import { GeometryBvhs } from '../../walk/bvh-cache.js';
import { CollisionWorld, collisionMeshes } from '../../walk/collision.js';
import { LOOK_REACH, lookTarget } from '../../walk/look.js';
import { placeOf, spawnYaw } from '../../walk/spawns.js';
import { MOTION, NO_INPUT, Walker } from '../../walk/walker.js';
import type { Settled } from '../../walk/walker.js';
import { MAIN_FLOOR_Y } from '../frame.js';
import { dianaGeometry } from '../roche-north/figures.js';
import { DAIS, DAIS_Y, GATE_RAIL, PLATFORM_Y, TEMPLE_AXIS_X, TEMPLE_BASE } from '../roche-north/plan.js';
import { FIT_OUT, FIT_OUT_PIECES, fitOutEntryOf } from './fit-out.js';
import { EYE, FIT_OUT_VIEWS, orbitPosition, spawnText } from './fit-out-testing.js';
import type { FitOutView } from './fit-out-testing.js';

let picker: ModelPicker;
let timeline: Timeline;
/** What the walker collides with in the finished model, built as walk mode builds it and the other walk tests do (../roche-north/walk.test.ts). */
let world: CollisionWorld;
/** The workspace ground under everything, as the page's and those tests'. */
let floorY: number;

beforeAll(() => {
  timeline = new Timeline(SEQUENCE);
  const bvhs = new GeometryBvhs();
  floorY = Math.min(0, timeline.bounds.min.y) - 0.5;
  picker = new ModelPicker(timeline.steps.flatMap((s) => s.meshes), bvhs, floorY, { enabled: false, height: 0 }, new Layers(), (mesh, i) => timeline.tagOf(mesh, i));
  world = new CollisionWorld(bvhs);
  world.build(collisionMeshes(timeline.steps));
}, 120_000);

const v = (p: Vec3): Vector3 => new Vector3(...p);
const eyeOf = (feet: Vec3): Vector3 => new Vector3(feet[0], feet[1] + EYE, feet[2]);
/** The step that built the piece a ray met. */
const stepOf = (hit: PickHit | null): string | null => timeline.steps.find((s) => hit !== null && s.meshes.includes(hit.mesh))?.def.id ?? null;
const told = (hit: PickHit | null): string => (hit === null ? 'nothing' : `${hit.tag === null ? 'an untagged piece' : `${hit.tag.kind} ${hit.tag.id}`} of step ${String(stepOf(hit))} at ${hit.distance.toFixed(2)} m`);
/** A walker set down on a level floor rests at its height; this much, metres, is allowed for arithmetic alone. */
const AT_REST = 1e-3;
/** The level ./fit-out.ts names for the part `view` shows: the floor a visitor stands on before it. */
const levelOf = (view: FitOutView): number => FIT_OUT_PIECES.find((p) => p.id === view.id)?.parts.find((part) => part.step === view.step)?.floor ?? Number.NaN;

/**
 * Walk mode's own walker where the page is asked to start at `view` (`walk=1&spawn=<spawnText(view)>`, as tests/e2e/labels-landmarks.ts asks): the
 * place read as the page reads it (src/walk/spawns.ts `placeOf`), the walker set down there and checked against the world as walk mode does it
 * (src/walk/walk-mode.ts `placeAt` and `settle`: `Walker.place`, which drops the feet onto the first surface below them and lifts them out of a
 * joint narrower than the body onto its rims, then `Walker.settle` with every piece new to it), and left alone for half a second of its physics.
 */
function setDown(view: FitOutView): { readonly walker: Walker; readonly settled: Settled } {
  const spawn = placeOf(spawnText(view));
  if (spawn === null) throw new Error(`${view.name}: its feet and aim name no place for spawn=.`);
  const walker = new Walker(world, floorY);
  walker.place(spawn.feet[0], spawn.feet[1], spawn.feet[2], spawnYaw(spawn), (spawn.pitch * Math.PI) / 180);
  const settled = walker.settle(0);
  for (let k = 0; k < 0.5 / MOTION.fixedStep; k += 1) walker.update(MOTION.fixedStep, NO_INPUT);
  return { walker, settled };
}

/**
 * What is wrong with `view` as a place to stand, or null: the walker set down at its feet must stay there, at rest on the ground, and its feet must
 * be at the view's own height and at `level`, the one its part names, each to AT_REST, or under it by no more than the view says its floor is sunk.
 * No rule of this test's stands in for the walker's: a place past a floor's edge, where the walker falls, is no place to stand (review 1, F10).
 */
function unsupported(view: FitOutView, level: number): string | null {
  const { walker, settled } = setDown(view);
  const { feet } = walker;
  const wrong: string[] = [];
  if (settled !== 'kept') wrong.push(settled === 'lost' ? 'walk mode’s check after placing it finds it nowhere to stand' : 'walk mode’s check after placing it moves it');
  if (!walker.onGround || walker.velocity.length() > AT_REST) wrong.push(walker.onGround ? 'it is still moving' : 'it is off the ground');
  const aside = Math.hypot(feet.x - view.feet[0], feet.z - view.feet[2]);
  if (aside > AT_REST) wrong.push(`${aside.toFixed(3)} m to the side`);
  for (const [name, height] of [['the view’s feet', view.feet[1]], ['the level its part names', level]] as const) {
    if (feet.y > height + AT_REST || feet.y < height - (view.sunk ?? 0) - AT_REST) wrong.push(`${Math.abs(feet.y - height).toFixed(3)} m ${feet.y < height ? 'under' : 'over'} ${name} at ${height.toFixed(3)} m`);
  }
  return wrong.length === 0 ? null : `${view.name}: the walker set down at its feet rests at (${feet.x.toFixed(3)}, ${feet.y.toFixed(3)}, ${feet.z.toFixed(3)}): ${wrong.join(', ')}`;
}

describe('labelling every fit-out piece in the finished model', () => {
  it('has a view of every built part of every fit-out piece, where walk mode’s own walker, set down at its feet, rests on the level its part names', () => {
    const parts = FIT_OUT_PIECES.flatMap((piece) => piece.parts.map((part) => `${String(piece.id)} ${part.step}`)).sort();
    expect([...new Set(FIT_OUT_VIEWS.map((view) => `${String(view.id)} ${view.step}`))].sort()).toEqual(parts);
    expect(FIT_OUT_VIEWS.flatMap((view) => unsupported(view, levelOf(view)) ?? [])).toEqual([]);
  });

  it('takes no view for a place to stand whose walker rests elsewhere: one just past a floor’s edge, and one raised over its floor with its part’s level', () => {
    const temple = FIT_OUT_VIEWS.find((view) => view.step === 'dendur-temple');
    if (temple === undefined) throw new Error('No view of the temple.');
    const [x, y, z] = temple.feet;
    const level = levelOf(temple);
    expect(unsupported(temple, level), 'the forecourt view as it is').toBeNull();
    const resting = setDown(temple).walker.feet.y;
    // 0.10 m past the dais's north edge, at the forecourt's own height, with the terrace 0.79 m lower beyond it: lines 0.15 m back still meet the
    // forecourt, which the highest of nine such lines took for the floor under the feet (review 1, F10). The walker falls to the terrace.
    const past: FitOutView = { ...temple, name: 'the forecourt view moved past the dais’s edge', feet: [DAIS.maxX + 0.1, y, z] };
    expect(setDown(past).walker.feet.y, 'the walker set down 0.10 m past the edge rests on the terrace').toBeCloseTo(PLATFORM_Y, 6);
    expect(unsupported(past, level)).toContain(`${(y - PLATFORM_Y).toFixed(3)} m under the view’s feet at ${y.toFixed(3)} m, ${(level - PLATFORM_Y).toFixed(3)} m under the level its part names at ${level.toFixed(3)} m`);
    // Its feet and its part's level both half a metre over the forecourt, which agree with each other: the walker drops onto the flagstones it rests
    // on from the view as it is.
    const raised: FitOutView = { ...temple, name: 'the forecourt view raised half a metre', feet: [x, y + 0.5, z] };
    expect(setDown(raised).walker.feet.y, 'the walker set down half a metre up rests on the flagstones').toBeCloseTo(resting, 6);
    expect(unsupported(raised, level + 0.5)).toContain(`${(y + 0.5 - resting).toFixed(3)} m under the view’s feet at ${(y + 0.5).toFixed(3)} m, ${(level + 0.5 - resting).toFixed(3)} m under the level its part names at ${(level + 0.5).toFixed(3)} m`);
  });

  it('finds each part as the walking eye’s look target, within an artwork’s reach, from the floor before it', () => {
    const problems: string[] = [];
    for (const view of FIT_OUT_VIEWS) {
      const eye = eyeOf(view.feet);
      const look = v(view.aim).sub(eye).normalize();
      const target = lookTarget((ray, query) => picker.hit(ray, query), eye, look);
      if (target?.kind !== 'artwork' || target.id !== String(view.id)) problems.push(`${view.name}: the look target is ${target === null ? 'nothing' : `${target.kind} ${target.id} at ${target.distance.toFixed(2)} m`}`);
      else if (target.distance > LOOK_REACH.artwork) problems.push(`${view.name}: found ${target.distance.toFixed(2)} m off, past the reach`);
      else if (stepOf(target.hit) !== view.step) problems.push(`${view.name}: the eye met a piece of step ${String(stepOf(target.hit))}, not of ${view.step}`);
    }
    expect(problems).toEqual([]);
  });

  it('finds Diana’s own figure looked up at from the floor, not only her pedestal', () => {
    const view = FIT_OUT_VIEWS.find((candidate) => candidate.name.startsWith('Diana’s figure'));
    if (view === undefined) throw new Error('No view of Diana’s figure.');
    const eye = eyeOf(view.feet);
    const target = lookTarget((ray, query) => picker.hit(ray, query), eye, v(view.aim).sub(eye).normalize());
    expect(target?.id).toBe(String(FIT_OUT.diana));
    expect(target && sourceOf(target.hit.mesh.geometry), 'the piece met is the figure').toBe(dianaGeometry());
    expect(target?.distance ?? Number.POSITIVE_INFINITY).toBeLessThan(LOOK_REACH.artwork);
  });

  it('finds each part as the click query’s answer from an orbit camera that sees it', () => {
    const problems: string[] = [];
    for (const view of FIT_OUT_VIEWS) {
      const from = v(orbitPosition(view));
      const ray = new Ray(from, v(view.click).sub(from).normalize());
      const clicked = picker.hit(ray, ARTWORK_QUERY);
      const first = picker.hit(ray);
      if (clicked?.tag?.id !== String(view.id) || stepOf(clicked) !== view.step) problems.push(`${view.name}: the click query meets ${told(clicked)}; the first surface on the ray is ${told(first)}`);
      // Nothing stands before it on the ray, and the camera sees it from outside an artwork's walking reach, as an orbit view does.
      else if (first === null || Math.abs(first.distance - clicked.distance) > 1e-6) problems.push(`${view.name}: the click meets it at ${clicked.distance.toFixed(2)} m, behind ${told(first)}`);
      else if (clicked.distance <= LOOK_REACH.artwork) problems.push(`${view.name}: the orbit camera stands ${clicked.distance.toFixed(2)} m from it, inside the walking reach`);
    }
    expect(problems).toEqual([]);
  });

  it('labels nothing that is not the object: the forecourt’s flagstones, the base course under the temple, the rail before the gate, a lamp of the court', () => {
    const F = MAIN_FLOOR_Y;
    /** Standing in the forecourt 3 m before the temple's front, where the temple's view stands. */
    const forecourt: Vec3 = [TEMPLE_AXIS_X + 2.75, DAIS_Y + 0.04 + EYE, TEMPLE_BASE.maxZ + 1.955];
    const looks: readonly (readonly [string, Vec3, Vec3])[] = [
      // Down at the flagstones 1.2 m before the feet, and at the east face of the base course the temple stands on, 0.1 m over the dais.
      ['the forecourt’s flagstones', forecourt, [forecourt[0], DAIS_Y + 0.02, forecourt[2] - 1.2]],
      ['the base course under the temple', forecourt, [forecourt[0], DAIS_Y + 0.1, TEMPLE_BASE.maxZ]],
      // Down at the top rail before the gate's front, from the terrace on the axis.
      ['the rail before the gate', [TEMPLE_AXIS_X, PLATFORM_Y + EYE, GATE_RAIL.z + 2], [TEMPLE_AXIS_X, PLATFORM_Y + GATE_RAIL.height - 0.02, GATE_RAIL.z]],
      // At the post of the lamp standard west of Diana (roche-north/engelhard.ts: X 70.5, 3 m in from the court's west edge), from 2 m north of it.
      ['a lamp of the court', [72.5, F + EYE, -124.53], [70.5, F + 1.2, -124.53]],
    ];
    for (const [name, from, to] of looks) {
      const eye = v(from);
      const look = v(to).sub(eye).normalize();
      const met = picker.hit(new Ray(eye, look));
      expect(met === null ? null : met.tag, `${name}: the first surface on the ray carries no tag (met ${told(met)})`).toBeNull();
      expect(met?.distance ?? Number.POSITIVE_INFINITY, `${name}: within an artwork's reach, so a tag there would show a card`).toBeLessThan(LOOK_REACH.artwork);
      expect(lookTarget((ray, query) => picker.hit(ray, query), eye, look), name).toBeNull();
    }
  });

  it('shows each piece’s card from its record: title, maker, date, medium, gallery, size and link, as The Met gave them, but the temple’s date', () => {
    const cards = FIT_OUT_PIECES.map((piece) => {
      const { id, title, maker, date, medium, gallery, size, url } = cardContent(fitOutEntryOf(piece.id));
      return [id, title, maker, date, medium, gallery, size, url];
    });
    expect(cards).toEqual([
      // The record names no artist and no culture, so the card shows its date alone. That date is the pick's, "completed by 10 BCE", in place of the
      // record's "completed by 10 CE" (the owner's decision of 2026-11-11; docs/research/collection.md, The temple's date).
      ['547802', 'The Temple of Dendur', null, 'completed by 10 BCE', 'Aeolian sandstone', 'Gallery 131', 'H 640.1 × W 640.1 × D 1249.7 cm', 'https://www.metmuseum.org/art/collection/search/547802'],
      ['11998', 'Diana', 'Augustus Saint-Gaudens', '1892–93, cast 1928', 'Bronze, gilt', 'Gallery 700', 'H 258.4 × W 135.9 × D 35.9 cm', 'https://www.metmuseum.org/art/collection/search/11998'],
      // "Fravrile" is the record's spelling; the depths of the loggia and of the screen are the model's, which the card names as estimated.
      ['133', 'Architectural Elements from Laurelton Hall, Oyster Bay, New York', 'Louis C. Tiffany', 'ca. 1905', 'Limestone, ceramic, and Fravrile glass', 'Gallery 701', 'H 640.1 × W 701 × D 533 cm, depth estimated', 'https://www.metmuseum.org/art/collection/search/133'],
      ['201926', 'Choir screen from the Cathedral of Valladolid', 'Rafal Amezúa', 'completed ca. 1763', 'Iron: gilded and painted; limestone (base)', 'Gallery 305', 'H 1585 × W 1280.2 × D 50 cm, depth estimated', 'https://www.metmuseum.org/art/collection/search/201926'],
      // The record gives no gallery and measures the armour's parts apart: the gallery is its pick's, from the court's photographs and The Met's
      // listing of the department's objects on view, and every dimension the kit's, all named as estimated (docs/research/collection.md, Galleries).
      ['22874', 'Armor for Man and Horse Presumably Made for Baron Pankraz von Freyberg (1508–1565)', 'Wolfgang Grosschedel', 'man\'s armor, ca. 1535–40; horse armor, dated 1554; saddle steels, later restorations', 'Steel; leather, copper alloy, textile', 'Gallery 371', 'H 241 × W 90 × D 234 cm, all estimated', 'https://www.metmuseum.org/art/collection/search/22874'],
      // The record gives its parts' weights alone: every dimension the kit's, all named as estimated.
      ['35739', 'Armor for Man and Horse', 'Kunz Lochner', 'dated 1548, with later restorations', 'Steel, leather, copper alloy, textile', 'Gallery 371', 'H 242 × W 103 × D 252 cm, all estimated', 'https://www.metmuseum.org/art/collection/search/35739'],
    ]);
    expect(ART_CREDIT).toBe('Object data: The Met Open Access, CC0');
  });
});
