/**
 * Chapter `site`: the schist outcrops, and Cleopatra's Needle on its knoll behind the museum (history.md section 1, `site-rock`).
 * The outcrop north of the American Wing is placed from the 2018 orthophoto ([S5]: grey rock at X +143..+158, Z −144..−123, the one King of Hearts 2013
 * shows). The Needle: its place, 21 m of height and base square of 72.6 m² are measured (surroundings.md, OSM way 179685272); the steps, the pedestal
 * and the shaft's taper are estimates from its usual descriptions, which give 24.8 m from the ground to the tip.
 */
import { BufferGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three';

import type { StepDef } from '../../build/types.js';
import { MeshBuilder } from '../lib/index.js';
import { parkY } from './ground.js';
import { siteMaterials } from './materials.js';
import { NEEDLE, OUTCROPS } from './path-lines.js';
import { seeded } from './random.js';

const RINGS = 12;
const SECTORS = 38;

/**
 * A back of schist 1 m across and 1 m tall (y from 0), as the ice left it: a smooth rise to one end, broken off in ledges along the rock's layers. The
 * lowest third lies under the ground; the matrix gives each outcrop its size.
 */
function outcrop(seed: number): BufferGeometry {
  const random = seeded(seed);
  const waves = Array.from({ length: 5 }, (_, k) => ({ x: (random() - 0.5) * (4 + 4 * k), z: (random() - 0.5) * (4 + 4 * k), at: random() * 6.3, size: 0.5 / (k + 1.5) }));
  const swell = (x: number, z: number): number => waves.reduce((sum, w) => sum + w.size * Math.sin(6.3 * (w.x * x + w.z * z) + w.at), 0);
  const lobes = Array.from({ length: 4 }, (_, k) => ({ size: 0.11 / (k + 1), at: random() * 6.3 }));
  const position: number[] = [];
  const index: number[] = [];
  const level = (x: number, z: number, rho: number): number => {
    const rise = (1 - rho ** 2.6) ** 0.62 * (0.74 + 0.5 * x + 0.12 * swell(x, z));
    const tread = rise * 4.4 + 0.5 * swell(z, x);
    const ledge = (Math.floor(tread) + Math.min(1, Math.max(0, (tread - Math.floor(tread) - 0.62) / 0.3)) - 0.5 * swell(z, x)) / 4.4;
    return rise * 0.45 + ledge * 0.55;
  };
  position.push(0, (level(0, 0, 0) + 0.5) / 1.5, 0);
  for (let k = 1; k <= RINGS; k += 1) {
    const rho = (k / RINGS) ** 0.85;
    for (let s = 0; s < SECTORS; s += 1) {
      const a = (s * 2 * Math.PI) / SECTORS;
      const reach = 0.5 * rho * (0.84 + lobes.reduce((sum, l, n) => sum + l.size * Math.sin((n + 2) * a + l.at), 0));
      const [x, z] = [reach * Math.cos(a), reach * Math.sin(a)];
      position.push(x, k === RINGS ? 0 : Math.max(0.02, (level(x, z, rho) + 0.5 * (1 - rho ** 8)) / 1.5), z);
    }
  }
  const at = (ring: number, s: number): number => (ring === 0 ? 0 : 1 + (ring - 1) * SECTORS + (s % SECTORS));
  for (let k = 1; k <= RINGS; k += 1) {
    for (let s = 0; s < SECTORS; s += 1) {
      index.push(at(k - 1, s), at(k, s + 1), at(k, s));
      if (k > 1) index.push(at(k - 1, s), at(k - 1, s + 1), at(k, s + 1));
    }
  }
  const top = new BufferGeometry();
  top.setAttribute('position', new Float32BufferAttribute(position, 3));
  top.setIndex(index);
  top.computeVertexNormals();
  // The underside, flat and buried.
  const builder = new MeshBuilder();
  builder.append(top);
  builder.polygon(Array.from({ length: SECTORS }, (_, s) => new Vector3().fromArray(position, 3 * at(RINGS, s))));
  return builder.build();
}

const ROCKS: readonly BufferGeometry[] = [outcrop(11), outcrop(23), outcrop(37)];

// ---------------------------------------------------------------- the Needle

/** Metres: three steps, the first the measured square's side; the pedestal; the shaft at its foot, under its point and at the point's own height. */
const STEPS = [8.5, 7.2, 5.9] as const;
const TREAD = 0.5;
const PEDESTAL = { side: 2.75, high: 2.1 } as const;
const SHAFT = { foot: 2.38, top: 1.62, high: 21, point: 2.3, gap: 0.2 } as const;
/** Turned about 15° from the avenue's grid, by the extent of the measured square (E). */
const TURN = 0.26;

/** Four sides from a square of side `a` at y0 to one of `b` at y1; each face's `uv` is metres from its middle and metres up, for the inscriptions. */
function tier(b: MeshBuilder, a: number, y0: number, c: number, y1: number): void {
  for (let k = 0; k < 4; k += 1) {
    const [cos, sin] = [Math.round(Math.cos((k * Math.PI) / 2)), Math.round(Math.sin((k * Math.PI) / 2))];
    const at = (u: number, half: number, y: number): Vector3 => new Vector3(u * cos + half * sin, y, -u * sin + half * cos);
    const corners = [at(-a / 2, a / 2, y0), at(a / 2, a / 2, y0), at(c / 2, c / 2, y1), at(-c / 2, c / 2, y1)];
    const n = new Vector3().subVectors(corners[1] ?? new Vector3(), corners[0] ?? new Vector3()).cross(new Vector3().subVectors(corners[3] ?? new Vector3(), corners[0] ?? new Vector3())).normalize();
    const ids = corners.map((p, v) => b.vertexAt(p, n, (v === 1 || v === 2 ? 1 : -1) * (v < 2 ? a / 2 : c / 2), p.y));
    if (c > 0) b.quad(ids[0] ?? 0, ids[1] ?? 0, ids[2] ?? 0, ids[3] ?? 0);
    else b.triangle(ids[0] ?? 0, ids[1] ?? 0, ids[2] ?? 0);
  }
}
const cap = (b: MeshBuilder, side: number, y: number, up: boolean): void => {
  const h = side / 2;
  const corners = [new Vector3(-h, y, h), new Vector3(h, y, h), new Vector3(h, y, -h), new Vector3(-h, y, -h)];
  b.polygon(up ? corners : corners.reverse());
};

const PLINTH = ((): BufferGeometry => {
  const b = new MeshBuilder();
  // Three closed slabs; the first reaches down into the knoll.
  STEPS.forEach((side, k) => {
    const foot = k === 0 ? -0.7 : k * TREAD;
    tier(b, side, foot, side, (k + 1) * TREAD);
    cap(b, side, (k + 1) * TREAD, true);
    cap(b, side, foot, false);
  });
  return b.build();
})();

const BASE = STEPS.length * TREAD;
const PEDESTAL_BLOCK = ((): BufferGeometry => {
  const b = new MeshBuilder();
  tier(b, PEDESTAL.side, BASE - 0.05, PEDESTAL.side, BASE + PEDESTAL.high);
  cap(b, PEDESTAL.side, BASE + PEDESTAL.high, true);
  cap(b, PEDESTAL.side, BASE - 0.05, false);
  return b.build();
})();

/**
 * The shaft, which the page adds with what stands round the site (src/planting/outskirts.ts): its tip rises over the highest floor's cut, so the floor picker,
 * which hides landscape whole, would drop it from the roof garden's view (docs/design/spec.md, Page: Floor picker).
 */
export const NEEDLE_SHAFT = ((): BufferGeometry => {
  const b = new MeshBuilder();
  // Its lower corners broke off long ago: it stands on its middle and on a bronze crab at each corner.
  const foot = BASE + PEDESTAL.high;
  const [low, neck, tip] = [foot + SHAFT.gap + 0.75, foot + SHAFT.gap + SHAFT.high - SHAFT.point, foot + SHAFT.gap + SHAFT.high];
  tier(b, SHAFT.foot * 0.66, foot, SHAFT.foot * 0.8, foot + SHAFT.gap);
  tier(b, SHAFT.foot * 0.8, foot + SHAFT.gap, SHAFT.foot, low);
  tier(b, SHAFT.foot, low, SHAFT.top, neck);
  tier(b, SHAFT.top, neck, 0, tip);
  return b.build();
})();

/** Where the Needle's parts stand. */
export const NEEDLE_AT = new Matrix4().makeRotationY(TURN).setPosition(NEEDLE.x, parkY(NEEDLE.x, NEEDLE.z), NEEDLE.z);

export const rockStep: StepDef = {
  id: 'site-rock',
  chapter: 'site',
  title: 'Expose the schist outcrops',
  detail: 'Ridges of Manhattan schist break the lawn north of the American Wing and the knoll where Cleopatra’s Needle was raised in 1881.',
  build(kit) {
    OUTCROPS.forEach((o, k) => {
      const ground = Math.min(parkY(o.x - o.sx / 2, o.z), parkY(o.x + o.sx / 2, o.z), parkY(o.x, o.z - o.sz / 2), parkY(o.x, o.z + o.sz / 2));
      // The lowest side of its footprint decides how deep it lies.
      const m = new Matrix4().makeRotationY(o.yaw).scale(new Vector3(o.sx, o.h, o.sz)).setPosition(o.x, ground - o.h / 3, o.z);
      kit.add(ROCKS[k % ROCKS.length] ?? outcrop(1), siteMaterials.schist, m);
    });
    kit.add(PLINTH, siteMaterials.granite, NEEDLE_AT);
    kit.add(PEDESTAL_BLOCK, siteMaterials.needle, NEEDLE_AT);
  },
};
