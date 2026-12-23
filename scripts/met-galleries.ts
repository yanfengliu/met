/**
 * The galleries' objects (docs/research/galleries.md, Objects), run by hand with Node's own TypeScript support, never in CI or the build:
 *   npm run met-galleries                         every gallery of the floor map but those the collection's spaces fit out (picks.ts)
 *   npm run met-galleries -- --only 304,521       only those galleries, writing nothing: a trial that prints what it would keep
 *   npm run met-galleries -- --add 601,602        those galleries' objects in a shard of their own after the others, which stay as they are; none of the
 *                                                 galleries may have objects yet
 * It reads The Met's Open Access CSV (fetched once into research/cache/openaccess/, ignored), ranks each gallery's objects (scripts/met-galleries-rules.ts),
 * and asks the Collection API for each candidate's record in turn, one request a second through the catalogue's cache (research/cache/met-api/), until
 * the gallery holds PER_GALLERY objects whose records place them in it and give them a size, or CANDIDATES have been asked. A public-domain record's
 * image is sampled in the system Chrome as the catalogue's are. It writes src/model/galleries/objects-*.ts and objects.ts all at once, or nothing.
 * Exits 0 written (or a trial done), 1 on a failure, 2 on a block by the API (HTTP 403 or 429), saying when to retry; the cache lets a rerun start where
 * the last stopped.
 * Bound: an object is taken as on view in its gallery when its record says so; the CSV only orders the asking.
 */
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

import { chromium } from '@playwright/test';
import type { Browser } from '@playwright/test';

import type * as IoModule from './met-api-io.js';
import type * as RulesModule from './met-catalogue-rules.js';
import type * as RunModule from './met-catalogue-run.js';
import type * as GalleryRulesModule from './met-galleries-rules.js';
import type { Candidate } from './met-galleries-rules.js';
import type { PlaceholderEntry, SpacePicks } from '../src/model/collection/types.js';
import type { FloorMap } from '../src/model/galleries/types.js';

const ROOT = resolve(import.meta.dirname, '..');
const API_CACHE = join(ROOT, 'research', 'cache', 'met-api');
const CSV_CACHE = join(ROOT, 'research', 'cache', 'openaccess');
const OUT = join(ROOT, 'src', 'model', 'galleries');
const USER_AGENT = 'met-model-galleries/1 (a procedural model of The Met; one request a second)';
const SAMPLER = 'met-catalogue sampler 1: each image decoded by the system Chrome (createImageBitmap, canvas 2D getImageData, sRGB) into 64 × 64 bins of summed pixels';

const load = async <T>(path: string): Promise<T> => (await import(new URL(path, import.meta.url).href)) as T;

/** The image sampler failed in a fresh page too: the run stops, writing nothing, rather than taking every later object for refused. */
class SamplerError extends Error {
  override readonly name = 'SamplerError';
}
const io = await load<typeof IoModule>('./met-api-io.ts');
const rules = await load<typeof RulesModule>('./met-catalogue-rules.ts');
const runner = await load<typeof RunModule>('./met-catalogue-run.ts');
const g = await load<typeof GalleryRulesModule>('./met-galleries-rules.ts');

/** The CSV on disk, fetched once; its fetch day and SHA-256 for the files' headers. */
async function csvFile(): Promise<{ file: string; fetched: string; sha256: string }> {
  const file = join(CSV_CACHE, 'MetObjects.csv');
  const meta = `${file}.json`;
  if (!existsSync(file) || !existsSync(meta)) {
    mkdirSync(CSV_CACHE, { recursive: true });
    console.log(`Fetching ${g.OPEN_ACCESS_CSV} (about 340 MB) into ${CSV_CACHE}`);
    const res = await fetch(g.OPEN_ACCESS_CSV, { headers: { 'user-agent': USER_AGENT } });
    if (!res.ok || !res.body) throw new Error(`${g.OPEN_ACCESS_CSV}: HTTP ${String(res.status)}`);
    await pipeline(Readable.fromWeb(res.body as Parameters<typeof Readable.fromWeb>[0]), createWriteStream(`${file}.tmp`));
    renameSync(`${file}.tmp`, file);
    const hash = createHash('sha256');
    await pipeline(createReadStream(file), hash);
    writeFileSync(meta, JSON.stringify({ url: g.OPEN_ACCESS_CSV, fetched: new Date().toISOString().slice(0, 10), sha256: hash.digest('hex'), bytes: statSync(file).size }));
  }
  const { fetched, sha256 } = JSON.parse(readFileSync(meta, 'utf8')) as { fetched: string; sha256: string };
  return { file, fetched, sha256 };
}

