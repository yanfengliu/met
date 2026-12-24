/**
 * Picture frames of the Lehman Wing, each cut for its own picture: swept gilt ones, whose carved outline stands out at the corners and middles, round the
 * ring's pictures (interior-images.md #30 shows a row of them), flat-friezed Italian ones, and black Dutch and Spanish ones with a gilt edge. The Robert
 * Lehman Collection frames its pictures in old frames of these kinds; which kind each picture has here is a choice. A frame stands on a run's face, round a
 * canvas whose front is `lip` out of the wall.
 */
import { MAIN_FLOOR_Y } from '../frame.js';
import { skin } from './lehman-finish.js';
import type { Fit } from './lehman-fit.js';
import { HUNG, WALLS, type Hung } from './lehman-hang.js';
import { middleOf } from './lehman-room-plan.js';
import type { Run, Skin, V3 } from './lehman-run.js';
import type { P2 } from './poly.js';

export type FrameStyle = 'swept' | 'cassetta' | 'black' | 'leaf' | 'pierced' | 'slim' | 'galloon';

const gold = skin('gilt', '#cc9640', 1);
const deep = skin('gilt', '#8a5c28', 2);
const cut = skin('ornament', '#d3a04c', 2);
const swept = skin('ornament', '#d8a44c', 4);
const blue = skin('paint', '#2b3a44');
const black = skin('wood', '#1f1a17', 3);
/** The plain dark band woven or sewn round a tapestry. */
const galloon = skin('cloth', '#2c3036');

/**
 * A frame's section from the canvas's edge outward: out from the edge as a share of the border, out of the wall from the lip, the finish of the face beyond,
 * and whether the edge there sways with a swept frame's outline.
 */
type Section = readonly (readonly [number, number, Skin, boolean?])[];
const leafy: Section = [[0, 0, gold], [0.1, 0.007, cut], [0.18, -0.004, gold], [0.42, 0.005, swept], [0.86, 0.036, swept, true], [1, 0.006, deep, true]];
const SECTIONS: Readonly<Record<FrameStyle, Section>> = {
  swept: leafy,
  pierced: leafy,
  leaf: [[0, 0, gold], [0.08, 0.008, gold], [0.2, -0.002, cut], [0.42, 0.024, gold], [0.52, 0.028, cut], [0.84, 0.036, gold], [0.95, 0.005, deep]],
  cassetta: [[0, 0, gold], [0.14, 0.012, cut], [0.22, -0.002, blue], [0.68, 0, gold], [0.74, 0.02, cut], [0.93, 0.024, gold]],
  black: [[0, 0, gold], [0.12, 0.008, gold], [0.2, -0.004, black], [0.48, 0.016, black], [0.74, 0.03, black], [0.9, 0.012, black]],
  slim: [[0, 0, gold], [0.3, 0.012, gold], [0.8, 0.012, gold]],
  galloon: [[0, 0, galloon], [0.94, 0, galloon]],
};
/**
 * A swept outline, as #30's frames have it: a shell in the middle of each side and one by each corner, about as wide as the border. Points along half a side
 * of length `l`, from its middle (0) to the corner (1), and how far the edge stands out there as a share of the border `b`; never inside the plain edge.
 */
const swayed = (l: number, b: number): readonly P2[] => {
  const k = Math.min(b, l / 3) / l;
  return [[0.45 * k, 0.17], [1.15 * k, 0.03], [1 - 1.4 * k, 0.03], [1 - 0.6 * k, 0.18], [1, 0.12]];
};
/** The outline of 461695, broken by leaves all round. */
const BROKEN: readonly P2[] = [[0.09, 0.24], [0.26, 0.05], [0.44, 0.21], [0.63, 0.04], [0.82, 0.21], [1, 0.15]];
/** One row of a finish's lapping leaves across a face (lehman-surface.ts). */
const ROW = 0.0368;

