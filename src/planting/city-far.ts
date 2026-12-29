/**
 * The city out to the haze: the landmarks that rise over it, Midtown, Roosevelt Island, the bridge and Queens beyond the river. Measured
 * (docs/research/surroundings.md [V12]): the landmarks' places and heights. Read from the skylight architects' photograph [A2]: the Carlyle's tower within its
 * measured block and the steps of its crown, and the power station's stacks. All else is filler.
 */
import { seeded } from '../model/site/random.js';
import { COPPER, FAR_PAIR, GROUND, Kit, NEAR_PAIR, Plot, SIDE, SLAB, SLATE, STYLE, dim, lots, plain, roofing, sides } from './city-kit.js';
import type { Host, Lean, Look, Rect, Rgb } from './city-kit.js';
import { LIMESTONE, postwar, prewar, row, tower } from './city-houses.js';
import { PARK, RIVER, cityY, wildY } from './land.js';

const { front: F } = SIDE;
const ALL = sides(F, F, F, F);
export const level = (x: number, z: number): number => (z > 0 ? cityY(x, z) : wildY(Math.max(PARK.x0, x), PARK.z0));

const masonry = (tint: Rgb, style: number = STYLE.brick): Look => ({ style, tint, bay: 3.3, storey: 3.3, wide: 0.42, tall: 0.56, cut: 0 });
const glazed = (tint: Rgb): Look => ({ style: STYLE.glass, tint, bay: 1.55, storey: 3.9, wide: 0.92, tall: 0.8, cut: 0 });
const slab = (tint: Rgb, cut: number = SLAB.picture, bay = 4.2): Look => ({ style: STYLE.slab, tint, bay, storey: 2.95, wide: cut === SLAB.strips ? 0.55 : cut === SLAB.ribbon ? 0.92 : 0.6, tall: 0.55, cut });

/** A landmark's shape: tiers from the ground up, each a share of its height, width and depth; and how it ends. */
interface Shape {
  readonly tiers: readonly (readonly [top: number, wide: number, deep: number])[];
  readonly cap?: 'copper' | 'spire' | 'block' | 'slope';
}
const SHEER: Shape = { tiers: [[1, 1, 1]], cap: 'block' };
const STEPPED: Shape = { tiers: [[0.42, 1.5, 1.4], [0.8, 1, 1], [0.93, 0.8, 0.8], [1, 0.6, 0.6]] };
const PEAKED: Shape = { tiers: [[0.3, 1.7, 1.5], [0.86, 1, 1], [0.94, 0.8, 0.8]], cap: 'copper' };
const NEEDLE: Shape = { tiers: [[0.12, 2.2, 1.8], [0.3, 1.6, 1.5], [0.74, 1, 1], [0.86, 0.72, 0.72]], cap: 'spire' };

// The park towers are visible together. Their upper storeys support quite different silhouettes, down to the last few metres (see crowns below).
const BERESFORD: Shape = { tiers: [[0.74, 1.14, 1.14], [0.81, 1, 1], [0.9, 0.85, 0.85]], cap: 'copper' };
const SAN_REMO: Shape = { tiers: [[0.72, 1.16, 1.16], [0.8, 1, 1], [0.86, 0.83, 0.75], [0.9, 0.71, 0.63], [0.95, 0.37, 0.32]] };
const ELDORADO: Shape = { tiers: [[0.78, 1.21, 1.22], [0.83, 1, 1], [0.9, 0.79, 0.7], [0.936, 0.39, 0.34], [0.97, 0.26, 0.23]] };
const MAJESTIC: Shape = { tiers: [[0.82, 1.19, 1.19], [0.9, 1.1, 1], [0.95, 0.96, 0.85], [1, 0.82, 0.66]] };
const DAKOTA: Shape = { tiers: [[0.57, 1, 1], [0.67, 0.98, 0.98]] };
const CITICORP: Shape = { tiers: [[0.83, 1, 1]], cap: 'slope' };
const PARK_432: Shape = { tiers: [[0.5, 1, 1], [1, 1, 1]] };
const STEINWAY: Shape = { tiers: [[0.13, 1.5, 1.4], [0.63, 1, 1], [0.82, 0.76, 1], [1, 0.44, 1]] };
const CENTRAL_PARK_TOWER: Shape = { tiers: [[0.17, 1.5, 1.4], [0.64, 1.21, 1.33], [0.95, 1, 1.18], [1, 0.91, 1.18]] };

