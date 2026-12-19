/**
 * The etched bands' ornament, drawn by code when the page loads (never from a photograph): one small single-channel tile that every armour shares
 * (src/viewer/detail-pattern.ts reads it). Its value is how bright the steel is left, in linear light: 1 where the figure stands in polished steel,
 * 0.34 on the bitten ground and 0.18 in the lines; the ground between the figures is hatched with fine lines, as etched grounds are, so that it reads
 * dark. The tile runs along a band
 * (u, one repeat = two band widths, so that it wraps) and across it (v), in four blocks of rows: the running vine scroll of the wide bands, the
 * interlace of the narrow ones, a roundel medallion with a head in profile (in the first band width of the repeat) and a standing figure (over
 * the whole repeat, its head toward the end). Each shape is a distance field, its edge smoothed over one texel.
 * The bytes are the same on every load and every machine: the drawing uses only +, −, ×, ÷ and square roots (each correctly rounded), no sine,
 * no randomness, no clock; curves are parabolas and circles.
 */
import { fieldMotifs } from './field.js';
import { FIELD_CELL, FIELD_TONES } from './field-cell.js';

/** The tile's size: texels along one repeat, texels across one block, and the blocks. */
export const ORNAMENT_ALONG = 256;
export const ORNAMENT_ACROSS = 128;
export const ORNAMENT_KINDS = 7;
/** The running kinds (0 to 3) are drawn at half the tile's size and filled out to it, as they were drawn before the field asked for more. */
const DRAWN = 2;
/** The running kinds' size as drawn (`runningOrnaments`): texels along one repeat and across one block. */
export const RUNNING_ALONG = ORNAMENT_ALONG / DRAWN;
export const RUNNING_ACROSS = ORNAMENT_ACROSS / DRAWN;
/** The values the material reads: figure, ground and line. */
const FIGURE = 1;
const GROUND = 0.34;
const LINE = 0.18;

/** A sine-like wave of period 1 from parabolas: 0 at 0, 1 at 0.25, 0 at 0.5, −1 at 0.75. */
function wave(p: number): number {
  const f = p - Math.floor(p);
  const q = f < 0.5 ? 2 * f : 2 * f - 1;
  return (f < 0.5 ? 1 : -1) * 4 * q * (1 - q);
}

/** The wave's slope. */
function slope(p: number): number {
  const f = p - Math.floor(p);
  const q = f < 0.5 ? 2 * f : 2 * f - 1;
  return (f < 0.5 ? 1 : -1) * 8 * (1 - 2 * q);
}

/** Distance from (u, v) to the curve v = c + a·wave(u / period), first order, minus half the stroke `w`. */
function strand(u: number, v: number, c: number, a: number, period: number, w: number): number {
  const y = c + a * wave(u / period);
  const dy = (a * slope(u / period)) / period;
  return Math.abs(v - y) / Math.sqrt(1 + dy * dy) - w / 2;
}

/** Signed distance to a disc. */
function disc(u: number, v: number, cu: number, cv: number, r: number): number {
  const du = u - cu;
  const dv = v - cv;
  return Math.sqrt(du * du + dv * dv) - r;
}

/** Signed distance to an ellipse's inside, roughly: its radii `ru` and `rv`. */
function oval(u: number, v: number, cu: number, cv: number, ru: number, rv: number): number {
  const du = (u - cu) / ru;
  const dv = (v - cv) / rv;
  return (Math.sqrt(du * du + dv * dv) - 1) * Math.min(ru, rv);
}

/** Signed distance to a ring of radius r and stroke w, open where (u − cu)·gu + (v − cv)·gv > the opening's reach. */
function scroll(u: number, v: number, cu: number, cv: number, r: number, w: number, gu: number, gv: number, reach: number): number {
  const du = u - cu;
  const dv = v - cv;
  const ring = Math.abs(Math.sqrt(du * du + dv * dv) - r) - w / 2;
  const gap = du * gu + dv * gv - reach;
  return Math.max(ring, -gap);
}

/** A leaf: a lens with its axis along (cu, cv) + t·(eu, ev), half length `l` and half width `h`; (eu, ev) is a unit vector. */
function leaf(u: number, v: number, cu: number, cv: number, eu: number, ev: number, l: number, h: number): number {
  const du = u - cu;
  const dv = v - cv;
  const x = (du * eu + dv * ev) / l;
  const y = (-du * ev + dv * eu) / h;
  return (Math.abs(y) - (1 - x * x)) * h * 0.5;
}

