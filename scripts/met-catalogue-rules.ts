/**
 * The catalogue's rules, free of disk, network and browser (scripts/met-catalogue.ts runs them; scripts/met-catalogue.test.ts checks them): a record of
 * The Met's Collection API (https://metmuseum.github.io/, Object) checked and turned into one catalogue entry, with the colour statistics of its decoded
 * image, or, for a fit-out piece that is itself an object of the collection, into its record alone (`fitOutEntry`): no kind, display or colour, and no
 * estimated size. The rules are written out in docs/research/collection.md (Measurements, Kinds, Colours, Fit-out pieces); a change here changes that
 * section in the same commit. No run-time import, so Node loads this file as it is.
 */
import type { ArtDisplay, ArtKind, ColourSource, FitOutEntry, ObjectRecord, Pick, PlaceholderEntry, Size, SpacePicks } from '../src/model/collection/types.js';
import type * as SizeModule from './met-catalogue-size.js';
import type { MetRecord } from './met-catalogue-size.js';

export type { MetMeasurement, MetRecord, SizeResult } from './met-catalogue-size.js';
/** The measurement rules, in their own module (one concern a file); loaded by URL so Node, which reads .ts as it is, finds it. */
const size = (await import(new URL('./met-catalogue-size.ts', import.meta.url).href)) as typeof SizeModule;
export const { FRAME_DEPTH, dimensionsFromText, noHeightAxes, objectElement, sizeOf } = size;

export const API_OBJECTS = 'https://collectionapi.metmuseum.org/public/collection/v1/objects/';
/** The sampler bins a decoded image into SAMPLER_BINS × SAMPLER_BINS cells; a frame's grid is GRID × GRID of them. */
export const SAMPLER_BINS = 64;
export const GRID = 8;
/** Objects whose largest dimension is under this stand in a vitrine (metres). */
export const VITRINE_BELOW = 0.6;

const STRING_FIELDS = ['accessionNumber', 'title', 'artistDisplayName', 'culture', 'objectDate', 'medium', 'objectName', 'classification', 'department', 'GalleryNumber', 'creditLine', 'objectURL', 'primaryImageSmall', 'dimensions', 'metadataDate'] as const;

/** The record in `text`, the body the API returned for object `id`; throws, naming the object and the field, if it is not a usable record. */
export function parseRecord(text: string, id: number): MetRecord {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error(`Object ${String(id)}: the API returned a body that is not JSON (${text.slice(0, 80)}); fetch it again, or drop the pick.`);
  }
  if (typeof value !== 'object' || value === null) throw new Error(`Object ${String(id)}: the API returned ${JSON.stringify(value)}, not an object record.`);
  const record = value as Record<string, unknown>;
  if (record['objectID'] !== id) throw new Error(`Object ${String(id)}: the record's objectID is ${JSON.stringify(record['objectID'])}; expected ${String(id)}.`);
  for (const field of STRING_FIELDS) {
    if (typeof record[field] !== 'string') throw new Error(`Object ${String(id)}: field ${field} is ${JSON.stringify(record[field])}, not a string; the record format may have changed.`);
  }
  if (typeof record['isPublicDomain'] !== 'boolean') throw new Error(`Object ${String(id)}: field isPublicDomain is not a boolean.`);
  const measurements = record['measurements'];
  if (measurements !== null && !Array.isArray(measurements)) throw new Error(`Object ${String(id)}: field measurements is neither null nor a list.`);
  return value as MetRecord;
}

// --- Kinds ------------------------------------------------------------------------------------------------------------------------------

const VESSEL = /\b(vase|jar|bowl|amphora|krater|hydria|kylix|vessel|ewer|basin|urn|cup|lekythos|pitcher|bottle|dish|plate|tureen|censer|incense burner)\b/;
const BUST = /(^head\b|\bbust\b)/;
const SLAB = /\b(relief|stela|stele|plaque|panel|slab|lintel|shield|akroterion|tapestry|textile)\b/;
const BLOCK = /\b(capital|column|chest|sarcophagus|coffin|drum|canoe|chariot|mastaba)\b/;
const FIGURE = /\b(statue|statuette|figure|group|sculpture|sphinx|lion|crab|deity|armor|armour|garniture|pole)\b/;
const STATUE_NAME = /^(statue|statuette|figure|group)\b/;

