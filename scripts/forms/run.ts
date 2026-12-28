/**
 * `npm run met-forms`: the tables of the galleries' works, from their records, offline (docs/research/galleries.md). Each work's line of words (./lines.ts)
 * is settled to a size (./settle.ts) and built once; a few far shapes are found for all of them (./far.ts) and coloured after the near forms (./tones.ts).
 * Keep the final meshes here, only until the tables are written. Outlines, distant shapes and colours read the same arrays without rebuilding a work.
 * The same records give the same files.
 */
import type { FormShape } from '../../src/build/forms.js';
import { MUSICIAN } from '../../src/model/galleries/berlin-profile.js';
import { plainDisplayOf } from '../../src/model/galleries/display.js';
import { natural } from '../../src/model/galleries/forms/makers.js';
import { assemble } from '../../src/model/galleries/forms/work.js';
import type { Size, Told } from '../../src/model/galleries/forms/work.js';
import { GALLERY_OBJECTS } from '../../src/model/galleries/objects.js';
import { boardOf, BOARDS, twoOf } from './boards.js';
import { casePrints } from './case-footprint.js';
import { offered, shapesFor } from './far.js';
import type { Far, Work } from './far.js';
import { lineOf } from './lines.js';
import { outlineOf } from './outline.js';
import type { Outline } from './outline.js';
import { MOST, settle } from './settle.js';
import type { Row } from './stuffs.js';
import { hexOf, listed, shownOn, tonesOf } from './tones.js';
import type { Shown } from './tones.js';

/** The most far shapes, each a mesh of its own, and the most triangles all works' may have together (docs/design/spec.md, Budgets). */
const SHAPES = 62, TRIANGLES = 81_400, LOT = 190;

/** One work settled: its words, its size, what the makers are told and how many triangles its near form has. */
export interface Set { readonly id: number; readonly words: string; readonly size: Size; readonly told: Told; readonly triangles: number; readonly near: FormShape }

/** Every work that stands free or under glass, as the rules read it; pictures and what hangs as one keep their frames, and the Berlin Painter's amphora the figures drawn on it. */
export function rowsOf(): Row[] {
  const known = (from: string): boolean => from !== 'estimate';
  return GALLERY_OBJECTS.flatMap((e): Row[] => {
    const { entry, bare } = plainDisplayOf(e);
    if ((entry.kind === 'frame' && entry.display !== 'plinth') || e.id === MUSICIAN) return [];
    return [{ id: e.id, name: e.objectName, title: e.title, medium: e.medium, date: e.date, dept: e.department, gallery: e.gallery, colour: e.colour, kind: entry.kind, display: entry.display, size: entry.size, measured: { w: known(e.sizeFrom.w), h: known(e.sizeFrom.h), d: known(e.sizeFrom.d) }, ...(bare === true ? { fixed: true } : {}) }];
  });
}

export function settled(rows: readonly Row[]): Set[] {
  return rows.flatMap((row): Set[] => {
    const said = lineOf(row);
    if (!said) return [];
    const { size, told, shape } = settle(row, said, { natural, assemble }), triangles = shape.index.length / 3;
    if (triangles > MOST) throw new Error(`${String(row.id)} keeps ${String(triangles)} triangles: ${said.words.slice(0, 60)}`);
    return [{ id: row.id, words: said.words, size, told, triangles, near: shape }];
  });
}

/** The far shapes are judged as if seen from here. Keep that comparison fixed as the drawing distance changes. */
const judgingDistance = ({ w, h, d }: Size): number => Math.min(14, Math.round(10 * (3 + 5 * Math.max(h, 0.6 * w, 0.6 * d))) / 10);

/** In 160 the handles and figures on a krater are visible from the doorway. In 544 even a small pilgrim bottle reads across the room.
 * Keep an exhibit detailed that far, with extra reach for a standing work and a limit of 18 metres across long rooms. */
export const reachOf = ({ w, h, d }: Size): number => Math.min(18, Math.round(10 * (6.5 + 7.5 * Math.max(h, 0.8 * w, 0.8 * d))) / 10);

const POT = /^(vessel|plate|jomon|phoenix)\b/, PIECE = /^(mingtable|wardrobe|yokechair|daybed|mingstool|chair|sofa|bench|stool|throne-seat|table|chest|clock|mirror|screen|bed|door|grille|chandelier|sconce|candlestick|andiron|lamp|firescreen|stove|mantel|saddle|cushion)\b/;
const BEING = /^(florentine|head|mask|idol|beast|bird|birdhead|muzzle|face|creature|turtle|snake|lizard|stand|contra|stride|dance|lotus|ease|pendant|throne|kneel|squat|recline|ankles|ride|arabesque|lounge|bust)\b| @[a-z]/;
export const familyOf = (words: string): string => (POT.test(words) ? 'pot' : PIECE.test(words) ? 'piece' : BEING.test(words) ? 'being' : 'thing');
/** A figure's outline is looked at more closely than a box's. */
const HEED: Readonly<Record<string, number>> = { being: 3.4, piece: 1.3, pot: 1, thing: 0.55 };
/** Pixels to a metre at a metre, on a page 1080 high. */
const PIXELS = 1304;

