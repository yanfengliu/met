/**
 * Camera framing (src/viewer/presets.ts): `fitBox` and `resolvePreset`, checked by projecting the box's corners through a three.js camera placed at
 * the returned pose, not by recomputing the fit; and the opening view (docs/design/spec.md, First load), whose acceptance (work unit 31, landing 1)
 * this holds: the entrance front across at least 80% of the width at 1280 by 720, and over at least a third of the height at 390 by 844.
 * Bound: perspective cameras with +Y up (+X for a straight-down view, as fitBox frames it), no WebGL; 200 seeded random boxes, directions, fields of
 * view and aspects, plus every preset of PRESETS against a site-sized box. The front's share is its outline's, the hull of its corners' projections
 * clipped to the canvas, so it counts what stands in front of the front (the steps' rails, a lamp) as front and says nothing of what the canvas shows.
 */
import { Box3, PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { random } from '../build/testing.js';
import { CURB_EAST_Z, CURB_WEST_Z, FACADE_PLANE_Z, GRADE_Y, HUNT_ACROTERION_TOP_Y, HUNT_PAVILION_HALF_WIDTH_BASE, HUNT_PEDESTAL_FRONT_Z } from '../model/frame.js';
import { DEFAULT_FOV, DEFAULT_PRESET, PRESETS, fitBox, presetById, resolvePreset } from './presets.js';
import type { CameraPose } from './presets.js';

/** How the box's corners fall in the view from `pose` at `aspect`: the largest |x| or |y| in NDC, and the nearest depth in front of the camera. */
function framing(pose: CameraPose, aspect: number, box: Box3): { ndc: number; nearest: number } {
  const camera = new PerspectiveCamera(pose.fov, aspect, 0.01, 1e7);
  const back = pose.position.clone().sub(pose.target).normalize();
  camera.up.set(Math.abs(back.y) > 0.999 ? 1 : 0, Math.abs(back.y) > 0.999 ? 0 : 1, 0);
  camera.position.copy(pose.position);
  camera.lookAt(pose.target);
  camera.updateMatrixWorld();
  let ndc = 0;
  let nearest = Infinity;
  for (const x of [box.min.x, box.max.x]) {
    for (const y of [box.min.y, box.max.y]) {
      for (const z of [box.min.z, box.max.z]) {
        const corner = new Vector3(x, y, z);
        nearest = Math.min(nearest, pose.position.clone().sub(corner).dot(back));
        const p = corner.project(camera);
        ndc = Math.max(ndc, Math.abs(p.x), Math.abs(p.y));
      }
    }
  }
  return { ndc, nearest };
}

type Point = readonly [number, number];

/** The convex hull of `points`, counter-clockwise (Andrew's monotone chain). */
function hull(points: readonly Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: Point, a: Point, b: Point): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: readonly Point[]): Point[] => {
    const out: Point[] = [];
    for (const p of list) {
      while (out.length >= 2 && cross(out[out.length - 2] ?? p, out[out.length - 1] ?? p, p) <= 0) out.pop();
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}

/** `polygon` clipped to the side of the line `p[axis] = sign` that holds the canvas (Sutherland-Hodgman, one edge). */
function clipped(polygon: readonly Point[], axis: 0 | 1, sign: 1 | -1): Point[] {
  const inside = (p: Point): boolean => sign * p[axis] <= 1;
  const cut = (a: Point, b: Point): Point => {
    const t = (sign - a[axis]) / (b[axis] - a[axis]);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
  return polygon.flatMap((a, i) => {
    const b = polygon[(i + 1) % polygon.length] ?? a;
    return [...(inside(a) ? [a] : []), ...(inside(a) !== inside(b) ? [cut(a, b)] : [])];
  });
}

/**
 * The share of the canvas's width and of its height that `box`'s outline covers seen from `pose` at `aspect`: its corners' projections' hull, clipped
 * to the canvas; `behind` when a corner lies behind the camera, where a projection's hull is no outline.
 */
function shares(pose: CameraPose, aspect: number, box: Box3): { width: number; height: number; behind: boolean } {
  const camera = new PerspectiveCamera(pose.fov, aspect, 0.01, 1e7);
  camera.position.copy(pose.position);
  camera.lookAt(pose.target);
  camera.updateMatrixWorld();
  const forward = pose.target.clone().sub(pose.position);
  const corners = [box.min.x, box.max.x].flatMap((x) => [box.min.y, box.max.y].flatMap((y) => [box.min.z, box.max.z].map((z) => new Vector3(x, y, z))));
  const behind = corners.some((c) => !(c.clone().sub(pose.position).dot(forward) > 0));
  let outline = hull(corners.map((c): Point => {
    const p = c.clone().project(camera);
    return [p.x, p.y];
  }));
  for (const [axis, sign] of [[0, 1], [0, -1], [1, 1], [1, -1]] as const) outline = clipped(outline, axis, sign);
  const extent = (axis: 0 | 1): number => (outline.length === 0 ? 0 : (Math.max(...outline.map((p) => p[axis])) - Math.min(...outline.map((p) => p[axis]))) / 2);
  return { width: extent(0), height: extent(1), behind };
}

const SITE = new Box3(new Vector3(-230, -8, -260), new Vector3(200, 40, 40));

/**
 * The building's front as the opening view's acceptance means it: Hunt's central pavilion on Fifth Avenue, its base outline across, from grade to the
 * peaks of its cresting, from the main wall face to the column pedestals' fronts (src/model/frame.ts). Built here from the frame's constants, not read
 * from the preset, so the check measures the front whatever box the preset frames.
 */
const FRONT = new Box3(new Vector3(-HUNT_PAVILION_HALF_WIDTH_BASE, GRADE_Y, FACADE_PLANE_Z), new Vector3(HUNT_PAVILION_HALF_WIDTH_BASE, HUNT_ACROTERION_TOP_Y, HUNT_PEDESTAL_FRONT_Z));

describe('fitBox', () => {
  it('looks at the box centre from the given direction with every corner in frame, touching the edge when the margin is 1', () => {
    const rand = random(31);
    const problems: string[] = [];
    for (let k = 0; k < 200; k += 1) {
      const centre = new Vector3(rand() * 200 - 100, rand() * 40, rand() * 200 - 100);
      const half = new Vector3(0.05 + rand() * 150, 0.05 + rand() * 40, 0.05 + rand() * 150);
      const box = new Box3(centre.clone().sub(half), centre.clone().add(half));
      const direction = k % 25 === 0 ? new Vector3(-0.002, 1, 0) : new Vector3(rand() * 2 - 1, rand() * 2 - 0.3, rand() * 2 - 1);
      if (direction.lengthSq() < 1e-6) continue;
      const fov = 20 + rand() * 60;
      const aspect = 0.4 + rand() * 2.6;
      const margin = k % 2 === 0 ? 1 : 1 + rand() * 0.5;
      const pose = fitBox(box, direction, fov, aspect, margin);
      const seen = framing(pose, aspect, box);
      const distance = pose.position.distanceTo(pose.target);
      const along = pose.position.clone().sub(pose.target).normalize().dot(direction.clone().normalize());
      if (pose.target.distanceTo(centre) > 1e-9) problems.push(`case ${String(k)}: target ${pose.target.toArray().join(',')} is not the centre`);
      if (along < 1 - 1e-12) problems.push(`case ${String(k)}: camera off the given direction (cos ${String(along)})`);
      if (pose.fov !== fov) problems.push(`case ${String(k)}: fov ${String(pose.fov)} instead of ${String(fov)}`);
      if (!(seen.nearest > 0)) problems.push(`case ${String(k)}: a corner lies behind the camera`);
      if (seen.ndc > 1 + 1e-9) problems.push(`case ${String(k)}: a corner lies outside the frame (|ndc| ${String(seen.ndc)})`);
      if (margin === 1 && distance > 5 + 1e-9 && seen.ndc < 1 - 1e-6) problems.push(`case ${String(k)}: a margin-1 fit leaves room (|ndc| ${String(seen.ndc)})`);
      if (distance < 5 * margin - 1e-9) problems.push(`case ${String(k)}: closer than the 5 m floor (${String(distance)})`);
    }
    expect(problems).toEqual([]);
  });

  it('stands at least 5 m (times the margin) from a tiny box', () => {
    const box = new Box3(new Vector3(1, 1, 1), new Vector3(1.01, 1.01, 1.01));
    const pose = fitBox(box, new Vector3(1, 1, 1), DEFAULT_FOV, 1.6, 1.2);
    expect(pose.position.distanceTo(pose.target)).toBeCloseTo(6, 9);
  });
});

describe('resolvePreset', () => {
  it('puts a look preset exactly where it says, a hair beside the axis when it names an up', () => {
    const looks = PRESETS.filter((p) => p.camera.kind === 'look');
    expect(looks.length).toBeGreaterThan(0);
    for (const preset of looks) {
      if (preset.camera.kind !== 'look') continue;
      const pose = resolvePreset(preset, SITE, 1.7);
      const declared = new Vector3(...preset.camera.position);
      const target = new Vector3(...preset.camera.target);
      expect(pose.target.toArray(), preset.id).toEqual(target.toArray());
      expect(pose.fov, preset.id).toBe(preset.camera.fov ?? DEFAULT_FOV);
      if (preset.camera.up === undefined) {
        expect(pose.position.toArray(), preset.id).toEqual(declared.toArray());
      } else {
        const shift = pose.position.clone().sub(declared);
        expect(shift.length(), preset.id).toBeCloseTo(1e-3 * declared.distanceTo(target), 9);
        expect(shift.normalize().dot(new Vector3(...preset.camera.up).normalize()), preset.id).toBeCloseTo(-1, 9);
      }
    }
  });

  it('frames the model bounds from a fit preset direction with every corner in frame', () => {
    const fits = PRESETS.filter((p) => p.camera.kind === 'fit');
    expect(fits.length).toBeGreaterThan(0);
    for (const aspect of [0.46, 1.78, 2.6]) {
      for (const preset of fits) {
        if (preset.camera.kind !== 'fit') continue;
        const pose = resolvePreset(preset, SITE, aspect);
        const seen = framing(pose, aspect, SITE);
        expect(pose.target.distanceTo(SITE.getCenter(new Vector3())), preset.id).toBeLessThan(1e-9);
        expect(pose.position.clone().sub(pose.target).normalize().dot(new Vector3(...preset.camera.direction).normalize()), preset.id).toBeCloseTo(1, 12);
        expect(seen.nearest, `${preset.id} at ${String(aspect)}`).toBeGreaterThan(0);
        expect(seen.ndc, `${preset.id} at ${String(aspect)}`).toBeLessThanOrEqual(1 + 1e-9);
      }
    }
  });

  it('frames a 100 m cube round the origin when the model has no bounds yet', () => {
    const preset = PRESETS.find((p) => p.camera.kind === 'fit');
    if (preset === undefined) throw new Error('No fit preset.');
    const pose = resolvePreset(preset, new Box3(), 1.5);
    expect(pose.target.length()).toBeLessThan(1e-9);
    expect(framing(pose, 1.5, new Box3(new Vector3(-50, -50, -50), new Vector3(50, 50, 50))).ndc).toBeLessThanOrEqual(1 + 1e-9);
  });

  it('frames a box preset’s own box, whatever the bounds: by its wide framing at its wide shape or wider, its tall one at its tall shape or taller, and a blend between that turns the camera without a jump', () => {
    const boxes = PRESETS.filter((p) => p.camera.kind === 'box');
    expect(boxes.length).toBeGreaterThan(0);
    for (const preset of boxes) {
      const c = preset.camera;
      if (c.kind !== 'box') continue;
      const box = new Box3(new Vector3(...c.min), new Vector3(...c.max));
      const cases = [[c.wide, c.wide.aspect], [c.wide, c.wide.aspect * 1.5], [c.tall, c.tall.aspect], [c.tall, c.tall.aspect / 1.5]] as const;
      for (const [framed, aspect] of cases) {
        const pose = resolvePreset(preset, SITE, aspect);
        const what = `${preset.id} at ${aspect.toFixed(3)}`;
        expect(resolvePreset(preset, new Box3(), aspect), `${what}: the same with no bounds`).toEqual(pose);
        expect(pose.target.distanceTo(box.getCenter(new Vector3())), `${what}: the target at the box's centre`).toBeLessThan(1e-9);
        expect(pose.position.clone().sub(pose.target).normalize().dot(new Vector3(...framed.direction).normalize()), `${what}: along its framing's direction`).toBeCloseTo(1, 12);
        const closest = fitBox(box, new Vector3(...framed.direction), DEFAULT_FOV, aspect, 1);
        expect(pose.position.distanceTo(pose.target), `${what}: its framing's margin times the closest fit`).toBeCloseTo(framed.margin * closest.position.distanceTo(closest.target), 9);
      }
      // From the tall shape to the wide one in steps of 0.5% of the aspect: the blend moves the camera a little each step, where a switch jumps tens of metres.
      let last = resolvePreset(preset, SITE, c.tall.aspect).position;
      let largest = 0;
      for (let aspect = c.tall.aspect; aspect <= c.wide.aspect * 1.005; aspect *= 1.005) {
        const now = resolvePreset(preset, SITE, aspect).position;
        largest = Math.max(largest, now.distanceTo(last));
        last = now;
      }
      expect(largest, `${preset.id}: the largest move of the camera in one step of the blend, in metres`).toBeLessThan(1);
    }
  });
});

describe('the opening view', () => {
  it('keeps the phone view between the plaza and the far curb, clear of the street signals on the far side', () => {
    const preset = presetById(DEFAULT_PRESET);
    if (preset === undefined) throw new Error('No entrance preset.');
    for (const aspect of [390 / 844, 9 / 16, 2 / 3, 3 / 4]) {
      const { position } = resolvePreset(preset, SITE, aspect);
      expect(position.z).toBeGreaterThan(CURB_WEST_Z);
      expect(position.z).toBeLessThan(CURB_EAST_Z);
    }
  });

  it('passes in front of the street lamp during a resize from a phone to a desktop', () => {
    const preset = presetById(DEFAULT_PRESET);
    if (preset === undefined) throw new Error('No entrance preset.');
    // The east lamp at X 30 reaches 2.95 m into the road from 0.8 m behind the curb.
    for (const aspect of [710 / 844, 1, 990 / 844, 1030 / 844, 4 / 3]) {
      const { position } = resolvePreset(preset, SITE, aspect);
      expect(position.z).toBeLessThan(CURB_EAST_Z + 0.8 - 2.95);
    }
  });

  it('frames the entrance front from Fifth Avenue: across at least 80% of the width at 1280 by 720, and over at least a third of the height at 390 by 844', () => {
    const preset = presetById(DEFAULT_PRESET);
    if (preset === undefined) throw new Error(`DEFAULT_PRESET "${DEFAULT_PRESET}" names no preset.`);
    expect(preset.group, 'the opening view is an exterior view').toBe('exterior');
    const wide = shares(resolvePreset(preset, SITE, 1280 / 720), 1280 / 720, FRONT);
    const tall = shares(resolvePreset(preset, SITE, 390 / 844), 390 / 844, FRONT);
    expect([wide.behind, tall.behind], 'a corner of the front behind the camera, at 1280 by 720 and at 390 by 844').toEqual([false, false]);
    expect(wide.width, 'the share of the width the front spans at 1280 by 720').toBeGreaterThanOrEqual(0.8);
    expect(tall.height, 'the share of the height the front fills at 390 by 844').toBeGreaterThanOrEqual(1 / 3);
  });
});
