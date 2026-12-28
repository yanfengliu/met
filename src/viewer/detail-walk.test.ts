/**
 * The detail layer in the page's frame (src/main.ts; docs/design/spec.md, Page: Detail layer): the real walk mode and the real camera rig on a stand-in
 * canvas without WebGL, a vessel of the fixture beside the walk (./detail-testing.ts), its form built by the page's pool over workers that answer
 * between frames, each frame run in the page's order: walk mode's frame, the rig's update, the layer's `frame` with the rig's camera, and the frame
 * drawn. Every frame is drawn with the forms of the camera it is drawn from:
 * - walking towards the vessel, it is drawn in detail from the first frame whose eye is within its reach, the frame the layer says changed;
 * - set down by it as capture mode starts (still), the page is not ready until its form is drawn, and the first ready frame has it;
 * - widening an orbit view exposes a work behind a wall clipped by the near plane, with the eye and direction unchanged.
 * - the last test reads the page as src/main.ts writes it: the layer built from the timeline's objects and the page's pool, its root in the scene and
 *   its material given the cut, and in the frame those calls, each once, in that order, its answer drawing the frame, and readiness waiting for it.
 * Red proofs: docs/learning/gate-proofs.md, under this file's name.
 * Bound: the page's wiring is held here by its source's text, the layer given the viewer's compile among it, and what it relies on by the frames here;
 * the browser holds the page itself with the armours 22973 and 22874 (tests/e2e/detail.spec.ts).
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { Vector3 } from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TEST_FORMS } from '../build/forms-testing.js';
import { GeometryBvhs } from '../walk/bvh-cache.js';
import { placeOf } from '../walk/spawns.js';
import type { Spawn } from '../walk/spawns.js';
import { WalkMode } from '../walk/walk-mode.js';
import { CameraRig } from './camera-rig.js';
import { DetailLayer } from './detail-layer.js';
import { distanceTo } from './detail-near.js';
import { galleryTimeline, localPool } from './detail-testing.js';
import { nearRadius, screensOf } from './gallery-screens.js';

/** A canvas as far as walk mode, OrbitControls and the zoom's input read one (as src/viewer/sight-walk.test.ts's). */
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

const EYE_Y = 1.6;
const REACH = 6;

// Mark the fixture as one of the gallery works subject to wall coverage.
function exhibitAt(x: number, z: number) {
  const { details } = galleryTimeline([{ at: [x, 1.3, z], seed: 1, reach: REACH }]);
  return details.map((o) => ({ ...o, detail: { ...o.detail, record: { ...o.detail.record, work: 1 } } }));
}

function place(text: string): Spawn {
  const spawn = placeOf(text);
  if (spawn === null) throw new Error(`placeOf refused "${text}".`);
  return spawn;
}

/**
 * The page as far as the layer's call reads it: a vessel 2 m east of the walk at Z −40, the real rig and walk mode, and one frame in the page's order;
 * the workers answer after each frame from frame `answering` on.
 */
function page(still: boolean, answering = 0) {
  const timeline = galleryTimeline([{ at: [2, 0, -40], seed: 1, reach: REACH }]);
  const canvas = new StandIn() as unknown as HTMLCanvasElement;
  const rig = new CameraRig(canvas, 0);
  rig.resize(1280, 720);
  const walk = new WalkMode({ canvas, rig, steps: timeline.steps, floorY: 0, bvhs: new GeometryBvhs() }, () => undefined);
  const { pool, flush } = localPool(TEST_FORMS);
  const layer = new DetailLayer(timeline.details, pool, { registry: TEST_FORMS });
  const box = timeline.details[0]?.box;
  if (box === undefined) throw new Error('The fixture declares one vessel.');
  let frames = 0;
  const frame = (keys: readonly string[] = []): { changed: boolean; drawn: boolean; within: boolean; ready: boolean } => {
    // src/main.ts, the frame loop: walk mode's frame while it is on, the rig's update, the detail layer, the render, and the ready check.
    if (walk.active) walk.frame(still ? 0 : 1 / 60, new Set(keys));
    rig.update();
    const forward = new Vector3(0, 0, -1).applyQuaternion(rig.camera.quaternion);
    const changed = layer.frame(rig.camera.position, null, still, forward, nearRadius(rig.camera));
    frames += 1;
    const drawn = layer.root.children.length === 1 && layer.state?.image.data?.[0] === 255;
    const within = distanceTo(box, rig.camera.position) <= REACH;
    // Forms built between frames, as the workers answer.
    if (frames >= answering) flush();
    return { changed, drawn, within, ready: frames >= 5 && layer.settled };
  };
  return { walk, frame, layer };
}

