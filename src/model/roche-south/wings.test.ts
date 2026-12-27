/**
 * Facts the Roche south wings must keep, checked headless on the pieces their steps add (src/build/kit.ts collectStep).
 * Bounds: the Lehman pyramid's apex, foot and pane count, the Lehman Wing's junction with the 1880 front (the lean-to of glass over the terraces and short of
 * the brick face, the flat roof open over the court, sampled at fixed points), the Rockefeller glass wall's foot line, slope and rows, wall thickness on every limestone unit-box wall
 * taller than 3 m, and the wings' date order. Each check reads the geometry the steps place, not the constants they were built from, except where a
 * test names the constant it compares against.
 */
import { Box3, Mesh, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { collectStep } from '../../build/kit.js';
import type { StepDef } from '../../build/types.js';
import { VAUX_WEST_Z } from '../core/constants.js';
import { GROUND_FLOOR_Y, LEHMAN_PYRAMID_APEX_Y, ROCKEFELLER_GLASS_FACE_X, ROCKEFELLER_GLASS_RISE, ROCKEFELLER_GLASS_SLOPE_DEG } from '../frame.js';
import { palette } from '../palette.js';
import { skyGlass } from '../roofscape/sky-glass.js';
import { TO_WALLACE } from './doorways.js';
import { lehmanSteps, rocheSouthSteps } from './index.js';
import { fitOut } from './lehman-finish.js';
import { Fit } from './lehman-fit.js';
import { lobby } from './lehman-lobby.js';
import { BROAD_BAYS, NARROW_BAYS, ROWS } from './lehman-glass.js';
import { COURT_OCTAGON, LEHMAN_EAVE_Y, LEHMAN_ROOF_Y, PYRAMID_FOOT, PYRAMID_FOOT_Y } from './lehman-plan.js';
import { mat } from './materials.js';
import { contains } from './poly.js';
import { GLASS_ROWS, RF_GLASS_FOOT_Y } from './rockefeller.js';
import { UNIT_BOX } from './shapes.js';

function step(steps: readonly StepDef[], id: string): StepDef {
  const found = steps.find((s) => s.id === id);
  if (found === undefined) throw new Error(`no step ${id}`);
  return found;
}

/** World positions of every vertex of the pieces that use `material`. */
function vertices(def: StepDef, material: unknown): Vector3[] {
  const out: Vector3[] = [];
  for (const piece of collectStep(def).pieces) {
    if (piece.material !== material) continue;
    const position = piece.geometry.getAttribute('position');
    for (let k = 0; k < position.count; k++) out.push(new Vector3().fromBufferAttribute(position, k).applyMatrix4(piece.matrix));
  }
  return out;
}

describe('the Lehman pyramid', () => {
  const glass = vertices(step(lehmanSteps, 'lehman-pyramid'), skyGlass);

  it('has one apex, at LEHMAN_PYRAMID_APEX_Y over the court centre', () => {
    const top = glass.reduce((a, v) => (v.y > a.y ? v : a), new Vector3(0, -Infinity, 0));
    expect(top.y).toBeCloseTo(LEHMAN_PYRAMID_APEX_Y, 1);
    const xs = COURT_OCTAGON.map((p) => p[0]);
    const zs = COURT_OCTAGON.map((p) => p[1]);
    expect(top.x).toBeCloseTo((Math.min(...xs) + Math.max(...xs)) / 2, 1);
    expect(top.z).toBeCloseTo((Math.min(...zs) + Math.max(...zs)) / 2, 1);
  });

  it('rises from a foot inside the court walls and under their rim, as P9 shows, in eight rows of panes, sixteen bays on a broad face and four on a narrow', () => {
    const lowest = Math.min(...glass.map((v) => v.y));
    expect(lowest).toBeCloseTo(PYRAMID_FOOT_Y, 6);
    expect(PYRAMID_FOOT_Y).toBeLessThan(LEHMAN_EAVE_Y);
    for (const [x, z] of PYRAMID_FOOT) {
      expect(contains(COURT_OCTAGON, [x, z]), `the foot's corner (${String(x)}, ${String(z)}) inside the court`).toBe(true);
      expect(glass.some((v) => v.y === lowest && Math.hypot(v.x - x, v.z - z) < 1e-3), `a pane corner at the foot's corner (${String(x)}, ${String(z)})`).toBe(true);
    }
    // A face with n bays along its foot has, up its eight equal rows, a pane between each two of its lines: n shortens by n/8 a row.
    const face = (n: number): number => Array.from({ length: ROWS }, (_, row) => 2 * Math.ceil((n / 2) * (1 - row / ROWS) - 1e-6)).reduce((a, b) => a + b, 0);
    const sheetOf = collectStep(step(lehmanSteps, 'lehman-pyramid')).pieces.filter((p) => p.material === skyGlass);
    expect(sheetOf.length).toBe(1);
    // Panes in the glass's own lists: each starts a fan of its own, so a pane is a run of corners none of which another pane shares.
    const index = sheetOf[0]?.geometry.index;
    const starts = new Set(Array.from({ length: (index?.count ?? 0) / 3 }, (_, t) => index?.getX(3 * t)));
    expect(starts.size).toBe(4 * (face(BROAD_BAYS) + face(NARROW_BAYS)));
  });
});

describe('the Lehman Wing against the 1880 front', () => {
  it('closes the ends of the recess as seen from galleries 511 and 523', () => {
    const fit = new Fit();
    lobby(fit);
    const screen = new Mesh(fit.build());
    for (const sign of [-1, 1]) for (const z of [-136.76, -136.6642, -136.39]) for (const y of [4.128, 5.72, 10.4]) {
      const ray = new Raycaster(new Vector3(sign * 14.54, y, z), new Vector3(-sign, 0, 0), 0, 0.19);
      expect(ray.intersectObject(screen, false)[0]?.point.x).toBeCloseTo(sign * 14.5, 4);
    }
  });

  it('keeps the lean-to of glass over the terraces and short of the brick face', () => {
    const lean = [fitOut, skyGlass].flatMap((material) => vertices(step(lehmanSteps, 'lehman-gallery-glass'), material)).filter((v) => v.z > -141);
    expect(lean.length).toBeGreaterThan(400);
    const bad = lean.filter((v) => v.z > VAUX_WEST_Z + 1e-6 || v.y < LEHMAN_EAVE_Y);
    expect(bad.map((v) => v.toArray().map((c) => c.toFixed(2)).join(', '))).toEqual([]);
  });

  it('leaves the court open to its pyramid: the flat roof covers the rooms round it but nothing over the court octagon', () => {
    // The roof's opening for the court, a hole stopped 0.1 m short of the roof's edge, once left the slab's top face over the whole court (seen from
    // above through the pyramid) and a sliver across the top of the court's east opening (seen from the court).
    const court: [number, number][] = [[0, -139.4], [-1.9, -139.45], [1.9, -139.45], [0, -139.65], [0, -145], [6, -146], [-6, -146], [0, -150.8], [0, -158]];
    const rooms: [number, number][] = [[22, -160], [-22, -160], [0, -176]];
    const faces = { top: [] as [number, number][][], bottom: [] as [number, number][][] };
    for (const piece of collectStep(step(lehmanSteps, 'lehman-roof')).pieces) {
      if (piece.material !== mat.roof) continue;
      const position = piece.geometry.getAttribute('position');
      const index = piece.geometry.index;
      const count = index?.count ?? position.count;
      for (let t = 0; t + 2 < count; t += 3) {
        const tri = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(position, index?.getX(t + k) ?? t + k).applyMatrix4(piece.matrix));
        const plan = tri.map((v): [number, number] => [v.x, v.z]);
        if (tri.every((v) => Math.abs(v.y - LEHMAN_ROOF_Y) < 1e-6)) faces.top.push(plan);
        if (tri.every((v) => Math.abs(v.y - (LEHMAN_ROOF_Y - 0.6)) < 1e-6)) faces.bottom.push(plan);
      }
    }
    const under = (p: [number, number], tris: [number, number][][]): boolean => tris.some((tri) => contains(tri, p));
    for (const [name, tris] of Object.entries(faces)) {
      expect(court.filter((p) => contains(COURT_OCTAGON, p) && under(p, tris)).map((p) => `${name} over the court at ${p.join(', ')}`)).toEqual([]);
      expect(rooms.filter((p) => !under(p, tris)).map((p) => `${name} missing over the rooms at ${p.join(', ')}`)).toEqual([]);
    }
  });
});

