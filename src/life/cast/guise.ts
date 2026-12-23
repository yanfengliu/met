/** How one visitor looks: which parts they are put together from, their build, and the colours of skin, hair and clothes as real reflectances. No drawing library here. */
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
import { SHOES } from '../wear/shoes.js';
import type { ShoeName } from '../wear/shoes.js';

/** Numbers of the stuffs, in the fourth place of a slot's second colour: ../draw/material.ts gives each its own grain. */
export const STUFF = { cloth: 0, denim: 1, knit: 2, leather: 3, skin: 4, hair: 5, hard: 6 } as const;
export type Stuff = keyof typeof STUFF;
/** Texels a person has in the table of looks: two for each slot, then the eyes. */
export const LOOK = SLOTS * 2 + 2;

/** First colour, roughness, second colour (stitches, prints, soles) and stuff. */
export type Dye = readonly [first: string, rough: number, second: string, stuff: Stuff];

/** Skin and the blood that shows through it in lips and cheeks, from very light to very dark. */
export const SKINS = {
  pale: ['#d8ae97', '#bd7a6b'], fair: ['#cda087', '#b37062'], warm: ['#c0906f', '#a8644f'], olive: ['#b08560', '#975e49'],
  tan: ['#966847', '#824e3b'], brown: ['#77503a', '#683d31'], deep: ['#603f2e', '#56322a'], dark: ['#4a3125', '#452823'],
} as const;
export const HAIRS = {
  black: ['#14110f', '#2c2622'], dark: ['#2b1d14', '#54392a'], brown: ['#452e1e', '#78553a'], chestnut: ['#4b2d1d', '#7d5239'], sand: ['#7b5e3e', '#ab8a60'],
  blond: ['#a3835a', '#cfb488'], red: ['#6c3a21', '#9c6239'], grey: ['#807c78', '#b0aca7'], silver: ['#b1aea9', '#d3d1cc'], white: ['#cfccc6', '#e5e3de'],
} as const;
export const IRISES = { brown: '#4a3222', dark: '#2a1c14', hazel: '#5f4a31', green: '#525e45', blue: '#4f687b', grey: '#646e76' } as const;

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
  put('skin', [skin, 0.5, blood, 'skin']);
  put('hair', [hair, 0.48, tips, 'hair']);
  const { eyes, scale } = headFrame(figureOf(FACES[g.face].figure).body);
  out.set([...light(IRISES[g.iris]), 0.0315 * scale, 0, 0, eyes[1], 0], at + SLOTS * 8);
}

/** What the walk needs of these legs and shoes. */
export function shoeOf(g: Guise): Shoe {
  const { figure } = figureOf(FACES[g.face].figure).body, k = (figure.height / 1.76) * g.build.size;
  const ankle = Math.abs(figure.offsets[B.toe]?.[1] ?? 0.065) + 0.02;
  return { high: (ankle + SHOES[g.shoe].sole) * g.build.size, heel: 0.055 * k, ball: 0.135 * k };
}
/** From the hip joint to the ankle, metres. */
export function legOf(g: Guise): number {
  const { figure } = figureOf(FACES[g.face].figure).body;
  return (Math.abs(figure.offsets[B.shin]?.[1] ?? 0.4) + Math.abs(figure.offsets[B.foot]?.[1] ?? 0.4)) * g.build.size * g.build.legs;
}
export const heightOf = (g: Guise): number => figureOf(FACES[g.face].figure).body.figure.height * g.build.size;
