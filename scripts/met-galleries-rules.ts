/**
 * The galleries' objects, the rules (scripts/met-galleries.ts; docs/research/galleries.md, Objects): reading The Met's Open Access CSV, ranking each
 * gallery's objects, and the generated files' text. Pure, so scripts/met-galleries.test.ts runs it on fixtures; the script wires in the network, the
 * browser and the disk.
 * Owner's rule, 2026-12-09: up to about 15 objects a gallery, the biggest and most notable first, each one placed in the gallery The Met's data gives it.
 */
import type { PlaceholderEntry } from '../src/model/collection/types.js';

/** The CSV, a release of The Met's Open Access data (CC0): one row an object, `Gallery Number` among its columns. */
export const OPEN_ACCESS_CSV = 'https://media.githubusercontent.com/media/metmuseum/openaccess/master/MetObjects.csv';

/** Up to this many objects a gallery (owner, 2026-12-09). */
export const PER_GALLERY = 15;
/** At most this many of a gallery's ranked candidates are asked of the API before the gallery stops short of PER_GALLERY. */
export const CANDIDATES = 30;

/**
 * Every row of a CSV (RFC 4180: quoted fields, doubled quotes inside them, line breaks inside quotes, CRLF or LF), fed in chunks: `push` takes text and
 * returns the rows it completed; `end` returns the last one. The file is 341 MB, so it is read as a stream, never whole.
 */
export class CsvRows {
  private field = '';
  private row: string[] = [];
  private quoted = false;
  /** Inside quotes, a quote just read: the next character says whether it closed them or was the first of a doubled quote. */
  private pendingQuote = false;

  push(text: string): string[][] {
    const out: string[][] = [];
    for (let i = 0; i < text.length; i++) {
      const c = text[i] as string;
      if (this.pendingQuote) {
        this.pendingQuote = false;
        if (c === '"') {
          this.field += '"';
          continue;
        }
        this.quoted = false;
      }
      if (this.quoted) {
        if (c === '"') this.pendingQuote = true;
        else this.field += c;
        continue;
      }
      if (c === '"' && this.field.length === 0) this.quoted = true;
      else if (c === ',') {
        this.row.push(this.field);
        this.field = '';
      } else if (c === '\n') {
        this.row.push(this.field.endsWith('\r') ? this.field.slice(0, -1) : this.field);
        this.field = '';
        out.push(this.row);
        this.row = [];
      } else this.field += c;
    }
    return out;
  }

  end(): string[][] {
    if (this.pendingQuote) this.quoted = false;
    if (this.field.length === 0 && this.row.length === 0) return [];
    this.row.push(this.field.endsWith('\r') ? this.field.slice(0, -1) : this.field);
    const last = this.row;
    this.row = [];
    this.field = '';
    return [last];
  }
}

/** What the ranking reads of one CSV row. */
export interface Candidate {
  readonly id: number;
  readonly gallery: string;
  readonly highlight: boolean;
  readonly timeline: boolean;
  readonly publicDomain: boolean;
  /** The largest dimension the row's `Dimensions` text gives, in metres; 0 when it gives none. */
  readonly largest: number;
}

/** The columns read, by their header names. */
const COLUMNS = ['Object ID', 'Gallery Number', 'Is Highlight', 'Is Timeline Work', 'Is Public Domain', 'Dimensions'] as const;

/** Column indexes from the header row, or a message naming the columns it lacks. */
export function columnsOf(header: readonly string[]): Record<(typeof COLUMNS)[number], number> | string {
  const clean = header.map((h) => h.replace(/^\uFEFF/, '').trim());
  const out = {} as Record<(typeof COLUMNS)[number], number>;
  const missing: string[] = [];
  for (const c of COLUMNS) {
    const i = clean.indexOf(c);
    if (i < 0) missing.push(c);
    out[c] = i;
  }
  return missing.length > 0 ? `The CSV lacks the columns ${missing.join(', ')}.` : out;
}

/** Every "(n cm)" or "n cm" in a dimensions text, the largest in metres; 0 when it gives none. */
export function largestOf(dimensions: string): number {
  let best = 0;
  for (const m of dimensions.matchAll(/(\d+(?:\.\d+)?)\s*cm\b/g)) best = Math.max(best, Number(m[1]) / 100);
  return best;
}

/** A row as a candidate, when its gallery is one of `galleries`. */
export function candidateOf(row: readonly string[], col: Record<(typeof COLUMNS)[number], number>, galleries: ReadonlySet<string>): Candidate | null {
  const gallery = (row[col['Gallery Number']] ?? '').trim();
  if (!galleries.has(gallery)) return null;
  const id = Number(row[col['Object ID']]);
  if (!Number.isInteger(id) || id <= 0) return null;
  const yes = (k: (typeof COLUMNS)[number]): boolean => (row[col[k]] ?? '').trim().toLowerCase() === 'true';
  return { id, gallery, highlight: yes('Is Highlight'), timeline: yes('Is Timeline Work'), publicDomain: yes('Is Public Domain'), largest: largestOf(row[col['Dimensions']] ?? '') };
}

