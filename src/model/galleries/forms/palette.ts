/**
 * What the galleries' works are made of, as the eye meets them: each material's own range of colours, its finish and the way it ages (./cast.ts). A record's
 * colour is the mean of a photograph's pixels, often greyed by the backdrop or the lamps, so only a hint of it is kept. Worker-safe.
 */
import type { Age, Paint } from './cast.js';

export type Stuff = 'marble' | 'limestone' | 'sandstone' | 'red stone' | 'grey stone' | 'dark stone' | 'schist' | 'alabaster' | 'jade' | 'bronze' | 'green bronze' | 'dark bronze' | 'gilt' | 'silver' | 'iron' | 'steel' | 'brass' | 'copper' | 'wood' | 'dark wood'
  | 'red wood' | 'pale wood' | 'black wood' | 'ivory' | 'terracotta' | 'clay' | 'porcelain' | 'black glaze' | 'glaze' | 'plaster' | 'lacquer' | 'glass' | 'cloth' | 'leather' | 'straw' | 'paint' | 'shell' | 'pewter' | 'etched steel' | 'blued steel';

type Row = readonly [hex: string, under: string, rough: number, metal: number, age: Age, keep: number];
const STUFF: Readonly<Record<Stuff, Row>> = {
  marble: ['#ddd6c8', '#a08c6c', 0.42, 0, 'stone', 0.25], limestone: ['#c9b993', '#85714f', 0.86, 0, 'stone', 0.4], sandstone: ['#b99d74', '#74593c', 0.9, 0, 'stone', 0.45], 'red stone': ['#a86f56', '#5f3a2c', 0.88, 0, 'stone', 0.4],
  'grey stone': ['#8d8a80', '#524c42', 0.8, 0, 'stone', 0.45], 'dark stone': ['#4a4844', '#2a2724', 0.42, 0, 'stone', 0.35], schist: ['#5f635f', '#35332e', 0.62, 0, 'stone', 0.4], alabaster: ['#e2d3b4', '#b08e5e', 0.34, 0, 'stone', 0.35],
  jade: ['#a9b795', '#6b7a55', 0.28, 0, 'glaze', 0.5], bronze: ['#6e4e33', '#2c2620', 0.4, 0.72, 'bronze', 0.3], 'green bronze': ['#5b6a4e', '#8fb09a', 0.62, 0.38, 'bronze', 0.4], 'dark bronze': ['#4c4a3d', '#75806c', 0.44, 0.62, 'bronze', 0.35], gilt: ['#d3a24a', '#5e3a22', 0.4, 0.82, 'gilt', 0.25],
  silver: ['#cfcdc6', '#5a5650', 0.24, 0.92, 'steel', 0.2], iron: ['#4a4746', '#5e4232', 0.62, 0.55, 'steel', 0.3], steel: ['#a2a4a6', '#4b4844', 0.28, 0.92, 'steel', 0.2], brass: ['#b8914c', '#54401f', 0.32, 0.88, 'steel', 0.3], copper: ['#a4623e', '#4c2b1d', 0.36, 0.86, 'steel', 0.3],
  wood: ['#74502f', '#382214', 0.6, 0, 'wood', 0.45], 'dark wood': ['#4b3223', '#22160f', 0.46, 0, 'wood', 0.4], 'red wood': ['#4d2817', '#2b120a', 0.51, 0, 'wood', 0.31], 'pale wood': ['#b98f5e', '#6f4e2f', 0.6, 0, 'wood', 0.45],
  'black wood': ['#3a2e27', '#5f4631', 0.42, 0, 'wood', 0.3], ivory: ['#e3d2ab', '#8d6a3c', 0.4, 0, 'stone', 0.35], terracotta: ['#b97a53', '#7e4a30', 0.82, 0, 'clay', 0.4], clay: ['#ab8460', '#6d4f38', 0.84, 0, 'clay', 0.5],
  porcelain: ['#e9ebe6', '#b9c0ba', 0.16, 0, 'glaze', 0.3], 'black glaze': ['#26211f', '#8d5236', 0.26, 0, 'glaze', 0.2], glaze: ['#8a9a80', '#4f5a45', 0.2, 0, 'glaze', 0.7], plaster: ['#e4ddcf', '#a89a80', 0.88, 0, 'stone', 0.3],
  lacquer: ['#7a241c', '#2a1411', 0.2, 0, 'glaze', 0.45], glass: ['#a9c4bc', '#7fa098', 0.08, 0.05, 'plain', 0.6], cloth: ['#8a5548', '#5a372e', 0.94, 0, 'cloth', 0.75], leather: ['#6a4630', '#33211a', 0.6, 0, 'wood', 0.5], straw: ['#bf9c62', '#7a5c33', 0.9, 0, 'cloth', 0.5],
  // Steel etched and gilt all over, as the suits of 1600 are, and steel blued by heat.
  'etched steel': ['#7b6f58', '#3a332a', 0.44, 0.68, 'steel', 0.2], 'blued steel': ['#454a55', '#1f2126', 0.36, 0.78, 'steel', 0.15],
  paint: ['#a8463a', '#8a6a4a', 0.55, 0, 'paint', 0.7], shell: ['#e6ddcc', '#b7a58c', 0.24, 0, 'glaze', 0.3], pewter: ['#8f918f', '#55534f', 0.42, 0.75, 'steel', 0.25],
};

const channels = (hex: string): [number, number, number] => {
  const v = Number.parseInt(hex.slice(1), 16);
  return [(v >>> 16) & 255, (v >>> 8) & 255, v & 255];
};
const hexOf = (c: readonly number[]): string => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
/** A colour between two, `t` of the way. */
export const between = (a: string, b: string, t: number): string => { const p = channels(a), q = channels(b); return hexOf(p.map((v, i) => v + ((q[i] ?? v) - v) * t)); };
export const lit = (hex: string, k: number): string => hexOf(channels(hex).map((v) => v * k));

/** A material's paint for a work whose record's colour is `sample`. Lightness follows the sample farther than hue does. */
export function paintOf(stuff: Stuff, sample?: string, seed = 0): Paint {
  const [hex, under, rough, metal, age, keep] = STUFF[stuff], own = 1 + 0.05 * Math.sin(seed * 12.9898);
  if (sample === undefined) return { hex: lit(hex, own), under, rough, metal, age };
  const c = channels(hex), s = channels(sample), light = (v: readonly [number, number, number]): number => 0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2];
  const k = Math.max(0.78, Math.min(1.24, 1 + 0.6 * (light(s) / Math.max(20, light(c)) - 1)));
  // The sample's hue at the material's own lightness.
  const scale = light(c) / Math.max(12, light(s)), hue = s.map((v) => v * scale);
  return { hex: hexOf(c.map((v, i) => (v + ((hue[i] ?? v) - v) * keep * 0.7) * k * own)), under: between(under, sample, keep * 0.3), rough, metal, age };
}
/** A painted or dyed part in a colour of its own. */
export const painted = (hex: string, under = '#8a6a4a', rough = 0.6): Paint => ({ hex, under, rough, metal: 0, age: 'paint' });
export const PLAIN_DARK: Paint = { hex: '#2b2623', under: '#1a1614', rough: 0.6, metal: 0, age: 'plain' };