/** Across the open cases in 138 the small figures lose their heads and crowns while still
 * large enough to see. Keep the form down to about twelve pixels at 1080p, with the usual room limit. */
const openCases = new Set(GALLERY_OBJECTS.filter((e) => e.gallery === '138').map((e) => e.id));
function drawingDistance(s: Set): number {
  const reach = reachOf(s.size);
  if (!openCases.has(s.id)) return reach;
  const { w, h, d } = s.size;
  return Math.min(18, Math.max(reach, Math.round(10 * PIXELS * Math.max(w, h, d) / 12) / 10));
}

export function works(set: readonly Set[], outlines: readonly Outline[]): Work[] {
  return set.flatMap((s, i): Work[] => {
    const outline = outlines[i], family = familyOf(s.words), reach = judgingDistance(s.size), high = (PIXELS * s.size.h) / reach, wide = (PIXELS * Math.max(s.size.w, 0.6 * s.size.d)) / reach;
    return outline ? [{ id: s.id, size: s.size, family, outline, weight: 0.1 + ((HEED[family] ?? 1) * (high * wide) ** 0.62) / 200, near: s.near }] : [];
  });
}

export const outlined = (set: readonly Set[]): Outline[] => set.map((s) => outlineOf(s.near, s.size));

/** The far shapes' corners, the works' colours and the shadows on the case decks, then the files by name. */
export function written(set: readonly Set[], shapes: readonly Far[], of: readonly number[], say: (line: string) => void): Record<string, string> {
  const coded = shapes.map((f) => bytesOf(f)), first: string[] = [], seconds: (readonly [number, number, number])[] = [], looks: Shown[] = [];
  coded.forEach((far, k) => {
    const mine = set.flatMap((s, i) => (of[i] === k ? [i] : [])), shown = mine.map((i) => { const s = set[i]; if (!s) throw new Error('No work'); return shownOn(far.shape, s.near, s.size); });
    if (shown.length === 0) return;
    const { tones } = shapes[k] ?? {}, { dark, second, works: colours } = tones ? { ...tones, works: mine.map((i, j) => { const s = set[i]; return s ? twoOf(s.near, s.size, shown[j] ?? { rough: 0.8, metal: 0 }) : { first: [0.2, 0.2, 0.2] as const, second: [0.2, 0.2, 0.2] as const }; }) } : tonesOf(shown);
    dark.forEach((v, i) => { far.bytes[HEAD_BYTES + 8 * i + 6] = Math.round(255 * Math.max(0, Math.min(1, v))); far.bytes[HEAD_BYTES + 8 * i + 7] = Math.round(255 * Math.max(0, Math.min(1, second[i] ?? 0))); });
    mine.forEach((i, j) => { first[i] = hexOf(colours[j]?.first ?? [0.2, 0.2, 0.2]); seconds[i] = colours[j]?.second ?? [0.2, 0.2, 0.2]; const s = shown[j]; if (s) looks[i] = s; });
  });
  const { list, of: second } = listed(seconds, set.map((s) => Math.sqrt(s.size.h * Math.max(s.size.w, s.size.d))));
  const rows = set.map((s, i) => [s.id, of[i] ?? 0, s.size.w, s.size.h, s.size.d, first[i] ?? '888888', second[i] ?? 0, Math.round(100 * (looks[i]?.rough ?? 0.6)), Math.round(100 * (looks[i]?.metal ?? 0)), s.triangles, drawingDistance(s)].join(' '));
  const lines = set.map((s) => [s.id, (s.told.sample ?? '#888888').slice(1), s.told.turn ?? 0, s.told.grow ?? 1, s.told.fine ?? 1, s.words].join(' '));
  const prints = casePrints(set, new Set(GALLERY_OBJECTS.filter((e) => e.display === 'vitrine').map((e) => e.id)));
  if (lines.some((l) => /[;`\\]|\$\{/.test(l))) throw new Error('A line holds a mark that the table parts its works by.');
  say(`${String(set.length)} works, ${String(shapes.length)} far shapes, ${String(set.reduce((n, _, i) => n + (shapes[of[i] ?? 0]?.triangles ?? 0), 0))} triangles from afar`);
  const by = (all: readonly string[], n: number): string => all.reduce((text, r, i) => text + r + (i % n === n - 1 ? ';\n' : ';'), '');
  const HEAD = '/** Written by `npm run met-forms` (scripts/forms/run.ts). Do not edit by hand. */\n';
  return {
    'case-prints.ts': `${HEAD}/** The underside of the works in glass cases (scripts/forms/case-footprint.ts). */\nexport const CASE_PRINTS = \`${prints.replace(/.{960}/g, '$&\n')}\`;\n`,
    'far-shapes.ts': `${HEAD}/** The far shapes: two bytes for the number of corners, eight for each (./made.ts \`shapeOf\`), two for each corner of a triangle. Each is drawn by hand or turned or pared from what our own makers built. */\nexport const FAR_SHAPES: readonly string[] = [\n${coded.map((c) => `  '${Buffer.from(c.bytes).toString('base64')}',`).join('\n')}\n];\n`,
    'far-works.ts': `${HEAD}/** Each work: object ID, far shape, width, height, depth in metres, first colour, second colour's number, roughness and metalness in hundredths, triangles of its near form, reach. */\nexport const FAR_WORKS = \`${by(rows, 8)}\`;\n`,
    'far-tones.ts': `${HEAD}/** The far works' second colours, sRGB, one after another. */\nexport const SECOND = '${list.join('')}';\n`,
    'lines.ts': `${HEAD}/** Each work's line for its makers: object ID, the record's sampled colour, turn, growth, fineness, words (./work.ts). Read in the form worker alone. */\nexport const LINES = \`${by(lines, 6)}\`;\n`,
  };
}

/** The bytes before a far shape's corners. */
const HEAD_BYTES = 2;

/** A far shape in bytes, and as those bytes give it back. */
function bytesOf({ shape }: Far): { readonly bytes: Uint8Array; readonly shape: { readonly position: number[]; readonly normal: number[]; readonly index: number[] } } {
  const n = shape.position.length / 3, bytes = new Uint8Array(HEAD_BYTES + 8 * n + 2 * shape.index.length), byte = (v: number): number => Math.max(0, Math.min(255, Math.round(v)));
  bytes[0] = n >> 8; bytes[1] = n & 255;
  for (let i = 0; i < n; i += 1) for (let k = 0; k < 3; k += 1) { bytes[HEAD_BYTES + 8 * i + k] = byte(255 * ((shape.position[3 * i + k] ?? 0) + (k === 1 ? 0 : 0.5))); bytes[HEAD_BYTES + 8 * i + 3 + k] = byte(128 + 127 * (shape.normal[3 * i + k] ?? 0)); }
  shape.index.forEach((v, i) => { bytes[HEAD_BYTES + 8 * n + 2 * i] = v >> 8; bytes[HEAD_BYTES + 8 * n + 2 * i + 1] = v & 255; });
  return { bytes, shape: { position: shape.position.map((_, i) => (bytes[HEAD_BYTES + 8 * Math.floor(i / 3) + (i % 3)] ?? 0) / 255 - (i % 3 === 1 ? 0 : 0.5)), normal: [...shape.normal], index: [...shape.index] } };
}

/** Reserve the drawn outlines and frames, then find shared shapes for the rest within the remaining mesh and triangle limits. */
export function chosen(set: readonly Set[], all: readonly Work[], pool: readonly Far[], { count, most, say }: { readonly count: number; readonly most: number; readonly say: (line: string) => void }): { readonly shapes: Far[]; readonly of: number[] } {
  const board = set.map((s) => boardOf(s.words, s.size)), rest = all.filter((_, i) => board[i] === null), flat = board.reduce<number>((n, b) => n + (b === null ? 0 : (BOARDS[b]?.triangles ?? 0)), 0);
  const { shapes, of } = shapesFor(rest, pool, { count: count - BOARDS.length, most: most - flat, say });
  let k = 0;
  return { shapes: [...shapes, ...BOARDS], of: board.map((b) => { if (b !== null) return shapes.length + b; k += 1; return of[k - 1] ?? 0; }) };
}

export function generate(say: (line: string) => void): Record<string, string> {
  const set = settled(rowsOf());
  say(`${String(set.length)} works settled`);
  const all = works(set, outlined(set));
  const { shapes, of } = chosen(set, all, offered(all.filter((_, i) => { const s = set[i]; return s !== undefined && boardOf(s.words, s.size) === null; }), LOT), { count: SHAPES, most: TRIANGLES, say });
  return written(set, shapes, of, say);
}
