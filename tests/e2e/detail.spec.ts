/**
 * The detail layer's objects in the browser (docs/design/spec.md, Page: Detail layer): the standing Italian armour for field and tilt, 22973, and
 * the armours for man and horse 22874 and 35739, the parade's front rank, in the Arms and Armor Court (src/model/collection/armour/far.ts), each
 * detailed form and mid form built in the page's worker and drawn with the patterned material.
 * - Walking up to the front rank with W held, from the court's south opening past the cannon, 14.7 m from 35739 and 16.5 m from 22874, past their mid
 *   forms' reach of 12 m and within their lead of 16.8 m: the first frame that draws each one's patterned form uploads its buffers in the middle of a walk (work unit
 *   35, review 1's coverage gap), and so does the frame that swaps 35739's mid form for its detailed form within 3 m. The test holds that the page
 *   draws nothing at the walk's start, that each one's mid form is first drawn in the walk and 35739's detailed form later in it, that from its
 *   first frame each is drawn in one form or the other in every frame, so its cheap form never shows between, and that the page links no WebGL
 *   program in any frame of the walk, counted by a wrapper of `linkProgram` the test puts in before the page loads: the layer's programs are linked
 *   when its first form arrives (src/viewer/detail-layer.ts, Programs), and the walk starts once both mid forms, built ahead, are here.
 *   The permanent pieces are counted separately (`featured`) so a dish through a doorway cannot mask a missing armour. Each frame's
 *   forms are read from its triangles, the one set of the placed armours' forms that adds up to them. Where 35739 is first drawn in detail, read
 *   from that frame's eye to its far form's box, is a budget (`@budget`): by its reach of 3 m less a frame or two of the walk, at least
 *   `DETAILED_BY` m off, its build asked for from its lead (src/viewer/detail-near.ts `leadOf`); asked for at 1.4 times its reach alone, as before
 *   the lead had seconds of its own, it came 2.3 m off (gate-proofs.md). Linked in a frame of the walk, as before the layer linked its programs ahead, the
 *   program stalled it 167 to 183 ms. The test prints every frame's interval around each first draw and the worst of the walk, a reading, not
 *   asserted, since the GPU driver's own cache of compiled shaders can outlive the browser and make a timing warmer than a visitor's first. It runs
 *   first in this file: the e2e workers share one browser, one test at a time in the file's order (playwright.config.ts), and a program linked
 *   once is cached in its GPU process.
 * - Then, each opened under `shot=1`, whose first ready frame shows every wanted form: walking 2 m before 22973, on the court's paving beside the stage
 *   (`walk=1&spawn=x,y,z,tx,ty,tz`), the layer draws 22973 in detail, its 55,358 triangles, and 22874 and 35739, 4.7 m and
 *   6.3 m off, in their mid forms, their 29,786 and 34,889, in three calls, none failed, and 22973's mid form, to step down to, and 22874's detailed
 *   form, within its lead of 6 m, are built ahead, kept or still building; walking 2.2 m from 22874 or 2.1 m from 35739, on the court's paving either side of the stage, where its card's view
 *   stands (src/model/collection/fit-out-testing.ts), the layer draws it in detail, kept, and the other and 22973, 3.1 or 4.2 m and 9.7 or 9.5 m
 *   off, in their mid forms, in three calls, none failed: 163,937 triangles, and by 35739 193,195 (the most of any place in the court is
 *   src/model/sight.test.ts `COURT_WORST`); and builds ahead its mid form and the other's detailed form, within its lead. Each card is the one
 *   shown, the far form answering the look target as the cheap form does, and the page logs no error, so the worker's module loaded and the
 *   patterned program compiled. Before 22973 the armours' polished steel, their far forms' material and the layer's patterned one, mirrors the court
 *   and is lit by the room, and so is the choir screen's metal (`window.__met.steel`, src/viewer/steel-environment.ts `steelFacts`).
 * - From the court's preset, on the line of its photograph: the layer draws 35739 and 22874, 9.8 m and 11.8 m off, in their mid forms, and nothing of
 *   22973, 18.0 m off. 22874 stands 0.16 m within its mid form's reach of 12 m (2026-12-23), and the test reads each one's distance from the preset's
 *   camera to its far form's box itself, so a move that leaves one at its far form fails with its distance.
 * - From an orbit camera straight before 22973's breastplate, its etched bands' ornament is drawn at 2 m on a canvas 720 pixels tall, where a pixel
 *   spans 0.09 of a band, and fades to its mean tone where a pixel spans its strokes (src/viewer/detail-pattern.ts `BAND_FADE`): at 2.9 m on a
 *   canvas 360 pixels tall, in detail, and at 4.5 m on one 720 tall, in its mid form. Each reading is of the speckled pixels about the
 *   breastplate's middle (`speckles`): at 2 m their share; past it, the share speckled in the frame and not in its supersampled reference
 *   (`reference`), the page drawn from the same camera on a canvas four times as wide and tall at 2.9 m and three at 4.5 m, each within contact
 *   shading's limit (src/viewer/pixel-ratio.ts `MAX_PIXELS`) and so drawn as the frame is, with its bands held at their mean tone, what the
 *   design draws there; and the frame's own share, so that contrast a box filter keeps, bands darkened against the plate or a brighter court,
 *   cannot pass because the reference shares it (review 4 of the steel's landing, M2). Under polished steel's mirror the frame's own share counts
 *   edges a box filter keeps, the bands' mean tone against the plain strips between them, which mirror the court's dark floor and walls, and the
 *   medial ridge's crest: 0.048 at 2.9 m and 0.015 at 4.5 m, and 0.043 and 0.008 in the reference (work unit 35, 6(b)), bounded at 0.06 and 0.03.
 *   Before the fade the share was 0.127, 0.046 and 0.072, read as dark specks at 6 m (work unit 35, Landing 1's Outcome). At 2 m a speckle is
 *   judged by its window's own brightness, past it by the bytes alone (`speckles`). Whether the ornament is drawn is a matter of contrast against
 *   the plate, whatever the plate's brightness, since the etching scales the plate's light by its tone: there the threshold is SPECKLE times the
 *   window's mean over the old steel's (`OLD_STEEL_MEAN`), about 11% of the window's own mean, which gives the old steel's readings exactly. It
 *   came when the court-colour pass darkened the steel, #c2c5c8 to #7f7b79: the absolute threshold read the same ornament 0.100 on the old steel
 *   and 0.068 on the new, where photograph #91 at the new steel's exposure reads 0.041 (work unit 35). Whether a band at a distance shows speckle
 *   the eye would see on screen is a matter of the bytes, which roughly follow perception, so the faded readings keep the absolute SPECKLE: read
 *   relative, they counted the court's reflections in the darker steel, the frame's own share 0.129 and 0.072. Bound, accepted (review 7 of work
 *   unit 35, m3): the relative reading has no floor on the plate's own brightness. tests/e2e/court-tones.spec.ts holds the court's colours against
 *   their photographs, but it reads 35739's plates, and 22973's from above alone; 22973 draws the placed armours' shared steel role (its palette
 *   is empty), so a darkening of that role is caught through 35739, and a darkening of 22973 alone, by a palette or a light of its own, is not.
 * - Each registered carving and each placed armour has its forms built in Chrome from the records the model declares, on the page's thread and in
 *   the page's own module worker (src/viewer/detail-worker.ts, sent its jobs as the page's pool sends them), from the dev server's modules on a page
 *   of its origin that draws nothing, and both have the digests pinned for Node (src/model/collection/armour/digests-testing.ts): Chrome's V8 rounds
 *   `Math.sin` and its kin otherwise than Node's in the last place, which no test under Node can see (review 2 of work unit 35, F0). Every kind the
 *   registry holds is among them (src/build/form-kinds.ts).
 * Their drawn cost over the finished model's places is src/model/sight.test.ts's `DETAIL_PLACES`.
 */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

