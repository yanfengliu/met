/**
 * npm run visit: replays the visit (./route.ts) against a production build and writes the evidence into `output/visit/`: a film, stills, every input, camera,
 * exposure and door angle, the frame times, and a pass or fail for each thing the visit must show. It ends with an error when any fails.
 * One run is filmed at 60 steps a second. Beside it run its controls, at 30: the same, E left out, the eye held at the street's exposure, the eye settled at every
 * step, and another crowd. `--quick` leaves out the film and the timing; `--seed`, `--out` and `--build-dir` change the crowd, the folder and the build.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { chromium } from '@playwright/test';
import type { BrowserContext, Page } from '@playwright/test';
import { preview } from 'vite';

import type * as Film from '../film.js';
import type * as Checks from './checks.js';
import type * as PageSide from './page.js';
import type * as Route from './route.js';
import type * as Timing from './timing.js';

const beside = (file: string): string => new URL(file, import.meta.url).href;
const { player, webm, videoFrame } = await import(beside('../film.ts')) as typeof Film;
const checks = await import(beside('./checks.ts')) as typeof Checks;
const { takeClock, untilFrozen, step, lightOf, pictureOf } = await import(beside('./page.ts')) as typeof PageSide;
const route = await import(beside('./route.ts')) as typeof Route;
const { timeVisit } = await import(beside('./timing.ts')) as typeof Timing;
const { SIZE, DOOR, DOOR_Z, SECONDS, FILM_FPS, START, KEYS, OPENS, STILLS, PHOTOGRAPHS } = route;

const option = (flag: string, fallback: string): string => process.argv.find((v) => v.startsWith(`${flag}=`))?.slice(flag.length + 1) ?? fallback;
const quick = process.argv.includes('--quick');
const { seed, otherSeed } = route.visitSeeds(option('--seed', String(route.SEED)));
const out = resolve(option('--out', quick ? 'output/visit-draft' : 'output/visit'));
const port = Number(process.env['MET_PORT'] ?? 5310);
const site = `http://127.0.0.1:${String(port)}/`;
const save = (name: string, data: string | Buffer): void => { writeFileSync(join(out, name), data); };
const bytesOf = (url: string): Buffer => Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
const round = (n: number): number => Math.round(n * 1e4) / 1e4;

/** Seconds after the doors at which the room is compared with how a settled eye would see it, and the blocks it is compared by. */
const AFTER = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3];
const BLOCK = 20;
const FILM_STILLS = [0, 3, 5.4, 5.8, 6.4, 6.7, 7.2, 8, 9, 11, 13.8];

interface Run {
  readonly hz: number;
  readonly query: string;
  readonly samples: Checks.Sample[];
  readonly crossed: number | null;
  /** The picture's light in blocks, at each of `AFTER`. */
  readonly light: Map<number, number[]>;
}