/** A rosette: a round heart and six petals about it. */
function rosette(u: number, v: number, cu: number, cv: number, r: number): number {
  let d = disc(u, v, cu, cv, r * 0.42);
  // The six petals at 60° steps: cos and sin of k·60° are 1, 0.5 and √3 / 2, with their signs.
  const H = 0.8660254037844386;
  for (const [eu, ev] of [
    [1, 0],
    [0.5, H],
    [-0.5, H],
    [-1, 0],
    [-0.5, -H],
    [0.5, -H],
  ] as const) {
    d = Math.min(d, disc(u, v, cu + eu * r * 0.68, cv + ev * r * 0.68, r * 0.32));
  }
  return d;
}

/** The repeat periodic: the nearest copy of a feature at u + k·2. */
function near(u: number, at: number): number {
  let d = u - at;
  d -= 2 * Math.floor(d / 2 + 0.5);
  return at + d;
}

/** The border: two lines each side, a bright fillet between; the value at `v` and how much of the texel it covers. */
function border(v: number, t: number): { value: number; cover: number } {
  const m = Math.min(v, 1 - v);
  const line = (a: number, b: number): number => Math.max(0, Math.min(1, Math.min(m - a, b - m) / t + 0.5));
  const outer = line(0.012, 0.036);
  const inner = line(0.07, 0.088);
  if (m < 0.088 + t) {
    const value = FIGURE + (LINE - FIGURE) * Math.max(outer, inner);
    return { value, cover: m < 0.088 ? 1 : Math.max(outer, inner) };
  }
  return { value: GROUND, cover: 0 };
}

/** The hatched ground: fine lines aslant, sixteen to the band width, each two-fifths of its pitch. */
function hatch(u: number, v: number): number {
  const x = (u + v) * 16;
  const f = x - Math.floor(x);
  const cover = Math.max(0, Math.min(1, (0.2 - Math.abs(f - 0.5)) / 0.12 + 0.5));
  return GROUND + (LINE - GROUND) * cover;
}

/** The wide bands' running vine scroll at (u, v), u in band widths along, v across: the figure's signed distance. */
function vine(u: number, v: number): number {
  // The stem: one wave to the repeat, crest at u = 0.5, trough at 1.5.
  let d = strand(u, v, 0.5, 0.2, 2, 0.12);
  // In the bay under each crest a scroll curling out of the stem round a rosette, with a leaf either side; the same over each trough, turned.
  for (const [cu, cv, s] of [
    [0.6, 0.34, 1],
    [1.6, 0.66, -1],
  ] as const) {
    const at = near(u, cu);
    d = Math.min(d, scroll(at, v, cu, cv, 0.18, 0.09, 0.70710678, 0.70710678 * s, 0.05));
    d = Math.min(d, rosette(at, v, cu, cv, 0.14));
    d = Math.min(d, leaf(at, v, cu - 0.31, cv - 0.04 * s, 0.81915204, -0.57357644 * s, 0.2, 0.09));
    d = Math.min(d, leaf(at, v, cu + 0.34, cv - 0.08 * s, 0.57357644, 0.81915204 * s, 0.19, 0.085));
    // A bud in the corner the scroll leaves.
    d = Math.min(d, disc(at, v, cu + 0.37, cv + 0.18 * s, 0.06));
    // A pair of small leaves lying along the stem over the crest, on its outer side.
    d = Math.min(d, leaf(at, v, cu - 0.33, cv + 0.48 * s, 0.96592583, 0.25881905 * s, 0.14, 0.06));
    d = Math.min(d, leaf(at, v, cu + 0.1, cv + 0.48 * s, 0.96592583, -0.25881905 * s, 0.14, 0.06));
  }
  // Leaves springing from the stem where it crosses the middle, one to each side, and a tendril curling into the space over each.
  for (const [cu, cv, s] of [
    [0.04, 0.6, 1],
    [1.04, 0.4, -1],
  ] as const) {
    const at = near(u, cu);
    d = Math.min(d, leaf(at, v, cu + 0.04, cv + 0.08 * s, 0.57357644, 0.81915204 * s, 0.2, 0.085));
    d = Math.min(d, leaf(at, v, cu - 0.14, cv - 0.18 * s, -0.81915204, -0.57357644 * s, 0.18, 0.075));
    d = Math.min(d, scroll(at, v, cu - 0.2, cv + 0.15 * s, 0.1, 0.06, -0.70710678, 0.70710678 * s, 0.02));
    d = Math.min(d, disc(at, v, cu - 0.2, cv + 0.15 * s, 0.045));
  }
  return d;
}

