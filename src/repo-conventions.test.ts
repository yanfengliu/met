/**
 * Repository conventions that AGENTS.md states in prose, as gates. Bounds of what a green result proves:
 *
 *   1. Line bound. No file under `src/`, `scripts/` or `tests/` has more than 500 lines.
 *      - The bound is inclusive: 500 lines pass, 501 fail. AGENTS.md says "under 500", one line stricter; this gate is the looser reading.
 *      - Lines are counted as an editor counts them: a trailing newline does not open a line, and CRLF counts once.
 *      - Every text file under those three roots counts, whatever its extension. A file with a NUL byte in its first 8000 bytes is binary and skipped, and so is any directory named like generated or task output (node_modules, dist, .shots, output, tmp, coverage, test-results, playwright-report).
 *      - Not counted: `docs/`, the root configs, `index.html`, `parts.html` and anything else outside the three roots.
 *      - A failure names each offender's path and line count.
 *
 *   2. Environment bound. No file under `src/` matches /import\.meta\.env/ or /process\.env/. Runtime inputs reach the app through the page URL (docs/design/spec.md, Query contract), never through the build or process environment.
 *      - The match is textual and unanchored, so a mention in a comment counts too: rephrase the comment. This header writes both patterns as escaped regexes for that reason, so it matches neither.
 *      - Blind spots: an alias of the meta object, a computed key, and reads outside `src/` (the root configs, `scripts/`, `tests/`) are not seen.
 *
 *   3. Anti-vacuity. Each of the three roots must exist and hold at least one text file, so a renamed root or a broken walk fails instead of reporting "passed" for "did not run". The detectors are also run on synthetic input below, so each has been seen to fail.
 *
 *   4. AGENTS.md bound. AGENTS.md at the repository's root holds at most 30,000 bytes of UTF-8 counted with CRLF line endings, the larger of the two forms a checkout holds; with LF endings, as Git stores it, it holds a byte a line less.
 *      - Why: Codex reads only the first 32 KiB (32,768 bytes) of a project doc, and the fleet canon's core generated into the file may grow to its 8,704-byte ceiling as rendered, which fleet's `scripts/test/canon-budget.test.mjs` holds (fleet work unit 28). AGENTS.md holds what every session needs, each gate as one line, and links the rest (../fleet/FLEET.md, "Repo file shape").
 *      - The bound is inclusive: 30,000 bytes pass, 30,001 fail, however the file's lines end when it is read, so a checkout of a passing file is under Codex's limit either way.
 *      - It bounds the whole file, so the canon's room is not reserved: when this gate landed the file left the canon room to reach its ceiling, but a canon sync that grows the canon past what met's own sections leave trips this gate, and then those sections must shrink.
 *      - A missing AGENTS.md fails rather than passing unread; a failure names the size, the excess and where the detail goes instead.
 *
 *   5. Committed render bound. `public/preview.jpg`, the README's picture and the page's link-preview image, is the one render the repository tracks (AGENTS.md, Invariants & boundaries: the owner's decision of 2026-11-11), and it stays what that decision allows.
 *      - It is a whole JPEG, its bytes starting with a start-of-image marker and ending with an end-of-image marker, whose frame header gives 1200 by 630 pixels, read from the file's own bytes with no image library.
 *      - It holds under 300 KiB, read strictly: 307,199 bytes pass, 307,200 fail.
 *      - `index.html`'s `og:image` is its live address, the page's `og:url` with the file's path under `public/` (Vite serves that folder at the site's root), and its `og:image:width` and `og:image:height` are 1200 and 630; the README shows it as an image with alt text, `![…](public/preview.jpg)`.
 *      - No other file git tracks (`git ls-files`, the index, so a staged file counts) ends in .png, .jpg, .jpeg, .webp or .gif, in any letter case; a failure names each, and the listing must hold this file and the picture, so a git that lists nothing cannot pass.
 *      - Blind spots: a raster image under another extension or inside another file, an image not yet staged, and what the picture shows, which a person judges at native size when it is retaken (docs/design/spec.md, First load: Head).
 *
 * This file reads the repository's own sources from disk, asks git which files it tracks and imports nothing from the app. It needs no browser.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** AGENTS.md, Conventions: files under 500 lines. Applied inclusively, see the header. */