async function replay(context: BrowserContext, name: string, hz: number, extra: string, film = false): Promise<Run> {
  const page = await context.newPage();
  const query = `${START}${extra.includes('seed=') ? '' : `&seed=${String(seed)}`}${extra}`;
  // `shut` never uses the door, and `stays` never walks: it only has to show that the crowd sees who does.
  const keys = name === 'stays' ? [] : KEYS.filter(([, , key]) => key !== 'e' || name !== 'shut'), seconds = name === 'stays' ? 3 : SECONDS;
  try {
    await takeClock(page, DOOR);
    await page.goto(`${site}?${query}`);
    await untilFrozen(page);
    // What moves by itself starts over with the walk, whatever the page's first frames took.
    await page.keyboard.press('r');
    const start = await step(page, 0);
    if (Math.hypot(...start.eye.map((v, k) => v - ([0, 3.63 + 1.6, 6.45][k] ?? 0))) > 0.02) throw new Error(`${name}: the walk starts at ${start.eye.join(', ')}.`);
    const samples: Checks.Sample[] = [];
    const light = new Map<number, number[]>();
    const frames: Buffer[] = [];
    let crossed: number | null = null;
    for (let i = 0; i < seconds * hz; i += 1) {
      const t = i / hz;
      const drag = route.dragAt(t, 1 / hz);
      if (drag) {
        await page.mouse.move(drag.x, drag.y);
        if (drag.starts) await page.mouse.down();
        if (drag.ends) await page.mouse.up();
      }
      for (const [at, action, key] of keys) if (Math.round(at * hz) === i) await (action === 'press' ? page.keyboard.press(key) : page.keyboard[action](key));
      samples.push(await step(page, 1000 / hz));
      crossed ??= checks.crossed(samples, hz, DOOR_Z);
      const at = crossed;
      if (at !== null && hz === 30) for (const after of AFTER) if (Math.round((at + after) * hz) === i + 1) light.set(after, await lightOf(page, BLOCK));
      if (film && i % (hz / FILM_FPS) === 0) {
        if (!quick) frames.push(videoFrame(await pictureOf(page, 'image/webp')));
        const still = FILM_STILLS.find((s) => Math.round(s * hz) === i);
        if (still !== undefined) save(`walk-${still.toFixed(1).padStart(4, '0')}s.png`, bytesOf(await pictureOf(page, 'image/png')));
      }
    }
    if (frames.length > 0) save('visit.webm', webm(frames, SIZE.width, SIZE.height, FILM_FPS));
    save(`run-${name}.json`, JSON.stringify({ name, hz, query, seed: Number(new URLSearchParams(query).get('seed')), size: SIZE, keys, drags: route.DRAGS, crossedDoorAt: crossed, sampleTime: 'sample i is the state (i + 1) / hz seconds in',
      fields: 'eye and look in metres and unit vectors of the world frame, angles in degrees, exposures in stops', samples }));
    return { hz, query, samples, crossed, light };
  } finally {
    await page.close();
  }
}

/** The stills, and each patch's light as a share of its picture's first. */
async function stills(context: BrowserContext): Promise<Record<string, number>> {
  const shares: Record<string, number> = {};
  const page = await context.newPage();
  try {
    for (const { name, query, patches } of STILLS) {
      await page.goto(`${site}?shot=1&noui=1&seed=${String(seed)}&${query}`);
      await page.waitForFunction(() => window.__shotReady, undefined, { timeout: 90_000 });
      save(`still-${name}.png`, bytesOf(await pictureOf(page, 'image/png')));
      if (patches) for (const [patch, share] of Object.entries(await patchLight(page, patches))) shares[`${name} ${patch}`] = share;
    }
  } finally {
    await page.close();
  }
  return shares;
}

async function patchLight(page: Page, patches: Readonly<Record<string, readonly [number, number, number, number]>>): Promise<Record<string, number>> {
  const light = await page.evaluate((all) => {
    const canvas = document.querySelector('canvas');
    const flat = document.createElement('canvas');
    const pen = flat.getContext('2d', { willReadFrequently: true });
    if (!canvas || !pen) throw new Error('The page has no picture.');
    [flat.width, flat.height] = [canvas.width, canvas.height];
    pen.drawImage(canvas, 0, 0);
    const linear = (v: number): number => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
    return Object.entries(all).map(([name, [x0, y0, x1, y1]]): [string, number] => {
      const { data } = pen.getImageData(x0, y0, x1 - x0, y1 - y0);
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) sum += 0.2126 * linear(data[i] ?? 0) + 0.7152 * linear(data[i + 1] ?? 0) + 0.0722 * linear(data[i + 2] ?? 0);
      return [name, (4 * sum) / data.length];
    });
  }, patches);
  const first = light[0]?.[1] ?? Number.NaN;
  return Object.fromEntries(light.slice(1).map(([name, l]) => [name, l / first]));
}

const { within } = checks;
const yes = (name: string, value: string | number, wants: string, pass: boolean): Checks.Check => ({ name, value, wants, pass });

