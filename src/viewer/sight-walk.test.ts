/**
 * The sight filter in the page's frame (src/main.ts; docs/design/spec.md, Page: Sight distance): the real walk mode and the real camera rig, on a
 * stand-in canvas without WebGL, over two meshes of a material seen within 20 m, each frame run in the page's order: walk mode's frame, the rig's
 * update, the filter's `frame` with the rig's camera, and then the frame is drawn. Every frame is drawn with the masks of the camera it is drawn
 * from:
 * - in the orbit view both meshes are drawn, however far the camera stands;
 * - the frame that prepares walk mode is drawn from the orbit camera still, with its masks, and the next from the walker's eye with the eye's;
 * - walking towards a mesh, it is drawn from the first frame whose eye is within its sight distance, the frame the filter says a mask changed in;
 * - set down at a spawn, the frame that prepares is drawn from the last eye with its masks, the next from the new eye with the new ones;
 * - on leaving, the orbit camera at the eye draws both again;
 * - started already placed, as capture mode starts it, the first frame has the eye's masks.
 * The last test reads the page's own frame from src/main.ts as it is written: those calls, each once, in that order, the filter's answer drawing the
 * frame, and the card's check and the render after it.
 * Red proofs: docs/learning/gate-proofs.md, under this file's name.
 * Bound: no material of the model carries a sight distance for a browser test to see the page's own call by, so the page's order is held by its
 * source's text and what it relies on by the frames here: where walk mode and the rig leave the camera in each frame, and when walk mode prepares.
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { Vector3 } from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Timeline } from '../build/timeline.js';
import { GeometryBvhs } from '../walk/bvh-cache.js';
import { placeOf } from '../walk/spawns.js';
import type { Spawn } from '../walk/spawns.js';
import { WalkMode } from '../walk/walk-mode.js';
import { CameraRig } from './camera-rig.js';
import { box, detailed, step } from './sight-testing.js';
import { SightView } from './sight-view.js';

/** A canvas as far as walk mode, OrbitControls and the zoom's input read one: events, a size, a box, a document and pointer capture. */
class StandIn extends EventTarget {
  readonly style: Record<string, string> = {};
  readonly clientWidth = 1280;
  readonly clientHeight = 720;
  readonly ownerDocument = new EventTarget();
  getRootNode(): EventTarget {
    return this.ownerDocument;
  }
  getBoundingClientRect(): { left: number; top: number; width: number; height: number; right: number; bottom: number; x: number; y: number } {
    return { left: 0, top: 0, width: 1280, height: 720, right: 1280, bottom: 720, x: 0, y: 0 };
  }
  setPointerCapture(): void {}
  releasePointerCapture(): void {}
  hasPointerCapture(): boolean {
    return false;
  }
}

const SIGHT = 20;
/** The height of the walker's eye over the ground it stands on, the workspace ground at Y 0 (src/walk/walker.ts `BODY.eye`). */
const EYE_Y = 1.6;
/** The north armour's near face, and the south one's: unit boxes whose middles stand 1 m up at Z −40.5 and Z 60.5. */
const NORTH_FACE_Z = -40;
const SOUTH_FACE_Z = 60;
/** Whether an eye at Z `z` on the axis, before the north armour, is in sight of it: 0.1 m over the box's top and the rest along Z. */
const northInSight = (z: number): boolean => Math.hypot(EYE_Y - 1.5, z - NORTH_FACE_Z) <= SIGHT;

function place(text: string): Spawn {
  const spawn = placeOf(text);
  if (spawn === null) throw new Error(`placeOf refused "${text}".`);
  return spawn;
}

/** One frame as it is drawn: whether the filter said a mask changed, the two armours' masks, and where the camera stands, to the micrometre. */
interface Drawn {
  readonly changed: boolean;
  readonly masks: readonly [number, number];
  readonly from: readonly [number, number, number];
}

const micro = (v: number): number => Math.round(v * 1e6) / 1e6;

/** The page as far as the filter's call reads it: two armours, the real rig and walk mode, and one frame in the page's order. */
function page(): { walk: WalkMode; rig: CameraRig; frame: (keys?: readonly string[]) => Drawn } {
  const steel = detailed('steel', SIGHT);
  const timeline = new Timeline([step('court', [
    { geometry: box('north'), material: steel, at: [0, 1, NORTH_FACE_Z - 0.5] },
    { geometry: box('south'), material: steel, at: [0, 1, SOUTH_FACE_Z + 0.5] },
  ])]);
  const canvas = new StandIn() as unknown as HTMLCanvasElement;
  const rig = new CameraRig(canvas, 0);
  rig.resize(1280, 720);
  const walk = new WalkMode({ canvas, rig, steps: timeline.steps, floorY: 0, bvhs: new GeometryBvhs() }, () => undefined);
  const sight = new SightView(timeline.steps);
  const [north, south] = sight.meshes;
  if (north === undefined || south === undefined) throw new Error('The fixture is to have two meshes with a sight distance.');
  const frame = (keys: readonly string[] = []): Drawn => {
    // src/main.ts, the frame loop: walk mode's frame while it is on, the rig's update, the sight filter, and then the render.
    if (walk.active) walk.frame(1 / 60, new Set(keys));
    rig.update();
    const changed = sight.frame(walk, rig.camera.position);
    const c = rig.camera.position;
    return { changed, masks: [north.layers.mask, south.layers.mask], from: [micro(c.x), micro(c.y), micro(c.z)] };
  };
  return { walk, rig, frame };
}

