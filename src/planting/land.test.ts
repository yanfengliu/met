/**
 * The land round the site (./land.ts, ./land-ground.ts, ./crowns-far.ts, ./city-plan.ts): it goes on from the site's edge without a gap or a step, out to
 * where the haze takes over; its waters lie level; and its trees and houses keep off its ways and waters. How it looks: the shots.
 */
import { BufferAttribute, BufferGeometry, DoubleSide, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { beforeAll, describe, expect, it } from 'vitest';

import { CURB_EAST_Z, CURB_WEST_Z, SITE_MAX_X, SITE_MIN_X, SITE_MIN_Z } from '../model/frame.js';
import { footprintClearance, insideFootprint } from '../model/site/footprint.js';
import { EAST_LINE_Z, PARK_EDGE_Z, isGrass, parkY, roadY, terrainY, walkEastY, walkWestY, zoneAt } from '../model/site/ground.js';
import { grassFaces } from '../model/site/grid.js';
import { EAST_DRIVE, FOOTPATHS, TRANSVERSE, polylineDistance } from '../model/site/path-lines.js';
import { seeded } from '../model/site/random.js';
import { cityPlan } from './city-plan.js';
import { farCrowns } from './crowns-far.js';
import type { FarCrowns } from './crowns-far.js';
import { AVENUES, DRIVES, GAPS, LAWNS, MAP, PARK, PATHS, RIVER, STREETS, WATERS, crossings, rounded, wildY } from './land.js';
import type { Point } from './land.js';
import { outerGround } from './land-ground.js';
import type { OuterGround } from './land-ground.js';
import { TEXELS, landTexels } from './land-map.js';
import { DEEP, FROM_X, FROM_Z, NONE, WIDE, lawnLevels } from './lawn-levels.js';

/** What can be stood on out there, hit by a ray straight down: its level, or null where there is a hole. */
let level: (x: number, z: number) => number | null;
let ground: OuterGround;
let map: Uint8Array;
let crowns: FarCrowns;

beforeAll(() => {
  ground = outerGround();
  map = landTexels();
  crowns = farCrowns(map);
  const { land, asphalt, sidewalk, granite } = ground;
  const [position, index]: [number[], number[]] = [[], []];
  for (const mesh of [land, asphalt, sidewalk, granite]) {
    const first = position.length / 3;
    for (const v of mesh.parts.position.array) position.push(v);
    for (const v of mesh.index) index.push(first + v);
  }
  const all = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(position), 3)).setIndex(index);
  const [tree, ray] = [new MeshBVH(all), new Ray(new Vector3(), new Vector3(0, -1, 0))];
  level = (x, z) => {
    ray.origin.set(x, 300, z);
    const hit = tree.raycastFirst(ray, DoubleSide);
    return hit === null ? null : 300 - hit.distance;
  };
}, 60_000);

const at = (x: number, z: number): string => `X ${x.toFixed(1)}, Z ${z.toFixed(1)}`;
const inside = (outline: readonly Point[], x: number, z: number): boolean => crossings(outline, z).filter((c) => c < x).length % 2 === 1;

