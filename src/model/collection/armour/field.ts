/**
 * The etched field, fifth design (kind 4; 35739, DT271714): acanthus scrolls. Fronds of acanthus leaves, bright polished steel, along stems and a
 * scroll, cover most of the plate; each leaf a blade with three to five lobes, narrow and pointed, leaving it on alternate sides and curling back
 * toward its tip, each outlined dark with a shading stroke along it and a dark eye where it leaves the blade; between the leaves the ground is bitten
 * and hatched dark, and rough (the patterned material raises the field's bitten roughness by 0.45; work unit 35, the field's fifth design). Drawn as
 * square cells a period wide (./roles.ts `FIELD_PERIOD`), each one of `FIELD_MOTIFS` motifs, which the patterned material picks and turns over by a
 * hash of the cell's place. Each motif's two stems are quarter turns round opposite corners, entering and leaving its sides at their middles,
 * square to them, so any cell meets any; nothing else comes within `MARGIN` of the sides. A motif is drawn as a figure over the ground: each piece
 * filled bright and then outlined, so a piece in front hides the lines of what it lies on. The ground's hatching is one dark line in four texels
 * on the diagonal, so that its mipmaps average it evenly from their first level and it never beats with the texels. Arithmetic and square roots
 * alone (a polynomial sine), so the tile's bytes are the same in every engine.
 */
import { BARE, Cell, FIELD_MOTIFS, N, OPEN, POCKET, SIDES, STEM, angle, cosine, hypot, sine } from './field-cell.js';
import type { Point } from './field-cell.js';

function scroll(start: Point, centre: Point, dir: number, turns: number, inner: number): Point[] {
  const [sx, sy] = start;
  const [cx, cy] = centre;
  const r0 = hypot(sx - cx, sy - cy);
  const a0 = angle(sy - cy, sx - cx);
  const steps = Math.ceil(turns * 90);
  return Array.from({ length: steps + 1 }, (_, k) => {
    const f = k / steps;
    const r = r0 * (1 - (1 - inner) * f);
    const a = a0 + dir * 2 * Math.PI * turns * f;
    return [cx + r * cosine(a), cy + r * sine(a)] as const;
  });
}