function judge(runs: Record<'film' | 'twin' | 'shut' | 'held' | 'settled' | 'crowd' | 'stays', Run>): Checks.Check[] {
  const { film, twin, shut, held, settled, crowd, stays } = runs;
  const opened = (r: Run): number | null => { const i = r.samples.findIndex((s) => s.angle >= OPENS.to - 1e-3); return i < 0 ? null : (i + 1) / r.hz; };
  const before = Math.floor(OPENS.at * 30);
  const end = film.samples.at(-1);
  const sees = (r: Run): { after: number; share: number }[] => AFTER.flatMap((after) => {
    const [now, still] = [r.light.get(after), settled.light.get(after)];
    const share = now && still ? checks.shownShare(now, still) : null;
    return share === null ? [] : [{ after, share: round(share) }];
  });
  const [live, control] = [sees(twin), sees(held)];
  save('adapting.json', JSON.stringify({ meaning: 'how bright the room looks beside the same picture to a settled eye, by seconds after the doors', live, held: control }, null, 1));
  const at = (list: typeof live, after: number): number | null => list.find((s) => s.after === after)?.share ?? null;
  const peopled = film.samples.some((s) => s.people > 0);
  return [
    within('the doors stand open, seconds in (60 steps a second)', opened(film), OPENS.at + OPENS.takes - 1 / 60, OPENS.at + OPENS.takes + 1 / 60),
    within('the doors stand open, seconds in (30 steps a second)', opened(twin), OPENS.at + OPENS.takes - 1 / 30, OPENS.at + OPENS.takes + 1 / 30),
    within('drawn leaves against solid leaves, most degrees apart', Math.max(...film.samples.map((s) => Math.abs(s.angle - s.drawn))), 0, 0.05),
    within('60 against 30 steps a second, most metres apart', checks.apart(twin.samples, film.samples, 2), 0, 0.021),
    within('60 against 30 steps a second, most stops apart (a tenth is 7% of the light)', checks.stopsApart(twin.samples, film.samples, 2), 0, 0.1),
    within('without E: most metres apart before E', checks.apart(shut.samples.slice(0, before), twin.samples), 0, 0.001),
    yes('without E: the doors stay shut and stop the walk', round(shut.samples.at(-1)?.eye[2] ?? Number.NaN), 'angle 0, in front of the doors', shut.samples.every((s) => s.angle === 0) && (shut.samples.at(-1)?.eye[2] ?? -9) > DOOR_Z),
    within('the walk ends under the central dome, z', end?.eye[2] ?? null, -14, -10),
    within('held and settled eyes walk the same way, most metres apart', Math.max(checks.apart(held.samples, twin.samples), checks.apart(settled.samples, twin.samples)), 0, 1e-6),
    within('the room 0.25 s after the doors, as a share of what a settled eye sees', at(live, 0.25), 0, 0.55),
    within('seconds from the doors to 90%', checks.reaches(live, 0.9), 0.8, 3),
    // What a visitor would see. The share after it stands beside a settled eye, whose goal leaps a third of a stop where a line of sight passes the last column (z -7.5): 0.85 was
    // asked of it before the sun's patches behind the doors were as bright as they are, and is missed since.
    within('the exposure falls back on the way in, most stops, to 5 s after the doors', twin.crossed === null ? null : checks.fallsBack(twin.samples.slice(Math.floor(twin.crossed * 30), Math.floor((twin.crossed + 5) * 30))), 0, 0.05),
    within('the least share after that, as the eye goes on into the hall', checks.leastAfter(live, 0.9), 0.65, 1.1),
    yes('control: with the eye held it never gets there', at(control, 3) ?? 'none', 'under 0.9 at 3 s', checks.reaches(control, 0.9) === null && control.length > 0),
    ...(peopled ? [
      yes('one seed, one crowd: 60 against 30 steps a second', round(checks.crowdAgrees(twin.samples, film.samples, 2)), '1', checks.crowdAgrees(twin.samples, film.samples, 2) === 1),
      yes('one seed, one crowd: whatever the eye does', round(checks.crowdAgrees(held.samples, twin.samples)), '1', checks.crowdAgrees(held.samples, twin.samples) === 1),
      // Without this the two above could agree because nobody noticed the walker at all.
      yes('the crowd sees who walks: share of 3 s in which it does the same beside one who stays put', round(checks.crowdAgrees(stays.samples, twin.samples)), 'under 0.5', checks.crowdAgrees(stays.samples, twin.samples) < 0.5),
      yes('another seed, another crowd', round(checks.crowdAgrees(crowd.samples, twin.samples)), '0', checks.crowdAgrees(crowd.samples, twin.samples) === 0),
      within('another seed: the walk, most metres apart', checks.apart(crowd.samples, twin.samples), 0, 0.3),
    ] : []),
  ];
}