describe('the land round the site', () => {
  it('has no hole, out past where the haze takes over', () => {
    const random = seeded(1811);
    const holes: string[] = [];
    for (let k = 0; k < 6000; k += 1) {
      const reach = k % 2 === 0 ? 420 : 2600;
      const [x, z] = [reach * (2 * random() - 1), reach * (2 * random() - 1)];
      if (x > SITE_MIN_X - 0.01 && x < SITE_MAX_X + 0.01 && z > SITE_MIN_Z - 0.01 && z < EAST_LINE_Z + 0.01) continue;
      if (level(x, z) === null) holes.push(at(x, z));
    }
    expect(holes).toEqual([]);
  });

  it('meets the site’s edge without a step, in the park and along the avenue', () => {
    const steps: string[] = [];
    const meet = (x: number, z: number, own: number, most: number): void => {
      const y = level(x, z);
      if (y === null || Math.abs(y - own) > most) steps.push(`${at(x, z)}: ${y === null ? 'a hole' : (y - own).toFixed(3)}`);
    };
    const out = 0.03;
    for (let z = SITE_MIN_Z + 0.4; z < PARK_EDGE_Z - 0.6; z += 0.9) {
      meet(SITE_MIN_X - out, z, parkY(SITE_MIN_X, z), 0.03);
      meet(SITE_MAX_X + out, z, parkY(SITE_MAX_X, z), 0.03);
    }
    for (let x = SITE_MIN_X + 0.4; x < SITE_MAX_X; x += 0.9) meet(x, SITE_MIN_Z - out, parkY(x, SITE_MIN_Z), 0.03);
    for (const [x, beyond] of [[SITE_MIN_X, -0.2], [SITE_MAX_X, 0.2]] as const) {
      for (let z = PARK_EDGE_Z + 0.3; z < CURB_WEST_Z - 0.3; z += 0.7) meet(x + beyond, z, walkWestY(x, z), 0.02);
      for (let z = CURB_WEST_Z + 0.2; z < CURB_EAST_Z; z += 0.7) meet(x + beyond, z, roadY(x, z), 0.02);
      for (let z = CURB_EAST_Z + 0.4; z < EAST_LINE_Z; z += 0.7) meet(x + beyond, z, walkEastY(x, z), 0.02);
    }
    expect(steps).toEqual([]);
  });

  it('holds its waters level, each at its measured height', () => {
    const random = seeded(1862);
    for (const { outline, y } of WATERS) {
      const shore = rounded(outline);
      const [xs, zs] = [shore.map((p) => p[0]), shore.map((p) => p[1])];
      const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
      let wet = 0;
      for (let k = 0; k < 400; k += 1) {
        const [x, z] = [x0 + (x1 - x0) * random(), z0 + (z1 - z0) * random()];
        if (!inside(shore, x, z)) continue;
        wet += 1;
        expect(wildY(x, z), at(x, z)).toBe(y);
        // The mesh's cells grow with distance: farther out than this a pond's shore lies on a slope of some decimetres.
        if (Math.hypot(x, z) < 500) expect(Math.abs((level(x, z) ?? NaN) - y), at(x, z)).toBeLessThan(0.02);
      }
      expect(wet).toBeGreaterThan(80);
    }
  });

  it('stands the park’s wall along the avenue, open where the transverse and the path come in', () => {
    const { array } = ground.wall.parts.position;
    const spans: [number, number][] = [];
    // Each stretch of the wall is a few quads of four corners.
    for (let k = 0; k < array.length; k += 12) {
      const xs = [0, 3, 6, 9].map((c) => array[k + c] ?? 0);
      spans.push([Math.min(...xs), Math.max(...xs)]);
    }
    const stands = (x: number): boolean => spans.some(([a, b]) => x > a && x < b);
    for (const [from, to] of GAPS) for (let x = from + 0.1; x < to; x += 0.4) expect(stands(x), `the wall across the way in at X ${x.toFixed(1)}`).toBe(false);
    const gone: number[] = [];
    for (let x = -1200; x < 1200; x += 1.7) if ((x < SITE_MIN_X || x > SITE_MAX_X) && !GAPS.some(([a, b]) => x > a - 0.2 && x < b + 0.2) && !stands(x)) gone.push(x);
    expect(gone).toEqual([]);
    const gate = PATHS.flatMap((p) => p.line).filter(([, z]) => z > PARK_EDGE_Z - 2);
    expect(gate.length).toBeGreaterThan(0);
    expect(gate.filter(([x]) => stands(x))).toEqual([]);
  });

  it('keeps its trees off its waters, ways and the avenue', () => {
    // The map that says where trees stand has 2 m to a texel: a foot may stand that far over an edge.
    const wet = (x: number, z: number): boolean => shores.some((shore) => [-2, 2].every((d) => inside(shore, x + d, z) && inside(shore, x, z + d)));
    const shores = WATERS.map(({ outline }) => rounded(outline));
    const wrong: string[] = [];
    const near = crowns.far.filter((t) => Math.hypot(t.x, t.z) < 700);
    expect(crowns.ring.length).toBeGreaterThan(100);
    expect(near.length).toBeGreaterThan(1500);
    for (const { x, z } of [...crowns.ring, ...near]) {
      if (wet(x, z)) wrong.push(`in the water: ${at(x, z)}`);
      if (z > PARK_EDGE_Z - 1 || z < PARK.z0 || (x > SITE_MIN_X && x < SITE_MAX_X && z > SITE_MIN_Z)) wrong.push(`out of the park: ${at(x, z)}`);
      if (DRIVES.some(({ line, half }) => polylineDistance([x, z], line) < half) || PATHS.some(({ line, half }) => polylineDistance([x, z], line) < half - 1)) wrong.push(`on a way: ${at(x, z)}`);
    }
    expect(wrong.slice(0, 12)).toEqual([]);
  });
});