/** Every row of the CSV whose gallery is one of `galleries`, as a candidate. */
async function candidatesFrom(file: string, galleries: ReadonlySet<string>): Promise<Candidate[]> {
  const parser = new g.CsvRows();
  const out: Candidate[] = [];
  let col: ReturnType<typeof g.columnsOf> | null = null;
  const take = (rows: string[][]): void => {
    for (const row of rows) {
      if (col === null) {
        col = g.columnsOf(row);
        if (typeof col === 'string') throw new Error(col);
        continue;
      }
      if (typeof col === 'string') return;
      const c = g.candidateOf(row, col, galleries);
      if (c) out.push(c);
    }
  };
  for await (const chunk of createReadStream(file, { encoding: 'utf8' })) take(parser.push(chunk as string));
  take(parser.end());
  return out;
}

async function main(args: readonly string[]): Promise<number> {
  const named = (flag: string): ReadonlySet<string> | null => {
    const at = args.indexOf(flag);
    return at >= 0 ? new Set((args[at + 1] ?? '').split(',').filter((s) => s !== '')) : null;
  };
  const adding = named('--add');
  const only = adding ?? named('--only');
  const maps = await Promise.all(['g', '1', '1m', '2'].map(async (f) => Object.values(await load<Record<string, FloorMap>>(`../src/model/galleries/floormap-${f}.ts`))[0] as FloorMap));
  const { SPACES } = await load<{ SPACES: readonly SpacePicks[] }>('../src/model/collection/picks.ts');
  const fitted = new Set(SPACES.flatMap((s) => s.galleries.filter((n) => s.shared?.includes(n) !== true)));
  // An object the catalogue already holds (a placeholder, or a fit-out piece such as the Laurelton Hall loggia, 133) is never placed again in a gallery.
  const catalogued = new Set(SPACES.flatMap((s) => [...s.picks, ...(s.fitOut ?? [])].map((p) => p.id)));
  const numbered = /^\d{3}[a-z]?$/i;
  const all = new Set(maps.flatMap((m) => m.rooms.filter((r) => r.type === 'gallery' && r.name !== null && numbered.test(r.name)).map((r) => r.name as string)));
  const galleries = new Set([...all].filter((n) => !fitted.has(n) && (only === null || only.has(n))));
  const committed = readdirSync(OUT).filter((f) => /^objects-\d+\.ts$/.test(f));
  if (adding !== null) {
    const held = new Set<string>();
    for (const f of committed) for (const list of Object.values(await load<Record<string, readonly PlaceholderEntry[]>>(`../src/model/galleries/${f}`))) for (const e of list) held.add(e.gallery);
    const again = [...adding].filter((n) => held.has(n));
    if (again.length > 0) throw new Error(`${again.join(', ')}: already among the committed objects; a full run renews them.`);
    const unasked = [...adding].filter((n) => !galleries.has(n));
    if (unasked.length > 0) throw new Error(`${unasked.join(', ')}: not a numbered gallery of the map, or one a hand-built space fits out alone.`);
  }
  console.log(`Galleries: ${String(all.size)} on the map, ${String(fitted.size)} the collection's spaces fit out; asking for ${String(galleries.size)}.`);

  const csv = await csvFile();
  const ranked = g.rankedByGallery((await candidatesFrom(csv.file, galleries)).filter((c) => !catalogued.has(c.id)));
  console.log(`The CSV places objects in ${String(ranked.size)} of them.`);

  const fetcher = new runner.Fetcher({
    fetch: (url, init) => fetch(url, init),
    clock: { now: () => Date.now(), sleep: (ms) => new Promise((done) => setTimeout(done, ms)) },
    store: io.diskStore(API_CACHE),
    gapMs: 1000,
    userAgent: USER_AGENT,
    rerun: only === null ? 'npm run met-galleries' : `npm run met-galleries -- ${adding === null ? '--only' : '--add'} ${[...only].join(',')}`,
  });
  let browser: Browser | null = null;
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
    const live = browser;
    let page = await live.newPage();
    /**
     * An image sampled in the page, which is opened again once if it fails: on 2026-12-10 the page gave out after about 1,500 images and every later
     * sample threw, which the run took for refused objects, leaving 220 galleries empty. A second failure stops the run (`SamplerError`).
     */
    const sampleOrStop = async (body: Uint8Array, type: string): Promise<Awaited<ReturnType<typeof io.sampleImage>>> => {
      try {
        return await io.sampleImage(page, body, type, rules.SAMPLER_BINS);
      } catch {
        await page.close().catch(() => undefined);
        page = await live.newPage();
        try {
          return await io.sampleImage(page, body, type, rules.SAMPLER_BINS);
        } catch (again) {
          throw new SamplerError(`the image sampler failed twice, the second time in a fresh page: ${again instanceof Error ? again.message : String(again)}`);
        }
      }
    };
    const entries: PlaceholderEntry[] = [];
    const short: string[] = [];
    const today = new Date().toISOString().slice(0, 10);
    for (const gallery of [...ranked.keys()].sort()) {
      const space: SpacePicks = { id: g.gallerySpace(gallery), title: `Gallery ${gallery}`, galleries: [gallery], picks: [] };
      const kept: PlaceholderEntry[] = [];
      const refused: string[] = [];
      for (const c of ranked.get(gallery) ?? []) {
        if (kept.length >= g.PER_GALLERY) break;
        const url = `${rules.API_OBJECTS}${String(c.id)}`;
        let got: Awaited<ReturnType<typeof fetcher.get>>;
        try {
          got = await fetcher.get(url);
        } catch (error) {
          // An object the API does not serve (HTTP 404) is one candidate refused; a block or a failed connection stops the run.
          if (error instanceof Error && !(error instanceof runner.BlockedError) && / answered HTTP \d+ /.test(error.message)) {
            refused.push(`${String(c.id)}: ${error.message.slice(0, 80)}`);
            continue;
          }
          throw error;
        }
        try {
          const record = rules.parseRecord(new TextDecoder().decode(got.body), c.id);
          let image: { url: string; sha256: string; bins: Awaited<ReturnType<typeof io.sampleImage>> } | undefined;
          if (record.GalleryNumber === gallery && rules.sampleable(record)) {
            const img = await fetcher.get(record.primaryImageSmall);
            image = { url: record.primaryImageSmall, sha256: createHash('sha256').update(img.body).digest('hex'), bins: await sampleOrStop(img.body, img.contentType) };
          }
          const entry = rules.catalogueEntry({ record, pick: { id: c.id }, space, fetched: got.fetched.slice(0, 10), sha256: createHash('sha256').update(got.body).digest('hex'), ...(image ? { image } : {}) });
          kept.push(entry);
        } catch (error) {
          if (error instanceof SamplerError || error instanceof runner.BlockedError) throw error;
          refused.push(`${String(c.id)}: ${error instanceof Error ? error.message.slice(0, 140) : String(error)}`);
        }
      }
      entries.push(...kept);
      if (kept.length < g.PER_GALLERY) short.push(`${gallery} ${String(kept.length)}`);
      console.log(`${gallery}: ${String(kept.length)} kept, ${String(refused.length)} refused${refused.length > 0 && (only !== null || kept.length === 0) ? `\n    ${refused.join('\n    ')}` : ''}`);
    }
    console.log(`${String(entries.length)} objects in ${String(new Set(entries.map((e) => e.gallery)).size)} galleries; short of ${String(g.PER_GALLERY)}: ${short.join(', ') || 'none'}.`);
    console.log(`Network requests: ${String(fetcher.requests)}; cache hits: ${String(fetcher.hits)}.`);
    if (only !== null) {
      for (const e of entries) console.log(`  ${e.gallery} ${String(e.id)} ${e.kind}/${e.display} ${e.size.h.toFixed(2)}×${e.size.w.toFixed(2)}×${e.size.d.toFixed(2)} ${e.title.slice(0, 60)}`);
      if (adding === null || entries.length === 0) return 0;
    }
    const source = { csv: g.OPEN_ACCESS_CSV, csvFetched: csv.fetched, csvSha256: csv.sha256, api: rules.API_OBJECTS, generated: today, sampler: `${SAMPLER}; Chrome ${browser.version()}` };
    const shards = g.shardsOf(entries);
    const first = adding === null ? 0 : committed.length;
    const staged = shards.map((s, k) => ({ file: join(OUT, `objects-${String(first + k)}.ts`), text: g.renderShard(first + k, s, source) }));
    staged.push({ file: join(OUT, 'objects.ts'), text: g.renderIndex(first + shards.length, source) });
    for (const s of staged) writeFileSync(`${s.file}.tmp`, s.text);
    if (adding === null) for (const old of committed.filter((f) => !staged.some((s) => basename(s.file) === f))) rmSync(join(OUT, old));
    for (const s of staged) renameSync(`${s.file}.tmp`, s.file);
    console.log(`Wrote ${String(staged.length)} files into ${OUT}.`);
    return 0;
  } catch (error) {
    if (error instanceof runner.BlockedError) {
      console.error(error.message);
      return 2;
    }
    throw error;
  } finally {
    await browser?.close();
  }
}

if (import.meta.main) {
  main(process.argv.slice(2))
    .then((code) => {
      process.exit(code);
    })
    .catch((error: unknown) => {
      console.error(`met-galleries: nothing written. ${error instanceof Error ? error.message : String(error)}`);
      process.exit(1);
    });
}