import { FORMS } from '../../src/build/form-kinds.js';
import type * as Forms from '../../src/build/forms.js';
import type { FormRegistry, FormReply } from '../../src/build/forms.js';
import type { FormRecord } from '../../src/build/types.js';
import { Vector3 } from 'three';

import { MID_DIGESTS, NEAR_DIGESTS } from '../../src/model/collection/armour/digests-testing.js';
import { CARVING_DIGESTS, sculptureRecord } from '../../src/model/collection/sculpture/digests-testing.js';
import { ARMOUR_MID_REACH, ARMOUR_REACH, armourDetail, armourFarGeometry, PLACED_ARMOURS } from '../../src/model/collection/armour/far.js';
import { FIT_OUT } from '../../src/model/collection/fit-out.js';
import { FIT_OUT_VIEWS, spawnText } from '../../src/model/collection/fit-out-testing.js';
import { FREYBERG, LOCHNER } from '../../src/model/mmw/armor-court.js';
import { placed } from '../../src/model/mmw/shapes.js';
import { MAX_PIXELS } from '../../src/viewer/pixel-ratio.js';
import { distanceTo } from '../../src/viewer/detail-near.js';
import { budgetCheck, facts, open, settle, watchErrors } from './helpers.js';
import type { Facts } from './helpers.js';

// Isolate the original armours as the galleries through the doors now have fine forms too. Keep the full layer under its limits.
const FEATURED = 3 + Object.keys(CARVING_DIGESTS).length + 1; // Three armours, the named carvings and the Great Hall king.
function checkLayer({ detail, featured }: Facts): void {
  expect(detail.objects).toBeGreaterThan(FEATURED + 2400);
  expect(detail.calls).toBe(detail.drawn);
  expect(detail.drawn).toBeGreaterThanOrEqual(featured.drawn);
  expect(detail.triangles).toBeGreaterThanOrEqual(featured.triangles);
  expect(detail.triangles).toBeLessThanOrEqual(250_000);
  expect(detail.calls).toBeLessThanOrEqual(32);
  expect(detail.failed).toBe(0);
}