/** A measured street datum [V12] keeps all towers on one base level, even where the ground slopes. */
type Landmark = readonly [name: string, x: number, z: number, h: number, wide: number, deep: number, look: Look, shape: Shape, ground?: number];
const BUFF: Rgb = [0.42, 0.345, 0.25];
/** Two towers on one base stand as three entries. */
const LANDMARKS: readonly Landmark[] = [
  ['Beresford', -41, -866, 62, 60, 42, masonry(BUFF), SHEER, 3],
  ['Beresford tower', -62, -853, 90.1, 14, 14, masonry(BUFF), BERESFORD, 3],
  ['Beresford tower', -19, -853, 90.1, 14, 14, masonry(BUFF), BERESFORD, 3],
  // The Museum of Natural History's block: ranges round courts, the glass cube at its north.
  ['Natural History south', -376, -962, 27, 22, 178, masonry([0.36, 0.22, 0.17], STYLE.house), SHEER],
  ['Natural History park front', -300, -878, 26, 130, 22, masonry([0.42, 0.365, 0.3], STYLE.house), SHEER],
  ['Roosevelt Memorial', -288, -870, 31, 36, 26, masonry(LIMESTONE, STYLE.stone), SHEER],
  ['Natural History wing', -300, -942, 24, 128, 18, masonry([0.33, 0.2, 0.155], STYLE.house), SHEER],
  ['Natural History wing', -300, -1006, 24, 24, 110, masonry([0.33, 0.2, 0.155], STYLE.house), SHEER],
  ['Natural History west', -330, -1046, 22, 70, 16, masonry([0.34, 0.21, 0.16], STYLE.house), SHEER],
  ['Rose Center', -216, -912, 29, 36, 36, glazed([0.26, 0.3, 0.32]), SHEER],
  ['San Remo', -617, -878, 58, 61, 62, masonry([0.45, 0.39, 0.3]), SHEER, 0.9],
  ['San Remo tower', -638, -862, 120.5, 14, 16, masonry([0.47, 0.41, 0.32]), SAN_REMO, 0.9],
  ['San Remo tower', -596, -862, 120.5, 14, 16, masonry([0.47, 0.41, 0.32]), SAN_REMO, 0.9],
  ['Eldorado', 693, -880, 60, 61, 50, masonry(BUFF), SHEER, 9.4],
  ['Eldorado tower', 672, -862, 103.6, 14, 16, masonry(BUFF), ELDORADO, 9.4],
  ['Eldorado tower', 714, -862, 103.6, 14, 16, masonry(BUFF), ELDORADO, 9.4],
  ['Dakota', -778, -878, 50.9, 61, 61, masonry([0.38, 0.29, 0.19], STYLE.house), DAKOTA, 0.9],
  ['Majestic', -869, -880, 62, 61, 62, masonry([0.43, 0.345, 0.24]), SHEER, 0.6],
  ['Majestic tower', -888, -860, 109.4, 16, 18, masonry([0.43, 0.345, 0.24]), MAJESTIC, 0.6],
  ['Majestic tower', -850, -860, 109.4, 16, 18, masonry([0.43, 0.345, 0.24]), MAJESTIC, 0.6],
  ['Century', -1587, -873, 60, 60, 60, masonry([0.4, 0.32, 0.23]), SHEER, -2.8],
  ['Century tower', -1606, -860, 105.2, 15, 17, masonry([0.4, 0.32, 0.23]), STEPPED, -2.8],
  ['Century tower', -1568, -860, 105.2, 15, 17, masonry([0.4, 0.32, 0.23]), STEPPED, -2.8],
  ['15 Central Park West', -1661, -909, 154, 30, 36, masonry(LIMESTONE, STYLE.stone), STEPPED],
  ['Trump International', -1742, -856, 171, 34, 26, glazed([0.17, 0.135, 0.085]), SHEER],
  ['Pierre', -1730, 92, 157, 24, 24, masonry([0.45, 0.41, 0.34], STYLE.stone), PEAKED],
  ['Sherry-Netherland', -1840, 69, 162, 20, 20, masonry([0.4, 0.325, 0.235]), NEEDLE],
  ['General Motors', -1904, 130, 210, 60, 32, slab([0.5, 0.49, 0.47], SLAB.strips, 2.8), SHEER],
  ['111 West 57th', -1984, -336, 435.3, 18, 18, glazed([0.26, 0.21, 0.155]), STEINWAY, -8.3],
  ['220 Central Park South', -1912, -667, 290, 26, 22, masonry([0.48, 0.45, 0.38], STYLE.stone), STEPPED],
  ['One57', -1990, -474, 310, 24, 30, glazed([0.11, 0.155, 0.21]), STEPPED],
  ['Time Warner', -1869, -912, 218, 26, 34, glazed([0.125, 0.15, 0.17]), SHEER],
  ['Time Warner', -1869, -960, 218, 26, 34, glazed([0.125, 0.15, 0.17]), SHEER],
  ['Trump Tower', -2089, 76, 203, 36, 32, glazed([0.085, 0.075, 0.065]), STEPPED],
  ['Central Park Tower', -1982, -671, 472.4, 28, 26, glazed([0.17, 0.21, 0.25]), CENTRAL_PARK_TOWER, -1.5],
  ['432 Park', -2083, 274, 425.5, 28, 28, { ...slab([0.5, 0.49, 0.47], SLAB.picture, 4.67), storey: 4.67, wide: 0.68, tall: 0.68 }, PARK_432, -11],
  ['53 West 53rd', -2313, -212, 320, 22, 30, glazed([0.11, 0.12, 0.14]), STEPPED],
  ['Citigroup', -2310, 581, 277.7, 48, 48, slab([0.46, 0.47, 0.48], SLAB.ribbon), CITICORP, -14.1],
  ['30 Rockefeller', -2632, -179, 254, 30, 90, masonry(LIMESTONE, STYLE.stone), STEPPED],
  ['270 Park', -3126, 1, 281, 60, 80, glazed([0.22, 0.175, 0.12]), STEPPED],
  ['One Vanderbilt', -3188, 236, 427, 40, 40, glazed([0.2, 0.225, 0.24]), NEEDLE],
  ['Bank of America', -3189, -358, 271, 45, 60, glazed([0.18, 0.22, 0.24]), NEEDLE],
  ['Chrysler', -3187, 543, 289, 28, 28, masonry([0.4, 0.4, 0.39], STYLE.stone), NEEDLE],
  ['Empire State', -3920, -49, 378, 40, 56, masonry([0.42, 0.4, 0.36], STYLE.stone), NEEDLE],
  ['30 Hudson Yards', -4051, -1445, 386, 45, 45, glazed([0.16, 0.2, 0.235]), STEPPED],
];