function sequence(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** The two stems: quarter turns round the top-left and bottom-right corners, from the middles of the sides, each swelling `swell` of the cell at its middle. */
function stems(swell: readonly [number, number]): Point[][] {
  return [
    [0, 1, 0, -1],
    [1, 0, 0, 1],
  ].map(([cx, cy, startX, startY], k) =>
    Array.from({ length: 81 }, (_, i) => {
      const t = i / 80;
      const r = 0.5 + (swell[k] ?? 0) * (0.5 - 0.5 * cosine(2 * Math.PI * t));
      const a = angle(startY ?? 0, startX ?? 0) + (Math.PI / 2) * t;
      return [(cx ?? 0) + r * cosine(a), (cy ?? 0) + r * sine(a)] as const;
    }),
  );
}

/** The leaves of a frond, longest first: a leaf takes the longest that stays inside the cell. */
const LEAVES = [0.4, 0.33, 0.26, 0.2] as const;
const SCROLL_LEAVES = [0.32, 0.26, 0.2] as const;
/** A leaf's half-width with its lobes, of its length. */
const BROAD = 0.1;

/**
 * Acanthus leaves along `line` from `from` to `to` of it, one every `step`, each on the side `side` gives, turned `turn` off the line's way and bent
 * back toward it, the longest of `lengths` that stays inside the cell, with three to five lobes as it is long.
 */
function frond(cell: Cell, line: readonly Point[], from: number, to: number, step: number, side: (p: Point, way: number, i: number) => number, lengths: readonly number[], turn = 0.62): void {
  let i = 0;
  for (let t = from; t <= to + 1e-9; t += step) {
    const k = Math.min(line.length - 2, Math.max(0, Math.round(t * (line.length - 1))));
    const p = line[k] ?? [0.5, 0.5];
    const q = line[k + 1] ?? p;
    const way = angle(q[1] - p[1], q[0] - p[0]);
    const s = side(p, way, i++);
    const heading = way + s * turn;
    for (const length of lengths) {
      if (!cell.inside(p, heading, length)) continue;
      cell.acanthus(p, heading, length, length * BROAD, -s * 0.16, length > 0.25 ? 5 : length > 0.19 ? 4 : 3, s);
      break;
    }
  }
}

/** A motif's plan: its stems' swell; its scroll (which stem, where along it, which side, its outer radius, its turns); its filler's seed. */
interface Plan {
  readonly swell: readonly [number, number];
  readonly scroll: readonly [stem: number, at: number, side: number, radius: number, turns: number];
  readonly seed: number;
}

const PLANS: readonly Plan[] = [
  { swell: [0.03, -0.03], scroll: [0, 0.45, 1, 0.24, 1.3], seed: 11 },
  { swell: [-0.03, 0.04], scroll: [1, 0.5, 1, 0.26, 1.25], seed: 23 },
  { swell: [0.02, 0.02], scroll: [0, 0.55, -1, 0.22, 1.4], seed: 37 },
  { swell: [0, -0.02], scroll: [1, 0.4, -1, 0.25, 1.3], seed: 53 },
];

function motif(plan: Plan): Cell {
  const cell = new Cell();
  const lines = stems(plan.swell);
  const along = (stem: number, at: number, side: number): { p: Point; way: number; normal: number } => {
    const line = lines[stem] ?? [];
    const k = Math.min(line.length - 2, Math.max(0, Math.round(at * (line.length - 1))));
    const p = line[k] ?? [0.5, 0.5];
    const q = line[k + 1] ?? p;
    const way = angle(q[1] - p[1], q[0] - p[0]);
    return { p, way, normal: way + (side * Math.PI) / 2 };
  };
  // Fronds along the stems first, the stems over their leaves' bases: sides alternating, each leaf turned off the stem's way and bent back.
  for (const [k, line] of lines.entries()) frond(cell, line, 0.08 + 0.06 * k, 0.94, 0.16, (_p, _w, i) => ((i + k) % 2 === 0 ? 1 : -1), LEAVES);
  for (const line of lines) cell.ribbon(line, STEM, STEM);
  // The scroll: it leaves its stem along it and curls on its side, tapering, leaves along its outer side, a leaf curling in at its end; the
  // ground shows inside its curl.
  const [stem, at, side, radius, turns] = plan.scroll;
  const { p, way, normal } = along(stem, at, side);
  const centre: Point = [p[0] + radius * cosine(normal) + 0.04 * cosine(way), p[1] + radius * sine(normal) + 0.04 * sine(way)];
  const dir = (p[0] - centre[0]) * sine(way) - (p[1] - centre[1]) * cosine(way) > 0 ? 1 : -1;
  const line = scroll(p, centre, dir, turns, 0.3);
  const steps = line.length - 1;
  const outward = (q: Point, w: number): number => (sine(angle(q[1] - centre[1], q[0] - centre[0]) - w) > 0 ? 1 : -1);
  frond(cell, line, 0.06, 0.62, 0.13, outward, SCROLL_LEAVES, 0.55);
  cell.ribbon(line, STEM * 1.05, STEM * 0.45);
  const tip = line[steps] ?? centre;
  const end = line[steps - 4] ?? centre;
  cell.acanthus(tip, angle(tip[1] - end[1], tip[0] - end[0]) + dir * 0.4, 0.13, 0.04, dir * 0.6, 3, dir);
  // Leaves along the way of the nearest line fill the rest, at random places, largest first, until the ground keeps `BARE` of the cell.
  const flow: { x: number; y: number; way: number }[] = [];
  for (const l of [...lines, line]) {
    for (let k = 0; k + 1 < l.length; k += 2) {
      const a = l[k] ?? [0, 0];
      const b = l[k + 1] ?? a;
      flow.push({ x: a[0], y: a[1], way: angle(b[1] - a[1], b[0] - a[0]) });
    }
  }
  const next = sequence(plan.seed * 7919 + 1);
  // Leaves lying along the sides, a little inside them, until the band along the sides keeps no more ground than `BARE`: else the sides, which
  // the leaves' lobes reach only with their tips, draw the cells' grid.
  for (const length of [0.22, 0.17, 0.13, 0.1]) {
    for (let k = 0; SIDES === 'fit' && k < 300 && cell.edgeBare() > BARE; k++) {
      const side = Math.floor(next() * 4);
      const along = 0.06 + 0.88 * next();
      const off = 0.025 + 0.04 * next();
      const spin = next();
      const [x, y] = side === 0 ? [off, along] : side === 1 ? [1 - off, along] : side === 2 ? [along, off] : [along, 1 - off];
      const heading = (side < 2 ? Math.PI / 2 : 0) + (spin < 0.5 ? 0 : Math.PI) + (spin - 0.5) * 0.7;
      if (cell.open(x, y, length * 0.25) < 0.55) continue;
      const root: Point = [x - 0.5 * length * cosine(heading), y - 0.5 * length * sine(heading)];
      cell.acanthus(root, heading, length, length * BROAD, (spin - 0.5) * 0.4, length > 0.19 ? 4 : 3, spin < 0.5 ? 1 : -1);
      cell.fill(x, y, length * 0.12);
    }
  }
  for (const length of [0.34, 0.28, 0.23, 0.18, 0.14]) {
    for (let k = 0; k < 400 && cell.bare() > BARE; k++) {
      const x = next();
      const y = next();
      const spin = next();
      if (!cell.free(x, y, length * 0.16)) continue;
      let near = flow[0] ?? { x: 0, y: 0, way: 0 };
      let gap = Infinity;
      for (const f of flow) {
        const g = hypot(x - f.x, y - f.y);
        if (g < gap) {
          gap = g;
          near = f;
        }
      }
      const heading = near.way + (spin < 0.5 ? 0 : Math.PI) + (spin - 0.5) * 0.4;
      const root: Point = [x - 0.5 * length * cosine(heading), y - 0.5 * length * sine(heading)];
      if (!cell.inside(root, heading, length)) continue;
      cell.acanthus(root, heading, length, length * BROAD, (spin - 0.5) * 0.4, length > 0.25 ? 5 : length > 0.19 ? 4 : 3, spin < 0.25 || spin > 0.75 ? 1 : -1);
      cell.fill(x, y, length * 0.16);
    }
  }
  // Pockets: a small leaf into the most open ground, again and again, until no disc `POCKET` round keeps more than `OPEN` of it as ground: the
  // dark lies in narrow gaps and small pockets, evenly, never in patches, which read as blotches a few metres off.
  const tried = new Set<number>();
  for (let k = 0; k < 120; k++) {
    let best = OPEN;
    let at = -1;
    for (let gy = 2; gy < N; gy += 4) {
      for (let gx = 2; gx < N; gx += 4) {
        if (tried.has(gy * N + gx)) continue;
        const o = cell.open((gx + 0.5) / N, gy / (N - 1), POCKET);
        if (o > best) {
          best = o;
          at = gy * N + gx;
        }
      }
    }
    if (at < 0) break;
    tried.add(at);
    const x = ((at % N) + 0.5) / N;
    const y = Math.floor(at / N) / (N - 1);
    let near = flow[0] ?? { x: 0, y: 0, way: 0 };
    let gap = Infinity;
    for (const f of flow) {
      const g = hypot(x - f.x, y - f.y);
      if (g < gap) {
        gap = g;
        near = f;
      }
    }
    const spin = next();
    const length = 0.09 + 0.05 * next();
    const heading = near.way + (spin < 0.5 ? 0 : Math.PI) + (spin - 0.5) * 0.8;
    const root: Point = [x - 0.45 * length * cosine(heading), y - 0.45 * length * sine(heading)];
    cell.acanthus(root, heading, length, length * BROAD * 1.3, (spin - 0.5) * 0.5, 3, spin < 0.5 ? 1 : -1);
  }
  return cell;
}

/** The motifs' tones, each `FIELD_CELL` rows of `FIELD_CELL`, with the ground's tone and bare share of each. */
export function fieldMotifsWithGround(): { readonly v: Float64Array; readonly ground: number; readonly bare: number }[] {
  return PLANS.slice(0, FIELD_MOTIFS).map((plan) => motif(plan).values());
}

export function fieldMotifs(): Float64Array[] {
  return fieldMotifsWithGround().map((m) => m.v);
}
