/**
 * The doors through real input (docs/design/spec.md, Doors), the walker standing at fixed places set by the query (`walk=1&spawn=x,y,z,tx,ty,tz`,
 * src/walk/spawns.ts `placeOf`; ./route-places.ts `standAt`): on the entrance's axis 1.3 m before its middle doorway, looking at a leaf within 2 m, the
 * prompt under the crosshair says "E Open"; E swings the doorway's leaves into the building, away from the walker, in canvas pixels and in
 * `window.__met.doors`; turned by a drag onto an open leaf it says "E Close", and a click while the pointer is locked closes it, in canvas pixels too;
 * on the plaza before the north link door, looking at its leaves, it says "Locked" and stays shut by E and by a locked click; `doors=open` and `doors=closed`
 * under `shot=1` stand at their angle in the first frame drawn, as its render drew them, the doors set before the walker is placed and that before
 * the first frame (the page's marks `met:doors-set` and `met:walk-placed`, read beside a probe of the first drawn frame that writes nothing), and the
 * captures stay still after ready; `doors=ajar` warns and leaves the doors to the crowd; the prompt keeps to its band under the crosshair (x = centre ± 160 px, y = centre − 8 to +
 * 80 px) at 1280×720 and 390×844; and with the look target on, facing into the Great Hall from before the doors while the doorway opens and closes,
 * standing and then walking to and fro before it through two full open and close cycles (W and S held in turn, the eye moving), and in the entrance bay
 * behind them, its doors standing open (`doors=open`), facing out while it closes and opens, the slowest frame of each swing, and of the walk, takes
 * under 16.7 ms of work, and a GPU-synced render facing into the hall through the open doorway under 16.7 ms (review 0, F9; review 5, F23 and F24;
 * review 8, F32); and Weston's door, whose leaves cast a shadow, so that every frame of its swing redraws the shadows: 0.5 m before it in the Petrie
 * Court, opening and closing, and inside its porch, closing it facing across the porch and opening it facing out, the slowest frame of each swing,
 * standing, takes under 16.7 ms of work (work unit 18; the walking frames during a swing are timed at the entrance alone). Walking up to the doors and through them is ./routes.spec.ts's.
 * Red proofs: docs/learning/gate-proofs.md, under this file.
 * Its timing budgets (a swing's slowest frame, the walk through the cycles, the render through the open doorway, and how many frames a swing and the cycles
 * span) are asserted only under `npm run budgets`, which runs its tests tagged `@budget` with MET_BUDGETS=1; `npm run verify` measures and prints them, and
 * fails a test whose reading is missing or not a finite number (./helpers.ts `budgetCheck`, work unit 30).
 * Bound: each place enters walk mode at load, with no user gesture, so the pointer stays free and drags turn the view; the locked click is the
 * browser's own lock, which the headless system Chrome grants a click of the view (work unit 14). A frame's work is timed by a
 * probe that wraps `requestAnimationFrame` before the page loads and times each callback, the page's frame among them; GPU time is the page's own
 * benchmark. The first frame drawn is read by a probe that wraps `requestAnimationFrame` and, writing nothing, reads `perf.lastDrawn` after the callback
 * that drew it: the doors as the page read them back from the meshes right after that render. Pixel checks compare coarse luminance grids: they prove
 * the drawing changed where the door is, not that it is right. Walking to and fro, the walker turns round at least twice a cycle, where its speed
 * passes through nought, so a frame there may move the eye under 0.5 mm. The slowest frame is that of every callback timed, the test's own reads of
 * `window.__met` among them, so it bounds the page's own frame from above (a probe of the page's callback alone, 2026-10-27: the walked cycles' page
 * frames took 3.4 ms at the median and 9.1 ms at most, the slowest callback of all).
 */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

import type { Vec3 } from '../../src/build/types.js';
import { GRADE_Y, MAIN_FLOOR_Y } from '../../src/model/frame.js';
import { spawnById } from '../../src/walk/spawns.js';
import { BODY } from '../../src/walk/walker.js';
import { budgetCheck, changedCells, lumaGrid, lockPointer, open, settle, watchErrors } from './helpers.js';
import type { Facts } from './helpers.js';
import { axisPoint, doorPlan, feetOn, leafPoint, LOOK, standAt, useStretch } from './route-places.js';
import { along, doorFacts, doorIs, entranceLeaves, face, looksAt, MIDDLE_DOOR, record, still, toward } from './route-walk.js';
import type { DoorFact, Facing, Sample } from './route-walk.js';