/**
 * A roof's smaller masses, in metres above its own street. The shapes are estimates from the park views and the NYC Landmarks Preservation Commission
 * reports LP-1519 (San Remo), LP-1521 (Eldorado) and LP-1518 (Majestic). Even across the park a lantern, a square hip and a ribbed crown differ.
 */
function crowns(kit: Kit, [, x, z, h, , , look, shape, base = level(x, z)]: Landmark, host: Host): void {
  const stone = plain(dim(look.tint, 1.12));
  const block = (dx: number, dz: number, w: number, d: number, bottom: number, top: number, skin: Look, lean?: Lean): void => {
    const rect: Rect = [x + dx - w / 2, x + dx + w / 2, z + dz - d / 2, z + dz + d / 2];
    if (lean === undefined) kit.box(rect, base + bottom, top - bottom, skin, 0, host);
    else for (const pair of [NEAR_PAIR, FAR_PAIR]) kit.box(rect, base + bottom, top - bottom, skin, pair, host, lean);
  };
  if (shape === SAN_REMO) {
    // A ring of columns around a dark core, then the copper lantern.
    const top = h * 0.95;
    block(0, 0, 17.2, 19.5, 0.72 * h - 0.9, 0.72 * h, stone);
    block(0, 0, 12.1, 12.1, 0.9 * h - 1, 0.9 * h, stone);
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      block(Math.cos(a) * 4.2, Math.sin(a) * 4.2, 1.04, 1.04, h * 0.9, top, stone);
    }
    block(0, 0, 9.8, 9.8, top, top + 1.15, stone);
    block(0, 0, 7.4, 7.4, top + 1.15, top + 2.8, roofing(COPPER), [2.15, 2.15, 2.15, 2.15]);
    block(0, 0, 2.6, 2.6, top + 2.8, h - 1.25, plain(dim(COPPER, 0.63)));
    block(0, 0, 3, 3, h - 1.25, h, roofing(COPPER), [1.3, 1.3, 1.3, 1.3]);
  } else if (shape === ELDORADO) {
    // Light vertical fins cast shadows down the top setbacks. The pinnacles are pale metal.
    for (const sign of [-1, 1]) {
      for (const dx of [-5, -1.7, 1.7, 5]) block(dx, sign * 5.8, 0.86, 1.5, 0.83 * h, 0.902 * h, stone);
      for (const dx of [-7.3, 7.3]) block(dx, sign * 9.7, 0.85, 0.65, 60, 0.78 * h, stone);
    }
    block(0, 0, 3.3, 3.3, 0.97 * h, h, plain([0.5, 0.51, 0.5]), [1.45, 1.45, 1.45, 1.45]);
  } else if (shape === BERESFORD) {
    block(0, 0, 13.8, 13.8, 0.9 * h - 0.9, 0.9 * h, stone);
    for (const dx of [-5.7, 5.7]) block(dx, 5.7, 1.2, 1.2, 0.81 * h, 0.9 * h, stone);
  } else if (shape === MAJESTIC) {
    for (const dx of [-6, -2, 2, 6]) {
      block(dx, 8.8, 1.3, 1.7, 0.82 * h, 0.94 * h, stone);
      block(dx, 6.7, 1.3, 2.1, 0.94 * h, h, stone);
      block(dx, -7.5, 1.3, 3.2, 0.9 * h, h, stone, [0, 0, 2.8, 0]);
    }
  } else if (shape === DAKOTA) {
    // The long slate roof is broken by steep gables and paired chimneys.
    const slate = roofing(SLATE);
    block(0, 0, 60.8, 60.8, 0.67 * h, 0.83 * h, slate, [3, 3, 3, 3]);
    for (const dx of [-23, 0, 23]) {
      block(dx, 24, 11.6, 12.4, 0.67 * h, 0.79 * h, stone);
      block(dx, 24, 12, 13, 0.79 * h, dx === 0 ? h : h - 2, slate, [5.85, 5.85, 2, 0]);
      for (const edge of [-4.8, 4.8]) block(dx + edge, 21, 1.4, 2.2, 0.77 * h, 0.93 * h, stone);
    }
  } else if (shape === PARK_432) {
    // Viñoly's seven sections have open mechanical levels between them. Dark recesses alternate with the exposed concrete frame.
    const dark = plain([0.047, 0.057, 0.061]);
    for (let k = 1; k < 7; k += 1) {
      const at = (k * h) / 7;
      block(0, 0, 28.2, 28.2, at - 4.4, at + 4.4, dark);
      for (let column = -3; column <= 3; column += 1) block(13.9, column * 4.45, 0.8, 1.15, at - 4.4, at + 4.4, stone);
    }
  }
}

