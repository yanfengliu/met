/**
 * What the light bake traces: the museum's triangles as the page builds them, each with the colour it reflects or lets through, the rooms that have lamps
 * of their own, and the lamps. Loaded through Vite (./bake.ts), since it reads the model's modules.
 */
import { Matrix4 } from 'three';
import type { InstancedMesh, Material, MeshStandardMaterial } from 'three';

import { SEQUENCE } from '../../src/build/sequence.js';
import { Timeline } from '../../src/build/timeline.js';
import { FLOOR_MAPS } from '../../src/model/galleries/index.js';
import { LAMPS } from '../../src/model/lamps.js';
import type { Lamp } from '../../src/model/lamps.js';
import { isRooted, METAL_SPREAD, reflectsOf } from '../../src/model/reflects.js';
import { SUN_AZIMUTH_DEG, SUN_ELEVATION_DEG, sunDirection } from '../../src/viewer/sun.js';
import { sunThrough } from '../../src/viewer/light/glazing.js';
import { cityPlan } from '../../src/planting/city-plan.js';
import { GLOW_MOST } from './tracer.js';
import type { KIND, TriangleSet } from './tracer.js';
import { treeOf } from './tree.js';

type Kinds = Readonly<Record<keyof typeof KIND, number>>;

/** The glass of cases, which the shader draws in a way its opacity does not say (src/model/collection/vitrine.ts), and of rails indoors: what it lets through. */
const CLEAR = new Map([['collectionVitrineGlass', 0.92], ['rn-clearGlass', 0.9]]);
/** Works drawn as glass for the sake of a few vessels among them (src/model/medieval/stuff.ts): the rest is stone and metal. */
const OPAQUE = new Set(['medieval.works']);
/** Water sprays, and stand-ins nobody sees. */
const SKIPPED = new Set(['siteJet', 'collection-armour-proxy', 'huntFlowers']);
/**
 * Crowns whose leaves let light through, and the share of their masses' faces that stops a ray, on either side: the masses are closed and only throw the shade.
 * A ray straight up from under a park tree meets eleven faces, so that an eighth of the sky overhead comes down to the lawn and two fifths of it at a slant.
 */
const LEAFY = new Map([['siteFoliagePark', 0.2]]);
/** The faces that stop a ray, spread evenly over every lump: steps of the golden ratio round a circle. */
const stops = (face: number, share: number): boolean => (face * 0.6180339887) % 1 < share;
/** Pictures and drawn surfaces, whose colours are in a texture the bake does not read: a middling reflectance. */
const PICTURE = 0.3;

const byte = (v: number): number => Math.round(Math.sqrt(Math.min(1, Math.max(0, v))) * 255);
const word = (kind: number, r: number, g: number, b: number): number => ((kind << 24) | (byte(r) << 16) | (byte(g) << 8) | byte(b)) >>> 0;

/** The kind of `mesh`'s triangles and the colour they start from; a laylight's is the glow its material is drawn with, the day behind it. */
function surfaceOf(material: MeshStandardMaterial, kinds: Kinds): { kind: number; colour: [number, number, number] } {
  const { r, g, b } = material.color;
  if (material.userData['diffuses'] === true) {
    const share = material.emissiveIntensity / GLOW_MOST;
    return { kind: kinds.diffuser, colour: [material.emissive.r * share, material.emissive.g * share, material.emissive.b * share] };
  }
  if (material.transparent && !OPAQUE.has(material.name)) {
    const clear = CLEAR.get(material.name);
    if (clear !== undefined) return { kind: kinds.clear, colour: [clear, clear, clear] };
    // Glazing passes one share of sun and sky alike, a little toward its own colour.
    const share = sunThrough(material);
    const brightest = Math.max(r, g, b, 1e-3);
    if (share !== null) return { kind: kinds.glass, colour: [r, g, b].map((v) => share * (0.8 + (0.2 * v) / brightest)) as [number, number, number] };
    const o = material.opacity;
    return { kind: kinds.glass, colour: [1 - o + o * r * 0.5, 1 - o + o * g * 0.5, 1 - o + o * b * 0.5] };
  }
  const spread = material.map !== null ? PICTURE : material.metalness > 0.5 ? METAL_SPREAD : 1;
  return { kind: material.side === 2 || LEAFY.has(material.name) ? kinds.sheet : kinds.solid, colour: [r * spread, g * spread, b * spread] };
}