const MAX_LINES = 500;
const LINE_ROOTS = ['src', 'scripts', 'tests'] as const;
const ENV_ROOT = 'src/';
const SKIPPED_DIRECTORIES: ReadonlySet<string> = new Set([
  'node_modules',
  'dist',
  '.shots',
  'output',
  'tmp',
  'coverage',
  'test-results',
  'playwright-report',
]);
const BINARY_PROBE_BYTES = 8000;
/** Escaped, so this file's own source matches neither pattern and needs no exemption from itself. */
const ENV_PATTERNS: readonly RegExp[] = [/import\.meta\.env/, /process\.env/];
/** AGENTS.md's ceiling in bytes with CRLF line endings: under Codex's 32 KiB in any checkout, with room for the canon to grow. See the header. */
const MAX_AGENTS_BYTES = 30_000;
/** AGENTS.md, Invariants & boundaries: the one committed render, its size in pixels, and its bound, "under 300 KiB", which a file of exactly this many bytes breaks. */
const PREVIEW_PATH = 'public/preview.jpg';
const PREVIEW_WIDTH = 1200;
const PREVIEW_HEIGHT = 630;
const PREVIEW_BYTE_BOUND = 300 * 1024;
/** Vite serves `public/` at the site's root, so the live address of `public/x` is `x` read against the page's `og:url`. */
const PUBLIC_ROOT = 'public/';
/** An image of the picture with alt text, in the README's Markdown. */
const README_PREVIEW = /!\[[^\]\r\n]+\]\(public\/preview\.jpg\)/;
const RASTER_EXTENSION = /\.(?:png|jpe?g|webp|gif)$/i;

interface SourceFile {
  /** Repository-relative, always with `/` separators. */
  readonly path: string;
  readonly text: string;
}

interface LineOffender {
  readonly path: string;
  readonly lines: number;
}

interface EnvRead {
  readonly path: string;
  readonly line: number;
  readonly text: string;
}

function compareNames(a: { name: string }, b: { name: string }): number {
  return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
}

function walk(directory: string, files: SourceFile[]): void {
  for (const entry of readdirSync(directory, { withFileTypes: true }).sort(compareNames)) {
    const absolute = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!SKIPPED_DIRECTORIES.has(entry.name)) walk(absolute, files);
    } else if (entry.isFile()) {
      const bytes = readFileSync(absolute);
      if (bytes.subarray(0, BINARY_PROBE_BYTES).includes(0)) continue;
      files.push({ path: relative(REPO_ROOT, absolute).split(sep).join('/'), text: bytes.toString('utf8') });
    }
  }
}

/** Every text file under one root. A missing or empty root throws, so the gate cannot pass without reading it. */
function loadRoot(root: string): SourceFile[] {
  const absolute = join(REPO_ROOT, root);
  if (!existsSync(absolute)) {
    throw new Error(`${root}/ does not exist, so this gate would read nothing from it: restore the directory, or remove it from LINE_ROOTS in src/repo-conventions.test.ts in the same commit.`);
  }
  const files: SourceFile[] = [];
  walk(absolute, files);
  if (files.length === 0) {
    throw new Error(`${root}/ holds no text files, so this gate would read nothing from it: the walk is broken or the directory was emptied; fix that, or remove the root from LINE_ROOTS in src/repo-conventions.test.ts.`);
  }
  return files;
}

const LINE_BREAK = /\r\n|\r|\n/;

/** Lines the way an editor counts them. */
function countLines(text: string): number {
  const lines = text.split(LINE_BREAK);
  if (lines.at(-1) === '') lines.pop();
  return lines.length;
}

function lineOffenders(files: readonly SourceFile[]): LineOffender[] {
  return files.map(({ path, text }) => ({ path, lines: countLines(text) })).filter(({ lines }) => lines > MAX_LINES);
}

function envReads(files: readonly SourceFile[]): EnvRead[] {
  const hits: EnvRead[] = [];
  for (const { path, text } of files) {
    if (!path.startsWith(ENV_ROOT)) continue;
    text.split(LINE_BREAK).forEach((line, index) => {
      if (ENV_PATTERNS.some((pattern) => pattern.test(line))) hits.push({ path, line: index + 1, text: line.trim() });
    });
  }
  return hits;
}

function describeLineOffender({ path, lines }: LineOffender): string {
  return `${path} has ${String(lines)} lines, ${String(lines - MAX_LINES)} over the ${String(MAX_LINES)}-line bound: split it into modules of one concern each.`;
}