/**
 * The placeholder form from the object name and classification (docs/research/collection.md, Kinds), the title only for a figure: a painting is a
 * frame; an armour for a man is a figure and a piece of one a slab; an object named a statue, statuette, figure or group is a figure, whatever it holds;
 * then vessels, busts (named a bust, or a head), reliefs and panels, blocks and figures, in that order; anything else is a block.
 */
export function kindOf(record: MetRecord): ArtKind {
  const name = record.objectName.toLowerCase();
  const text = `${name} ${record.classification.toLowerCase()}`;
  if (record.classification === 'Paintings' || /\b(painting|altarpiece|triptych|diptych)\b/.test(name)) return 'frame';
  if (/^armor\b/i.test(record.classification)) return /\b(armor|armour|garniture|rennzeug)\b/.test(name) ? 'figure' : 'slab';
  if (STATUE_NAME.test(name)) return 'figure';
  if (VESSEL.test(text)) return 'vessel';
  if (BUST.test(name)) return 'bust';
  if (SLAB.test(text)) return 'slab';
  if (BLOCK.test(text)) return 'plinth';
  if (FIGURE.test(`${text} ${record.title.toLowerCase()}`)) return 'figure';
  return 'plinth';
}

/** How the placeholder is shown: frames on a wall, slabs from 0.6 m on a wall, objects under 0.6 m in a vitrine, the rest on a plinth. */
export function displayOf(kind: ArtKind, size: Size): ArtDisplay {
  if (kind === 'frame') return 'wall';
  const largest = Math.max(size.h, size.w, size.d);
  if (largest < VITRINE_BELOW) return 'vitrine';
  return kind === 'slab' ? 'wall' : 'plinth';
}

// --- Colours ----------------------------------------------------------------------------------------------------------------------------

/** A decoded image binned by the sampler: per bin (row-major, top row first) the sums of its pixels' sRGB values and their count. */
export interface Bins {
  readonly width: number;
  readonly height: number;
  readonly n: number;
  readonly sums: readonly number[];
  readonly counts: readonly number[];
}

type Rgb = readonly [number, number, number];