/**
 * The entrance's doors' leaves stand in the plane Z −1.724, behind the screen's columns (src/model/hunt/arches.ts `ENTRANCE_DOOR_Z`, their front face,
 * less 0.07); the middle door spans X −0.746..0.746, its right leaf X 0.004..0.652, which open into the building lies along X 0.582..0.652.
 */
const DOOR_Z = -1.724;
const MIDDLE = MIDDLE_DOOR;
/** The north link's door (src/model/mmw/facade.ts: X 69, its leaves at Z −2.38). */
const LINK_X = 69;
/** The prompt's band about the crosshair, agreed with M3b's label card (docs/design/spec.md, Doors: Use). */
const BAND = { half: 160, above: 8, below: 80 } as const;
/** How far up the walker looks at the entrance's doors: 8°, as the plaza spawn does (src/walk/spawns.ts), which the walks of this spec up from it kept. */
const PITCH = ((spawnById('plaza')?.pitch ?? Number.NaN) * Math.PI) / 180;

/** The point over the plan point (x, z) that an eye BODY.eye over `feet` sees PITCH up. */
const pitchedAt = (feet: Vec3, x: number, z: number): Vec3 => [x, feet[1] + BODY.eye + Math.hypot(x - feet[0], z - feet[2]) * Math.tan(PITCH), z];

/**
 * Where the walker stands before the doors: on the axis 1.3 m before them, on the doorway's second step (src/model/hunt/podium.ts), the middle of where
 * the open right leaf, looked at 0.3 m behind the doors, lies within a door's 2 m reach (up to 1.62 m out) and the ray through the closed leaf's place at
 * X 0.35 passes the open leaf (from 1.08 m out; nearer, it meets the leaf 1.76 m off and the door stays the look target).
 */
const beforeTheDoors = (): Vec3 => feetOn(0, DOOR_Z + 1.3, MAIN_FLOOR_Y + 1);
/** Where it stands in the entrance bay behind them: on the axis 1.4 m behind them, on the main floor, its body 0.51 m clear of all the leaves sweep. */
const inTheBay = (): Vec3 => feetOn(0, DOOR_Z - 1.4, MAIN_FLOOR_Y + 1);

/**
 * Opens the finished building in walk mode before the doors (`beforeTheDoors`), looking PITCH up at the middle door's right leaf at X 0.35: straight
 * ahead the eye would look between the leaves of a pair, and a little to the right it meets the right leaf.
 */
async function atTheEntrance(page: Page): Promise<{ readonly facts: Facts; readonly at: Sample }> {
  const feet = beforeTheDoors();
  return standAt(page, 'before the doors', feet, pitchedAt(feet, 0.35, DOOR_Z));
}