function describeEnvRead({ path, line, text }: EnvRead): string {
  return `${path}:${String(line)} reads the build or process environment (${text}): src/ takes runtime inputs only from the page URL (docs/design/spec.md, Query contract); put the input in that contract, or read the environment in a root config outside src/.`;
}

/** A text's size in its larger checkout form: its UTF-8 bytes with every line break a CRLF. */
function checkoutBytes(text: string): number {
  return new TextEncoder().encode(text.replace(/\r?\n/g, '\r\n')).length;
}

function describeAgentsSize(bytes: number): string {
  return `AGENTS.md holds ${String(bytes)} bytes with CRLF line endings, ${String(bytes - MAX_AGENTS_BYTES)} over the ${String(MAX_AGENTS_BYTES)}-byte bound, and Codex reads only its first 32 KiB: keep each gate there to one line on what it checks and link where its detail lives, its bounds in its test's header, its red proofs in docs/learning/gate-proofs.md, its design in docs/design/spec.md.`;
}

function agentsSizeProblems(text: string): string[] {
  const bytes = checkoutBytes(text);
  return bytes > MAX_AGENTS_BYTES ? [describeAgentsSize(bytes)] : [];
}

interface PixelSize {
  readonly width: number;
  readonly height: number;
}

/** A frame header's marker, SOF0 to SOF15, which carries the image's size; C4, C8 and CC share the range but are other segments. */
function isFrameMarker(marker: number): boolean {
  return marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
}

/** The size a JPEG's frame header gives, walked to segment by segment from the start-of-image marker, or why the bytes are no whole JPEG. */
function jpegSize(bytes: Buffer): PixelSize | string {
  if (bytes.length < 4 || bytes.readUInt16BE(0) !== 0xffd8) return 'it does not start with the start-of-image marker FF D8';
  if (bytes.readUInt16BE(bytes.length - 2) !== 0xffd9) return 'it does not end with the end-of-image marker FF D9, so it is cut short';
  let at = 2;
  while (at + 4 <= bytes.length) {
    if (bytes.readUInt8(at) !== 0xff) return `byte ${String(at)} should start a segment and does not`;
    const marker = bytes.readUInt8(at + 1);
    if (marker === 0xff) {
      at += 1; // A fill byte before a marker.
    } else if (marker === 0xd9) {
      return 'it ends before any frame header';
    } else if (marker === 0xda) {
      return 'its image data starts before any frame header';
    } else if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      at += 2; // A marker with no length.
    } else if (isFrameMarker(marker)) {
      if (at + 9 > bytes.length) return 'its frame header is cut short';
      return { height: bytes.readUInt16BE(at + 5), width: bytes.readUInt16BE(at + 7) };
    } else {
      at += 2 + bytes.readUInt16BE(at + 2);
    }
  }
  return 'it ends before any frame header';
}

/** Each `<meta>` tag's `property` or `name` with its `content`, read from HTML text. */
function metaContents(html: string): Map<string, string> {
  const meta = new Map<string, string>();
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attributes = new Map(Array.from(tag.matchAll(/([\w:-]+)="([^"]*)"/g), ([, key = '', value = '']) => [key.toLowerCase(), value] as const));
    const key = attributes.get('property') ?? attributes.get('name');
    const content = attributes.get('content');
    if (key !== undefined && content !== undefined) meta.set(key, content);
  }
  return meta;
}