function raise(kit: Kit, trim: Kit, mark: Landmark): void {
  const [, x, z, h, wide, deep, look, shape, y = level(x, z)] = mark;
  const { tiers, cap } = shape;
  const top = tiers[tiers.length - 1] ?? [1, 1, 1];
  const host = [x, z - deep / 2, y + h * top[0]] as const;
  let from = 0;
  const box = (w: number, d: number): Rect => [x - w / 2, x + w / 2, z - d / 2, z + d / 2];
  tiers.forEach(([to, w, d], k) => {
    const rect = box(wide * w, deep * d);
    // SHoP's 111 West 57th Street has a sheer park face. Its terraces recede on the south.
    const ledge = shape === STEINWAY && k > 0 ? wide * (1 - w) / 2 : 0;
    kit.box([rect[0] + ledge, rect[1] + ledge, rect[2], rect[3]], y + from * h, (to - from) * h, look, ALL + (k === 0 ? GROUND : 0), host);
    from = to;
  });
  const [, w, d] = [top[0], wide * top[1], deep * top[2]];
  const rest = h * (1 - top[0]);
  if (cap === 'block') kit.box(box(w * 0.55, d * 0.55), y + h, Math.min(7, 0.12 * h), plain(dim(look.tint, 0.8)), 0, host);
  else if (cap === 'slope') {
    // Citicorp's aluminium roof falls south at 45 degrees (NYC LPC LP-2582).
    const skin = plain([0.44, 0.46, 0.48]);
    const lean: Lean = [rest, 0, 0, 0];
    kit.box(box(w, d), y + h - rest, rest, skin, NEAR_PAIR, host, lean);
    trim.box(box(w, d), y + h - rest, rest, skin, FAR_PAIR, host, lean);
  } else if (cap !== undefined) {
    const skin = roofing(cap === 'copper' ? COPPER : [0.24, 0.26, 0.26]);
    for (const pair of [NEAR_PAIR, FAR_PAIR]) kit.box(box(w * 0.96, d * 0.96), y + h - rest, rest, skin, pair, host, [w * 0.47, w * 0.47, d * 0.47, d * 0.47]);
  }
  crowns(trim, mark, host);
}