describe('the Rockefeller glass wall', () => {
  const def = step(rocheSouthSteps, 'rockefeller-glass-wall');
  const glass = vertices(def, mat.glassFritted);
  const run = 1 / Math.tan((ROCKEFELLER_GLASS_SLOPE_DEG * Math.PI) / 180);

  it('stands with its foot on X −151.6 and leans toward +X at the published slope', () => {
    expect(glass.length).toBeGreaterThan(0);
    const offPlane = glass.filter((v) => Math.abs(v.x - (ROCKEFELLER_GLASS_FACE_X + (v.y - RF_GLASS_FOOT_Y) * run)) > 0.05);
    expect(offPlane.length).toBe(0);
    expect(Math.min(...glass.map((v) => v.x))).toBeGreaterThanOrEqual(ROCKEFELLER_GLASS_FACE_X - 0.05);
  });

  it('is eight panels high: seven rows of glass under an opaque top row, reaching the published rise', () => {
    expect(GLASS_ROWS).toBe(8);
    const spandrel = vertices(def, mat.spandrel);
    const top = Math.max(...spandrel.map((v) => v.y));
    expect(top).toBeCloseTo(RF_GLASS_FOOT_Y + ROCKEFELLER_GLASS_RISE, 1);
    const glassTop = Math.max(...glass.map((v) => v.y));
    expect(glassTop).toBeCloseTo(RF_GLASS_FOOT_Y + (ROCKEFELLER_GLASS_RISE * 7) / 8, 1);
  });
});

