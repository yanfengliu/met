/**
 * What the light bake traces: the museum's triangles as the page builds them, each with the colour it reflects or lets through, the rooms that have lamps
 * of their own, and the lamps. Loaded through Vite (./bake.ts), since it reads the model's modules.
 */
import { BufferAttribute, BufferGeometry, Matrix4 } from 'three';
import type { InstancedMesh, Material, MeshStandardMaterial } from 'three';
import { MeshBVH, SAH } from 'three-mesh-bvh';

import { SEQUENCE } from '../../src/build/sequence.js';
import { Timeline } from '../../src/build/timeline.js';
import { FLOOR_MAPS } from '../../src/model/galleries/index.js';
import { LAMPS } from '../../src/model/lamps.js';
import type { Lamp } from '../../src/model/lamps.js';
import { reflectsOf } from '../../src/model/reflects.js';
import { SUN_AZIMUTH_DEG, SUN_ELEVATION_DEG, sunDirection } from '../../src/viewer/sun.js';
import { sunThrough } from '../../src/viewer/light/glazing.js';
import type { KIND, TriangleSet } from './tracer.js';

type Kinds = Readonly<Record<keyof typeof KIND, number>>;

/** Glass the shader draws in a way its opacity does not say (src/model/collection/vitrine.ts): what it lets through. */
const CLEAR = new Map([['collectionVitrineGlass', 0.92]]);
/** Water sprays, and stand-ins nobody sees. */
const SKIPPED = new Set(['siteJet', 'collection-armour-proxy']);
/** A metal has no matt colour; this share of its reflectance is spread as if it did, for the light it passes on. */
const METAL_SPREAD = 0.6;
/** Pictures and drawn surfaces, whose colours are in a texture the bake does not read: a middling reflectance. */
const PICTURE = 0.3;

const byte = (v: number): number => Math.round(Math.sqrt(Math.min(1, Math.max(0, v))) * 255);
const word = (kind: number, r: number, g: number, b: number): number => ((kind << 24) | (byte(r) << 16) | (byte(g) << 8) | byte(b)) >>> 0;

const sharedFloats = (length: number): Float32Array => new Float32Array(new SharedArrayBuffer(length * 4));
const sharedWords = (length: number): Uint32Array => new Uint32Array(new SharedArrayBuffer(length * 4));