/** The narrow bands' interlace: two strands in antiphase, one wave a band width, crossing over and under in turn, a dot in each eye. */
function interlace(u: number, v: number): number {
  const a = strand(u, v, 0.5, 0.26, 1, 0.15);
  const b = strand(u, v, 0.5, -0.26, 1, 0.15);
  // At the crossings (u = 0, 0.5, 1, 1.5) the strand passing under is cut back on either side of the one over it.
  const phase = u * 2 - Math.floor(u * 2 + 0.5);
  const crossing = Math.abs(phase) < 0.25;
  const first = Math.floor(u * 2 + 0.5) % 2 === 0;
  let d: number;
  if (crossing) d = first ? Math.min(a, Math.max(b, -(a - 0.035))) : Math.min(b, Math.max(a, -(b - 0.035)));
  else d = Math.min(a, b);
  for (const cu of [0.25, 0.75, 1.25, 1.75]) d = Math.min(d, disc(near(u, cu), v, cu, 0.5, 0.07));
  return d;
}

/** The cosines of k × 22.5°, k = 0 to 15, for the roundel's beads. */
const COS16 = [1, 0.92387953, 0.70710678, 0.38268343, 0, -0.38268343, -0.70710678, -0.92387953, -1, -0.92387953, -0.70710678, -0.38268343, 0, 0.38268343, 0.70710678, 0.92387953];

/** A roundel in the first band width of the repeat: a moulded ring, a ring of beads, and inside a head and shoulders in profile, facing along. */
function roundel(u: number, v: number): number {
  if (u > 1) return 1;
  const r = Math.sqrt((u - 0.5) * (u - 0.5) + (v - 0.5) * (v - 0.5));
  let d = Math.abs(r - 0.4) - 0.03;
  for (let k = 0; k < 16; k++) d = Math.min(d, disc(u, v, 0.5 + 0.335 * (COS16[k] ?? 0), 0.5 + 0.335 * (COS16[(k + 12) % 16] ?? 0), 0.018));
  if (r < 0.3) {
    // The bust: the head, the nose and chin standing forward, the neck and the shoulders cut by the ring.
    let bust = oval(u, v, 0.49, 0.6, 0.1, 0.115);
    bust = Math.min(bust, disc(u, v, 0.595, 0.585, 0.022));
    bust = Math.min(bust, disc(u, v, 0.565, 0.51, 0.03));
    bust = Math.min(bust, oval(u, v, 0.49, 0.45, 0.055, 0.07));
    bust = Math.min(bust, Math.max(oval(u, v, 0.47, 0.27, 0.22, 0.15), r - 0.29));
    d = Math.min(d, bust);
  }
  return d;
}

/** The distance from (u, v) to the segment from (u0, v0) to (u1, v1), less `r`: a stroke of half width `r`. */
function segment(u: number, v: number, u0: number, v0: number, u1: number, v1: number, r: number): number {
  const du = u1 - u0;
  const dv = v1 - v0;
  const t = Math.max(0, Math.min(1, ((u - u0) * du + (v - v0) * dv) / (du * du + dv * dv)));
  // Not Math.hypot, which the language lets each engine round its own way: the square root is rounded correctly everywhere.
  const eu = u - u0 - t * du;
  const ev = v - v0 - t * dv;
  return Math.sqrt(eu * eu + ev * ev) - r;
}

/**
 * A standing figure over the repeat, its head toward u = 2, as the Virtues etched at the head of a breastplate's middle band stand: the head on
 * its neck, the shoulders, the body drawn in at the waist and the robe flaring to its hem over the feet, one arm hanging to the hip and the other
 * raised to a staff, on a plinth.
 */
function figure(u: number, v: number): number {
  const x = v - 0.5;
  let d = disc(u, v, 1.7, 0.5, 0.1);
  d = Math.min(d, Math.max(Math.abs(x) - 0.045, Math.max(1.48 - u, u - 1.64)));
  if (u > 0.2 && u < 1.52) {
    const half = u > 1.05 ? 0.1 + ((u - 1.05) / 0.45) * 0.09 : 0.1 + ((1.05 - u) / 0.85) * 0.13;
    d = Math.min(d, Math.max(Math.abs(x) - half, Math.max(0.2 - u, u - 1.52)));
  }
  d = Math.min(d, segment(u, v, 1.44, 0.68, 1.0, 0.77, 0.045));
  d = Math.min(d, segment(u, v, 1.44, 0.32, 1.74, 0.2, 0.045));
  d = Math.min(d, segment(u, v, 0.12, 0.17, 1.96, 0.17, 0.025));
  d = Math.min(d, oval(u, v, 0.16, 0.43, 0.045, 0.055));
  d = Math.min(d, oval(u, v, 0.16, 0.57, 0.045, 0.055));
  d = Math.min(d, Math.max(Math.abs(x) - 0.38, Math.abs(u - 0.07) - 0.045));
  return d;
}