/** Where a landmark stands no other house may: the Natural History museum's grounds, the Carlyle, and every one on the list. */
const KEPT: readonly Rect[] = [[-388.5, -183.5, -1055, -865], [-473.4, -434, 199, 236], ...LANDMARKS.map(([, x, z, , w, d, , { tiers }]): Rect => {
  const [, a, b] = tiers[0] ?? [1, 1, 1];
  return [x - (w * a) / 2, x + (w * a) / 2, z - (d * b) / 2, z + (d * b) / 2];
})];
export const overlaps = (a: Rect, b: Rect): boolean => a[1] > b[0] && a[0] < b[1] && a[3] > b[2] && a[2] < b[3];
export const kept = (rect: Rect): boolean => KEPT.some((k) => overlaps(k, rect));

/**
 * The Carlyle on Madison Avenue at 76th Street, the one tower that stands over the houses by the museum: a buff shaft whose last floors step in on all sides
 * to a slender green roof, on a block of fourteen floors.
 */
function carlyle(kit: Kit): void {
  const look = { ...masonry([0.42, 0.345, 0.24]), bay: 3, storey: 3.3 };
  const y = level(-466, 214);
  const host = [-466, 200, 126] as const;
  const box = (w: number, d: number, from: number, to: number, bay = 3): void => {
    kit.box([-466.8 - w / 2, -466.8 + w / 2, 214 - d / 2, 214 + d / 2], from, to - from, { ...look, bay }, ALL + (from === y ? GROUND : 0), host);
  };
  const trim = plain([0.45, 0.4, 0.31]);
  kit.box([-473.4, -434, 200, 235], y, 45 - y, look, ALL + GROUND, host);
  kit.box([-455, -437, 206, 228], 45, 7, look, ALL, host);
  box(18.8, 20, 45, 99);
  box(16, 17.2, 99, 104.6);
  box(13, 14, 104.6, 110.4, 2.6);
  box(10.6, 11.4, 110.4, 115.6, 2.6);
  for (const [w, d, at] of [[19.4, 20.6, 98.4], [16.6, 17.8, 104], [13.6, 14.6, 109.8]] as const) kit.box([-466.8 - w / 2, -466.8 + w / 2, 214 - d / 2, 214 + d / 2], at, 0.8, trim, 0, host);
  for (const pair of [NEAR_PAIR, FAR_PAIR]) kit.box([-471.4, -462.2, 209.2, 218.8], 115.6, 9.2, roofing(dim(COPPER, 0.62)), pair, host, [3.7, 3.7, 3.9, 3.9]);
  kit.box([-467.4, -466.2, 213.4, 214.6], 124.6, 3, trim, 0, host, [0.5, 0.5, 0.5, 0.5]);
}