/** What breaks the committed render's bounds (see the header): `bytes` is the picture's, or null when it is missing; `html` is index.html's and `readme` README.md's. */
function previewProblems(bytes: Buffer | null, html: string, readme: string): string[] {
  const retake = 'retake it as docs/design/spec.md, First load: Head, says';
  const problems: string[] = [];
  if (bytes === null) {
    problems.push(`${PREVIEW_PATH} is missing, and README.md and index.html's og:image name it: ${retake}.`);
  } else {
    const size = jpegSize(bytes);
    if (typeof size === 'string') problems.push(`${PREVIEW_PATH} is no whole JPEG: ${size}; ${retake}.`);
    else if (size.width !== PREVIEW_WIDTH || size.height !== PREVIEW_HEIGHT) problems.push(`${PREVIEW_PATH} is ${String(size.width)} by ${String(size.height)} pixels, and the link preview's picture is ${String(PREVIEW_WIDTH)} by ${String(PREVIEW_HEIGHT)}: ${retake}.`);
    if (bytes.length >= PREVIEW_BYTE_BOUND) problems.push(`${PREVIEW_PATH} holds ${String(bytes.length)} bytes, and it must hold under 300 KiB (${String(PREVIEW_BYTE_BOUND)} bytes): ${retake}, at a lower JPEG quality.`);
  }
  const meta = metaContents(html);
  const site = meta.get('og:url');
  if (site === undefined) {
    problems.push('index.html has no og:url, the live address its og:image is read against.');
  } else {
    const address = new URL(PREVIEW_PATH.slice(PUBLIC_ROOT.length), site).href;
    const image = meta.get('og:image');
    if (image !== address) problems.push(`index.html's og:image is ${image ?? 'missing'}, and it should be ${address}, where the live site serves ${PREVIEW_PATH}.`);
  }
  for (const [key, value] of [['og:image:width', PREVIEW_WIDTH], ['og:image:height', PREVIEW_HEIGHT]] as const) {
    if (meta.get(key) !== String(value)) problems.push(`index.html's ${key} is ${meta.get(key) ?? 'missing'}, and it should be ${String(value)}, the picture's.`);
  }
  if (!README_PREVIEW.test(readme)) problems.push(`README.md shows no image of ${PREVIEW_PATH} with alt text: put \`![<what it shows>](${PREVIEW_PATH})\` under its first paragraph.`);
  return problems;
}