/** The page's boot and frame function as src/main.ts writes them, from the timeline's build to the request for the next frame. */
function pageSource(): { boot: string; frame: string } {
  const source = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '..', 'main.ts'), 'utf8');
  const start = source.indexOf('const frame = (now: number): void => {');
  const end = source.indexOf('requestAnimationFrame(frame);', start);
  if (start < 0 || end < 0) throw new Error('src/main.ts: the frame function was not found, and this test reads the order of its calls.');
  return { boot: source.slice(0, start), frame: source.slice(start, end) };
}

describe('the detail layer in the page’s frame, on the real walk mode and camera rig', () => {
  beforeEach(() => {
    vi.stubGlobal('document', { addEventListener: () => undefined, pointerLockElement: null, exitPointerLock: () => undefined });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('draws the vessel in detail from the first frame whose eye is within its reach, the frame the layer says changed', () => {
    const { walk, frame } = page(false);
    walk.enter(place(`0,0,-30,0,${String(EYE_Y)},-40`));
    frame();
    const first = frame();
    expect([first.within, first.drawn], 'set down 8 m off: not within reach').toEqual([false, false]);
    const problems: string[] = [];
    const changes: number[] = [];
    let reached = -1;
    for (let k = 0; k < 240 && reached < 0; k += 1) {
      const { changed, drawn, within } = frame(['KeyW']);
      if (drawn !== within) problems.push(`frame ${String(k)}: ${within ? 'within' : 'out of'} reach, ${drawn ? 'drawn' : 'not drawn'} in detail`);
      if (changed) changes.push(k);
      if (within) reached = k;
    }
    expect(problems).toEqual([]);
    expect(reached, 'the walk came within reach').toBeGreaterThan(0);
    expect(changes, 'the frame the layer said changed: the first within reach').toEqual([reached]);
  });

  it('is not ready, set down by the vessel as capture mode starts, until its form is drawn, and the first ready frame has it', () => {
    // The worker answers only after the eighth frame: five frames are drawn long before the form is.
    const { walk, frame } = page(true, 8);
    walk.enter(place(`0,0,-37,0,${String(EYE_Y)},-40`));
    walk.prepareNow();
    const frames = Array.from({ length: 12 }, () => frame());
    expect(frames.map((f) => f.within)).toEqual(frames.map(() => true));
    expect(frames.map((f) => [f.drawn, f.ready])).toEqual([
      ...Array.from({ length: 8 }, () => [false, false]),
      // The form arrives after the eighth frame and is drawn in the ninth; the layer's near set is up to date again in the tenth, the first ready.
      [true, false],
      [true, true],
      [true, true],
      [true, true],
    ]);
  });

  it('allows for the last millimetre of camera travel when a corner grazes a wall', () => {
    const rig = new CameraRig(new StandIn() as unknown as HTMLCanvasElement, 0);
    // Aim the upper right corner of the near plane along +X.
    const q = Math.tan(Math.PI / 8), pitch = -Math.atan(q), yaw = Math.atan(q * Math.cos(pitch));
    const forward = new Vector3(Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), -Math.cos(pitch) * Math.sin(yaw));
    const eye = new Vector3(0, EYE_Y, 0);
    rig.resize(1000, 1000);
    rig.setPose({ position: eye.clone(), target: eye.clone().addScaledVector(forward, 35), fov: 45 });
    rig.update();
    const radius = nearRadius(rig.camera), wall = radius + .0001;
    const pixel = new Vector3(.999, .999, -1).applyMatrix4(rig.camera.projectionMatrixInverse).applyQuaternion(rig.camera.quaternion);
    expect(pixel.x).toBeLessThan(wall);
    expect(pixel.x + .00095).toBeGreaterThan(wall);
    const bounds = { min: { x: wall, y: 0, z: -2 }, max: { x: wall, y: 4, z: 2 } };
    const screened = screensOf([{ bounds, axis: 'x', positive: false }]);
    const works = exhibitAt(2, 0);
    const layer = new DetailLayer(works, localPool(TEST_FORMS).pool, { registry: TEST_FORMS, screened });
    layer.frame(eye, null, true, forward, radius);
    eye.x += .00095;
    layer.frame(eye, null, true, forward, radius);
    expect(layer.facts.wanted).toBe(1);
  });

  it('requests a work when widening the same orbit view clips the wall in front of it', () => {
    const rig = new CameraRig(new StandIn() as unknown as HTMLCanvasElement, 0);
    rig.setPose({ position: new Vector3(0, EYE_Y, 0), target: new Vector3(0, EYE_Y, -80), fov: 45 });
    // The vessel spans X 3.1 to 3.5, at depths 1.8 to 2.2 m. In the wide view it fits on screen, but rays to it meet
    // the wall at depths 1.8 / 3.5 to 2.2 / 3.1 m, all clipped by the near plane at 0.8 m.
    const works = exhibitAt(3.3, -2);
    const bounds = { min: { x: 1, y: 0, z: -5 }, max: { x: 1, y: 4, z: 1 } };
    const screened = screensOf([{ bounds, axis: 'x', positive: false }]);
    const { pool, flush } = localPool(TEST_FORMS);
    const layer = new DetailLayer(works, pool, { registry: TEST_FORMS, screened });
    const frame = (width: number): void => {
      rig.resize(width, 1000);
      rig.update();
      expect(rig.camera.near).toBeCloseTo(.8);
      const forward = new Vector3(0, 0, -1).applyQuaternion(rig.camera.quaternion);
      layer.frame(rig.camera.position, null, true, forward, nearRadius(rig.camera));
    };
    // Only the projection changes between these frames. No worker answer can invalidate the cached set.
    frame(1000);
    expect(layer.facts).toMatchObject({ wanted: 0, building: 0 });
    frame(5000);
    expect(layer.facts).toMatchObject({ wanted: 1, building: 1 });
    expect(flush()).toBe(1);
    frame(5000);
    expect(layer.facts).toMatchObject({ drawn: 1, failed: 0 });
  });

  it('is the page as src/main.ts writes it: the layer from the timeline’s objects in the scene and the cut, its call after the filter’s, its answer drawing the frame, and readiness waiting for it', () => {
    const { boot, frame } = pageSource();
    const once = (text: string, source: string, call: string): string[] => {
      const at = source.indexOf(call);
      return at < 0 || source.indexOf(call, at + 1) >= 0 ? [`${text} writes "${call}" ${at < 0 ? 'nowhere' : 'more than once'}`] : [];
    };
    // Keep the gallery walls in the request filter and the viewer's compile in the same layer.
    const built = ['const detail = new DetailLayer(timeline.details, new WorkerPool(), { screened: galleryScreens(timeline), compile: (make) => viewer.compile(make) });', 'viewer.scene.add(detail.root);', 'viewer.attach(detail.materials);'];
    expect(built.flatMap((call) => once('the page’s boot', boot, call))).toEqual([]);
    const calls = [
      'walk.frame(',
      'rig.update()',
      'if (sight.frame(walk, rig.camera.position)) needsRender = true;',
      'if (detail.frame(rig.camera.position, viewer.cut.enabled ? viewer.cut.height : null, query.shot, forward, nearRadius(rig.camera))) needsRender = true;',
      'artLabel.frame(',
      'viewer.render(detail.blends)',
      'if (readyMs === null && frames >= READY_FRAMES && detail.settled && ',
    ];
    expect(calls.flatMap((call) => once('the page’s frame', frame, call))).toEqual([]);
    expect([...calls].sort((a, b) => frame.indexOf(a) - frame.indexOf(b)), 'the calls in the order the page’s frame writes them').toEqual(calls);
  });
});