export function landmarks(kit: Kit): void {
  // Give the new roof work its own seed so it cannot change the houses south of the museum or the avenue trees that follow.
  const trim = new Kit(seeded(1929));
  for (const mark of LANDMARKS) raise(kit, trim, mark);
  raise(trim, trim, ['Beresford southwest tower', -62, -879, 90.1, 14, 14, masonry(BUFF), BERESFORD, 3]);
  kit.take(trim);
  carlyle(kit);
}

/** South of the park: Midtown, a few large houses to a block, highest about its middle. */
export function midtown(kit: Kit, lines: readonly number[]): void {
  const { random } = kit;
  for (let x = -1905; x > -4500; x -= 80.4) {
    for (let k = 0; k + 1 < lines.length; k += 1) {
      const [z0, z1] = [(lines[k] ?? 0) + 14, (lines[k + 1] ?? 0) - 14];
      const hill = Math.exp(-(((x + 2700) / 900) ** 2) - ((z0 + 50) / 750) ** 2);
      const far = x < -2900;
      for (const [p, q] of lots(z0, z1, far ? 60 : 34, far ? 130 : 78, random)) {
        const rect: Rect = [x - 62, x, p, q];
        if (kept(rect)) continue;
        const h = 18 + (32 + 200 * hill) * random() ** 1.7;
        if (h < 40) row(new Plot(kit, rect, -12, 'south'), 26, h, true, 0, false, false, 0);
        else if (h < 75) prewar(new Plot(kit, rect, -12, 'park'), Math.round(h / 3.4), true, true, 0);
        else tower(new Plot(kit, rect, -12, 'park'), Math.round(h / 3.1), true, true, 0);
      }
    }
  }
}