/** Every path git tracks: the index, so a staged file counts. */
function trackedFiles(): string[] {
  return execFileSync('git', ['ls-files', '-z'], { cwd: REPO_ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
    .split('\0')
    .filter((path) => path !== '');
}

function strayImages(paths: readonly string[]): string[] {
  return paths.filter((path) => RASTER_EXTENSION.test(path) && path !== PREVIEW_PATH);
}

function describeStrayImage(path: string): string {
  return `${path} is a raster image git tracks, and the repository tracks one alone, ${PREVIEW_PATH} (AGENTS.md, Invariants & boundaries): keep renders, captures and photographs under an ignored path (.shots/, output/, tmp/, research/cache/) and untrack this one with git rm --cached.`;
}

// Each test that reads the roots reads about 280 files (3 MB): 40 ms warm, 6.5 s on first reads in a fresh worktree under load, inside the 10 s the suite's timeout leaves it under the headroom check (`vitest.config.ts`).
describe('repository conventions', () => {
  it('keeps every file under src/, scripts/ and tests/ within 500 lines', () => {
    const files = LINE_ROOTS.flatMap((root) => loadRoot(root));
    expect(lineOffenders(files).map(describeLineOffender)).toEqual([]);
  });

  it('reads no build or process environment under src/', () => {
    expect(envReads(loadRoot('src')).map(describeEnvRead)).toEqual([]);
  });

  it('keeps AGENTS.md within 30,000 bytes with CRLF line endings', () => {
    const path = join(REPO_ROOT, 'AGENTS.md');
    if (!existsSync(path)) throw new Error('AGENTS.md is missing from the repository root, so this gate would read nothing: restore it.');
    expect(agentsSizeProblems(readFileSync(path, 'utf8'))).toEqual([]);
  });

  it('keeps public/preview.jpg a 1200 by 630 JPEG under 300 KiB, named by index.html’s og:image and shown by the README', () => {
    const picture = join(REPO_ROOT, PREVIEW_PATH);
    const bytes = existsSync(picture) ? readFileSync(picture) : null;
    expect(previewProblems(bytes, readFileSync(join(REPO_ROOT, 'index.html'), 'utf8'), readFileSync(join(REPO_ROOT, 'README.md'), 'utf8'))).toEqual([]);
  });

  it('tracks no raster image in git but public/preview.jpg', () => {
    const tracked = trackedFiles();
    expect(tracked, 'the listing is this repository’s: it holds this file').toContain('src/repo-conventions.test.ts');
    expect(tracked, 'and the one picture it allows, which the page and the README name').toContain(PREVIEW_PATH);
    expect(strayImages(tracked).map(describeStrayImage)).toEqual([]);
  });
});

describe('repository convention detectors', () => {
  const lines = (count: number): string => 'x\n'.repeat(count);

  it('counts lines the way an editor does', () => {
    expect(countLines('')).toBe(0);
    expect(countLines('a')).toBe(1);
    expect(countLines('a\n')).toBe(1);
    expect(countLines('a\r\nb\r\n')).toBe(2);
    expect(countLines('a\n\nb')).toBe(3);
  });

  it('passes exactly 500 lines, fails 501 and reports each offender with its path and count', () => {
    const files: SourceFile[] = [
      { path: 'src/at-bound.ts', text: lines(500) },
      { path: 'src/over-by-one.ts', text: lines(501) },
      { path: 'tests/e2e/far-over.spec.ts', text: lines(612) },
    ];
    const offenders = lineOffenders(files);
    expect(offenders).toEqual([
      { path: 'src/over-by-one.ts', lines: 501 },
      { path: 'tests/e2e/far-over.spec.ts', lines: 612 },
    ]);
    expect(offenders.map(describeLineOffender)).toEqual([
      'src/over-by-one.ts has 501 lines, 1 over the 500-line bound: split it into modules of one concern each.',
      'tests/e2e/far-over.spec.ts has 612 lines, 112 over the 500-line bound: split it into modules of one concern each.',
    ]);
  });

  it('passes AGENTS.md at exactly 30,000 bytes with CRLF line endings, fails 30,001, read with either ending, and counts characters as their UTF-8 bytes', () => {
    const atBound = 'x'.repeat(MAX_AGENTS_BYTES);
    expect(agentsSizeProblems(atBound)).toEqual([]);
    expect(agentsSizeProblems(`${atBound}x`)).toEqual([describeAgentsSize(30_001)]);
    // 10,000 lines of one character: 20,000 bytes with LF endings and 30,000 with CRLF, read either way.
    expect(checkoutBytes('x\n'.repeat(10_000))).toBe(30_000);
    expect(checkoutBytes('x\r\n'.repeat(10_000))).toBe(30_000);
    expect(agentsSizeProblems('x\n'.repeat(10_000))).toEqual([]);
    expect(agentsSizeProblems(`${'x\n'.repeat(10_000)}x`)).toEqual([describeAgentsSize(30_001)]);
    expect(checkoutBytes('×')).toBe(2);
    expect(describeAgentsSize(30_001)).toMatch(/^AGENTS\.md holds 30001 bytes with CRLF line endings, 1 over the 30000-byte bound, and Codex reads only its first 32 KiB: /);
  });

  it('finds both environment reads under src/ and ignores everything else', () => {
    const viteEnv = ['import', 'meta', 'env'].join('.');
    const nodeEnv = ['process', 'env'].join('.');
    const files: SourceFile[] = [
      { path: 'src/viewer/a.ts', text: `const a = 1;\nconst mode = ${viteEnv}.MODE;\n` },
      { path: 'src/viewer/b.ts', text: `const port = ${nodeEnv}.MET_PORT;\n` },
      { path: 'src/viewer/clean.ts', text: 'const url = new URL(location.href);\n' },
      { path: 'scripts/met-port.ts', text: `const env = ${nodeEnv};\n` },
      { path: 'vite.config.ts', text: `const env = ${nodeEnv};\n` },
    ];
    expect(envReads(files)).toEqual([
      { path: 'src/viewer/a.ts', line: 2, text: `const mode = ${viteEnv}.MODE;` },
      { path: 'src/viewer/b.ts', line: 1, text: `const port = ${nodeEnv}.MET_PORT;` },
    ]);
  });

  /** A baseline (C0) or progressive (C2) frame header of three components, for `width` by `height`. */
  const frame = (marker: number, width: number, height: number): number[] => [0xff, marker, 0x00, 0x11, 0x08, height >> 8, height & 0xff, width >> 8, width & 0xff, 0x03, ...Array<number>(9).fill(1)];
  const app0 = [0xff, 0xe0, 0x00, 0x07, 0x4a, 0x46, 0x49, 0x46, 0x00];
  const huffman = [0xff, 0xc4, 0x00, 0x04, 0x00, 0x00];
  /** A JPEG of these segments, `fill` bytes of 0xFF padding it before its end-of-image marker, which a marker may have before it. */
  const jpeg = (segments: readonly number[][], fill = 0): Buffer => Buffer.concat([Buffer.from([0xff, 0xd8, ...segments.flat()]), Buffer.alloc(fill, 0xff), Buffer.from([0xff, 0xd9])]);
  const html = '<meta property="og:url" content="https://example.org/met/" />\n<meta property="og:image" content="https://example.org/met/preview.jpg" />\n<meta property="og:image:width" content="1200" />\n<meta content="630" property="og:image:height">';
  const readme = '# met\r\n\r\nA model.\r\n\r\n![The front from Fifth Avenue](public/preview.jpg)\r\n';

  it('reads a JPEG’s size from its frame header, past other segments and fill bytes, and names what makes bytes no whole JPEG', () => {
    expect(jpegSize(jpeg([app0, frame(0xc0, 1200, 630)]))).toEqual({ width: 1200, height: 630 });
    expect(jpegSize(jpeg([app0, huffman, [0xff], frame(0xc2, 1600, 900)])), 'the Huffman table is no frame header').toEqual({ width: 1600, height: 900 });
    expect(jpegSize(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('it does not start with the start-of-image marker FF D8');
    expect(jpegSize(jpeg([app0, frame(0xc0, 1200, 630)]).subarray(0, 20))).toBe('it does not end with the end-of-image marker FF D9, so it is cut short');
    expect(jpegSize(jpeg([app0, [0xff, 0xda, 0x00, 0x02], frame(0xc0, 1200, 630)]))).toBe('its image data starts before any frame header');
    expect(jpegSize(jpeg([app0, [0x00, 0x00]]))).toBe('byte 11 should start a segment and does not');
    expect(jpegSize(jpeg([app0]))).toBe('it ends before any frame header');
    expect(jpegSize(jpeg([app0, [0xff, 0xd9], app0]))).toBe('it ends before any frame header');
  });

  it('passes the picture at 307,199 bytes, fails it at 307,200, at another size, missing, or unnamed by the page and the README', () => {
    const header = jpeg([app0, frame(0xc0, 1200, 630)]).length;
    const sized = (total: number, width = 1200, height = 630): Buffer => jpeg([app0, frame(0xc0, width, height)], total - header);
    expect(sized(PREVIEW_BYTE_BOUND - 1)).toHaveLength(307_199);
    expect(previewProblems(sized(PREVIEW_BYTE_BOUND - 1), html, readme)).toEqual([]);
    expect(previewProblems(sized(PREVIEW_BYTE_BOUND), html, readme)).toEqual([
      'public/preview.jpg holds 307200 bytes, and it must hold under 300 KiB (307200 bytes): retake it as docs/design/spec.md, First load: Head, says, at a lower JPEG quality.',
    ]);
    expect(previewProblems(sized(1000, 1600, 900), html, readme)).toEqual([
      "public/preview.jpg is 1600 by 900 pixels, and the link preview's picture is 1200 by 630: retake it as docs/design/spec.md, First load: Head, says.",
    ]);
    expect(previewProblems(null, html, readme)).toEqual(["public/preview.jpg is missing, and README.md and index.html's og:image name it: retake it as docs/design/spec.md, First load: Head, says."]);
    expect(previewProblems(sized(1000), html.replace('met/preview.jpg', 'met/icon.svg').replace('"630"', '"600"'), readme.replace('(public/preview.jpg)', '(public/icon.svg)'))).toEqual([
      "index.html's og:image is https://example.org/met/icon.svg, and it should be https://example.org/met/preview.jpg, where the live site serves public/preview.jpg.",
      "index.html's og:image:height is 600, and it should be 630, the picture's.",
      'README.md shows no image of public/preview.jpg with alt text: put `![<what it shows>](public/preview.jpg)` under its first paragraph.',
    ]);
    expect(previewProblems(sized(1000), '<meta property="og:title" content="met" />', readme.replace('[The front from Fifth Avenue]', '[]'))).toEqual([
      'index.html has no og:url, the live address its og:image is read against.',
      "index.html's og:image:width is missing, and it should be 1200, the picture's.",
      "index.html's og:image:height is missing, and it should be 630, the picture's.",
      'README.md shows no image of public/preview.jpg with alt text: put `![<what it shows>](public/preview.jpg)` under its first paragraph.',
    ]);
  });

  it('names every tracked raster image but public/preview.jpg, in any letter case', () => {
    const paths = ['public/preview.jpg', 'public/icon.svg', 'src/main.ts', 'docs/a.PNG', 'public/b.jpeg', 'c.Jpg', 'd/e.webp', 'f.gif', 'g.png.txt', 'public/preview.jpg.bak'];
    expect(strayImages(paths)).toEqual(['docs/a.PNG', 'public/b.jpeg', 'c.Jpg', 'd/e.webp', 'f.gif']);
    expect(describeStrayImage('docs/a.PNG')).toMatch(/^docs\/a\.PNG is a raster image git tracks, and the repository tracks one alone, public\/preview\.jpg /);
  });
});