/** The robe's folds: dark lines down the figure from the waist to the hem. */
function folds(u: number, v: number): number {
  if (u < 0.24 || u > 1.02) return 1;
  const spread = (1.05 - u) / 0.85;
  return Math.min(Math.abs(v - 0.5), Math.abs(Math.abs(v - 0.5) - 0.05 - 0.07 * spread)) - 0.008;
}

/** The first of the two blocks of the tile that hold the field's four motifs (./field.ts). */
export const FIELD_BLOCK = 5;
/** The scales' arch: how far a tongue's round end runs ahead of its sides, in tongues (one along unit). */
export const SCALE_ARCH = 0.3;
/** The share of each tongue that is etched lunette, under its arch: kind 5 (rows and rays, alternating with the polished) and kind 6 (lapping). */
export const SCALE_ETCHED = [0.22, 0.14] as const;
/** The scales' tones: the etched lunette, the polished tongue and the fine line along its arch, half `SCALE_LINE` of a tongue wide. */
export const SCALE_TONES = { lunette: 0.7, polished: 0.98, line: 0.35 } as const;
export const SCALE_LINE = 0.012;
/** The share of [0, t] where fract lies in [a, a + width]: a periodic pulse's integral, whose difference over a box is the box's share of it. */
export function pulse(t: number, a: number, width: number): number {
  const f = t - Math.floor(t);
  return Math.floor(t) * width + Math.max(0, Math.min(width, f - a));
}
/** The share of a box `w` wide centred on `t` where fract lies in [a, a + width]: an exact box filter of the periodic pulse. */
export function box(t: number, w: number, a: number, width: number): number {
  return (pulse(t + 0.5 * w, a, width) - pulse(t - 0.5 * w, a, width)) / w;
}
/** A tongue's relief, 0 to 1, from its arch (fract `s` at `etched`) to its end, rounder toward its band's middle (`r` 1 there). */
export function tongue(s: number, etched: number, r: number): number {
  const t = Math.max(0, Math.min(1, (s - Math.floor(s) - etched) / (1 - etched)));
  return Math.sin(Math.PI * t) * (0.4 + 0.6 * r);
}

/**
 * Scales (kinds 5 and 6; 35739, DT271714): tongues lapping one another along their band, one along unit apart, their round ends toward the lower
 * along; across, 0 to 1 over the band. Each is an etched lunette under its arch (a share `etched` of it),
 * then polished steel, a fine dark line along its arch. `fw` is a pixel's span in those units, over which each edge is box-filtered exactly
 * (`box`). The patterned material draws the same from the band's place, never from the tile
 * (src/viewer/detail-pattern.ts `detailScales`): the tile's rows give its means.
 */
export function scalesAt(u: number, v: number, fw: number, etched: number): { value: number; height: number } {
  const x = 2 * v - 1;
  const r = Math.sqrt(Math.max(1e-4, 1 - x * x));
  const s = u + SCALE_ARCH * r;
  const w = Math.max(fw, 1e-5);
  const polished = box(s, w, etched, 1 - etched);
  const line = box(s, w, etched - SCALE_LINE, 2 * SCALE_LINE);
  const tone = SCALE_TONES.lunette + (SCALE_TONES.polished - SCALE_TONES.lunette) * polished;
  return { value: tone + (SCALE_TONES.line - tone) * line, height: tongue(s, etched, r) };
}

/**
 * The running kinds (0 to 3) as drawn, `RUNNING_ALONG` × `RUNNING_ACROSS` values a kind, row by row, kind by kind, one texel across (in band widths)
 * the width over which an edge is smoothed: in bytes, the tile of 22973's and 22874's landing (./ornament.test.ts holds it), which `ornamentTile`
 * fills out to its own size.
 */
