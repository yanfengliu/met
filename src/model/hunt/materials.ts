/**
 * Materials of the Hunt wing that the shared palette (src/model/palette.ts) does not have, each defined once so equal pieces batch (docs/design/spec.md, Batching).
 * Colours: the Great Hall's suggested bases in docs/research/interior.md (The Great Hall, Materials and colours; The Grand Staircase, Elements and colours).
 * Passable copies: the walk mode's collision leaves out a material with `userData.solid === false`. The central doors' frames, the bronze beside them and
 * their transom lights take copies of the palette's bronze and dark glass with their own finishes. The surrounds stand open to a walker, as the fixed glazing
 * there did; the palette's own entries stay solid, or every window would open too. The doors' leaves are solid (work unit 2, M2b): the walk's collision
 * holds them where the door layer turns them (src/walk/door-world.ts).
 */
import { Color, MeshStandardMaterial } from 'three';
import type { Material } from 'three';

import { surfaced } from '../finishes.js';
import { palette } from '../palette.js';
import { underColumns } from './colonnade.js';
import { agedBronze, clearPane } from './entrance-finish.js';
import { mirrorsHall } from './floor-gloss.js';

function stone(name: string, colour: string, roughness: number): MeshStandardMaterial {
  return new MeshStandardMaterial({ name, color: new Color(colour), roughness, metalness: 0 });
}

/** A copy of a palette material under its own name, looking the same, that a walker passes through. */
function passable<T extends Material>(source: T, name: string): T {
  const material = source.clone();
  material.name = name;
  material.userData['solid'] = false;
  return material;
}

/** A copy of a palette material under its own name, looking the same and as solid. */
function named<T extends Material>(source: T, name: string): T {
  const material = source.clone();
  material.name = name;
  return material;
}

/** `material`, casting no shadow (src/build/batch.ts `castsShadow`). */
function shadowless<T extends Material>(material: T): T {
  material.userData['castShadow'] = false;
  return material;
}

export const hunt = Object.freeze({
  /** Warm-toned Indiana limestone of the Great Hall's walls and piers (suggested base #c8bca4). */
  hallStone: surfaced(stone('huntHallStone', '#c8bca4', 0.84), 'ashlar'),
  /** Pendentives and the saucer domes (suggested base #c4b9a0). */
  domeStone: surfaced(stone('huntDomeStone', '#cdc2a8', 0.88), 'plaster'),
  /** The painted half-domes over the end bays (suggested base #b0663a). */
  halfDome: surfaced(stone('huntHalfDome', '#b0663a', 0.8), 'plaster'),
  /** A broad, worn polish softens the two point lights in the entrance recess. */
  floorField: mirrorsHall(underColumns(surfaced(Object.assign(named(palette.marbleFloor, 'huntFloorField'), { clearcoat: .19, clearcoatRoughness: .34, roughness: .30 }), 'terrazzo'))),
  /** The darker marble bands framing the floor's fields (Heckscher: strips of yellow marble; P1 shows them a darker buff than the field). */
  floorBand: mirrorsHall(underColumns(surfaced(new MeshStandardMaterial({ name: 'huntFloorBand', color: new Color('#9a8a70'), roughness: 0.3, metalness: 0 }), 'marble'))),
  /** Grey stone of the Grand Staircase's walls and columns (suggested base #a8a49c). */
  stairStone: surfaced(stone('huntStairStone', '#b4afa5', 0.8), 'ashlar'),
  /** Foundations and footings below grade. */
  concrete: stone('huntConcrete', '#8f8a82', 0.95),
  /** The flower arrangements in the pier niches and the desk urn. */
  flowers: new MeshStandardMaterial({ name: 'huntFlowers', vertexColors: true, roughness: 0.9 }),
  /** Lantern globes, lit from within. */
  lanternGlow: new MeshStandardMaterial({ name: 'huntLanternGlow', color: new Color('#f3e2c0'), emissive: new Color('#ffd9a0'), emissiveIntensity: 0.9, roughness: 0.5 }),
  /** The central doors' bronze frames and bars, and their transom lights' glass: the palette's bronze and dark glass, passable (see the header). */
  doorBronze: agedBronze(passable(palette.bronze, 'huntDoorBronze'), false),
  doorGlass: clearPane(passable(palette.glassDark, 'huntDoorGlass')),
  /** The glass of the central doors' leaves: the palette's dark glass, solid, which the walk's collision holds where each leaf stands (see the header). */
  doorLeafGlass: clearPane(named(palette.glassDark, 'huntDoorLeafGlass')),
  /**
   * The bronze of the central doors' leaves, which open (src/model/doors.ts): solid, and casting no shadow, so a swing's frames redraw no shadows. With
   * a shadow pass on each, facing into the Great Hall a swing's frame took 1,285 draw calls instead of 654; the shadow given up is faint, at most 15 of
   * 255 in a channel, just inside the open doorways (docs/design/spec.md, Doors: The leaves' shadows; work unit 2, review 5, F23).
   */
  doorLeafBronze: agedBronze(shadowless(named(palette.bronze, 'huntDoorLeafBronze')), true),
  /** The lunettes' lattices: bronze gone grey-brown in the weather, too dull to mirror the sky (Schneider 2019: lighter than the glass behind it, 0.13 of the sunlit stone with it). */
  lunetteBronze: new MeshStandardMaterial({ name: 'huntLunetteBronze', color: new Color('#57514a'), roughness: 0.62, metalness: 0.2 }),
  /** The front's railings, lamps and window bars: bronze painted or gone brown-black. */
  latticeBronze: new MeshStandardMaterial({ name: 'huntLatticeBronze', color: new Color('#2b2724'), roughness: 0.58, metalness: 0.35 }),
  /** The glass behind the lattices (./entrance-finish.ts), dull with dust: it reads near black in Schneider 2019, mirroring about half of what a clean pane would. */
  lunetteGlass: Object.assign(clearPane(named(palette.glassDark, 'huntLunetteGlass')), { roughness: .16, specularIntensity: .45 }),
  /** The granite threshold before the doors, a skin over the hall's marble 4 mm proud of it: passable, so a walker's feet keep to the floor. */
  threshold: surfaced(passable(palette.granite, 'huntThreshold'), 'granite'),
  /** The lamps under the main cornice, unlit by day: cream glass (Schneider 2019, zoomed: pale yellow in the cornice's shade). */
  lampGlass: new MeshStandardMaterial({ name: 'huntLampGlass', color: new Color('#d8c89a'), roughness: 0.4, metalness: 0 }),
});