export function hex([r, g, b]: Rgb): string {
  const c = (v: number): string => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

function meanOf(bins: Bins, keep: (i: number, j: number) => boolean): { readonly rgb: Rgb; readonly pixels: number } {
  let [r, g, b, pixels] = [0, 0, 0, 0];
  for (let j = 0; j < bins.n; j++) {
    for (let i = 0; i < bins.n; i++) {
      if (!keep(i, j)) continue;
      const k = j * bins.n + i;
      r += bins.sums[k * 3] ?? 0;
      g += bins.sums[k * 3 + 1] ?? 0;
      b += bins.sums[k * 3 + 2] ?? 0;
      pixels += bins.counts[k] ?? 0;
    }
  }
  return pixels === 0 ? { rgb: [0, 0, 0], pixels } : { rgb: [r / pixels, g / pixels, b / pixels], pixels };
}

function binMean(bins: Bins, i: number, j: number): Rgb | null {
  const k = j * bins.n + i;
  const count = bins.counts[k] ?? 0;
  return count === 0 ? null : [(bins.sums[k * 3] ?? 0) / count, (bins.sums[k * 3 + 1] ?? 0) / count, (bins.sums[k * 3 + 2] ?? 0) / count];
}

/** Bins of the middle of the image, where the object stands: the middle half across and three quarters up; and the border, two bins deep along the top and sides (an object often stands on, or is cut by, the bottom edge). */
const inMiddle = (n: number, i: number, j: number): boolean => i >= n / 4 && i < (3 * n) / 4 && j >= n / 8 && j < (7 * n) / 8;
const onBorder = (n: number, i: number, j: number): boolean => i < 2 || j < 2 || i >= n - 2;
/** A bin is the backdrop's when its colour lies this near (Euclidean, 0..255 a channel) to the colour of any bin of the border. */
const BACKDROP = 30;
/** The object must hold at least this share of the middle's pixels; else the whole middle stands for it. */
const OBJECT_SHARE = 0.05;
const luminance = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const distance = (a: Rgb, b: Rgb): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/**
 * The object's sRGB colour in its image (docs/research/collection.md, Colours). The backdrop is every colour the border shows, gradients and
 * shadows included; the object is the bins of the image's middle whose colour lies more than BACKDROP from each of them (the whole middle when they
 * hold under OBJECT_SHARE of it), and its colour is the mean of the brighter half of their pixels, near the colour it shows in light. A painting's or
 * a relief's colour is the whole image's mean: photographed face on, it fills its image.
 */
export function meanColour(bins: Bins, kind: ArtKind): string {
  if (kind === 'frame' || kind === 'slab') return hex(meanOf(bins, () => true).rgb);
  const n = bins.n;
  const all = Array.from({ length: n * n }, (_, k) => ({ c: binMean(bins, k % n, Math.floor(k / n)), w: bins.counts[k] ?? 0, i: k % n, j: Math.floor(k / n) })).flatMap((b) => (b.c === null || b.w === 0 ? [] : [{ ...b, c: b.c }]));
  const backdrop = all.filter((b) => onBorder(n, b.i, b.j)).map((b) => b.c);
  const middle = all.filter((b) => inMiddle(n, b.i, b.j));
  const object = middle.filter((b) => backdrop.every((c) => distance(c, b.c) > BACKDROP));
  const weight = (list: readonly { w: number }[]): number => list.reduce((sum, b) => sum + b.w, 0);
  const chosen = [...(weight(object) >= OBJECT_SHARE * weight(middle) ? object : middle)].sort((p, q) => luminance(q.c) - luminance(p.c));
  const half = weight(chosen) / 2;
  let taken = 0;
  let [r, g, bl] = [0, 0, 0];
  for (const bin of chosen) {
    if (taken >= half) break;
    const w = Math.min(bin.w, half - taken);
    r += bin.c[0] * w;
    g += bin.c[1] * w;
    bl += bin.c[2] * w;
    taken += w;
  }
  return taken === 0 ? hex(meanOf(bins, () => true).rgb) : hex([r / taken, g / taken, bl / taken]);
}

/** A frame's GRID × GRID cells, row by row from the top: each the mean of its bins' pixels. */
export function gridColours(bins: Bins): string[] {
  const per = bins.n / GRID;
  const out: string[] = [];
  for (let row = 0; row < GRID; row++) {
    for (let col = 0; col < GRID; col++) {
      out.push(hex(meanOf(bins, (i, j) => Math.floor(i / per) === col && Math.floor(j / per) === row).rgb));
    }
  }
  return out;
}

/** Fallback colours (sRGB) by the first medium word that matches, for records without a public-domain image. */
export const MEDIUM_COLOURS: readonly (readonly [RegExp, string])[] = [
  [/\b(gilt|gilded|gold)\b/i, '#b8954a'],
  [/\b(bronze|brass|copper)\b/i, '#6f5434'],
  [/\bsilver\b/i, '#b9bcbd'],
  [/\b(steel|iron)\b/i, '#7d8287'],
  [/\b(marble|alabaster)\b/i, '#ddd7cb'],
  [/\b(granite|basalt|diorite|greywacke)\b/i, '#5e5a57'],
  [/\b(limestone|sandstone)\b/i, '#c2ab86'],
  [/\b(terracotta|earthenware)\b/i, '#b06a45'],
  [/\b(porcelain|stoneware|ceramic)\b/i, '#e4e2da'],
  [/\bwood\b/i, '#76563a'],
  [/\b(oil|tempera|canvas)\b/i, '#6a5a43'],
  [/\bplaster\b/i, '#e8e3d8'],
];

/** Fallback colours by kind, when no medium word matches. */
export const KIND_COLOURS: Readonly<Record<ArtKind, string>> = { figure: '#d6d0c4', bust: '#d6d0c4', vessel: '#cfc7b6', slab: '#cbc3b4', frame: '#6a5a43', plinth: '#b9b1a3' };

export function fallbackColour(medium: string, kind: ArtKind): { readonly colour: string; readonly from: ColourSource } {
  const hit = MEDIUM_COLOURS.find(([pattern]) => pattern.test(medium));
  return hit === undefined ? { colour: KIND_COLOURS[kind], from: 'kind' } : { colour: hit[1], from: 'medium' };
}

// --- Entries ----------------------------------------------------------------------------------------------------------------------------

/** What the script knows about one object when it builds its entry. */
export interface EntryInput {
  readonly record: MetRecord;
  readonly pick: Pick;
  readonly space: SpacePicks;
  /** The day the record was fetched (YYYY-MM-DD) and the SHA-256 of the response body, hex. */
  readonly fetched: string;
  readonly sha256: string;
  /** The image sampled, when the record is public domain and has one. */
  readonly image?: { readonly url: string; readonly sha256: string; readonly bins: Bins };
}

/** Throws unless the record's GalleryNumber is one of its space's, or the pick overrides it to exactly that value. */
export function checkGallery(record: MetRecord, pick: Pick, space: SpacePicks): void {
  const gallery = record.GalleryNumber;
  if (space.galleries.includes(gallery) || pick.gallery?.value === gallery) return;
  // A record that gives no gallery, as one can for an object on view, takes its pick's, which must be one of its space's (docs/research/collection.md,
  // Galleries); `metadataOf` writes it and marks it.
  if (pickedGallery(record, pick, space) !== null) return;
  const override = pick.gallery === undefined ? '' : ` (its pick overrides the gallery to "${pick.gallery.value}")`;
  throw new Error(
    `Object ${String(record.objectID)} ("${record.title}") has GalleryNumber "${gallery}", but space ${space.id} shows galleries ${space.galleries.join(', ')}${override}: it may have moved or gone off view; choose another object, or override the gallery in its pick with the reason.`,
  );
}

/** Whether a record's image may be sampled: public domain and with an image (docs/research/collection.md, Colours). */
export function sampleable(record: MetRecord): boolean {
  return record.isPublicDomain && record.primaryImageSmall !== '';
}

/** An entry's date: the record's objectDate as given, or its pick's text in its place, which stands only while the record still gives the text the pick replaces. */
function dateOf(record: MetRecord, pick: Pick): string {
  if (pick.date === undefined || pick.date.replaces === record.objectDate) return pick.date?.value ?? record.objectDate;
  throw new Error(`Object ${String(record.objectID)} ("${record.title}"): its pick replaces the date "${pick.date.replaces}" with "${pick.date.value}", but the record now gives "${record.objectDate}"; read the record, then correct the pick's date or remove it.`);
}

/** The gallery `pick` gives for `record`, which gives none, when it is one of the space's; else null, and the record's own stands. */
function pickedGallery(record: MetRecord, pick: Pick, space: SpacePicks): string | null {
  const value = pick.gallery?.value;
  return record.GalleryNumber === '' && value !== undefined && space.galleries.includes(value) ? value : null;
}

/**
 * The Met's metadata every entry keeps, as the record gives it but for a date its pick replaces and a gallery its pick gives a record that gives none
 * (each marked), in the order the catalogue writes it.
 */
function metadataOf(record: MetRecord, space: SpacePicks, pick: Pick): Omit<ObjectRecord, 'size' | 'sizeFrom' | 'element' | 'source'> {
  const picked = pickedGallery(record, pick, space);
  return {
    id: record.objectID,
    space: space.id,
    accession: record.accessionNumber,
    title: record.title,
    maker: record.artistDisplayName !== '' ? record.artistDisplayName : record.culture,
    date: dateOf(record, pick),
    ...(pick.date === undefined ? {} : { dateFrom: 'pick' as const }),
    medium: record.medium,
    objectName: record.objectName,
    classification: record.classification,
    department: record.department,
    gallery: picked ?? record.GalleryNumber,
    ...(picked === null ? {} : { galleryFrom: 'pick' as const }),
    creditLine: record.creditLine,
    url: record.objectURL,
    publicDomain: record.isPublicDomain,
  };
}

/** An entry's provenance: the API URL, the day it was fetched, the record's metadataDate and the start of the response body's SHA-256. */
function provenanceOf(input: EntryInput): ObjectRecord['source'] {
  return { url: `${API_OBJECTS}${String(input.record.objectID)}`, fetched: input.fetched, metadataDate: input.record.metadataDate.slice(0, 10), sha256: input.sha256.slice(0, 16) };
}

/** One catalogue entry for one picked object (docs/research/collection.md); throws, naming the object, on a gallery mismatch or an unusable size. */
export function catalogueEntry(input: EntryInput): PlaceholderEntry {
  const { record, pick, space } = input;
  checkGallery(record, pick, space);
  const kind = pick.kind?.value ?? kindOf(record);
  const sized = sizeOf(record, kind, pick);
  const display = pick.display?.value ?? displayOf(kind, sized.size);
  if (input.image !== undefined && !sampleable(record)) throw new Error(`Object ${String(record.objectID)}: an image was sampled for a record that is not public domain or has none; sample only sampleable records.`);
  const fallback = fallbackColour(record.medium, kind);
  const colour = input.image === undefined ? fallback.colour : meanColour(input.image.bins, kind);
  return {
    ...metadataOf(record, space, pick),
    kind,
    kindFrom: pick.kind === undefined ? 'name' : 'pick',
    display,
    displayFrom: pick.display === undefined ? 'rule' : 'pick',
    size: sized.size,
    sizeFrom: sized.sizeFrom,
    element: sized.element,
    ...(sized.pedestal === undefined ? {} : { pedestal: sized.pedestal }),
    ...(sized.framed === undefined ? {} : { framed: sized.framed }),
    colour,
    ...(kind === 'frame' && input.image !== undefined ? { grid: gridColours(input.image.bins) } : {}),
    colourFrom: input.image === undefined ? fallback.from : 'image',
    source: provenanceOf(input),
    ...(input.image === undefined ? {} : { image: { url: input.image.url, sha256: input.image.sha256.slice(0, 16), width: input.image.bins.width, height: input.image.bins.height } }),
  };
}

/**
 * One catalogue entry for a fit-out piece that is itself an object of the collection (docs/research/collection.md, Fit-out pieces): its record's
 * metadata and its size as the record measures it. Its space's own build steps make it, so nothing of a placeholder is derived: no kind, no colour, no
 * sampled image. Throws, naming the object, on a gallery mismatch, a pick's kind or display, a sampled image, or an axis neither record nor pick gives.
 */
export function fitOutEntry(input: EntryInput): FitOutEntry {
  const { record, pick, space } = input;
  const set = [pick.kind === undefined ? '' : 'kind', pick.display === undefined ? '' : 'display'].filter((name) => name !== '');
  if (set.length > 0) throw new Error(`Object ${String(record.objectID)} ("${record.title}") is a fit-out piece of ${space.id}, which the space's own steps build: its pick sets a ${set.join(' and a ')}, which only a placeholder has; remove ${set.length === 1 ? 'it' : 'them'}.`);
  if (input.image !== undefined) throw new Error(`Object ${String(record.objectID)}: an image was sampled for a fit-out piece, which takes its colours from its own materials; sample none.`);
  checkGallery(record, pick, space);
  const sized = sizeOf(record, null, pick);
  return { ...metadataOf(record, space, pick), display: 'fit-out', size: sized.size, sizeFrom: sized.sizeFrom, element: sized.element, source: provenanceOf(input) };
}