/** The prompt keeps to its band under the crosshair, inside the viewport, apart from the crosshair. */
async function expectPromptInBand(page: Page): Promise<void> {
  const viewport = page.viewportSize();
  const box = await page.getByTestId('door-prompt').boundingBox();
  const cross = await page.getByTestId('crosshair').boundingBox();
  if (viewport === null || box === null || cross === null) throw new Error('No viewport, prompt or crosshair box.');
  const cx = viewport.width / 2;
  const cy = viewport.height / 2;
  const where = `prompt (${box.x.toFixed(1)}, ${box.y.toFixed(1)}) ${box.width.toFixed(1)}×${box.height.toFixed(1)} at ${String(viewport.width)}×${String(viewport.height)}`;
  expect(box.x >= cx - BAND.half - 0.5 && box.x + box.width <= cx + BAND.half + 0.5, `${where}: across, within the band`).toBe(true);
  expect(box.y >= cy - BAND.above - 0.5 && box.y + box.height <= cy + BAND.below + 0.5, `${where}: down, within the band`).toBe(true);
  expect(box.y >= cross.y + cross.height - 0.5, `${where}: under the crosshair`).toBe(true);
  expect(Math.abs(box.x + box.width / 2 - cx), `${where}: centred`).toBeLessThan(1);
  const clipped = await page.getByTestId('door-prompt').evaluate((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1);
  expect(clipped, `${where}: its text unclipped`).toBe(false);
}

/**
 * A click with the real mouse while the pointer is locked: unless it is locked already, a first click, which uses no door, locks it (./helpers.ts
 * `lockPointer`); then the button goes down and up where the mouse stands, so the locked look, which turns by the mouse's movement, does not turn
 * either. After it the pointer stays locked, and the mouse reaches no control.
 */
async function lockedClick(page: Page): Promise<void> {
  if (!(await page.evaluate(() => window.__met?.walk.pointerLocked === true))) await lockPointer(page);
  await page.mouse.down();
  await page.mouse.up();
}

/**
 * Waits until the middle door is `state` ('opening' or 'closing') and has turned off `from` degrees, at most 1 s. Walking, a swing moves in the walker's
 * physics steps of 1/120 s (Doors: Walking), so a frame drawn right after E may hold none and show the door begun at its start, at rest as its swing
 * eases out of it.
 */
async function underWay(page: Page, state: 'opening' | 'closing', from: number): Promise<DoorFact> {
  await page.waitForFunction(([id, s, a]) => {
    const door = window.__met?.doors.find((d) => d.id === id);
    return door?.state === s && door.angle !== a;
  }, [MIDDLE, state, from] as const, { timeout: 1000 });
  const found = await doorFacts(page, MIDDLE);
  if (found === undefined) throw new Error(`No door ${MIDDLE} in window.__met.doors.`);
  return found;
}

/** How far the walking eye may be from the door it opens or closes, by its look target (src/walk/look.ts `LOOK_REACH`), less what a walk back coasts. */
const WALK_REACH = 1.7;
/** How near the closed leaves' front face the walking eye turns back: with what a walk coasts (0.14 m), the body keeps about 0.35 m off them. */
const WALK_NEAR = 0.85;

/**
 * Walks to and fro along the line the walker faces, with S and W held in turn, from where its look target, the middle door, lies WALK_REACH away to
 * WALK_NEAR before the closed leaves' front face; each key is pressed before the other goes up, so one is always held. Once the walker moves, E opens the
 * door, and at each turn after the door has come to rest where the last E sent it, E sends it on: open, closed, open, closed. Returns the page's clock when
 * it first tries E and when the door was seen closed at the last, the walk facts of every frame between, the page's drawn frames over that time and the turns
 * at which the door stood at rest out of sight; the walker then walks on to where it began and lets go. Bound: the line must pass through the closed leaf
 * and the open leaf it looks at, which the caller chooses. Try E only if the middle door was seen within WALK_REACH, so slow frames, which carry the walker
 * past its turns, delay the cycles and leave the verdict to the frames' times; after 60 turns it fails, saying at how many the door was out of sight.
 */
async function doorCycles(page: Page, front: number): Promise<{ from: number; to: number; frames: Sample[]; drawn: number; unseen: number }> {
  const line = await still(page);
  const level = Math.hypot(line.look[0], line.look[2]);
  const axis: Facing = [line.look[0] / level, line.look[2] / level];
  const start = along(line.eye, axis);
  const swings = ['open', 'closed', 'open', 'closed'] as const;
  let next = 0;
  let unseen = 0;
  /** Press E for the middle door with room to coast. Count a turn with the middle door out of sight (`unseen`). */
  const use = async (): Promise<void> => {
    const target = await page.evaluate(() => window.__met?.walk.target ?? null);
    if (target?.kind !== 'door' || target.id !== MIDDLE) {
      unseen += 1;
      return;
    }
    // A press comes after the target read. At 1.93 m a walker backing up at 2 m/s can lose the prompt in 35 ms.
    // Keep the same margin as the turn, even while coasting after a reversal. Otherwise use the next turn.
    if (target.distance > WALK_REACH) return;
    await page.keyboard.press('KeyE');
    await doorIs(page, MIDDLE, swings[next] === 'open' ? 'opening' : 'closing', 1000);
    next += 1;
  };
  /** Waits in the page, at every frame, until it is time to turn: walking back, the door WALK_REACH away or out of sight; forward, WALK_NEAR before the leaves. */
  const turn = (back: boolean): Promise<boolean> =>
    page.waitForFunction(
      ([away, reach, near]) => {
        const walk = window.__met?.walk;
        if (walk?.eye == null) return false;
        return away ? walk.target === null || walk.target.distance >= reach : walk.eye[2] <= near;
      },
      [back, WALK_REACH, front + WALK_NEAR] as const,
      { polling: 'raf', timeout: 3000 },
    ).then(
      () => true,
      () => false,
    );
  let held: 'KeyS' | 'KeyW' = 'KeyS';
  await page.keyboard.down(held);
  await page.waitForFunction(([ax, az, at]) => {
    const eye = window.__met?.walk.eye;
    return eye != null && eye[0] * ax + eye[2] * az < at;
  }, [axis[0], axis[1], start - 0.05] as const, { polling: 'raf', timeout: 2000 });
  await record(page);
  const from = await page.evaluate(() => performance.now());
  const firstDrawn = await page.evaluate(() => window.__met?.perf.lastDrawn.frame ?? 0);
  await use();
  for (let turns = 0; ; turns += 1) {
    const back: boolean = held === 'KeyS';
    if (!(await turn(back))) throw new Error(`Walking ${back ? 'back' : 'forward'} through the door cycles (${String(next)} of ${String(swings.length)} begun), the walker came to no turn within 3 s.`);
    const other: 'KeyS' | 'KeyW' = back ? 'KeyW' : 'KeyS';
    await page.keyboard.down(other);
    await page.keyboard.up(held);
    held = other;
    const state = (await doorFacts(page, MIDDLE))?.state;
    if (next === 0 || state === swings[next - 1]) {
      if (next === swings.length) break;
      await use();
    }
    if (turns > 60) throw new Error(`Sixty turns walking to and fro, and the door has come through only ${String(next)} of ${String(swings.length)} swings; at ${String(unseen)} turns it stood at rest out of the look target's sight.`);
  }
  const to = await page.evaluate(() => performance.now());
  const drawn = (await page.evaluate(() => window.__met?.perf.lastDrawn.frame ?? 0)) - firstDrawn;
  const frames = await record(page);
  await page.waitForFunction(([ax, az, at, sense]) => {
    const eye = window.__met?.walk.eye;
    return eye != null && sense * (eye[0] * ax + eye[2] * az - at) >= 0;
  }, [axis[0], axis[1], start, held === 'KeyW' ? 1 : -1] as const, { polling: 'raf', timeout: 3000 });
  await page.keyboard.up(held);
  await still(page);
  return { from, to, frames, drawn, unseen };
}

/** Times every requestAnimationFrame callback, the page's frame among them, from before the page's own scripts run. */
async function timeFrames(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window);
    const log: [number, number][] = [];
    (window as unknown as { frameWork: [number, number][] }).frameWork = log;
    window.requestAnimationFrame = (callback) => raf((now) => {
      const start = performance.now();
      callback(now);
      log.push([start, performance.now() - start]);
    });
  });
}

