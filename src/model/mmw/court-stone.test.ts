/**
 * The cut-throughs in the finished stone, after batching. Rays sample the head, jambs and sill of each opening
 * without the glazing, the faces behind the blind bays, the party-wall routes and the Arms and Armor Court's ten clerestory windows, between their bars.
 * These distinguish a blocked opening or displaced reveal from a missing wall. They do not test the light or the glass.
 */
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3, type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';

import { collectStep } from '../../build/kit.js';
import type { StepDef } from '../../build/types.js';
import { attributeProblems, invertedFraction, openAlong } from '../lib/check.js';
import { palette } from '../palette.js';
import { armorCourtVaultStep } from './armor-court.js';
import { AXIS_Z, BAYS, SILL, UPPER_HALF, WINDOW_HALF, WINDOW_SPRING } from './armor-dims.js';
import { courtStone } from './armor-relief.js';
import { courtColumn } from './court-columns.js';
import {
  ARCH_CROWN_Y,
  ARCH_SILL_Y,
  ARCH_WIDTH,
  END_ARCHITRAVE_Y,
  GIANT_PILASTER_PROJECTION,
  LEVEL_1,
  LEVEL_2_NORTH,
  NICHE_CROWN_Y,
  NICHE_DEPTH,
  NORTH_END,
  OUTER_WALL,
  PARTY_WALL,
  SLAB,
  SOUTH_LINK,
  WATER_TABLE_Y,
} from './dims.js';
import { FRONTS, placedBays } from './facade-layout.js';
import { crownKeystone, nicheArchivolt, windowArchivolt } from './facade-parts.js';
import { giantPilaster } from './facade-pilaster.js';
import { ENGELHARD_PASSAGE, PETRIE_PASSAGE } from './party-walls.js';
import { SIDES } from './roman-order.js';
import { Painted } from './roman-paint.js';
import { WALL_FACE } from './roman-plan.js';
import { upperWalls } from './roman-upper.js';
import { normalOf, onLine } from './shapes.js';
import { northFrontSteps, southFrontSteps } from './steps-fronts.js';

const surface = new MeshBasicMaterial({ side: DoubleSide });

function masonry(step: StepDef): Mesh[] {
  return collectStep(step).pieces.flatMap(({ material, geometry, matrix }) => {
    if (material !== palette.limestone && material !== courtStone) return [];
    const mesh = new Mesh(geometry, surface);
    mesh.matrixWorld.copy(matrix);
    return [mesh];
  });
}

function walls(front: string): Mesh[] {
  const step = [...northFrontSteps, ...southFrontSteps].find((s) => s.id === `mmw-${front}-walls`);
  if (!step) throw new Error(`Missing ${front} walls`);
  return masonry(step);
}

function distance(meshes: Mesh[], origin: Vector3, direction: Vector3, limit: number): number {
  return new Raycaster(origin, direction, 0, limit).intersectObjects(meshes, false)[0]?.distance ?? Infinity;
}