/** The kind of `mesh`'s triangles and the colour they start from. */
function surfaceOf(material: MeshStandardMaterial, kinds: Kinds): { kind: number; colour: [number, number, number] } {
  const { r, g, b } = material.color;
  if (material.userData['diffuses'] === true) return { kind: kinds.diffuser, colour: [r, g, b] };
  if (material.transparent) {
    // Glazing passes one share of sun and sky alike, a little toward its own colour.
    const share = sunThrough(material);
    const brightest = Math.max(r, g, b, 1e-3);
    if (share !== null) return { kind: kinds.glass, colour: [r, g, b].map((v) => share * (0.8 + (0.2 * v) / brightest)) as [number, number, number] };
    const clear = CLEAR.get(material.name);
    if (clear !== undefined) return { kind: kinds.glass, colour: [clear, clear, clear] };
    const o = material.opacity;
    return { kind: kinds.glass, colour: [1 - o + o * r * 0.5, 1 - o + o * g * 0.5, 1 - o + o * b * 0.5] };
  }
  const spread = material.map !== null ? PICTURE : material.metalness > 0.5 ? METAL_SPREAD : 1;
  return { kind: material.side === 2 ? kinds.sheet : kinds.solid, colour: [r * spread, g * spread, b * spread] };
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

/** Every triangle of the finished museum in one tree. `door`: the kinds the entrance doors' leaves take, so a bake can open them. */
export function lightScene(kinds: Kinds, opening: ReadonlySet<string>): LightScene {
  const timeline = new Timeline(SEQUENCE);
  const meshes = timeline.steps.flatMap((step) => step.meshes.map((mesh, m) => ({ mesh, tags: step.tags[m] ?? null })))
    .filter(({ mesh }) => (mesh.material as Material).visible && !SKIPPED.has((mesh.material as Material).name));
  const trianglesOf = (mesh: InstancedMesh): number => (mesh.geometry.index?.count ?? mesh.geometry.getAttribute('position').count) / 3;
  const count = meshes.reduce((n, { mesh }) => n + Math.floor(trianglesOf(mesh)) * mesh.instanceMatrix.count, 0);
  const corners = new Float32Array(count * 9);
  const colours = new Uint32Array(count);
  const matrix = new Matrix4();
  let at = 0;
  for (const { mesh, tags } of meshes) {
    const { geometry } = mesh;
    const material = mesh.material as MeshStandardMaterial;
    const position = geometry.getAttribute('position');
    const paint = material.vertexColors && geometry.hasAttribute('color') ? geometry.getAttribute('color') : null;
    const { index } = geometry;
    const n = Math.floor(trianglesOf(mesh));
    const surface = surfaceOf(material, kinds);
    const stated = reflectsOf(material);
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
      const [cr, cg, cb] = typeof stated === 'function' ? stated(tint) : stated ?? [r * tint[0], g * tint[1], b * tint[2]];
      const even = word(kind, cr, cg, cb);
      for (let t = 0; t < n; t += 1) {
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
            pr += paint.getX(v) / 3;
            pg += paint.getY(v) / 3;
            pb += paint.getZ(v) / 3;
          }
        }
        colours[at] = paint && stated === null ? word(kind, cr * pr, cg * pg, cb * pb) : even;
        at += 1;
      }
    }
  }
  const soup = new BufferGeometry();
  soup.setAttribute('position', new BufferAttribute(corners, 3));
  const tree = new MeshBVH(soup, { strategy: SAH, targetLeafSize: 4, maxDepth: 60 });
  const order = soup.index;
  if (order === null) throw new Error('light scene: the tree kept no triangle order.');
  const triangles = sharedFloats(count * 9);
  const words = sharedWords(count);
  for (let i = 0; i < count; i += 1) {
    const a = order.getX(3 * i) * 3;
    const b = order.getX(3 * i + 1) * 3;
    const c = order.getX(3 * i + 2) * 3;
    words[i] = colours[Math.floor(a / 9)] ?? 0;
    for (let k = 0; k < 3; k += 1) {
      const p = corners[a + k] ?? 0;
      triangles[9 * i + k] = p;
      triangles[9 * i + 3 + k] = (corners[b + k] ?? 0) - p;
      triangles[9 * i + 6 + k] = (corners[c + k] ?? 0) - p;
    }
  }
  const roots = (tree as unknown as { _roots: ArrayBuffer[] })._roots;
  if (roots.length !== 1 || roots[0] === undefined) throw new Error(`light scene: expected one tree, got ${String(roots.length)}.`);
  const links = sharedWords(roots[0].byteLength / 4);
  links.set(new Uint32Array(roots[0]));
  const sun = sunDirection(SUN_AZIMUTH_DEG, SUN_ELEVATION_DEG);
  const { min, max } = timeline.bounds;
  return {
    set: { triangles, words, nodes: new Float32Array(links.buffer), links },
    toSun: [sun.x, sun.y, sun.z],
    lamps: LAMPS,
    bounds: [min.x, min.y, min.z, max.x, max.y, max.z],
    rooms: roomCells(),
    count,
  };
}

const OTHER_ROOMS = new Set(['corridor', 'exhibition', 'shop', 'cafe', 'restaurant', 'auditorium', 'library', 'classroom', 'cloakroom', 'tickets', 'toilet', 'back_of_house', 'lift', 'bar', 'vacant']);
/** The Great Hall and the Grand Staircase: lit by their domes, skylight and listed lamps, not by a glow of their ceilings. */
const DAYLIT = [{ minX: -32, maxX: 32, minZ: -33, maxZ: 0 }, { minX: -9.8, maxX: 9.8, minZ: -60, maxZ: -33 }];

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
      if (value === 0) continue;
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
              if (value === 2 && DAYLIT.some((d) => x > d.minX && x < d.maxX && z > d.minZ && z < d.maxZ)) continue;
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