describe('walls', () => {
  it('closes the upper galleries against the double-height Rockefeller hall on both faces', () => {
    const walls = collectStep(step(rocheSouthSteps, 'rockefeller-walls')).pieces.map((p) => {
      const mesh = new Mesh(p.geometry, p.material);
      mesh.matrixWorld.copy(p.matrix);
      return mesh;
    });
    // In 828 the sun through the sloping glass caught the inside of a thin lining at Z −87.25.
    // Check beside that joint and across the length and height of the slab, from both sides.
    for (const z of [-95.85, -87.32, -87.19, -75, -58, -42, -38.65]) for (const y of [12.36, 14, 18.95]) {
      const from = (x: number, dx: number): number | undefined =>
        new Raycaster(new Vector3(x, y, z), new Vector3(dx, 0, 0), 0, 0.6).intersectObjects(walls, false)[0]?.point.x;
      expect(from(-145.18, 1), String([y, z])).toBeCloseTo(-144.9, 3);
      expect(from(-144.45, -1), String([y, z])).toBeCloseTo(-144.72, 3);
    }
  });

  it('opens the Rockefeller wall only at the five doors to Wallace, including the offset between storeys', () => {
    const boxes = collectStep(step(rocheSouthSteps, 'rockefeller-walls')).pieces
      .filter((p) => p.geometry === UNIT_BOX && p.material === palette.limestone)
      .map((p) => new Box3().setFromBufferAttribute(UNIT_BOX.getAttribute('position') as never).applyMatrix4(p.matrix));
    // Take a point in every cell bounded by the sides, heads and sills of the two rows of doors.
    const centres = (edges: number[]): number[] => {
      const sorted = [...new Set(edges)].sort((a, b) => a - b);
      return sorted.slice(1).map((end, i) => ((sorted[i] ?? end) + end) / 2);
    };
    const xs = centres([-141, ...TO_WALLACE.flatMap((d) => [d.from, d.to]), -94]);
    const ys = centres([1, ...TO_WALLACE.flatMap((d) => [d.low, d.high]), 19]);
    expect(TO_WALLACE).toHaveLength(5);
    for (const x of xs) for (const y of ys) {
      const hole = TO_WALLACE.some((d) => x > d.from && x < d.to && y > d.low && y < d.high);
      const at = new Vector3(x, y, -96.6);
      expect(boxes.filter((box) => box.containsPoint(at)), at.toArray().join(', ')).toHaveLength(hole ? 0 : 1);
    }
  });

  it('give every limestone unit-box wall taller than 3 m a thickness from 0.4 to 1.5 m', () => {
    const bad: string[] = [];
    for (const def of [...lehmanSteps, ...rocheSouthSteps]) {
      collectStep(def).pieces.forEach((piece, i) => {
        if (piece.geometry !== UNIT_BOX || piece.material !== palette.limestone) return;
        const sx = new Vector3().setFromMatrixColumn(piece.matrix, 0).length();
        const sy = new Vector3().setFromMatrixColumn(piece.matrix, 1).length();
        const sz = new Vector3().setFromMatrixColumn(piece.matrix, 2).length();
        const box = new Box3().setFromBufferAttribute(UNIT_BOX.getAttribute('position') as never).applyMatrix4(piece.matrix);
        const height = box.max.y - box.min.y;
        // Only upright boxes: a wall's local y is its height.
        if (height < 3 || Math.abs(sy - height) > 0.01) return;
        const thickness = Math.min(sx, sz);
        if (thickness < 0.4 || thickness > 1.5) bad.push(`${def.id} piece ${String(i)}: ${thickness.toFixed(2)} m`);
      });
    }
    expect(bad).toEqual([]);
  });
});

describe('exterior walls', () => {
  it('start at or below the excavated pad (GROUND_FLOOR_Y − 0.1) wherever they reach near the ground, so no gap shows under the terrain', () => {
    const ids = ['lehman-walls', 'rockefeller-walls', 'wallace-facades', 'kravis-park-face'];
    const bad: string[] = [];
    for (const def of [...lehmanSteps, ...rocheSouthSteps].filter((s) => ids.includes(s.id))) {
      collectStep(def).pieces.forEach((piece, i) => {
        if (piece.geometry.boundingBox === null) piece.geometry.computeBoundingBox();
        const box = (piece.geometry.boundingBox ?? new Box3()).clone().applyMatrix4(piece.matrix);
        if (box.min.y < 3 && box.min.y > GROUND_FLOOR_Y - 0.1) bad.push(`${def.id} piece ${String(i)} starts at ${box.min.y.toFixed(2)}`);
      });
    }
    expect(ids.every((id) => [...lehmanSteps, ...rocheSouthSteps].some((s) => s.id === id))).toBe(true);
    expect(bad).toEqual([]);
  });
});

describe('date order', () => {
  it('builds the south wings in date order: Rockefeller 1982, Wallace 1987, Kravis 1990', () => {
    const years = rocheSouthSteps.map((s) => Number(s.year));
    expect(years.every(Number.isFinite)).toBe(true);
    expect([...years].sort((a, b) => a - b)).toEqual(years);
    expect(new Set(years)).toEqual(new Set([1982, 1987, 1990]));
    expect(lehmanSteps.every((s) => s.year === '1975')).toBe(true);
  });
});