describe('stone openings', () => {
  for (const front of FRONTS) it(`keeps the ${front.name} archways open and the niches blind`, () => {
    const stone = walls(front.name);
    for (const { run, bay, centre } of placedBays(front)) {
      if (bay.kind === 'pier') continue;
      const [nx, nz] = normalOf(run.line.facing);
      const probe = (y: number, dx = 0): number => {
        const [x, z] = onLine(run.line, centre + dx, 0.2);
        return distance(stone, new Vector3(x, y, z), new Vector3(-nx, 0, -nz), OUTER_WALL + 0.3) - 0.2;
      };
      expect(probe(1.9)).toBe(Infinity);
      expect(probe(1.9, bay.kind === 'door' ? 1.02 : 0.87)).toBeCloseTo(0, 4);
      expect(probe(3.9)).toBeCloseTo(0.04, 4);
      expect(probe(run.tier.atticPanelY + run.tier.atticPanelHeight / 2)).toBeCloseTo(0.1, 4);
      if (bay.kind === 'end') {
        expect(probe(NICHE_CROWN_Y - 0.02)).toBeCloseTo(NICHE_DEPTH, 4);
        expect(probe(7)).toBeCloseTo(NICHE_DEPTH, 4);
        expect(probe(NICHE_CROWN_Y + 0.02)).toBeCloseTo(0, 4);
      } else {
        expect(probe(ARCH_CROWN_Y - 0.02)).toBe(Infinity);
        expect(probe(ARCH_CROWN_Y + 0.02)).toBeCloseTo(0, 4);
        expect(probe(ARCH_SILL_Y - 0.02)).toBeCloseTo(0, 4);
        for (const side of [-1, 1]) {
          expect(probe(ARCH_SILL_Y + 0.02, side * (ARCH_WIDTH / 2 - 0.02))).toBe(Infinity);
          expect(probe(8, side * (ARCH_WIDTH / 2 + 0.02))).toBeCloseTo(0, 4);
        }
      }
    }
  });

  it('leaves the Engelhard, Dendur and Petrie routes open up to the jambs', () => {
    const north = walls('north');
    // At the 84th Street corner the return's inside face at 151.93 takes the last 2 cm of the 151.95 party-wall opening.
    const eastWalk = { a: 118.07, b: NORTH_END.x1 - OUTER_WALL, y0: LEVEL_1, y1: LEVEL_2_NORTH - SLAB };
    for (const [stone, z, opening] of [[north, -96, ENGELHARD_PASSAGE], [north, -41.3, eastWalk], [walls('south'), SOUTH_LINK.z0, PETRIE_PASSAGE]] as const) {
      const { a, b, y0, y1 } = opening;
      const probe = (x: number, y: number): number => distance(stone, new Vector3(x, y, z - 0.2), new Vector3(0, 0, 1), PARTY_WALL + 0.3);
      for (const x of [a + 0.02, (a + b) / 2, b - 0.02]) {
        expect(probe(x, y0 + 0.02)).toBe(Infinity);
        expect(probe(x, y1 - 0.02)).toBe(Infinity);
        expect(probe(x, y0 - 0.02)).toBeCloseTo(0.2, 4);
        expect(probe(x, y1 + 0.02)).toBeCloseTo(0.2, 4);
      }
      for (const x of [a - 0.02, b + 0.02]) expect(probe(x, y0 + 1.6)).toBeCloseTo(0.2, 4);
    }
  });

  it('backs each blind grille facing the Roman court with a plaster wall facing the gallery', () => {
    const wall = new Painted();
    upperWalls(wall);
    const shell = new Mesh(wall.build());
    for (const side of SIDES) {
      for (const [i, left] of side.stops.slice(0, -1).entries()) {
        // Between the grille bars, about halfway up the window. The shell is 45 cm thick.
        const middle = (left + (side.stops[i + 1] ?? left)) / 2 + 0.18;
        const [x, z] = side.at(middle, -WALL_FACE - 1.45);
        const toward = new Vector3(Math.sin(side.turn), 0, Math.cos(side.turn));
        const origin = new Vector3(x, 15.21, z);
        const hit = new Raycaster(origin, toward, 0, 1.1).intersectObject(shell, false)[0];
        expect(hit?.distance, String([x, z])).toBeCloseTo(1, 4);
        expect(hit?.face?.normal.dot(toward)).toBeCloseTo(-1, 5);
      }
    }
  });

  it('carries all ten windows through the vault and the clerestory walls', () => {
    const stone = masonry(armorCourtVaultStep);
    const crown = WINDOW_SPRING + WINDOW_HALF;
    for (const cx of BAYS) {
      for (const side of [-1, 1]) {
        const probe = (x: number, y: number): number => distance(stone, new Vector3(cx + x, y, AXIS_Z), new Vector3(0, 0, side), UPPER_HALF + 1.5);
        // The iron frame reaches 0.09 m up from the sill and 0.1 m in from the jambs and the arch.
        expect(probe(0, SILL - 0.05)).toBeLessThan(Infinity);
        expect(probe(0, SILL + 0.12)).toBe(Infinity);
        expect(probe(0, crown - 0.13)).toBe(Infinity);
        expect(probe(0, crown + 0.05)).toBeLessThan(Infinity);
        for (const dx of [-1, 1]) {
          expect(probe((WINDOW_HALF - 0.13) * dx, SILL + 1)).toBe(Infinity);
          expect(probe((WINDOW_HALF + 0.05) * dx, SILL + 1)).toBeLessThan(Infinity);
        }
      }
    }
  });
});

describe('court and pavilion carving', () => {
  it('cuts twenty channels into the Doric shafts and twenty-four into the armour court pairs', () => {
    for (const [order, count] of [['peristyle', 20], ['armour', 24]] as const) {
      const stone = [new Mesh(courtColumn(order, 1, 8), surface)];
      const depth = (at: number): number => {
        const phi = 2 * Math.PI * at / count;
        const p = new Vector3(Math.cos(phi), 1.5, -Math.sin(phi));
        return distance(stone, p, new Vector3(-p.x, 0, -p.z), 1);
      };
      for (let k = 0; k < count; k++) {
        expect(depth(k + 0.002)).toBeCloseTo(0.5, 2);
        expect(depth(k + 0.5)).toBeGreaterThan(0.525);
        expect(depth(k + 0.5)).toBeLessThan(0.55);
      }
    }
  });

  it('keeps the seven flutes physically recessed in each giant pilaster', () => {
    const stone = [new Mesh(giantPilaster(END_ARCHITRAVE_Y - WATER_TABLE_Y), surface)];
    const z = (x: number): number => 1 - distance(stone, new Vector3(x, 5, 1), new Vector3(0, 0, -1), 1.2);
    for (let k = -3; k <= 3; k++) {
      const x = 0.166 * k;
      expect(z(x)).toBeCloseTo(GIANT_PILASTER_PROJECTION - 0.054, 2);
      expect(z(x + 0.08)).toBeCloseTo(GIANT_PILASTER_PROJECTION, 4);
    }
  });

  it('keeps the vertical cut and the surface normals consistent on the ornament', () => {
    const parts: BufferGeometry[] = [
      giantPilaster(END_ARCHITRAVE_Y - WATER_TABLE_Y), windowArchivolt(), nicheArchivolt(), crownKeystone(),
      courtColumn('peristyle', 0.81, 6.55), courtColumn('armour', 0.7, 5.74), courtColumn('upper', 0.56, 5.11),
    ];
    for (const part of parts) {
      expect(attributeProblems(part)).toEqual([]);
      expect(openAlong(part, new Vector3(0, 1, 0))).toBeNull();
      expect(invertedFraction(part)).toBe(0);
    }
  });
});