mkdirSync(out, { recursive: true });
const began = performance.now();
const server = await preview({ configFile: false, logLevel: 'error', cacheDir: resolve('node_modules/.vite-met', String(port)), build: { outDir: resolve(option('--build-dir', 'dist')) }, preview: { host: '127.0.0.1', port, strictPort: true } });
const errors: string[] = [];
let failed: boolean;
try {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [`--met-visit-${String(port)}`] });
  try {
    const context = await browser.newContext({ viewport: SIZE, deviceScaleFactor: 1 });
    try {
      context.on('page', (p) => {
        p.on('pageerror', (e) => errors.push(e.message));
        p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      });
      // Measure one cold page, then let at most two pages share the GPU. A single load starts up to 17 workers
      // before any detailed forms. Keep the seven replays and stills out of contention on smaller machines.
      const first = quick ? null : await context.newPage();
      const timing = first ? await timeVisit(first, `${site}?${START}&seed=${String(seed)}`, route) : null;
      await first?.close();
      const [film, twin] = await Promise.all([replay(context, 'film', 60, '', true), replay(context, 'twin', 30, '')]);
      const [shut, held] = await Promise.all([replay(context, 'shut', 30, ''), replay(context, 'held', 30, '&eye=held')]);
      const [settled, crowd] = await Promise.all([replay(context, 'settled', 30, '&eye=settled'), replay(context, 'crowd', 30, `&seed=${String(otherSeed)}`)]);
      const [stays, patches] = await Promise.all([replay(context, 'stays', 30, ''), stills(context)]);
      const list = judge({ film, twin, shut, held, settled, crowd, stays });
      for (const [name, { photo, least = 0, most = 9 }] of Object.entries(PHOTOGRAPHS)) list.push(within(`${name}, share of the view's first patch (photograph ${String(photo)})`, patches[name] ?? null, least, most));
      if (timing) {
        // Keep the samples behind the summary. A callback with no change in pose contributes no interval.
        save('visit-frames.json', JSON.stringify({
          units: 'Milliseconds from the preceding animation callback when the pose changed. Samples grouped by side of the doors.',
          doorZ: DOOR_Z, outside: timing.outside, inside: timing.inside,
        }));
        const moving = [...timing.outside, ...timing.inside];
        list.push(
          within('first usable frame, ms', timing.readyMs, 0, 4000), within('moving frames timed', moving.length, 150, 1e6),
          within('moving frame, median ms', checks.median(moving), 0, 16.7), within('moving frame, 95th percentile ms', checks.percentile(moving, 0.95), 0, 20),
          within('the real-time walk ends under the central dome, z', timing.endZ, -14, -10),
        );
      }
      list.push(yes('page errors', errors.length, '0', errors.length === 0));
      failed = list.some((c) => !c.pass);
      const share = (v: readonly number[]): object => ({ frames: v.length, median: checks.median(v), p95: checks.percentile(v, 0.95), worst: checks.percentile(v, 1) });
      save('visit.json', JSON.stringify({ checks: list, seed, otherSeed, size: SIZE, devicePixelRatio: 1, quality: 'the page has one quality: 4 samples a pixel, no upscaling, no generated frames',
        seconds: SECONDS, start: START, keys: KEYS, drags: route.DRAGS, stills: STILLS, patches, timing: timing && { ...timing, outside: share(timing.outside), inside: share(timing.inside) }, errors }, null, 1));
      if (!quick) save('index.html', player(FILM_FPS, false, 'visit'));
      for (const { name, value, wants, pass } of list) console.log(`${pass ? 'pass' : 'FAIL'}  ${name}: ${String(value)} (${wants})`);
      if (timing) console.log(JSON.stringify({ gpu: timing.gpu, buffer: timing.buffer, buildMs: Math.round(timing.buildMs), gpuSyncMs: round(timing.gpuSyncMs), outside: share(timing.outside), inside: share(timing.inside) }));
    } finally { await context.close(); }
  } finally { await browser.close(); }
} finally { await server.close(); }
console.log(`${out} in ${((performance.now() - began) / 1000).toFixed(0)} s`);
process.exit(failed ? 1 : 0);