export function runningOrnaments(): Float64Array {
  const along = RUNNING_ALONG;
  const across = RUNNING_ACROSS;
  const t = 1 / across;
  const shapes = [vine, interlace, roundel, figure];
  const drawn = new Float64Array(along * across * 4);
  for (let kind = 0; kind < 4; kind++) {
    const shape = shapes[kind] ?? vine;
    for (let y = 0; y < across; y++) {
      const v = (y + 0.5) / across;
      for (let x = 0; x < along; x++) {
        const u = ((x + 0.5) / along) * 2;
        const edge = border(v, t);
        let value = edge.value;
        if (edge.cover < 1) {
          const d = shape(u, v);
          // The figure, the fine line that outlines it, and the hatched ground about it.
          const inside = Math.max(0, Math.min(1, 0.5 - d / t));
          const outline = Math.max(0, Math.min(1, 0.5 - Math.abs(d - 0.02) / t)) * (1 - inside);
          const ground = hatch(u, v);
          let worked = ground + (FIGURE - ground) * inside;
          worked += (LINE - worked) * outline;
          if (kind === 3) worked += (LINE - worked) * Math.max(0, Math.min(1, 0.5 - folds(u, v) / t)) * inside;
          value = worked + (edge.value - worked) * edge.cover;
        }
        drawn[(kind * across + y) * along + x] = value;
      }
    }
  }
  return drawn;
}

/** The tile's bytes: `ORNAMENT_ALONG` × `ORNAMENT_ACROSS` × `ORNAMENT_KINDS` values, row by row, block by block. */
export function ornamentTile(): Uint8Array {
  const data = new Uint8Array(ORNAMENT_ALONG * ORNAMENT_ACROSS * ORNAMENT_KINDS);
  const put = (kind: number, x: number, y: number, value: number): void => {
    data[(kind * ORNAMENT_ACROSS + y) * ORNAMENT_ALONG + x] = Math.round(Math.max(0, Math.min(1, value)) * 255);
  };
  // The running kinds, drawn at half size and filled out.
  const along = RUNNING_ALONG;
  const across = RUNNING_ACROSS;
  const running = runningOrnaments();
  for (let kind = 0; kind < 4; kind++) {
    const small = running.subarray(kind * along * across, (kind + 1) * along * across);
    // Filled out by halves: each texel the mean of the drawn texels about its middle (wrapping along, held at the band's edges across).
    for (let y = 0; y < ORNAMENT_ACROSS; y++) {
      const sy = Math.min(across - 1, Math.max(0, (y + 0.5) / DRAWN - 0.5));
      const y0 = Math.floor(sy);
      const y1 = Math.min(across - 1, y0 + 1);
      const fy = sy - y0;
      for (let x = 0; x < ORNAMENT_ALONG; x++) {
        const sx = (x + 0.5) / DRAWN - 0.5;
        const x0 = Math.floor(sx);
        const fx = sx - x0;
        const a0 = (x0 + along) % along;
        const a1 = (x0 + 1 + along) % along;
        const top = (small[y0 * along + a0] ?? 0) * (1 - fx) + (small[y0 * along + a1] ?? 0) * fx;
        const bottom = (small[y1 * along + a0] ?? 0) * (1 - fx) + (small[y1 * along + a1] ?? 0) * fx;
        put(kind, x, y, top * (1 - fy) + bottom * fy);
      }
    }
  }
  // The field's motifs (./field.ts), two to a block from `FIELD_BLOCK`, in the scales' blocks, which they, drawn from their place, never read;
  // the field's own block the steel's ground, which keeps the motifs' mipmaps from the figure's block.
  const motifs = fieldMotifs();
  for (let y = 0; y < ORNAMENT_ACROSS; y++) {
    for (let x = 0; x < ORNAMENT_ALONG; x++) {
      put(4, x, y, FIELD_TONES.ground);
      for (const m of [0, 1, 2, 3]) if (x < FIELD_CELL) put(FIELD_BLOCK + (m >> 1), (m & 1) * FIELD_CELL + x, y, motifs[m]?.[y * FIELD_CELL + x] ?? FIELD_TONES.ground);
    }
  }
  return data;
}

/** The share of a block's inner field (between the borders) that the figure covers: for the check that the ornament is packed. */
export function ornamentCover(kind: number): number {
  const data = ornamentTile();
  let inside = 0;
  let all = 0;
  for (let y = 0; y < ORNAMENT_ACROSS; y++) {
    const v = (y + 0.5) / ORNAMENT_ACROSS;
    if (v < 0.1 || v > 0.9) continue;
    for (let x = 0; x < ORNAMENT_ALONG; x++) {
      all++;
      if ((data[(kind * ORNAMENT_ACROSS + y) * ORNAMENT_ALONG + x] ?? 0) > 0.9 * 255) inside++;
    }
  }
  return inside / Math.max(1, all);
}