/** The feet on the court's paving east of the parade's stage, 2.2 m before 22973's front, looking at its breastplate. */
const BEFORE = [79.4, 4.14, -80.4, 79.4, 5.1, -82.6] as const;
/** Each armour for man and horse of the front rank by its card's view (src/model/collection/fit-out-testing.ts): what the layer draws from there. */
const RIDER_VIEWS = [
  { id: FIT_OUT.freybergArmour, off: '2.2 m', others: '35739, 3.1 m off', triangles: 110_106 + 34_889 + 18_942 },
  { id: FIT_OUT.lochnerArmour, off: '2.1 m', others: '22874, 4.2 m off', triangles: 144_467 + 29_786 + 18_942 },
] as const;
/** The middle of 22973's breastplate, which an orbit camera straight before it looks at; that a click there shows 22973's card is asserted. */
const BREAST = [79.4, 5.35, -82.6] as const;
/** How far a pixel's luminance (0 to 1) may stand off the median of its 3 by 3 neighbours before it counts as a speckle; judged by a window's brightness, in one as bright as `OLD_STEEL_MEAN`. */
const SPECKLE = 0.06;
/**
 * The mean luminance of the 2 m window about 22973's breastplate on the steel before the court-colour pass (#c2c5c8): judged by its brightness, a
 * window's threshold is SPECKLE times its own mean over this, so a reading on that steel is what it was under the absolute threshold.
 */
const OLD_STEEL_MEAN = 0.545;
/** The patterned material's fade (src/viewer/detail-pattern.ts), and the same held at 1, as the reference's page is served it. */
const FADE = 'float blur = smoothstep(';
const HELD = 'float blur = 1. + 0. * smoothstep(';
/** What the module so served counts on the page's global each time the page runs it. */
const HELD_MARK = '__metBandsHeld';

/** A window of the drawing buffer about the canvas centre, `w` by `h` pixels, their luminances (0 to 1) row by row from the bottom; and the canvas's size in its pixels. */
interface Area {
  readonly w: number;
  readonly h: number;
  readonly luma: readonly number[];
  readonly canvas: readonly number[];
}

/**
 * The window the speckle readings take: `halfWidth` by `halfHeight` metres each side of the canvas centre on a plane `metres` from a camera of the
 * vertical field of view `fov` degrees, and a pixel more each side, read from the drawing buffer in pixels of a canvas `scale` times narrower and
 * shorter than the page's: each the mean light of the scale by scale pixels it covers (each channel's sRGB byte decoded, averaged and encoded
 * again), read as its luminance, the sRGB bytes' Rec. 709 sum.
 */
async function readWindow(page: Page, halfWidth: number, halfHeight: number, metres: number, fov: number, scale = 1): Promise<Area> {
  await settle(page);
  return page.evaluate(([mw, mh, d, degrees, s]) => {
    const gl = document.querySelector('canvas')?.getContext('webgl2');
    if (!gl) throw new Error('readWindow: the page has no WebGL2 canvas.');
    const [width, height] = [gl.drawingBufferWidth / s, gl.drawingBufferHeight / s];
    const perMetre = height / (2 * d * Math.tan((degrees * Math.PI) / 360));
    const [hw, hh] = [Math.round(mw * perMetre), Math.round(mh * perMetre)];
    const [w, h] = [2 * hw + 3, 2 * hh + 3];
    const px = new Uint8Array(w * h * s * s * 4);
    gl.readPixels((Math.floor(width / 2) - hw - 1) * s, (Math.floor(height / 2) - hh - 1) * s, w * s, h * s, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const decoded = (b: number): number => (b <= 10.31475 ? b / 255 / 12.92 : ((b / 255 + 0.055) / 1.055) ** 2.4);
    const encoded = (v: number): number => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
    const channel = (x: number, y: number, c: number): number => {
      if (s === 1) return px[(y * w + x) * 4 + c] ?? 0;
      let sum = 0;
      for (let by = 0; by < s; by += 1) for (let bx = 0; bx < s; bx += 1) sum += decoded(px[((y * s + by) * w * s + x * s + bx) * 4 + c] ?? 0);
      return encoded(sum / (s * s));
    };
    const luma: number[] = [];
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) luma.push((0.2126 * channel(x, y, 0) + 0.7152 * channel(x, y, 1) + 0.0722 * channel(x, y, 2)) / 255);
    return { w, h, luma, canvas: [width, height] };
  }, [halfWidth, halfHeight, metres, fov, scale] as const);
}

/**
 * Which pixels of a window, inside its one-pixel border, are speckled: their luminance stands more than SPECKLE off the median of their 3 by 3
 * neighbours', or `relative`, SPECKLE times the window's mean luminance over `OLD_STEEL_MEAN`. An ornament drawn with strokes a pixel wide reads
 * so; a band drawn in its mean tone, or plain plate, does not; a tone's edge a pixel wide does, in a frame and in its reference alike.
 */
