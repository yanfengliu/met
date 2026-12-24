/**
 * Puts a roof together: decks, slopes, hipped and gabled roofs, lanterns and the walls that hold them, as one geometry painted face by face with
 * ./fabric.ts's covers. Every part is closed, as src/model/closure.test.ts holds, and parts meet rather than run through each other. Metres, in the
 * world frame of docs/design/spec.md: rectangles are [x0, z0, x1, z1].
 */
import { BufferAttribute, Matrix4, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import type { Kit } from '../../build/types.js';
import { MeshBuilder, polygonNormal } from '../lib/builder.js';
import { sheet, wall, type Opening, type V2, type V3 } from '../lib/index.js';
import { COVER, GLAZING, KIND, roofFabric, type Cover } from './fabric.js';

export type Rect = readonly [number, number, number, number];

const UP = new Vector3(0, 1, 0);
/** A window's glass: a box of unit size, its middle at the origin. */
const UNIT_PANE = (() => {
  const b = new MeshBuilder();
  b.box([-0.5, -0.5, -0.5], [0.5, 0.5, 0.5]);
  return b.build();
})();
export const vector = (p: V3): Vector3 => new Vector3(p[0], p[1], p[2]);

/** A flat face's corners, turned so that it looks the way of `to`. */
export const facing = (corners: readonly V3[], to: V3): readonly V3[] => (polygonNormal(corners.map(vector)).dot(vector(to)) > 0 ? corners : [...corners].reverse());

/** The level direction along a face and the one up it, for a face that looks along `n`; on a level face, east to west and north to south. */
function axes(n: Vector3): [Vector3, Vector3] {
  if (Math.abs(n.y) > 0.999) return [new Vector3(1, 0, 0), new Vector3(0, 0, 1)];
  const along = new Vector3().crossVectors(UP, n).normalize();
  return [along, new Vector3().crossVectors(n, along)];
}

/**
 * Where a face's corners lie on it, metres along it and up it, from its lowest corner each way. With a `bay` they are stretched a little, so that a whole
 * number of bays fits and no pane is cut by an edge. `turned` swaps the two directions.
 */
export function laid(points: readonly Vector3[], n: Vector3, bay?: { readonly bar: number; readonly cross: number }, turned = false): readonly (readonly [number, number])[] {
  let [u, v] = axes(n);
  if (turned) [u, v] = [v, u];
  const us = points.map((p) => p.dot(u));
  const vs = points.map((p) => p.dot(v));
  const [u0, v0] = [Math.min(...us), Math.min(...vs)];
  let [su, sv] = [1, 1];
  if (bay !== undefined) {
    const [wide, high] = [Math.max(...us) - u0, Math.max(...vs) - v0];
    su = (Math.max(1, Math.round(wide / bay.bar)) * bay.bar) / wide;
    sv = (Math.max(1, Math.round(high / bay.cross)) * bay.cross) / high;
  }
  return points.map((_, i) => [((us[i] ?? 0) - u0) * su, ((vs[i] ?? 0) - v0) * sv] as const);
}

const numbers = ([r, g]: Cover): { kind: number; more: number } => ({ kind: Math.round(r * 65536) % 256, more: Math.round(g * 65536) % 256 });

/** How a hipped or gabled roof is covered: its long slopes, its ends, and the slope toward +Z (+X where the ridge runs along Z) if it differs. */
export interface TentCovers {
  readonly slope: Cover;
  readonly end?: Cover;
  readonly back?: Cover;
}

export class Roof {
  private readonly builder = new MeshBuilder();
  private readonly colours: number[] = [];

  /** A flat face, its corners counter-clockwise from the front. Glass is stretched to a whole number of bays each way. `turned`: a deck's sheets run east to west. */
  face(cover: Cover, corners: readonly V3[], turned = false): this {
    const points = corners.map(vector);
    const n = polygonNormal(points);
    const { kind, more } = numbers(cover);
    const at = laid(points, n, kind === KIND.glass || kind === KIND.curtain ? GLAZING[more] : undefined, turned);
    const first = points.map((p, i) => this.builder.vertexAt(p, n, at[i]?.[0] ?? 0, at[i]?.[1] ?? 0));
    for (let k = 1; k + 1 < first.length; k += 1) this.builder.triangle(first[0] ?? 0, first[k] ?? 0, first[k + 1] ?? 0);
    for (let k = 0; k < points.length; k += 1) this.colours.push(...cover);
    return this;
  }

  /** A flat face that looks the way of `to`, whichever way round its corners are given. */
  toward(cover: Cover, to: V3, corners: readonly V3[]): this {
    return this.face(cover, facing(corners, to));
  }

  /** A box from one corner to the other; `top` covers its upper face. */
  box(side: Cover, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, top: Cover = side): this {
    this.face(top, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], x1 - x0 > z1 - z0);
    this.face(side, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]);
    this.face(side, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]);
    this.face(side, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]]);
    this.face(side, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]]);
    return this.face(side, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]);
  }

  /** A sheet `depth` thick, measured plumb: `corners` are its top's, in turn, on one plane. */
  sheet(top: Cover, turn: readonly V3[], depth: number, edge: Cover = COVER.white): this {
    const corners = polygonNormal(turn.map(vector)).y > 0 ? turn : [...turn].reverse();
    const low = corners.map(([x, y, z]): V3 => [x, y - depth, z]);
    this.face(top, corners).face(edge, [...low].reverse());
    corners.forEach((a, k) => {
      const [b, c, d] = [corners[(k + 1) % corners.length] ?? a, low[(k + 1) % corners.length] ?? a, low[k] ?? a];
      this.face(edge, [d, c, b, a]);
    });
    return this;
  }

  /** A solid under a flat face, level or sloped: `corners` are the face's, in turn, all over the level `y0`, on which its plumb sides stand. */
  under(top: Cover, turn: readonly V3[], y0: number, side: Cover = COVER.white): this {
    const corners = facing(turn, [0, 1, 0]);
    const low = corners.map(([x, , z]): V3 => [x, y0, z]);
    this.face(top, corners).face(side, [...low].reverse());
    corners.forEach((a, k) => {
      const next = (k + 1) % corners.length;
      this.face(side, [low[k] ?? a, low[next] ?? a, corners[next] ?? a, a]);
    });
    return this;
  }

  /** A straight bar from one point to another, its top on the line between them: `width` across it, level, and `depth` deep, plumb. */
  rail(cover: Cover, a: V3, b: V3, width: number, depth: number): this {
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
    const run = Math.hypot(dx, dz);
    const [ox, oz] = [(-dz / run) * width / 2, (dx / run) * width / 2];
    return this.sheet(cover, [[a[0] + ox, a[1], a[2] + oz], [b[0] + ox, b[1], b[2] + oz], [b[0] - ox, b[1], b[2] - oz], [a[0] - ox, a[1], a[2] - oz]], depth, cover);
  }

  /**
   * A roof over a rectangle, solid: from `foot` up to its ridge at `top`, which runs from [ax, az] to [bx, bz], along X or Z, low end first. An end the
   * ridge reaches stands plumb, a gable; one it stops short of is a hip; one point for a ridge makes a pyramid.
   */
  tent(covers: TentCovers, [x0, z0, x1, z1]: Rect, foot: number, [ax, az, bx, bz]: Rect, top: number): this {
    const [a, b, c, d]: V3[] = [[x0, foot, z1], [x1, foot, z1], [x1, foot, z0], [x0, foot, z0]];
    const [p, q]: V3[] = [[ax, top, az], [bx, top, bz]];
    if (a === undefined || b === undefined || c === undefined || d === undefined || p === undefined || q === undefined) return this;
    const { slope, end = slope, back = slope } = covers;
    this.face(end, [d, c, b, a]);
    if (ax === bx && az === bz) return this.face(back, [a, b, p]).face(end, [b, c, p]).face(slope, [c, d, p]).face(end, [d, a, p]);
    if (bx - ax > bz - az) return this.face(back, [a, b, q, p]).face(end, [b, c, q]).face(slope, [c, d, p, q]).face(end, [d, a, p]);
    return this.face(back, [b, c, p, q]).face(end, [a, b, q]).face(slope, [d, a, q, p]).face(end, [c, d, p]);
  }

  /**
   * A convex section carried along an axis between two places: (z, y) points along X, (x, y) along Z, (x, z) for a plan raised along Y. Its sides take one
   * cover, or one each in the order of the section's edges; its ends take `ends`.
   */
  extrude(axis: 'x' | 'y' | 'z', section: readonly V2[], from: number, to: number, sides: Cover | readonly Cover[], ends?: Cover): this {
    const place = ([a, b]: V2, t: number): V3 => (axis === 'x' ? [t, b, a] : axis === 'z' ? [a, b, t] : [a, t, b]);
    const several = (c: Cover | readonly Cover[]): c is readonly Cover[] => typeof c[0] !== 'number';
    const n = section.length;
    let points = [...section];
    let covers = points.map((_, k): Cover => (several(sides) ? sides[k] ?? COVER.stone : sides));
    const across = polygonNormal(points.map((p) => vector(place(p, to))));
    if ((axis === 'x' ? across.x : axis === 'y' ? across.y : across.z) < 0) {
      points = points.reverse();
      covers = points.map((_, k) => covers[(2 * n - 2 - k) % n] ?? COVER.stone);
    }
    const cap = ends ?? covers[0] ?? COVER.stone;
    this.face(cap, points.map((p) => place(p, to))).face(cap, points.map((p) => place(p, from)).reverse());
    points.forEach((a, k) => {
      const b = points[(k + 1) % n] ?? a;
      this.face(covers[k] ?? cap, [place(a, from), place(b, from), place(b, to), place(a, to)]);
    });
    return this;
  }

  /** A wall with windows sunk in it, its front on local z = 0 looking along +Z, its foot's middle at the origin of `place`. */
  facade(cover: Cover, place: Matrix4, width: number, height: number, thickness: number, windows: readonly Opening[], pane: Cover = COVER.pane): this {
    const deep = 0.24;
    this.add(cover, wall({ width, height, thickness, openings: windows.map((o) => ({ ...o, depth: deep })) }), place);
    for (const o of windows) this.add(pane, UNIT_PANE, place.clone().multiply(new Matrix4().makeTranslation(o.x ?? 0, (o.y ?? 0) + o.height / 2, -deep + 0.025)).scale(new Vector3(o.width, o.height, 0.05)));
    return this;
  }

  /** One of the galleries' lanterns: a ridge of milky glass between grey gable ends, on a low curb. */
  lantern([x0, z0, x1, z1]: Rect, foot: number, rise = 1.15, glass: Cover = COVER.milk): this {
    const curb = 0.28;
    const alongX = x1 - x0 > z1 - z0;
    this.box(COVER.milkGable, x0, foot, z0, x1, foot + curb, z1, COVER.white);
    const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
    return this.tent({ slope: glass, end: COVER.milkGable }, [x0 + 0.06, z0 + 0.06, x1 - 0.06, z1 - 0.06], foot + curb, alongX ? [x0 + 0.06, cz, x1 - 0.06, cz] : [cx, z0 + 0.06, cx, z1 - 0.06], foot + curb + rise);
  }

  /** Walls round a rectangle with a deck inside them: the walls from `y0` to `rim`, `thick` through, capped; the deck's top at `deck`, half a metre deep. */
  tray(wall: Cover, floor: Cover, [x0, z0, x1, z1]: Rect, y0: number, deck: number, rim: number, thick = 0.4, cap: Cover = wall): this {
    this.box(wall, x0, y0, z1 - thick, x1, rim, z1, cap).box(wall, x0, y0, z0, x1, rim, z0 + thick, cap);
    this.box(wall, x0, y0, z0 + thick, x0 + thick, rim, z1 - thick, cap).box(wall, x1 - thick, y0, z0 + thick, x1, rim, z1 - thick, cap);
    return this.box(floor, x0 + thick, deck - 0.5, z0 + thick, x1 - thick, deck, z1 - thick);
  }

  /** A cooling tower's fan: a drum with a rim round its dark mouth. */
  fan(x: number, foot: number, z: number, height: number, radius: number): this {
    return this.turned(x, foot, z, 14, [[radius, 0, COVER.steel], [radius, height, COVER.white], [radius * 0.86, height, COVER.steel], [radius * 0.86, height - 0.35, COVER.dark]]);
  }

  /** A round part: a profile of radii and heights over `foot`, from its foot up, each with the cover of what follows it. */
  private turned(x: number, foot: number, z: number, n: number, profile: readonly (readonly [number, number, Cover])[]): this {
    const rings = profile.map(([r, y]) => Array.from({ length: n }, (_, k): V3 => [x + r * Math.sin((2 * Math.PI * k) / n), foot + y, z + r * Math.cos((2 * Math.PI * k) / n)]));
    this.face(profile[0]?.[2] ?? COVER.white, [...(rings[0] ?? [])].reverse()).face(profile.at(-1)?.[2] ?? COVER.white, rings.at(-1) ?? []);
    for (let i = 0; i + 1 < rings.length; i += 1) {
      for (let k = 0; k < n; k += 1) {
        const [a, b, c, d] = [rings[i]?.[k], rings[i]?.[(k + 1) % n], rings[i + 1]?.[(k + 1) % n], rings[i + 1]?.[k]];
        if (a !== undefined && b !== undefined && c !== undefined && d !== undefined) this.face(profile[i]?.[2] ?? COVER.white, [a, b, c, d]);
      }
    }
    return this;
  }

  /** The round white fan housings: a stub, a drum and its cap. */
  vent(x: number, foot: number, z: number, height = 1.7, radius = 0.85): this {
    const at = ([r, y]: V2): readonly [number, number, Cover] => [r, y * height, COVER.white];
    return this.turned(x, foot, z, 10, ([[radius * 0.62, 0], [radius * 0.62, 0.42], [radius, 0.5], [radius, 0.78], [radius * 0.55, 1]] as const).map(at));
  }

  /** Another part's geometry in one cover, its metres taken from where its faces lie. */
  add(cover: Cover, geometry: BufferGeometry, matrix = new Matrix4()): this {
    const mark = this.builder.vertexCount;
    this.builder.append(geometry, matrix);
    for (let k = mark; k < this.builder.vertexCount; k += 1) this.colours.push(...cover);
    this.fitted.push([mark, this.builder.vertexCount]);
    return this;
  }
  private readonly fitted: [number, number][] = [];

  build(): BufferGeometry {
    const made = this.builder.build();
    made.setAttribute('color', new BufferAttribute(new Float32Array(this.colours), 3));
    const [place, normal, uv] = [made.getAttribute('position'), made.getAttribute('normal'), made.getAttribute('uv')];
    const [p, n] = [new Vector3(), new Vector3()];
    for (const [from, to] of this.fitted) {
      for (let k = from; k < to; k += 1) {
        const [u, v] = axes(n.fromBufferAttribute(normal, k));
        p.fromBufferAttribute(place, k);
        uv.setXY(k, p.dot(u), p.dot(v));
      }
    }
    return made;
  }
}

const made = new Map<string, BufferGeometry>();
/** Adds the roof `draw` lays out to a step, building it once. `open`: its parts are open sheets, no solids (src/model/lib/sheet.ts). */
export function roofed(kit: Kit, key: string, draw: (roof: Roof) => void, open = false): void {
  let geometry = made.get(key);
  if (geometry === undefined) {
    const roof = new Roof();
    draw(roof);
    geometry = open ? sheet(roof.build()) : roof.build();
    made.set(key, geometry);
  }
  kit.add(geometry, roofFabric, new Matrix4());
}