/** Roosevelt Island's slabs, and Queens: a low carpet of row houses and sheds, higher along its avenues, with the towers of Long Island City to the south. */
export function overTheRiver(kit: Kit): void {
  const { random } = kit;
  const [near, far] = RIVER.island;
  for (let x = -2300; x < 240; x += kit.between(48, 90)) {
    if (random() < 0.3) continue;
    const wide = kit.between(26, 52);
    const z = kit.between(near + 25, far - 65);
    postwar(new Plot(kit, [x, x + wide, z, z + 18], RIVER.y + 4, 'park'), Math.round(kit.between(7, 20)), true, true, 0);
  }
  // Queens lies in the haze as specks and lumps, never in lines: small roofs dark and light, sheds, woods between them.
  const shore = RIVER.far + 12;
  for (let z = shore; z < 5600; z += z < 3400 ? 74 : 132) {
    const wide = z < 3400 ? 88 : 168;
    const reach = 700 + 0.72 * z;
    for (let x = -reach - 900 - wide * random(); x < reach * 0.8; x += wide * kit.between(0.8, 1.2)) {
      const y = RIVER.y + 5 + Math.min(14, (z - shore) * 0.012);
      const at = z + kit.between(-0.3, 0.3) * wide;
      const r = random();
      if (r < 0.05) postwar(new Plot(kit, [x, x + kit.between(18, 52), at, at + 18], y, 'park'), Math.round(kit.between(6, 17)), true, true, 0);
      else if (r < 0.2) kit.box([x, x + wide * kit.between(0.4, 0.9), at, at + wide * kit.between(0.3, 0.6)], y, kit.between(7, 14), plain(dim([0.42, 0.4, 0.37], kit.between(0.14, 0.62))), 0, [x, at, y]);
      else if (r < 0.8) {
        for (let k = 0; k < 2; k += 1) {
          const [u, v] = [x + wide * kit.between(0, 0.7), at + wide * kit.between(0, 0.6)];
          kit.box([u, u + kit.between(12, 34), v, v + kit.between(9, 26)], y, kit.between(6, 13), plain(dim(random() < 0.5 ? [0.3, 0.2, 0.155] : [0.4, 0.37, 0.32], kit.between(0.22, 0.62))), 0, [x, at, y]);
        }
      }
      for (let k = r < 0.8 ? 1 : 3; k > 0; k -= 1) kit.bush(x + wide * random(), y - 0.5, at + wide * random(), kit.between(9, 16), kit.between(6, 13), kit.between(0.05, 0.25));
    }
  }
  // The power station's stacks at the river, red over a white ring, and a brick chimney on this side.
  for (const [x, z, top, r, tint] of [[-1317, 2460, 145, 5, [0.42, 0.4, 0.38]], [-1175, 2460, 109, 5, [0.42, 0.4, 0.38]], [-633, 1550, 137, 4.4, [0.3, 0.22, 0.17]]] as const) {
    const foot = Math.max(RIVER.y + 5, level(x, z) - 8);
    const host = [x, z, top] as const;
    kit.box([x - r, x + r, z - r, z + r], foot, top - foot, plain(tint), 0, host, [1.6, 1.6, 1.6, 1.6]);
    if (z > RIVER.far) kit.box([x - r + 1.4, x + r - 1.4, z - r + 1.4, z + r - 1.4], top - 9, 9, plain([0.4, 0.07, 0.08]), 0, host);
  }
}

/** The Queensboro Bridge: four towers 107 m over the water between two trusses, which fall away from each in a hollow curve; too far off to see through. */
export function bridge(kit: Kit): void {
  const [y, deck, top] = [RIVER.y, RIVER.y + 40, RIVER.y + 107];
  const steel = plain([0.36, 0.275, 0.225]);
  // The web of the trusses: openings nine metres square between the bars.
  const web = { ...slab([0.42, 0.32, 0.26], SLAB.picture, 9), storey: 9, wide: 0.7, tall: 0.72 };
  const host = [-1810, RIVER.shore, top] as const;
  const [first, last] = [RIVER.shore - 150, RIVER.far + 170];
  kit.box([-1822, -1798, first, last], deck, 9, steel, 0, host);
  const towers = [RIVER.shore - 6, RIVER.island[0] + 6, RIVER.island[1] - 6, RIVER.far + 6];
  towers.forEach((z, k) => {
    const [back, on] = [0.5 * (z - (towers[k - 1] ?? first)), 0.5 * ((towers[k + 1] ?? last) - z)];
    for (const x of [-1822, -1801]) {
      kit.box([x, x + 3, z - 4, z + 4], y, top + 6 - y, steel, 0, host, [0, 0, 2.6, 2.6]);
      // Two wedges, one on the other: the upper is steeper, as the chord is by the tower.
      const [low, high] = [deck + 9, deck + 27];
      kit.box([x, x + 1.6, z - back, z + on], low, high - low, web, ALL, host, [0, 0, 0.62 * back, 0.62 * on]);
      kit.box([x, x + 1.6, z - 0.38 * back, z + 0.38 * on], high, top - high, web, ALL, host, [0, 0, 0.38 * back - 3, 0.38 * on - 3]);
    }
    kit.box([-1822, -1798, z - 3, z + 3], top - 12, 5, steel, 0, host);
  });
}
