/** How one visitor looks: which parts they are put together from, their build, and the colours of skin, hair and clothes as real reflectances. No drawing library here. */
import { SHORT, facePoint } from '../body/face.js';
import { EYE_X, opening } from '../body/features.js';
import { headFrame } from '../body/head.js';
import { SLOT, SLOTS } from '../draw/slots.js';
import type { Slot } from '../draw/slots.js';
import type { Shoe } from '../rig/gait.js';
import { B } from '../rig/skeleton.js';
import type { Build } from '../rig/skin.js';
import type { Manner } from '../rig/pose.js';
import { figureOf } from '../wear/figures.js';
import { FACES } from './faces.js';
import type { FaceName } from './faces.js';
import { rimFit } from '../wear/rims.js';
import { SHOES } from '../wear/shoes.js';
import type { ShoeName } from '../wear/shoes.js';

/** Numbers of the stuffs, in the fourth place of a slot's second colour: ../draw/material.ts gives each its own grain. */
export const STUFF = { cloth: 0, denim: 1, knit: 2, leather: 3, skin: 4, hair: 5, hard: 6 } as const;
export type Stuff = keyof typeof STUFF;
/** Texels a person has in the table of looks: two for each slot, then the eyes, fitted lenses, profile in the sun and lid shapes. */
export const LOOK = SLOTS * 2 + 6;

/** First colour, roughness, second colour (stitches, prints, soles) and stuff. */
export type Dye = readonly [first: string, rough: number, second: string, stuff: Stuff];

/** Skin and the blood that shows through it in lips and cheeks, from very light to very dark. Foreheads in a photograph of the museum's roof (45 in docs/research/exterior-images.md) send back 1.6 times as much red as green and 1.9 times as much as blue; the page's film curve pales what the sun lights, so the skins themselves are a little fuller than that. */
export const SKINS = {
  pale: ['#c09b86', '#b96c5c'], fair: ['#b8917a', '#ae6252'], warm: ['#b0866c', '#a35a47'], olive: ['#a47e65', '#945643'],
  tan: ['#906851', '#814837'], brown: ['#76523e', '#69392c'], deep: ['#604132', '#572f27'], dark: ['#4c342a', '#472721'],
} as const;
export const HAIRS = {
  black: ['#14110f', '#2c2622'], dark: ['#2b1d14', '#54392a'], brown: ['#3d2b1f', '#69503b'], chestnut: ['#45301f', '#6f4e37'], sand: ['#6f5b3f', '#9d8763'],
  blond: ['#a3835a', '#cfb488'], red: ['#6c3a21', '#9c6239'], grey: ['#5d5a56', '#8a8681'], silver: ['#716e6a', '#9d9994'], white: ['#8b8882', '#b1ada6'],
} as const;
export const IRISES = { brown: '#3d2a1d', dark: '#241812', hazel: '#4a3a28', green: '#3f4836', blue: '#3c4d5a', grey: '#4a5156' } as const;

export interface Guise {
  readonly face: FaceName;
  readonly skin: keyof typeof SKINS;
  readonly hair: keyof typeof HAIRS;
  readonly iris: keyof typeof IRISES;
  readonly build: Build;
  readonly manner: Manner;
  readonly shoe: ShoeName;
  /** Names of parts (./parts.ts), at most ten. */
  readonly parts: readonly string[];
  readonly dyes: Readonly<Partial<Record<Slot, Dye>>>;
}

const linear = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
/** A written colour as linear light. */
export function light(hex: string): readonly [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [linear((n >> 16) / 255), linear(((n >> 8) & 255) / 255), linear((n & 255) / 255)];
}