/** The page's frame function as src/main.ts writes it, from its first line to the request for the next frame. */
function pageFrame(): string {
  const source = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '..', 'main.ts'), 'utf8');
  const start = source.indexOf('const frame = (now: number): void => {');
  const end = source.indexOf('requestAnimationFrame(frame);', start);
  if (start < 0 || end < 0) throw new Error('src/main.ts: the frame function was not found, and this test reads the order of its calls.');
  return source.slice(start, end);
}

describe('the sight filter in the page’s frame, on the real walk mode and camera rig', () => {
  beforeEach(() => {
    vi.stubGlobal('document', { addEventListener: () => undefined, pointerLockElement: null, exitPointerLock: () => undefined });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('draws every frame with the masks of the camera it is drawn from: the orbit view, walk mode entered, a walk, a spawn and leaving', () => {
    const { walk, rig, frame } = page();
    const far = [300, 200, 300] as const;
    rig.setPose({ position: new Vector3(...far), target: new Vector3(0, 0, 0), fov: 45 });
    expect(frame(), 'the orbit view, 470 m off').toEqual({ changed: false, masks: [1, 1], from: far });

    // F at a place 23 m before the north armour, facing it: the frame that says "Preparing walk mode" is still the orbit camera's.
    walk.enter(place(`0,0,-17,0,${String(EYE_Y)},-40`));
    expect(frame(), 'walk mode prepares').toEqual({ changed: false, masks: [1, 1], from: far });
    expect(walk.preparing).toBe(true);
    // The walker placed: neither armour within 20 m of the eye.
    expect(frame(), 'the first walking frame, from the eye over the place').toEqual({ changed: true, masks: [0, 0], from: [0, EYE_Y, -17] });
    expect(walk.preparing).toBe(false);

    // W for four seconds: the north armour is drawn from the first frame whose eye is within 20 m of it, the frame the filter says a mask changed in.
    const turned: number[] = [];
    const problems: string[] = [];
    for (let k = 0; k < 240; k += 1) {
      const before = rig.camera.position.z;
      const { changed, masks } = frame(['KeyW']);
      // The eye the frame is drawn from, as walk mode left the camera, not rounded.
      const z = rig.camera.position.z;
      const want = northInSight(z) ? 1 : 0;
      if (masks[0] !== want || masks[1] !== 0) problems.push(`frame ${String(k)}, eye Z ${z.toFixed(5)}: masks ${masks.join(', ')}, and the north armour's is to be ${String(want)}`);
      if (changed !== (northInSight(z) !== northInSight(before))) problems.push(`frame ${String(k)}, eye Z ${before.toFixed(5)} to ${z.toFixed(5)}: says ${changed ? 'a' : 'no'} mask changed`);
      if (changed) turned.push(k);
    }
    expect(problems.slice(0, 5)).toEqual([]);
    expect(turned, 'the frames a mask changed in: the one that came within sight').toHaveLength(1);
    const last = frame();
    expect(last.from[2], 'walked on past the sight distance').toBeLessThan(NORTH_FACE_Z + SIGHT - 2);
    expect(last.masks).toEqual([1, 0]);

    // Set down 15 m before the south armour while walking: the frame that prepares is drawn from the last eye, with its masks.
    walk.enter(place(`0,0,45,0,${String(EYE_Y)},60`));
    expect(frame(), 'walk mode prepares again').toEqual({ changed: false, masks: [1, 0], from: last.from });
    expect(walk.preparing).toBe(true);
    expect(frame(), 'set down at the spawn, from the eye over it').toEqual({ changed: true, masks: [0, 1], from: [0, EYE_Y, 45] });

    // Esc: the orbit camera stands at the eye and draws both.
    walk.exit();
    expect(frame(), 'back in the orbit view, the camera at the eye').toEqual({ changed: true, masks: [1, 1], from: [0, EYE_Y, 45] });
    expect(frame(), 'and nothing changes while it stands').toEqual({ changed: false, masks: [1, 1], from: [0, EYE_Y, 45] });
  });

  it('has the eye’s masks in the first frame when walk mode starts already placed, as capture mode starts it', () => {
    const { walk, frame } = page();
    walk.enter(place(`0,0,45,0,${String(EYE_Y)},60`));
    walk.prepareNow();
    expect(frame()).toEqual({ changed: true, masks: [0, 1], from: [0, EYE_Y, 45] });
  });

  it('is the order of the page’s own frame: walk mode’s frame, the rig’s update, the filter, whose answer draws the frame, then the card’s check and the render', () => {
    const body = pageFrame();
    const calls = ['walk.frame(', 'rig.update()', 'if (sight.frame(walk, rig.camera.position)) needsRender = true;', 'artLabel.frame(', 'viewer.render(detail.blends)'];
    const written = calls.map((call) => ({ call, at: body.indexOf(call), again: body.indexOf(call, body.indexOf(call) + 1) }));
    expect(written.filter((w) => w.at < 0 || w.again >= 0).map((w) => `the page’s frame writes "${w.call}" ${w.at < 0 ? 'nowhere' : 'more than once'}`)).toEqual([]);
    expect([...written].sort((a, b) => a.at - b.at).map((w) => w.call), 'the calls in the order the page’s frame writes them').toEqual(calls);
  });
});