function speckles(area: Area, relative = false): boolean[] {
  const at = (x: number, y: number): number => area.luma[y * area.w + x] ?? Number.NaN;
  const threshold = relative ? (SPECKLE * area.luma.reduce((sum, l) => sum + l, 0)) / area.luma.length / OLD_STEEL_MEAN : SPECKLE;
  const out: boolean[] = [];
  for (let y = 1; y < area.h - 1; y += 1) {
    for (let x = 1; x < area.w - 1; x += 1) {
      const around = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => at(x + dx, y + dy))).sort((a, b) => a - b);
      out.push(Math.abs(at(x, y) - (around[4] ?? Number.NaN)) > threshold);
    }
  }
  return out;
}

const share = (pixels: readonly boolean[]): number => pixels.filter(Boolean).length / pixels.length;

/**
 * A frame's supersampled reference: the page opened by `query` again, in a tab of its own on a canvas `scale` times as wide and tall as the
 * frame's `width` by `height`, with its bands held at their mean tone at every distance, its window read in the frame's pixels. The tab is served
 * the patterned material's module with its fade's line held at 1, a line the module holds once, and a line before it that counts on the page's
 * global each run of the module, which the page runs once: a fade written otherwise fails here, never leaving the reference drawn as the frame.
 */
async function reference(page: Page, query: string, width: number, height: number, metres: number, scale: number): Promise<{ readonly area: Area; readonly facts: Facts }> {
  // Over contact shading's limit the page draws without it, and the reference would not be the frame's path (src/viewer/contact-shading.ts).
  expect(width * scale * height * scale, `the reference’s canvas, ${String(scale)} times the frame’s, within contact shading’s limit`).toBeLessThanOrEqual(MAX_PIXELS);
  const tab = await page.context().newPage();
  const errors = watchErrors(tab);
  const served: number[] = [];
  await tab.route('**/src/viewer/detail-pattern.ts*', async (route) => {
    const response = await route.fetch();
    const code = await response.text();
    served.push(code.split(FADE).length - 1);
    await route.fulfill({ response, body: `globalThis.${HELD_MARK} = (globalThis.${HELD_MARK} ?? 0) + 1;\n${code.replace(FADE, HELD)}` });
  });
  await tab.setViewportSize({ width: width * scale, height: height * scale });
  const facts = await open(tab, query);
  expect(served, 'the patterned material’s module, served to the reference’s page, holding its fade’s line once').toEqual([1]);
  expect(await tab.evaluate((mark) => (globalThis as unknown as Record<string, unknown>)[mark], HELD_MARK), 'the module so served, run by the reference’s page once').toBe(1);
  const area = await readWindow(tab, 0.08, 0.12, metres, facts.camera.fov, scale);
  errors.expectClean();
  await tab.close();
  return { area, facts };
}

/** The feet in the court's south opening, 14.7 m from 35739, looking to the stage's near corner past the cannon's left side (src/model/mmw/armor-court.ts). */
const SOUTH_OPENING = [56, 4.12, -79.5, 69.2, 5.72, -81.2] as const;

/** A frame of the walk: its time, the triangles the layer draws after the page's own frame, which runs first in each frame (src/main.ts), the eye's x and the programs linked by then. */
interface Frame {
  readonly t: number;
  readonly triangles: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly links: number;
}

/** How far off, at the least, the walk up to the front rank first draws 35739 in detail: its reach less 0.1 m, a few frames of the walk (see the header). */
const DETAILED_BY = ARMOUR_REACH - 0.1;

/** Metres from `at` to armour `rider`'s far form's box as the model places it (src/model/mmw/armor-court.ts `addKitRider`). */
function riderDistance(rider: typeof LOCHNER | typeof FREYBERG, at: Vector3): number {
  const geometry = armourFarGeometry(rider.id);
  geometry.computeBoundingBox();
  const box = geometry.boundingBox?.clone().applyMatrix4(placed(rider.x, rider.y, rider.z, rider.turn));
  if (box === undefined) throw new Error(`The armour ${String(rider.id)}'s far form has no box.`);
  return distanceTo(box, at);
}

/** The placed armours' forms that add up to `triangles`, each armour in one form or none, by every set of them: more than one set to a count fails the walk's test. */
function formSets(): ReadonlyMap<number, readonly ReadonlyMap<string, 'mid' | 'near'>[]> {
  const ids = Object.keys(PLACED_ARMOURS);
  const sets = new Map<number, ReadonlyMap<string, 'mid' | 'near'>[]>();
  for (let code = 0; code < 3 ** ids.length; code += 1) {
    const set = new Map<string, 'mid' | 'near'>();
    let triangles = 0;
    ids.forEach((id, k) => {
      const tier = Math.floor(code / 3 ** k) % 3;
      const armour = PLACED_ARMOURS[Number(id)];
      if (armour === undefined || tier === 0) return;
      set.set(id, tier === 1 ? 'mid' : 'near');
      triangles += tier === 1 ? armour.mid : armour.triangles;
    });
    sets.set(triangles, [...(sets.get(triangles) ?? []), set]);
  }
  return sets;
}