export interface Cut {
  /** The canvas's middle along the run and its world height. */
  readonly s: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  /** The frame's width at the sides and at top and bottom. */
  readonly border: P2;
  readonly lip: number;
  readonly style: FrameStyle;
  /** The picture ends in a round arch: the corners over it are filled with gilding. */
  readonly arched?: boolean;
  /** How much brighter its gold is than the room's even light makes it: the wall's finish draws the pool round it, a frame has none. */
  readonly lit?: number;
}

export function pictureFrame(fit: Fit, run: Run, { s, y, w, h, border, lip, style, arched, lit = 1 }: Cut): void {
  const section = SECTIONS[style];
  const reach = Math.min(...border);
  const outline = (l: number): readonly P2[] | null => (style === 'swept' ? swayed(l, reach) : style === 'pierced' ? BROKEN : null);
  const sides = [outline(w / 2 + border[0]), outline(h / 2 + border[1])] as const;
  const carved = sides[0] !== null;
  // From the wall up the edge at the canvas, over the section, and back to the wall.
  const rings: { readonly e: number; readonly d: number; readonly sways: boolean }[] = [{ e: 0, d: 0, sways: false }, ...section.map(([e, d, , sways = false]) => ({ e, d: lip + d, sways }))];
  if (!carved) rings.push({ e: 1, d: Math.min(0.022, lip * 0.4), sways: false });
  rings.push({ e: 1, d: 0, sways: carved });
  const [rim, edge] = style === 'galloon' ? [galloon, galloon] : [gold, style === 'black' ? black : deep];
  const skins: Skin[] = [rim, ...section.map(([, , own]) => own), edge];
  // The canvas is overlapped by 4 mm, so no wall shows between.
  const [hw, hh] = [w / 2 - 0.004, h / 2 - 0.004];
  const corner = sides[0]?.at(-1)?.[1] ?? 0;
  const places = sides.map((half) => [...(half ?? [])].reverse().map(([t, o]): P2 => [-t, o]).concat(half ?? []));
  type Ring = (typeof rings)[number];
  /** Along a side (bottom, right, top, left, each from its left end as one goes round) and how far out from the picture's middle it is there. */
  const place = (k: number, ring: Ring, stop: P2): { readonly p: V3; readonly along: number } => {
    const out = ring.sways ? reach : 0;
    const x = hw + ring.e * border[0];
    const v = hh + ring.e * border[1];
    const along = stop[0] * ((k % 2 === 0 ? x : v) + corner * out);
    const far = (k % 2 === 0 ? v : x) + stop[1] * out;
    const px = k === 0 ? along : k === 1 ? far : k === 2 ? -along : -far;
    const py = k === 0 ? -far : k === 1 ? along : k === 2 ? far : -along;
    return { p: run.at(s + px, y + py, ring.d), along };
  };
  const plain: readonly P2[] = [[-1, corner], [1, corner]];
  // Each side's points on the ring before, for the next band to start from.
  const held: { readonly stops: readonly P2[]; readonly points: readonly ReturnType<typeof place>[] }[] = [];
  let girth = 0;
  for (let i = 0; i + 1 < rings.length; i++) {
    const [p, q] = [rings[i], rings[i + 1]];
    if (!p || !q) continue;
    const own = skins[i] ?? gold;
    const shown: Skin = { ...own, rgb: [own.rgb[0] * lit, own.rgb[1] * lit, own.rgb[2] * lit] };
    const wide = Math.hypot((q.e - p.e) * border[0], q.d - p.d);
    // Carving is placed by its own face: one row of leaves over it, or scrolls about its middle.
    const [inner, outer] = own === cut ? [0, ROW] : own === swept ? [-wide / 2, wide / 2] : [girth, girth + wide];
    for (let k = 0; k < 4; k++) {
      const stops = (p.sways || q.sways ? places[k % 2] : undefined) ?? plain;
      const last = held[k];
      const from = last?.stops === stops ? last.points : stops.map((t) => place(k, p, t));
      const to = stops.map((t) => place(k, q, t));
      held[k] = { stops, points: to };
      for (let j = 0; j + 1 < stops.length; j++) {
        const a = to[j];
        const b = to[j + 1];
        const c = from[j + 1];
        const e = from[j];
        if (a && b && c && e) fit.quad(a.p, b.p, c.p, e.p, shown, [a.along, outer], [b.along, outer], [c.along, inner], [e.along, inner]);
      }
    }
    girth += wide;
  }
  if (arched) spandrels(fit, run, s, y, hw, hh, lip);
}