/** The work of every frame timed (`timeFrames`) between the page's clock readings `from` and `to`, milliseconds. */
function frameWork(page: Page, from: number, to: number): Promise<number[]> {
  return page.evaluate(([a, b]) => (window as unknown as { frameWork: [number, number][] }).frameWork.filter(([t]) => t >= a && t <= b).map(([, ms]) => ms), [from, to] as const);
}

/** Presses E and times every frame until door `id` stands `state`: the slowest frame's work, from more than 20 frames, under 16.7 ms. */
async function timeSwing(page: Page, id: string, state: string, where: string): Promise<DoorFact> {
  const from = await page.evaluate(() => performance.now());
  await page.keyboard.press('KeyE');
  const door = await doorIs(page, id, state);
  const to = await page.evaluate(() => performance.now());
  const frames = await frameWork(page, from, to);
  const slowest = Math.max(...frames);
  console.log(`a swing ${where}: ${String(frames.length)} frames, slowest ${slowest.toFixed(2)} ms of work`);
  // How many frames a 0.7 s swing spans depends on the frame rate, so it is a budget too (review 0, F3); the slowest of no frame, −Infinity, or of a time
  // not a number, NaN, is no reading, which fails the test either way.
  budgetCheck('frames timed over a door’s swing', frames.length, () => { expect(frames.length, `${where}: frames timed over the swing`).toBeGreaterThan(20); });
  budgetCheck('the slowest frame of a door’s swing', slowest, () => { expect(slowest, `${where}: the slowest frame of the swing`).toBeLessThan(16.7); });
  return door;
}

