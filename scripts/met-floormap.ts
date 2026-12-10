/**
 * The floor map's galleries (docs/research/galleries.md), run by hand with Node's own TypeScript support, never in CI or the build:
 *   npm run met-floormap
 * It fetches the two zoom-16 tiles of The Met's floor map that cover the building (scripts/met-floormap-rules.ts `TILES`), one request a second, through a
 * cache under research/cache/floormap/ (ignored: a rerun reads the cache and asks the network nothing), decodes them (scripts/met-floormap-mvt.ts), turns
 * every room, column and line of the floors the model builds into the world frame, and writes src/model/galleries/floormap-{g,1,1m,2}.ts all at once,
 * each through a temporary file, or none of them: a failed fetch or decode stops the run before any file is touched.
 * Exits 0 written, 1 on a failure, naming it. Bound: it takes the map as given; the rooms' checks are src/model/galleries/floormap.test.ts.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';

import type * as MvtModule from './met-floormap-mvt.js';
import type * as RulesModule from './met-floormap-rules.js';
import type { FrameConstants, SourceTile } from './met-floormap-rules.js';

const ROOT = resolve(import.meta.dirname, '..');
const CACHE = join(ROOT, 'research', 'cache', 'floormap');
const OUT = join(ROOT, 'src', 'model', 'galleries');
const USER_AGENT = 'met-model-floormap/1 (a procedural model of The Met; one request a second)';

const load = async <T>(path: string): Promise<T> => (await import(new URL(path, import.meta.url).href)) as T;
const mvt = await load<typeof MvtModule>('./met-floormap-mvt.ts');
const rules = await load<typeof RulesModule>('./met-floormap-rules.ts');
const frame = await load<FrameConstants>('../src/model/frame.ts');

async function tileBytes(url: string, file: string): Promise<{ bytes: Uint8Array; fetched: string }> {
  const meta = `${file}.json`;
  if (existsSync(file) && existsSync(meta)) {
    const { fetched } = JSON.parse(readFileSync(meta, 'utf8')) as { fetched: string };
    return { bytes: new Uint8Array(readFileSync(file)), fetched };
  }
  const res = await fetch(url, { headers: { 'user-agent': USER_AGENT } });
  if (!res.ok) throw new Error(`${url}: HTTP ${String(res.status)}`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  const fetched = new Date().toISOString().slice(0, 10);
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(file, bytes);
  writeFileSync(meta, JSON.stringify({ url, fetched }));
  await new Promise((r) => setTimeout(r, 1000));
  return { bytes, fetched };
}

try {
  const tiles: SourceTile[] = [];
  const sources: { url: string; sha256: string }[] = [];
  let fetched = '';
  for (const t of rules.TILES) {
    const url = rules.tileUrl(t);
    const got = await tileBytes(url, join(CACHE, `${String(rules.ZOOM)}-${String(t.x)}-${String(t.y)}.pbf`));
    const raw = got.bytes[0] === 0x1f && got.bytes[1] === 0x8b ? new Uint8Array(gunzipSync(got.bytes)) : got.bytes;
    tiles.push({ x: t.x, y: t.y, layers: mvt.decodeTile(raw) });
    sources.push({ url, sha256: createHash('sha256').update(got.bytes).digest('hex') });
    fetched = got.fetched > fetched ? got.fetched : fetched;
  }
  const maps = rules.buildFloorMaps(tiles, frame);
  const written: string[] = [];
  const staged = Object.values(maps).map((map) => {
    const file = join(OUT, `floormap-${map.floor.toLowerCase()}.ts`);
    const text = rules.renderFloorMap(map, { fetched, tiles: sources });
    writeFileSync(`${file}.tmp`, text);
    return { file, map, bytes: Buffer.byteLength(text) };
  });
  for (const s of staged) {
    renameSync(`${s.file}.tmp`, s.file);
    const galleries = s.map.rooms.filter((r) => r.type === 'gallery').length;
    written.push(`${s.file}: ${String(s.map.rooms.length)} rooms (${String(galleries)} galleries), ${String(s.map.lines.length)} lines, ${String(s.bytes)} bytes`);
  }
  console.log(written.join('\n'));
} catch (error) {
  console.error(`met-floormap: nothing written. ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