/** The ranking (owner, 2026-12-09: the biggest and most notable first): The Met's highlights, then its timeline works, then public domain (whose image gives its colours), then the largest, then the lowest ID, so the order is total and repeatable. */
export function rank(a: Candidate, b: Candidate): number {
  const flag = (x: boolean): number => (x ? 1 : 0);
  return flag(b.highlight) - flag(a.highlight) || flag(b.timeline) - flag(a.timeline) || flag(b.publicDomain) - flag(a.publicDomain) || b.largest - a.largest || a.id - b.id;
}

/** Each gallery's candidates, ranked, at most CANDIDATES of them. */
export function rankedByGallery(candidates: readonly Candidate[]): Map<string, Candidate[]> {
  const by = new Map<string, Candidate[]>();
  for (const c of candidates) {
    const list = by.get(c.gallery) ?? [];
    list.push(c);
    by.set(c.gallery, list);
  }
  for (const [g, list] of by) by.set(g, list.sort(rank).slice(0, CANDIDATES));
  return by;
}

/** A space id for a gallery's objects, as the catalogue's entries carry one (`ObjectRecord.space`). */
export const gallerySpace = (gallery: string): string => `gallery-${gallery}`;

/** Each shard under this many characters, well under the 1 MiB a file may hold (AGENTS.md, R23), and its lines packed under PACK characters. */
export const SHARD_CHARS = 800_000;
/** And at most this many entries, so a shard keeps under the 500 lines src/repo-conventions.test.ts allows even with one entry a line. */
export const SHARD_ENTRIES = 440;
const PACK = 2000;

/** The entries in shards, in gallery-number and then rank order, each under SHARD_CHARS when written and of at most SHARD_ENTRIES. */
export function shardsOf(entries: readonly PlaceholderEntry[]): PlaceholderEntry[][] {
  const shards: PlaceholderEntry[][] = [];
  let current: PlaceholderEntry[] = [];
  let size = 0;
  for (const e of entries) {
    const n = JSON.stringify(e).length + 2;
    if (current.length > 0 && (size + n > SHARD_CHARS || current.length >= SHARD_ENTRIES)) {
      shards.push(current);
      current = [];
      size = 0;
    }
    current.push(e);
    size += n;
  }
  if (current.length > 0) shards.push(current);
  return shards;
}

/** Records packed several to a line, so a shard of hundreds of entries keeps under the 500 lines src/repo-conventions.test.ts allows. */
function packed(records: readonly string[]): string[] {
  const out: string[] = [];
  let line = '';
  for (const r of records) {
    if (line.length > 0 && line.length + r.length + 1 > PACK) {
      out.push(`  ${line}`);
      line = '';
    }
    line = line.length > 0 ? `${line} ${r}` : r;
  }
  if (line.length > 0) out.push(`  ${line}`);
  return out;
}

/** Where the generated objects came from, written into each file's header. */
export interface ObjectsSource {
  readonly csv: string;
  readonly csvFetched: string;
  readonly csvSha256: string;
  readonly api: string;
  readonly generated: string;
  readonly sampler: string;
}

const HEADER = (source: ObjectsSource): string[] => [
  '/**',
  ' * GENERATED by scripts/met-galleries.ts from The Met\u2019s Open Access data (CC0 1.0): do not edit by hand (docs/research/galleries.md, Objects).',
  ` * Ranked from ${source.csv} (fetched ${source.csvFetched}, sha256 ${source.csvSha256.slice(0, 16)}), each object confirmed in its gallery by its record at`,
  ` * ${source.api} and sized and coloured by scripts/met-catalogue-rules.ts; generated ${source.generated}; ${source.sampler}.`,
  ' */',
];

/** One shard's text: `GALLERY_OBJECTS_<k>`, one entry per record, packed. */
export function renderShard(k: number, entries: readonly PlaceholderEntry[], source: ObjectsSource): string {
  return [...HEADER(source), "import type { PlaceholderEntry } from '../collection/types.js';", '', `export const GALLERY_OBJECTS_${String(k)}: readonly PlaceholderEntry[] = [`, ...packed(entries.map((e) => `${JSON.stringify(e)},`)), '];', ''].join('\n');
}

/** The index of the shards: every entry, in order, as `GALLERY_OBJECTS`. */
export function renderIndex(count: number, source: ObjectsSource): string {
  const ks = Array.from({ length: count }, (_, k) => k);
  return [
    ...HEADER(source),
    "import type { PlaceholderEntry } from '../collection/types.js';",
    ...ks.map((k) => `import { GALLERY_OBJECTS_${String(k)} } from './objects-${String(k)}.js';`),
    '',
    `export const GALLERY_OBJECTS: readonly PlaceholderEntry[] = [${ks.map((k) => `...GALLERY_OBJECTS_${String(k)}`).join(', ')}];`,
    '',
  ].join('\n');
}