test.describe('the detail layer, with the armours 22973, 22874 and 35739', () => {
  test('draws the front rank in their mid forms, then 35739 in detail by its reach, in the middle of a walk up to them, never neither, linking no program in the walk', { tag: '@budget' }, async ({ page }) => {
    const errors = watchErrors(page);
    await page.addInitScript(() => {
      const links: number[] = [];
      (window as unknown as { __links: number[] }).__links = links;
      const proto = WebGL2RenderingContext.prototype;
      const link = Object.getOwnPropertyDescriptor(proto, 'linkProgram')?.value as (program: WebGLProgram) => void;
      proto.linkProgram = function linkProgram(this: WebGL2RenderingContext, program: WebGLProgram): void {
        links.push(performance.now());
        link.call(this, program);
      };
    });
    const f = await open(page, `walk=1&spawn=${SOUTH_OPENING.join(',')}`);
    checkLayer(f);
    expect([f.walk.mode, f.walk.onGround, f.featured.wanted, f.featured.drawn]).toEqual(['walk', true, 0, 0]);
    // Both mid forms, built ahead, here, and a frame drawn since, in which the layer had its programs linked.
    await page.waitForFunction(() => (window.__met?.featured.kept ?? 0) >= 2);
    await page.evaluate(() => new Promise((resolve) => { requestAnimationFrame(() => { requestAnimationFrame(resolve); }); }));
    // Every frame for 7 s with W held.
    await page.keyboard.down('KeyW');
    const frames = await page.evaluate((ms) => new Promise<Frame[]>((resolve) => {
      const out: Frame[] = [];
      const links = (window as unknown as { __links: number[] }).__links;
      const tick = (now: number): void => {
        const detail = window.__met?.featured;
        const eye = window.__met?.walk.eye;
        out.push({ t: now, triangles: detail?.triangles ?? Number.NaN, x: eye?.[0] ?? Number.NaN, y: eye?.[1] ?? Number.NaN, z: eye?.[2] ?? Number.NaN, links: links.length });
        if (now - (out[0]?.t ?? now) < ms) requestAnimationFrame(tick);
        else resolve(out);
      };
      requestAnimationFrame(tick);
    }), 7000);
    await page.keyboard.up('KeyW');
    // Each frame's forms by its triangles: the walk's end may come within 22973's mid form's reach too.
    const sets = formSets();
    expect([...sets].filter(([, list]) => list.length > 1).map(([triangles]) => triangles), 'the counts more than one set of the armours’ forms adds up to').toEqual([]);
    const drawn = frames.map((frame) => sets.get(frame.triangles)?.[0] ?? null);
    const rank = [String(FIT_OUT.lochnerArmour), String(FIT_OUT.freybergArmour)];
    const firstOf = (id: string): number => drawn.findIndex((set) => set?.has(id) === true);
    const [first, second] = rank.map(firstOf) as [number, number];
    const near = drawn.findIndex((set) => set?.get(rank[0] ?? '') === 'near');
    const nearFrame = frames[near];
    const detailedAt = nearFrame === undefined ? Number.NaN : riderDistance(LOCHNER, new Vector3(nearFrame.x, nearFrame.y, nearFrame.z));
    const linked = frames.flatMap((frame, i) => (i > 0 && frame.links > (frames[i - 1]?.links ?? frame.links) ? [i] : []));
    const intervals = frames.slice(1).map((frame, i) => frame.t - (frames[i]?.t ?? frame.t));
    const around = (k: number): string => intervals.slice(Math.max(0, k - 4), k + 4).map((ms) => ms.toFixed(1)).join(', ');
    const sorted = [...intervals].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)] ?? Number.NaN;
    const worst = Math.max(...intervals);
    const at = (k: number): string => `frame ${String(k)} at x ${(frames[k]?.x ?? Number.NaN).toFixed(2)}, the intervals from frame ${String(Math.max(0, k - 4))} ${around(k)} ms`;
    console.log(`walking up to the front rank: ${String(frames.length)} frames over 7 s to x ${(frames.at(-1)?.x ?? Number.NaN).toFixed(2)}, median interval ${median.toFixed(2)} ms; 35739's mid form first drawn in ${at(first)}; 22874's in ${at(second)}; 35739 in detail in ${at(near)}, ${detailedAt.toFixed(2)} m from it; the worst ${worst.toFixed(1)} ms, after frame ${String(intervals.indexOf(worst))}; ${String(frames[0]?.links ?? 0)} programs linked before the walk, ${String(linked.length)} in it`);
    const unread = frames.flatMap((frame, i) => (drawn[i] === null ? [`frame ${String(i)}: ${String(frame.triangles)} triangles`] : []));
    expect(unread, 'the frames whose triangles no set of the armours’ forms adds up to').toEqual([]);
    for (const id of rank) {
      expect(firstOf(id), `a frame of the walk draws ${id}`).toBeGreaterThan(0);
      expect(drawn[firstOf(id)]?.get(id), `${id} first in its mid form`).toBe('mid');
    }
    expect(near, 'a later frame of the walk draws 35739 in detail').toBeGreaterThan(first);
    budgetCheck('where the walk first draws 35739 in detail, metres from it', detailedAt, () => {
      expect(detailedAt, `35739 first drawn in detail ${detailedAt.toFixed(2)} m off, by its reach of ${String(ARMOUR_REACH)} m`).toBeGreaterThanOrEqual(DETAILED_BY);
    });
    const neither = frames.flatMap((_, i) => rank.filter((id) => i >= firstOf(id) && drawn[i]?.has(id) !== true).map((id) => `frame ${String(i)}: ${id}`));
    expect(neither, 'the frames from each one’s first that draw it in neither form').toEqual([]);
    expect(linked, 'the frames of the walk that link a program').toEqual([]);
    expect(Number.isFinite(worst)).toBe(true);
    errors.expectClean();
  });

  test('draws 22973 in detail from 2 m before it and the front rank in their mid forms, built in the worker, with 22973’s card', async ({ page }) => {
    const errors = watchErrors(page);
    const f = await open(page, `shot=1&walk=1&spawn=${BEFORE.join(',')}`);
    checkLayer(f);
    expect(f.warnings).toEqual([]);
    expect([f.walk.mode, f.walk.onGround]).toEqual(['walk', true]);
    expect({ ...f.featured, building: 0, kept: 0, bytes: 0 }).toEqual({ objects: FEATURED, wanted: 3, drawn: 3, mid: 2, triangles: 55_358 + 29_786 + 34_889, calls: 3, building: 0, kept: 0, failed: 0, bytes: 0 });
    // The three forms drawn kept, and 22973's mid form and 22874's detailed form, built ahead, kept or building.
    expect([f.featured.kept >= 3, f.featured.kept + f.featured.building]).toEqual([true, 5]);
    expect(f.featured.bytes).toBeGreaterThan(0);
    expect(f.label?.id).toBe('22973');
    // The armours' polished steel, their far forms' material, the choir screen's (src/model/core/choir-metal.ts) and the layer's that draws their
    // forms, mirroring the court and lit by the room.
    expect(f.steel).toEqual({ reflections: true, materials: ['collection-armour', 'core.screenMetal', 'detail-form-patterned'], court: 3, room: 3 });
    errors.expectClean();
  });

  for (const rider of RIDER_VIEWS) {
    test(`draws ${String(rider.id)} in detail from ${rider.off} off on the court’s paving, and ${rider.others} and 22973 in their mid forms, built in the worker, with its card`, async ({ page }) => {
      const errors = watchErrors(page);
      const view = FIT_OUT_VIEWS.find((v) => v.id === rider.id);
      if (view === undefined) throw new Error(`No view of the armour ${String(rider.id)} in src/model/collection/fit-out-testing.ts.`);
      const f = await open(page, `shot=1&walk=1&spawn=${spawnText(view)}`);
      checkLayer(f);
      expect(f.warnings).toEqual([]);
      expect([f.walk.mode, f.walk.onGround]).toEqual(['walk', true]);
      expect({ ...f.featured, building: 0, kept: 0 }).toEqual({ objects: FEATURED, wanted: 3, drawn: 3, mid: 2, triangles: rider.triangles, calls: 3, building: 0, kept: 0, failed: 0, bytes: f.featured.bytes });
      // The three forms drawn kept, and its mid form and the other's detailed form, built ahead, kept or building.
      expect([f.featured.kept >= 3, f.featured.kept + f.featured.building]).toEqual([true, 5]);
      expect(f.featured.bytes).toBeGreaterThan(0);
      expect(f.label?.id).toBe(String(rider.id));
      errors.expectClean();
    });
  }

  test('draws the front rank in their mid forms from the court’s preset, each within its mid form’s reach by the distance it reads, and nothing of 22973', async ({ page }) => {
    const errors = watchErrors(page);
    const f = await open(page, 'shot=1&view=int-arms-armor-court');
    checkLayer(f);
    expect(f.view).toBe('int-arms-armor-court');
    // Each one's far form's box as the model places it (src/model/mmw/armor-court.ts `addKitRider`), and its distance from the camera, the near
    // set's eye: 22874's 11.84 m, 0.16 m within the reach (2026-12-23).
    const eye = new Vector3(...f.camera.position);
    for (const rider of [FREYBERG, LOCHNER]) {
      const distance = riderDistance(rider, eye);
      expect(distance, `${String(rider.id)}’s far form ${distance.toFixed(2)} m from the preset’s camera, within its mid form’s reach of ${String(ARMOUR_MID_REACH)} m`).toBeLessThanOrEqual(ARMOUR_MID_REACH);
    }
    expect([f.featured.objects, f.featured.wanted, f.featured.drawn, f.featured.mid, f.featured.triangles, f.featured.calls, f.featured.failed]).toEqual([FEATURED, 2, 2, 2, 29_786 + 34_889, 2, 0]);
    errors.expectClean();
  });

  test('draws 22973’s etched bands in their mean tone once a pixel spans their ornament’s strokes, in detail and in its mid form, and at 2 m with their ornament', async ({ page }) => {
    const errors = watchErrors(page);
    const [standing, rider, lochner] = [PLACED_ARMOURS[22973], PLACED_ARMOURS[22874], PLACED_ARMOURS[35739]];
    if (standing === undefined || rider === undefined || lochner === undefined) throw new Error('The model places no armour 22973, 22874 or 35739 (src/model/collection/armour/far.ts).');
    // From an orbit camera straight before the breastplate's middle, on a canvas `height` pixels tall: the speckles of a region 16 cm wide and 24
    // cm tall about it, read before the click, `relative` to its brightness or by the bytes, and with a `scale` those of its reference drawn that
    // many times as wide and tall.
    const look = async (metres: number, height: number, scale: number | null, relative = false) => {
      const width = (height * 16) / 9;
      await page.setViewportSize({ width, height });
      const z = Number((BREAST[2] + metres).toFixed(3));
      const query = `shot=1&cam=${String(BREAST[0])},${String(BREAST[1])},${String(z)},${BREAST.join(',')}`;
      const f = await open(page, query);
      checkLayer(f);
      expect([...f.camera.position, ...f.camera.target].map((v) => Number(v.toFixed(3))), 'the camera as asked').toEqual([BREAST[0], BREAST[1], z, ...BREAST]);
      const frame = await readWindow(page, 0.08, 0.12, metres, f.camera.fov);
      const canvas = await page.getByTestId('canvas').boundingBox();
      if (canvas === null) throw new Error('The page has no canvas.');
      await page.mouse.click(canvas.x + canvas.width / 2, canvas.y + canvas.height / 2);
      await expect.poll(async () => (await facts(page)).label?.id, `the canvas centre, ${String(metres)} m before the breastplate, is 22973`).toBe('22973');
      const inFrame = speckles(frame, relative);
      if (scale === null) return { speckled: share(inFrame), added: Number.NaN, referenced: Number.NaN, detail: f.featured };
      const held = await reference(page, query, width, height, metres, scale);
      expect([held.facts.camera.position, held.facts.camera.target, held.facts.camera.fov], `${String(metres)} m: the reference’s camera, the frame’s`).toEqual([f.camera.position, f.camera.target, f.camera.fov]);
      expect([held.facts.detail.drawn, held.facts.detail.mid, held.facts.detail.triangles], `${String(metres)} m: the reference’s forms, the frame’s`).toEqual([f.detail.drawn, f.detail.mid, f.detail.triangles]);
      expect([held.facts.featured.drawn, held.facts.featured.mid, held.facts.featured.triangles], `${String(metres)} m: the reference’s court pieces, the frame’s`).toEqual([f.featured.drawn, f.featured.mid, f.featured.triangles]);
      expect([held.area.w, held.area.h, ...held.area.canvas], `${String(metres)} m: the reference’s window and canvas in the frame’s pixels`).toEqual([frame.w, frame.h, ...frame.canvas]);
      const inReference = speckles(held.area);
      return { speckled: share(inFrame), added: share(inFrame.map((speckled, i) => speckled && inReference[i] === false)), referenced: share(inReference), detail: f.featured };
    };
    // A pixel spans 0.09 of a 2.5 cm band at 2 m on a canvas 720 pixels tall, where the ornament's finest strokes are drawn, and 0.27 at 2.9 m on
    // one 360 tall, and 0.21 at 4.5 m on one 720 tall, where its broadest are under a pixel (src/viewer/detail-pattern.ts, `BAND_FADE`): what a
    // pixel spans at 6 m on a canvas 960 pixels tall.
    const near = await look(2, 720, null, true);
    const nearFaded = await look(2.9, 360, 4);
    const midFaded = await look(4.5, 720, 3);
    console.log(
      `22973's breastplate: the share of speckled pixels at 2 m, in detail, judged by its brightness, ${near.speckled.toFixed(3)}; the share speckled in the frame and not in its reference, drawn four and three times as wide and tall with the bands held at their mean tone, ${nearFaded.added.toFixed(3)} at 2.9 m on the small canvas, in detail, and ${midFaded.added.toFixed(3)} at 4.5 m, in its mid form (the frame's own share ${nearFaded.speckled.toFixed(3)} and ${midFaded.speckled.toFixed(3)}, the reference's ${nearFaded.referenced.toFixed(3)} and ${midFaded.referenced.toFixed(3)})`,
    );
    for (const [where, reading] of [['at 2 m', near], ['at 2.9 m on the small canvas', nearFaded]] as const) {
      expect([reading.detail.drawn, reading.detail.mid, reading.detail.triangles], `${where}: 22973 in detail, the front rank in their mid forms`).toEqual([3, 2, standing.triangles + rider.mid + lochner.mid]);
    }
    expect([midFaded.detail.drawn, midFaded.detail.mid, midFaded.detail.triangles], 'at 4.5 m: all three in their mid forms').toEqual([3, 3, standing.mid + rider.mid + lochner.mid]);
    expect(near.speckled, 'at 2 m the ornament is drawn').toBeGreaterThan(0.08);
    expect(nearFaded.added, 'at 2.9 m on the small canvas the detailed form’s bands are their mean tone: pixels speckled in the frame and not in its reference').toBeLessThanOrEqual(0.03);
    expect(midFaded.added, 'at 4.5 m the mid form’s bands are their mean tone: pixels speckled in the frame and not in its reference').toBeLessThanOrEqual(0.03);
    // The frame's own share too, whatever its reference shares: 0.048 and 0.015 on this machine (2026-12-18).
    expect(nearFaded.speckled, 'at 2.9 m on the small canvas: the frame’s own share of speckled pixels').toBeLessThanOrEqual(0.06);
    expect(midFaded.speckled, 'at 4.5 m: the frame’s own share of speckled pixels').toBeLessThanOrEqual(0.03);
    errors.expectClean();
  });

  test('builds each armour and carving in Chrome, on the page’s thread and in its worker, to the bytes pinned for Node', async ({ page }) => {
    test.setTimeout(150_000); // 47 forms on two threads at once: 43 s on a loaded desktop.
    const errors = watchErrors(page);
    const ids = Object.keys(PLACED_ARMOURS).map(Number);
    const records = ids.flatMap((id) => {
      const detail = armourDetail(id);
      if (detail.mid === undefined) throw new Error(`The armour ${String(id)} declares no mid form.`);
      return [detail.record, detail.mid.record];
    });
    const sculptures = Object.keys(CARVING_DIGESTS).map(Number);
    records.push(...sculptures.map(sculptureRecord));
    expect([...new Set(records.map((record) => record.kind))].sort(), 'every kind the registry holds').toEqual(Object.keys(FORMS).sort());
    const pinned = ids.flatMap((id) => [NEAR_DIGESTS[id], MID_DIGESTS[id]]);
    pinned.push(...sculptures.map(id => CARVING_DIGESTS[id]));
    expect([Object.keys(NEAR_DIGESTS), Object.keys(MID_DIGESTS)], 'digests pinned for each armour placed').toEqual([ids.map(String), ids.map(String)]);
    // A page of the dev server's own origin that draws nothing: the modules and the worker are the dev server's, as the model's page loads them.
    await page.route('**/detail-forms', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Detailed forms</title>' }));
    await page.goto('/detail-forms');
    const urls = { forms: '/src/build/forms.ts', kinds: '/src/build/form-kinds.ts', worker: '/src/viewer/detail-worker.ts?worker_file&type=module' };
    // The records cross as JSON, which they are (src/build/forms.ts `recordProblem`).
    const built = await page.evaluate(async ({ json, urls }) => {
      const records = JSON.parse(json) as FormRecord[];
      const forms = (await import(urls.forms)) as typeof Forms;
      const { FORMS: registry } = (await import(urls.kinds)) as { readonly FORMS: FormRegistry };
      // Run both independent builds together. Digest each result straight
      // away, so neither thread has to retain a whole gallery of mesh data.
      const worker = new Worker(urls.worker, { type: 'module' });
      try {
        const waiting = new Promise<{ digest: string; ms: number }[]>((resolve, reject) => {
          const got: { digest: string; ms: number }[] = [];
          let count = 0;
          worker.onmessage = ({ data }: MessageEvent<FormReply>) => {
            if (!('form' in data)) {
              reject(new Error(data.error));
              return;
            }
            got[data.job] = { digest: forms.digest(data.form), ms: data.ms };
            if (++count === records.length) resolve(got);
          };
          worker.onerror = (event) => { reject(new Error(`The worker failed: ${event.message}`)); };
          records.forEach((record, job) => { worker.postMessage({ job, record }); });
        });
        const onPage = async () => {
          let ms = 0;
          const thread: string[] = [], triangles: number[] = [];
          for (const record of records) {
            const start = performance.now();
            const form = forms.buildForm(record, registry);
            ms += performance.now() - start;
            triangles.push(form.triangles);
            thread.push(forms.digest(form));
            // Receive transferred forms while the worker keeps carving.
            await new Promise<void>(resolve => { setTimeout(resolve, 0); });
          }
          return { thread, triangles, threadMs: ms };
        };
        const [pageForms, replies] = await Promise.all([onPage(), waiting]);
        return { ...pageForms, worker: replies.map(r => r.digest), workerMs: replies.map(r => r.ms) };
      } finally {
        worker.terminate();
      }
    }, { json: JSON.stringify(records), urls });
    console.log(`the armours ${ids.join(', ')}, each detailed and mid, and the sculptures ${sculptures.join(', ')}, built in Chrome: on the page's thread ${built.thread.join(', ')} (${built.triangles.join(', ')} triangles, ${built.threadMs.toFixed(0)} ms for all ${String(records.length)}), in its worker ${built.worker.join(', ')} (${built.workerMs.map((ms) => ms.toFixed(0)).join(', ')} ms); pinned ${pinned.join(', ')}`);
    expect(built.thread, 'built on the page’s thread').toEqual(pinned);
    expect(built.worker, 'built in the page’s worker').toEqual(pinned);
    errors.expectClean();
  });
});