test.describe('the doors', () => {
  test('the entrance: E Open, E swings it into the building; E Close on an open leaf, a locked click closes it', async ({ page }) => {
    const errors = watchErrors(page);
    const { facts: f, at } = await atTheEntrance(page);
    expect(f.doors.map((d) => [d.id, d.state])).toEqual(expect.arrayContaining([[MIDDLE, 'closed']]));
    expect(at.eye[2], 'standing before the doors').toBeGreaterThan(DOOR_Z + 0.6);
    expect(at.eye[2]).toBeLessThan(DOOR_Z + 1.9);
    // Looking at the right leaf, a little to the right of the line where the pair meet.
    await looksAt(page, MIDDLE, 'E Open');
    await expectPromptInBand(page);
    const closed = await lumaGrid(page);
    await page.keyboard.press('KeyE');
    expect((await underWay(page, 'opening', 0)).angle, 'under way').toBeGreaterThan(0);
    const opened = await doorIs(page, MIDDLE, 'open');
    expect(opened.angle, 'a quarter turn into the building, away from the walker in front').toBe(90);
    const open1 = await lumaGrid(page);
    expect(changedCells(closed, open1).length, 'cells that changed as the leaves swung away').toBeGreaterThan(3);
    // Where the closed leaf stood the eye now looks through: no door there.
    await page.waitForFunction(() => window.__met?.walk.target === null, undefined, { timeout: 3000 });
    await expect(page.getByTestId('door-prompt')).toBeHidden();
    // The right leaf now stands against its jamb, back from the doorway: looked at there, it closes.
    const eye = (await still(page)).eye;
    await face(page, toward(eye, 0.62, DOOR_Z - 0.3));
    await looksAt(page, MIDDLE, 'E Close');
    // A click while the pointer is locked closes it.
    const before = await lumaGrid(page);
    await lockedClick(page);
    expect((await underWay(page, 'closing', 90)).angle).toBeLessThan(90);
    expect((await doorIs(page, MIDDLE, 'closed')).angle).toBe(0);
    expect(changedCells(before, await lumaGrid(page)).length, 'cells that changed as the leaf closed').toBeGreaterThan(3);
    errors.expectClean();
  });

  test('a link door says Locked and stays shut by E and by a locked click', async ({ page }) => {
    const errors = watchErrors(page);
    // On the plaza on the door's axis, 1.44 m before its leaves, looking at the right leaf 1.3 m up, about its middle, under the leaves' top at 2.25 m.
    await standAt(page, 'before the north link door', feetOn(LINK_X, -0.9, GRADE_Y + 2), [LINK_X + 0.4, 1.3, -2.4]);
    await looksAt(page, 'mmw-north-link', 'Locked');
    await settle(page);
    const shut = await lumaGrid(page);
    await page.keyboard.press('KeyE');
    await lockedClick(page);
    await settle(page);
    await settle(page);
    expect(await doorFacts(page, 'mmw-north-link')).toEqual({ id: 'mmw-north-link', state: 'closed', angle: 0, locked: true });
    expect(changedCells(shut, await lumaGrid(page)), 'nothing moved').toEqual([]);
    errors.expectClean();
  });

  async function watchFirst(page: Page) {
    // A read-only probe from before the page's scripts run: once the page has drawn its first frame, the doors as that frame's render drew them, which
    // the page copies right after each render (`perf.lastDrawn.doors`, read back from the stand-ins' matrices and the closed leaves' layers), so a change
    // made later in the same callback is not taken for what was drawn (review 5, F24; review 8, F32).
    await page.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window);
      const w = window as unknown as { firstDrawn?: { at: number; frame: number; doors: unknown } };
      window.requestAnimationFrame = (callback) => raf((now) => {
        callback(now);
        if (w.firstDrawn !== undefined) return;
        const drawn = window.__met?.perf.lastDrawn;
        if (drawn !== undefined && drawn.frame >= 1) w.firstDrawn = { at: performance.now(), frame: drawn.frame, doors: JSON.parse(JSON.stringify(drawn.doors)) as unknown };
      });
    });
    type Drawn = { id: string; angle: number | null }[];
    /** Angles to 0.01°, as float32 matrices give them back. */
    const angles = (doors: Drawn): (number | null)[] => doors.map((d) => (d.angle === null ? null : Math.round(d.angle * 100) / 100 + 0));
    /** The first drawn frame's number, time and doors as drawn, and the page's own marks of the door set-up and the walk placement, in their order. */
    const firstFrame = (): Promise<{ at: number; frame: number; doors: Drawn; marks: string[]; doorsSet: number | null; walkPlaced: number | null }> =>
      page.evaluate(() => {
        const w = window as unknown as { firstDrawn?: { at: number; frame: number; doors: { id: string; angle: number | null }[] } };
        const mark = (name: string): number | null => performance.getEntriesByName(name)[0]?.startTime ?? null;
        const first = w.firstDrawn ?? { at: Number.NaN, frame: 0, doors: [] };
        return { ...first, marks: performance.getEntriesByType('mark').map((e) => e.name).filter((n) => n === 'met:doors-set' || n === 'met:walk-placed'), doorsSet: mark('met:doors-set'), walkPlaced: mark('met:walk-placed') };
      });
    const lastDrawn = (): Promise<Drawn> => page.evaluate(() => (window.__met?.perf.lastDrawn.doors ?? []).map((d) => ({ id: d.id, angle: d.angle })));
    return { firstFrame, angles, lastDrawn };
  }

  test('shot=1 draws both door states from the first frame and keeps each capture still', async ({ page }) => {
    const errors = watchErrors(page);
    const { firstFrame, angles, lastDrawn } = await watchFirst(page);
    const cam = 'cam=1.5,5.2,9,0,6.4,-1.2';
    const grids: number[][] = [];
    for (const state of ['closed', 'open'] as const) {
      const f = await open(page, `shot=1&${cam}&doors=${state}`);
      const hunt = f.doors.filter((d) => d.id.startsWith('hunt-entrance-'));
      expect(hunt.map((d) => [d.state, d.angle]), `doors=${state}`).toEqual(hunt.map(() => (state === 'open' ? ['open', 90] : ['closed', 0])));
      expect(f.doors.filter((d) => d.locked).map((d) => [d.state, d.angle]), 'locked doors stay shut').toEqual(f.doors.filter((d) => d.locked).map(() => ['closed', 0]));
      // As drawn at ready: the entrance's stand-ins at the angle asked, the locked doors' closed leaves (null).
      const drawnAtReady = await lastDrawn();
      expect(drawnAtReady.map((d) => d.id), 'every door drawn, in step order').toEqual(f.doors.map((d) => d.id));
      expect(angles(drawnAtReady), `doors=${state}: as drawn at ready`).toEqual(f.doors.map((d) => (d.locked ? null : state === 'open' ? 90 : 0)));
      const first = await firstFrame();
      expect(first.frame, 'the probe read the first frame drawn').toBe(1);
      expect(angles(first.doors), `doors=${state}: the first frame drew the doors as at ready`).toEqual(angles(drawnAtReady));
      expect(first.doorsSet ?? Number.POSITIVE_INFINITY, 'the doors set before the first frame').toBeLessThan(first.at);
      const ready = await lumaGrid(page);
      for (let k = 0; k < 15; k += 1) await settle(page);
      expect(changedCells(ready, await lumaGrid(page)), `doors=${state}: still after ready`).toEqual([]);
      grids.push(ready);
    }
    expect(changedCells(grids[0] ?? [], grids[1] ?? []).length, 'open and closed differ on the canvas').toBeGreaterThan(3);
    errors.expectClean();
  });

  test('shot=1 places the walker after setting the doors and draws them open on the first frame', async ({ page }) => {
    const errors = watchErrors(page);
    const { firstFrame, angles } = await watchFirst(page);
    const w = await open(page, 'shot=1&walk=1&spawn=plaza&doors=open');
    expect(w.walk.eye, 'the walker placed by the first ready frame').not.toBeNull();
    expect(w.doors.filter((d) => d.id.startsWith('hunt-entrance-')).every((d) => d.state === 'open')).toBe(true);
    const walked = await firstFrame();
    expect(walked.marks, 'the page marks the door set-up, then the walk placement').toEqual(['met:doors-set', 'met:walk-placed']);
    expect(walked.doorsSet ?? Number.POSITIVE_INFINITY, 'the doors set before the walker is placed').toBeLessThanOrEqual(walked.walkPlaced ?? Number.NEGATIVE_INFINITY);
    expect(walked.walkPlaced ?? Number.POSITIVE_INFINITY, 'and the walker placed before the first frame').toBeLessThan(walked.at);
    expect(walked.frame, 'the probe read the first frame drawn').toBe(1);
    expect(angles(walked.doors.filter((d) => d.id.startsWith('hunt-entrance-'))), 'the first frame drew the entrance’s doors open').toEqual([90, 90, 90]);
    errors.expectClean();
  });

  // The initial door state is closed in both stills. At step zero visitors 57 and 58 straddle the north threshold in seed 1.
  // With no explicit state they hold it outward. In seed 2 both thresholds are clear.
  for (const seed of [1, 2]) {
    test(`shot=1 warns about an unknown door state and lets the visitors hold doors for seed ${String(seed)}`, async ({ page }) => {
      const { firstFrame, angles, lastDrawn } = await watchFirst(page);
      const bad = await open(page, seed === 1 ? 'shot=1&doors=ajar' : 'shot=1&doors=ajar&seed=2');
      expect(bad.warnings).toContain('Query parameter doors="ajar" is not a door state; use doors=open or doors=closed. It is ignored.');
      expect(bad.life).toMatchObject({ seed, step: 0, ready: true });
      const first = await firstFrame(), ids = bad.doors.map((d) => d.id);
      expect(first.frame).toBe(1);
      expect(ids).toContain('hunt-entrance-north');
      expect(first.doors.map((d) => d.id)).toEqual(ids);
      expect(angles(first.doors)).toEqual(bad.doors.map((d) => d.locked ? null : 0));

      const drawn = await lastDrawn();
      expect(drawn.map((d) => d.id)).toEqual(ids);
      if (seed === 2) expect(bad.doors.every((d) => d.state === 'closed')).toBe(true);
      for (const d of bad.doors) {
        const held = seed === 1 && d.id === 'hunt-entrance-north';
        expect([d.state, d.angle], d.id).toEqual(held ? ['open', -90] : ['closed', 0]);
      }
      expect(angles(drawn)).toEqual(bad.doors.map((d) => d.locked ? null : d.angle));
    });
  }

  test.describe('at 390×844', () => {
    test.use({ viewport: { width: 390, height: 844 } });
    test('the prompt keeps to its band under the crosshair', async ({ page }) => {
      const errors = watchErrors(page);
      await atTheEntrance(page);
      await looksAt(page, MIDDLE, 'E Open');
      await expectPromptInBand(page);
      await page.keyboard.press('KeyE');
      await doorIs(page, MIDDLE, 'open');
      errors.expectClean();
    });
  });

  test('facing into the Great Hall, standing and walking through two door cycles, and in it facing out, the slowest frame of a swing takes under 16.7 ms of work (review 0, F9; review 5, F23)', { tag: '@budget' }, async ({ page }) => {
    // Two places, four timed swings and two door cycles walked: about 12 s here (11.6 to 12.4 s in three runs, 2026-10-30); four times the slowest for a loaded machine.
    test.setTimeout(50_000);
    await timeFrames(page);
    const work = (from: number, to: number): Promise<number[]> => frameWork(page, from, to);
    const timedSwing = (state: string, where: string): Promise<DoorFact> => timeSwing(page, MIDDLE, state, where);
    const errors = watchErrors(page);
    // Before the doors, facing into the Great Hall through the doorway, its hall in view: open, then close by the open leaf, each swing timed.
    const { at } = await atTheEntrance(page);
    await looksAt(page, MIDDLE, 'E Open');
    expect((await timedSwing('open', 'opening, facing into the Great Hall')).angle, 'into the building, away from the walker').toBe(90);
    // A GPU-synced render facing into the hall through the open doorway, its leaves drawn open by the layer, with a shadow pass on every frame: more than
    // a swing asks, since the entrance's leaves cast no shadow and a swing's frames redraw none (Doors: The layer).
    const gpu = await page.evaluate(() => window.__met?.benchmark(30) ?? Number.NaN);
    console.log(`render with GPU sync and a shadow pass, facing into the hall through the open doorway: ${gpu.toFixed(2)} ms`);
    budgetCheck('a GPU-synced render through the open doorway', gpu, () => { expect(gpu).toBeLessThan(16.7); });
    await face(page, toward(at.eye, 0.62, DOOR_Z - 0.3));
    await looksAt(page, MIDDLE, 'E Close');
    expect((await timedSwing('closed', 'closing, facing into the Great Hall')).angle).toBe(0);
    // Walking: to and fro on this line of sight, which meets the right leaf closed and open, through two full cycles of the door. Every frame from the
    // first E to the last close walks (W or S held, the eye moving), finds the look target and renders the hall through the doorway.
    const cycles = await doorCycles(page, entranceLeaves().front);
    const walkWork = await work(cycles.from, cycles.to);
    const slowestWalking = Math.max(...walkWork);
    const steps = cycles.frames.slice(1).map((s, i) => Math.hypot(...s.eye.map((c, k) => c - (cycles.frames[i]?.eye[k] ?? Number.NaN))));
    const moving = steps.filter((d) => d > 5e-4).length;
    const metres = steps.reduce((sum, d) => sum + d, 0);
    console.log(`two door cycles walked, facing into the Great Hall: ${String(cycles.drawn)} frames drawn in ${((cycles.to - cycles.from) / 1000).toFixed(2)} s, the eye moving in ${String(moving)} of ${String(steps.length)}, ${metres.toFixed(2)} m walked, the door out of sight at rest at ${String(cycles.unseen)} turns; ${String(walkWork.length)} callbacks timed, slowest ${slowestWalking.toFixed(2)} ms of work`);
    budgetCheck('the slowest walking frame through two door cycles', slowestWalking, () => { expect(slowestWalking, 'the slowest walking frame through two door cycles').toBeLessThan(16.7); });
    // How many frames the two cycles span, and that they were walking frames (the share in which the eye moved, the metres walked), are conditions of the
    // timing above and hang on the frame rate and the input's latency at the turns, so they are budgets too (review 0, F3 and F10). With no frame recorded the
    // share is NaN, which fails either way. Where the walk turns round its speed passes through nought, so a frame or so a turn moves the eye less than 0.5 mm
    // (Bound, in the header).
    budgetCheck('walking frames recorded through two door cycles', steps.length, () => { expect(steps.length, 'walking frames recorded through the cycles').toBeGreaterThan(120); });
    budgetCheck('the share of the cycles’ frames in which the eye moved', moving / steps.length, () => { expect(moving / steps.length, 'the share of those frames in which the eye moved more than 0.5 mm').toBeGreaterThan(0.95); });
    budgetCheck('the metres walked through two door cycles', metres, () => { expect(metres, 'metres walked through the cycles').toBeGreaterThan(3); });
    // Back where the cycles began, E opens it again (its leaves are solid: walking through them is ./routes.spec.ts's).
    await looksAt(page, MIDDLE, 'E Open');
    await page.keyboard.press('KeyE');
    await doorIs(page, MIDDLE, 'open');
    // In the entrance bay behind the doors, standing open into the building (doors=open, as E opens them from before them), facing out at the open right
    // leaf: closed by it, then opened out toward the plaza, each swing timed. The north doorway, open too, stands at the left of the view, its leaves open
    // and the plaza through it; the south one is out of the view (review 28, F85).
    const bay = inTheBay();
    const inside = await standAt(page, 'in the entrance bay', bay, pitchedAt(bay, 0.62, DOOR_Z - 0.3), '&doors=open');
    expect(inside.facts.doors.find((d) => d.id === MIDDLE), 'standing open into the building').toMatchObject({ state: 'open', angle: 90 });
    expect(inside.at.eye[2], 'inside, behind the doors').toBeLessThan(DOOR_Z - 0.6);
    await looksAt(page, MIDDLE, 'E Close');
    expect((await timedSwing('closed', 'closing, in the Great Hall facing out')).angle).toBe(0);
    await face(page, toward(inside.at.eye, 0.35, DOOR_Z));
    await looksAt(page, MIDDLE, 'E Open');
    expect((await timedSwing('open', 'in the Great Hall, facing out')).angle, 'away from the walker inside: out toward the plaza').toBe(-90);
    errors.expectClean();
  });

  test('Weston’s door, its leaves casting a shadow: the slowest frame of its swing, which redraws the shadows, takes under 16.7 ms of work, from the Petrie Court, opening and closing, and inside its porch, closing across it and opening facing out (work unit 18)', { tag: '@budget' }, async ({ page }) => {
    test.setTimeout(40_000);
    await timeFrames(page);
    const errors = watchErrors(page);
    const door = doorPlan('weston');
    // On its axis 0.5 m before its leaves, between the porch's pedestals, looking at a leaf at the eye's height: the porch, its doorway and the court in view.
    const [x, z] = axisPoint(door, 'front', 0.5);
    const closed = leafPoint(door, 'closed', 'front', 0.5);
    const { at } = await standAt(page, 'before Weston’s door', [x, MAIN_FLOOR_Y, z], [closed[0], MAIN_FLOOR_Y + BODY.eye, closed[1]]);
    await looksAt(page, 'weston', 'E Open');
    expect((await timeSwing(page, 'weston', 'open', 'Weston’s door opening, from the court')).angle, 'inward, away from the walker').toBe(90);
    // Turned onto the open leaf near its hinge, in reach through the doorway: E closes it.
    const open = leafPoint(door, 'open', 'back', 0.15);
    await face(page, toward(at.eye, open[0], open[1]));
    await looksAt(page, 'weston', 'E Close');
    expect((await timeSwing(page, 'weston', 'closed', 'Weston’s door closing, from the court')).angle).toBe(0);
    // Inside the porch on the door's axis, midway along the stretch clear of the swing with an open leaf in reach (./route-places.ts `useStretch`, 0.9 of
    // the leaf's width out, as ./routes.spec.ts's walk back takes it), standing open (doors=open): closed looking across the porch at that leaf, then,
    // facing out, opened toward the walker.
    const stretch = useStretch(door, 'back', 0.9);
    const [ix, iz] = axisPoint(door, 'back', (stretch.near + Math.min(stretch.far, LOOK)) / 2);
    const inside = await standAt(page, 'inside Weston’s porch', [ix, MAIN_FLOOR_Y, iz], [stretch.leaf[0], MAIN_FLOOR_Y + BODY.eye, stretch.leaf[1]], '&doors=open');
    await looksAt(page, 'weston', 'E Close');
    expect((await timeSwing(page, 'weston', 'closed', 'Weston’s door closing, inside its porch facing out')).angle).toBe(0);
    await face(page, toward(inside.at.eye, door.middle[0], door.middle[1]));
    await looksAt(page, 'weston', 'E Open');
    expect((await timeSwing(page, 'weston', 'open', 'Weston’s door opening, inside its porch facing out')).angle, 'inward, toward the walker').toBe(90);
    errors.expectClean();
  });
});