/**
 * The houses across Fifth Avenue, up to the next avenue, as plain boxes: from the hall one looks up through its windows at them and not at the sky, and they keep a third
 * of the sky from the front. Windows and joints take this much of what a wall reflects.
 */
const HOUSES = { minX: -480, maxX: 480, maxZ: 170, least: 10, wall: 0.7 } as const;

/** Nine numbers a triangle, its corners in turn, and a word each: the houses' walls and roofs. */
function houses(kinds: Kinds): { corners: number[]; words: number[] } {
  const corners: number[] = [];
  const words: number[] = [];
  for (const { x0, x1, z0, z1, y, h, look: { tint } } of cityPlan().houses) {
    if (z0 < 0 || z0 > HOUSES.maxZ || x1 < HOUSES.minX || x0 > HOUSES.maxX || h < HOUSES.least) continue;
    const own = word(kinds.far, tint[0] * HOUSES.wall, tint[1] * HOUSES.wall, tint[2] * HOUSES.wall);
    const [low, top] = [y - 2, y + h];
    const quads = [
      [[x1, low, z0], [x0, low, z0], [x0, top, z0], [x1, top, z0]], [[x0, low, z1], [x1, low, z1], [x1, top, z1], [x0, top, z1]],
      [[x0, low, z0], [x0, low, z1], [x0, top, z1], [x0, top, z0]], [[x1, low, z1], [x1, low, z0], [x1, top, z0], [x1, top, z1]],
      [[x0, top, z1], [x1, top, z1], [x1, top, z0], [x0, top, z0]],
    ] as const;
    for (const [a, b, c, d] of quads) {
      corners.push(...a, ...b, ...c, ...a, ...c, ...d);
      words.push(own, own);
    }
  }
  return { corners, words };
}

export interface LightScene {
  readonly set: TriangleSet;
  readonly toSun: readonly [number, number, number];
  readonly lamps: readonly Lamp[];
  readonly bounds: readonly [number, number, number, number, number, number];
  /** The floor map's rooms, half a metre a cell: for each floor of the map a level and, per cell, 1 in a gallery, 2 in any other room with lamps, 0 elsewhere. */
  readonly rooms: { readonly minX: number; readonly minZ: number; readonly width: number; readonly depth: number; readonly cell: number; readonly floors: readonly { readonly level: number; readonly cells: Uint8Array }[] };
  readonly count: number;
}