/** Writes a person's row of colours: `LOOK` texels of four numbers. */
export function writeLook(g: Guise, out: Float32Array, at: number): void {
  const put = (slot: Slot, [first, rough, second, stuff]: Dye): void => {
    out.set([...light(first), rough, ...light(second), STUFF[stuff]], at + SLOT[slot] * 8);
  };
  const plain: Dye = ['#808080', 0.8, '#404040', 'cloth'];
  for (const slot of Object.keys(SLOT) as Slot[]) put(slot, g.dyes[slot] ?? plain);
  const [skin, blood] = SKINS[g.skin], [hair, tips] = HAIRS[g.hair];
  // The same description shapes the fine relief and the larger creases in body/features.ts.
  const face = FACES[g.face].face;
  const { age, young, fine } = face;
  put('skin', [skin, 0.52 + 0.17 * age - 0.07 * young - 0.02 * fine, blood, 'skin']);
  put('hair', [hair, 0.48, tips, 'hair']);
  const { eyes, scale } = headFrame(figureOf(FACES[g.face].figure).body);
  // The pupil height is already in the profile below. Send the two lid heights
  // in sheet coordinates and the vertical scale below the pupils (body/head.ts).
  out.set([...light(IRISES[g.iris]), (EYE_X * scale) / 1000, ...opening(face), 1 - SHORT * young, (face.smile - 1) * 3], at + SLOTS * 8);
  // A dark pair already has solid lenses. The shader needs only clear ones.
  const pair = g.parts.includes('glasses.clear.' + g.face) ? 'clear' : g.parts.includes('glasses.round.' + g.face) ? 'round' : undefined;
  const lens = at + SLOTS * 8 + 8;
  if (pair) {
    const { wide, tall, front, power } = rimFit(pair, FACES[g.face].face);
    out.set([wide, tall, eyes[2] + front * scale / 1000, power], lens);
  } else out.fill(0, lens, lens + 4);
  // Match the shadow to this nose, in the millimetres of body/face.ts.
  const { high, front, ridge } = noseOf(g.face);
  out.set([eyes[1], eyes[2], 1000 / scale, face.noseWide, face.balance, high, front, ridge], lens + 4);
  out.set([face.cornerRise, face.balance, face.lidFold, face.young], lens + 12);
}

type Profile = { high: number; front: number; ridge: number };
const profiles = new Map<FaceName, Profile>();

// Sample each of the ten portraits once. The bridge is two rows below
// the eyes. Search the tip independently of the length or turn of the
// nose and put the centre of its shadow just under the skin.
function noseOf(name: FaceName): Profile {
  const known = profiles.get(name);
  if (known) return known;
  const { face } = FACES[name], point = new Float64Array(3);
  facePoint(27, 0, face, point, 'skin');
  const shape = { high: 0, front: 0, ridge: point[2] ?? 0 };
  for (let row = 30; row <= 36; row += 0.125) {
    facePoint(row, 0, face, point, 'skin');
    const depth = point[2] ?? 0;
    if (depth > shape.front) {
      shape.high = point[1] ?? 0;
      shape.front = depth;
    }
  }
  shape.front -= 0.07;
  profiles.set(name, shape);
  return shape;
}

/** What the walk needs of these legs and shoes. */
export function shoeOf(g: Guise): Shoe {
  const { figure } = figureOf(FACES[g.face].figure).body, k = (figure.height / 1.76) * g.build.size;
  const ankle = Math.abs(figure.offsets[B.toe]?.[1] ?? 0.065) + 0.02;
  return { high: (ankle + SHOES[g.shoe].sole) * g.build.size, heel: 0.055 * k, ball: 0.135 * k, highTop: g.shoe === 'boot' };
}
/** From the hip joint to the ankle, metres. */
export function legOf(g: Guise): number {
  const { figure } = figureOf(FACES[g.face].figure).body;
  return (Math.abs(figure.offsets[B.shin]?.[1] ?? 0.4) + Math.abs(figure.offsets[B.foot]?.[1] ?? 0.4)) * g.build.size * g.build.legs;
}
export const heightOf = (g: Guise): number => figureOf(FACES[g.face].figure).body.figure.height * g.build.size;