describe('the lawns', () => {
  it('have the drawn ground’s own levels for their blades, and none in the museum or on the plaza', () => {
    const { position } = ground.land.parts;
    const levels = lawnLevels({ position: position.array, index: ground.land.index }, grassFaces());
    const random = seeded(4);
    const wrong: string[] = [];
    let [grass, bare] = [0, 0];
    for (let k = 0; k < 9000; k += 1) {
      const [i, j] = [Math.floor(WIDE * random()), Math.floor(DEEP * random())];
      const [x, z, y] = [FROM_X + i, FROM_Z + j, levels[j * WIDE + i] ?? NaN];
      const onSite = x > SITE_MIN_X && x < SITE_MAX_X && z > SITE_MIN_Z;
      const zone = zoneAt(x, z);
      if (y === NONE) {
        bare += 1;
        if (onSite && isGrass(zone) && footprintClearance(x, z) > 2 && isGrass(zoneAt(x - 2, z - 2)) && isGrass(zoneAt(x + 2, z + 2))) wrong.push(`no lawn at ${at(x, z)}`);
        continue;
      }
      grass += 1;
      if (onSite && ([-0.1, 0.1].every((d) => insideFootprint(x + d, z) && insideFootprint(x, z + d)) || (!isGrass(zone) && !isGrass(zoneAt(x - 0.1, z - 0.1)) && !isGrass(zoneAt(x + 0.1, z + 0.1))))) wrong.push(`a lawn on the ${zone} at ${at(x, z)}`);
      const own = onSite ? terrainY(isGrass(zone) ? zone : 'park', x, z) : level(x, z) ?? NaN;
      if (!(Math.abs(y - own) < 0.12)) wrong.push(`${(y - own).toFixed(2)} m off the ground at ${at(x, z)}`);
    }
    expect(wrong.slice(0, 12)).toEqual([]);
    expect(grass).toBeGreaterThan(2000);
    expect(bare).toBeGreaterThan(2000);
  });

  it('end at every way: the map the blades read is paved along each, and is not on open grass', () => {
    // Red between texels, as the shader reads it: over half on a way.
    const red = (i: number, j: number): number => (map[4 * (j * TEXELS + i)] ?? NaN) / 255;
    const paved = (x: number, z: number): number => {
      const [u, v] = [((x - MAP.x0) * TEXELS) / MAP.side - 0.5, ((z - MAP.z0) * TEXELS) / MAP.side - 0.5];
      const [i, j, a, b] = [Math.floor(u), Math.floor(v), u % 1, v % 1];
      return (red(i, j) * (1 - a) + red(i + 1, j) * a) * (1 - b) + (red(i, j + 1) * (1 - a) + red(i + 1, j + 1) * a) * b;
    };
    const ways = [...FOOTPATHS, EAST_DRIVE, TRANSVERSE, ...[...PATHS, ...DRIVES].map((w) => w.line)];
    const onMap = ([x, z]: Point): boolean => Math.abs(x) < 990 && z > -930 && z < PARK_EDGE_Z - 1;
    const wrong = ways.flatMap((line) => line.filter(onMap).filter(([x, z]) => !(paved(x, z) > 0.53)).map(([x, z]) => `no way at ${at(x, z)}`));
    expect(wrong).toEqual([]);
    for (const { at: [x, z] } of LAWNS.filter((l) => onMap(l.at) && ways.every((line) => polylineDistance(l.at, line) > 10))) expect(paved(x, z), `the lawn at ${at(x, z)}`).toBeLessThan(0.45);
  });
});

describe('the city', () => {
  it('stands its houses on the ground, in the blocks and out of every street and avenue', () => {
    const { houses, tanks } = cityPlan();
    expect(houses.length).toBeGreaterThan(2000);
    const wrong: string[] = [];
    for (const h of houses) {
      const name = at((h.x0 + h.x1) / 2, (h.z0 + h.z1) / 2);
      if (!(h.x1 > h.x0 && h.z1 > h.z0 && h.h > 0)) wrong.push(`no house at all: ${name}`);
      // South of the park the great towers stand on a grid of their own, far out in the haze, and over the river the streets are others.
      if (h.z0 < EAST_LINE_Z - 4 || h.z0 > RIVER.shore || Math.abs(h.x0) > 1000) continue;
      // Cornices and canopies hang over the sidewalk; what stands in a roadway does not.
      if (STREETS.some((s) => h.x1 > s.at - s.road / 2 && h.x0 < s.at + s.road / 2)) wrong.push(`in a street: ${name}`);
      if (AVENUES.some((a) => h.z1 > a.at - a.road / 2 && h.z0 < a.at + a.road / 2)) wrong.push(`in an avenue: ${name}`);
    }
    // Every tank stands over a roof, on its lift's head or on a frame no taller than that.
    for (const t of tanks) if (!houses.some((h) => t.x > h.x0 && t.x < h.x1 && t.z > h.z0 && t.z < h.z1 && t.y - h.y - h.h > -1.1 && t.y - h.y - h.h < 4.6)) wrong.push(`a tank on no roof: ${at(t.x, t.z)}`);
    expect(wrong.slice(0, 12)).toEqual([]);
  });
});