/** Pack only the triangles a ray can meet. `opening` names the doors whose leaves the bake can open. */
export function trianglesToTrace(timeline: Timeline, kinds: Kinds, opening: ReadonlySet<string>, alone = false): { corners: Float32Array; words: Uint32Array } {
  const meshes = timeline.steps.flatMap((step) => step.meshes.map((mesh, m) => ({ mesh, tags: step.tags[m] ?? null })))
    .filter(({ mesh }) => (mesh.material as Material).visible && !SKIPPED.has((mesh.material as Material).name));
  const trianglesOf = (mesh: InstancedMesh): number => (mesh.geometry.index?.count ?? mesh.geometry.getAttribute('position').count) / 3;
  const count = meshes.reduce((n, { mesh }) => n + Math.floor(trianglesOf(mesh)) * mesh.instanceMatrix.count, 0);
  const city = alone ? { corners: [], words: [] } : houses(kinds);
  const corners = new Float32Array(count * 9 + city.corners.length);
  const colours = new Uint32Array(count + city.words.length);
  // Write the houses first. Filtering leaves below shortens the museum by thousands of faces.
  corners.set(city.corners);
  colours.set(city.words);
  const matrix = new Matrix4();
  let at = city.words.length;
  for (const { mesh, tags } of meshes) {
    const { geometry } = mesh;
    const material = mesh.material as MeshStandardMaterial;
    const position = geometry.getAttribute('position');
    const paint = material.vertexColors && geometry.hasAttribute('color') ? geometry.getAttribute('color') : null;
    const { index } = geometry;
    const n = Math.floor(trianglesOf(mesh));
    const surface = surfaceOf(material, kinds);
    const stated = reflectsOf(material);
    const power = isRooted(material) ? 2 : 1;
    const leafy = LEAFY.get(material.name);
    for (let i = 0; i < mesh.instanceMatrix.count; i += 1) {
      matrix.fromArray(mesh.instanceMatrix.array, i * 16);
      const e = matrix.elements;
      const flip = matrix.determinant() < 0;
      const tag = tags?.[i] ?? null;
      const leaf = tag?.kind === 'door' && opening.has(tag.id);
      const kind = leaf ? (surface.kind === kinds.glass ? kinds.leafGlass : kinds.leaf) : surface.kind;
      const own = mesh.instanceColor?.array;
      const tint: [number, number, number] = [own?.[3 * i] ?? 1, own?.[3 * i + 1] ?? 1, own?.[3 * i + 2] ?? 1];
      const [r, g, b] = surface.colour;
      const [cr, cg, cb] = typeof stated === 'function' ? stated(tint, e[12], e[14]) : stated ?? [r * tint[0], g * tint[1], b * tint[2]];
      const even = word(kind, cr, cg, cb);
      for (let t = 0; t < n; t += 1) {
        if (leafy !== undefined && !stops(i * n + t, leafy)) continue;
        let pr = 0;
        let pg = 0;
        let pb = 0;
        for (let k = 0; k < 3; k += 1) {
          const turn = flip ? 2 - k : k;
          const v = index === null ? 3 * t + turn : index.getX(3 * t + turn);
          const x = position.getX(v);
          const y = position.getY(v);
          const z = position.getZ(v);
          const o = at * 9 + k * 3;
          corners[o] = e[0] * x + e[4] * y + e[8] * z + e[12];
          corners[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
          corners[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
          if (paint) {
            pr += paint.getX(v) ** power / 3;
            pg += paint.getY(v) ** power / 3;
            pb += paint.getZ(v) ** power / 3;
          }
        }
        colours[at] = paint && stated === null ? word(kind, cr * pr, cg * pg, cb * pb) : even;
        at += 1;
      }
    }
  }
  return { corners: corners.subarray(0, at * 9), words: colours.subarray(0, at) };
}

/** The finished museum in one tree, with the houses across the avenue unless `alone`. */
export function lightScene(kinds: Kinds, opening: ReadonlySet<string>, alone = false): LightScene {
  const timeline = new Timeline(SEQUENCE);
  const { corners, words } = trianglesToTrace(timeline, kinds, opening, alone);
  const sun = sunDirection(SUN_AZIMUTH_DEG, SUN_ELEVATION_DEG);
  const { min, max } = timeline.bounds;
  return {
    set: treeOf(corners, words),
    toSun: [sun.x, sun.y, sun.z],
    lamps: LAMPS,
    bounds: [min.x, min.y, min.z, max.x, max.y, max.z],
    rooms: roomCells(),
    count: words.length,
  };
}

const OTHER_ROOMS = new Set(['corridor', 'exhibition', 'shop', 'cafe', 'restaurant', 'auditorium', 'library', 'classroom', 'cloakroom', 'tickets', 'toilet', 'back_of_house', 'lift', 'bar', 'vacant']);
/** Rooms lit by their skylights, domes and listed lamps, not by a glow of their ceilings: the Grand Staircase, */
const DAYLIT = [
  { minX: -9.8, maxX: 9.8, minZ: -60, maxZ: -33, gallery: false },
  // and galleries of the main floor under vaults or skylights of their own height, their lamps listed: the Arms and Armor Court, the Medieval Sculpture Hall, the
  // Roman court (over whose covered walk lie other galleries), gallery 153 and the Belfer Court.
  { minX: 57.15, maxX: 92.6, minZ: -86.2, maxZ: -72.6, gallery: true },
  { minX: -14.2, maxX: 14.2, minZ: -117.6, maxZ: -83.3, gallery: true },
  { minX: -139.25, maxX: -99.35, minZ: -32.05, maxZ: -2.5, gallery: true },
  { minX: -87.45, maxX: -50.35, minZ: -21.9, maxZ: -13.2, gallery: true },
  { minX: -45.7, maxX: -31.6, minZ: -33.1, maxZ: -2.9, gallery: true },
  // The medieval galleries round it and round the Grand Staircase (src/model/medieval/lamps.ts).
  { minX: -9.8, maxX: 9.8, minZ: -67.3, maxZ: -33, gallery: true },
  { minX: -14.3, maxX: 14.3, minZ: -83.4, maxZ: -66.7, gallery: true },
  { minX: 14.1, maxX: 50.4, minZ: -105.8, maxZ: -96.2, gallery: true },
];
/** The Great Hall with its balcony, which the map calls a gallery: no vault in it glows. */
const HALL = { minX: -32, maxX: 32, minZ: -33.2, maxZ: 0 };
/** The staircase's own well, part of which the map gives the galleries beside it: no soffit in it glows. */
const WELL = { minX: -4.4, maxX: 4.4, minZ: -59.7, maxZ: -33.2 };
const within = (r: typeof WELL, x: number, z: number): boolean => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ;
/** The Egyptian galleries, whose lamps are all listed (src/model/egypt/lamps.ts, tracks.ts; the Temple of Dendur's: src/model/roche-north/dendur-lamps.ts). */
const listed = (name: string | null): boolean => name !== null && /^1[0-3]\d$/.test(name);

/**
 * Galleries lit by listed lamps of their own instead of an even glow of their ceilings: the Lehman Wing's (src/model/roche-south/lehman-lamps.ts), and on the
 * main floor gallery 521 with its stair halls (src/model/core/vaux-west-lights.ts).
 */
const LAMP_LIT: readonly { minX: number; maxX: number; minZ: number; maxZ: number; level?: string }[] = [
  { minX: -30, maxX: 30, minZ: -181, maxZ: -136 },
  { minX: -14.5, maxX: 14.5, minZ: -136, maxZ: -127, level: '1' },
];

/** Even-odd fill of the rooms' outlines, row by row. */
function roomCells(): LightScene['rooms'] {
  const cell = 0.5;
  const minX = -160;
  const minZ = -190;
  const width = 640;
  const depth = 420;
  const levels = { G: -2.34, '1': 4.11, '1M': 8, '2': 10.97 } as const;
  const floors = (Object.keys(levels) as (keyof typeof levels)[]).map((id) => {
    const cells = new Uint8Array(new SharedArrayBuffer(width * depth));
    for (const room of FLOOR_MAPS[id].rooms) {
      const value = room.type === 'gallery' ? 1 : OTHER_ROOMS.has(room.type) ? 2 : 0;
      if (value === 0 || (id === '1' && listed(room.name))) continue;
      for (const part of room.parts) {
        const rings = [part.outer, ...part.holes];
        for (let j = 0; j < depth; j += 1) {
          const z = minZ + (j + 0.5) * cell;
          const cuts: number[] = [];
          for (const ring of rings) {
            const n = ring.length / 2;
            for (let a = 0, b = n - 1; a < n; b = a, a += 1) {
              const za = ring[2 * a + 1] ?? 0;
              const zb = ring[2 * b + 1] ?? 0;
              if (za > z !== zb > z) cuts.push((ring[2 * a] ?? 0) + (((ring[2 * b] ?? 0) - (ring[2 * a] ?? 0)) * (z - za)) / (zb - za));
            }
          }
          cuts.sort((p, q) => p - q);
          for (let c = 0; c + 1 < cuts.length; c += 2) {
            const from = Math.max(0, Math.ceil(((cuts[c] ?? 0) - minX) / cell - 0.5));
            const to = Math.min(width - 1, Math.floor(((cuts[c + 1] ?? 0) - minX) / cell - 0.5));
            for (let i = from; i <= to; i += 1) {
              const x = minX + (i + 0.5) * cell;
              if (within(HALL, x, z) || within(WELL, x, z) || LAMP_LIT.some((d) => (d.level ?? id) === id && within(d, x, z)) || DAYLIT.some((d) => (d.gallery ? id === '1' : value === 2) && within(d, x, z))) continue;
              if (cells[i + width * j] !== 1) cells[i + width * j] = value;
            }
          }
        }
      }
    }
    return { level: levels[id], cells };
  });
  return { minX, minZ, width, depth, cell, floors };
}