/** Gilded corners over a round-arched panel: two plates whose lower edge follows the arch, a row of leaves along it. */
function spandrels(fit: Fit, run: Run, s: number, y: number, hw: number, hh: number, lip: number): void {
  const n = 7;
  const spring = hh - 0.012 - hw;
  // Its back stays before the canvas's face.
  const [front, back] = [lip + 0.012, lip - 0.005];
  const arc = (k: number, r: number): P2 => {
    const a = (k * Math.PI) / (2 * n);
    return [Math.min(hw, Math.cos(a) * r), Math.min(hh, spring + Math.sin(a) * r)];
  };
  for (const way of [-1, 1]) {
    type Corner = readonly [at: P2, d: number, place: P2];
    const face = (own: Skin, ...c: readonly [Corner, Corner, Corner, Corner]): void => {
      const [p, q, r, t] = way > 0 ? c : [c[3], c[2], c[1], c[0]];
      const at = ([[x, v], d]: Corner): V3 => run.at(s + way * x, y + v, d);
      fit.quad(at(p), at(q), at(r), at(t), own, p[2], q[2], r[2], t[2]);
    };
    for (let k = 0; k < n; k++) {
      const [p, q, bp, bq] = [arc(k, hw), arc(k + 1, hw), arc(k, hw + 0.03), arc(k + 1, hw + 0.03)];
      const [u, v] = [k, k + 1].map((i) => (i * Math.PI * hw) / (2 * n)) as [number, number];
      const flat = (at: P2): Corner => [at, front, at];
      face(cut, [p, front, [u, 0]], [bp, front, [u, ROW]], [bq, front, [v, ROW]], [q, front, [v, 0]]);
      face(gold, flat(bp), flat([hw, bp[1]]), flat([hw, bq[1]]), flat(bq));
      face(gold, [p, front, [u, 0]], [q, front, [v, 0]], [q, back, [v, 0.03]], [p, back, [u, 0.03]]);
    }
    face(gold, [[0, hh], front, [0, 0]], [[hw, hh], front, [hw, 0]], [[hw, hh], back, [hw, 0.03]], [[0, hh], back, [0, 0.03]]);
  }
}

/** How far out a frame's inner edge stands: just before the canvases' fronts, 10 mm off the wall and 50 mm thick; near the wall on an old frame shown empty. */
const LIP = { gallery: 0.067, collection: 0.067, frame: 0.03 } as const;

export function frameOf(fit: Fit, run: Run, s: number, y: number, h: Hung): void {
  if (h.style === null) return;
  pictureFrame(fit, run, { s, y, w: h.canvas[0], h: h.canvas[1], border: [(h.w - h.canvas[0]) / 2, (h.h - h.canvas[1]) / 2], lip: LIP[h.by], style: h.style, arched: h.arched ?? false, lit: /^(?:ring|link)/.test(h.wall) ? 1.3 : 1 });
}

/** The frames of the works on the walls whose name `on` accepts. Old frames shown empty are works themselves and are built with them. */
export function drawFrames(fit: Fit, on: (wall: string) => boolean): void {
  for (const h of HUNG) {
    const run = WALLS.get(h.wall);
    if (!run || h.by === 'frame' || !on(h.wall)) continue;
    fit.within(middleOf(h.wall));
    frameOf(fit, run, run.length / 2 + h.at, MAIN_FLOOR_Y + h.centre, h);
  }
}
