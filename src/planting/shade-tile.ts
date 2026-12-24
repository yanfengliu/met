/**
 * The holes in a crown's shade: a seamless tile of leaf clusters and the gaps between them. A crown's mass (./wood.ts) is a few plain lumps; three.js's
 * shadow pass cuts this pattern out of them (`alphaMap`, read from its green channel), so the paving under a tree is flecked with sun and not one blot.
 */
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three';

import { seeded } from '../model/site/random.js';

const SIDE = 128;
/** How far a cluster's scallops reach out of its oval and into it, as a share of it. */
const LOBE = 0.22;
/** Metres one tile covers. */
export const SHADE_TILE = 3.2;

/** Lays clusters of leaves over a tile: how far inside the nearest one each texel lies, 0 at its edge and never less than -1. */
class Clusters {
  readonly inside: Float32Array;
  private readonly side: number;

  constructor(side: number) {
    this.side = side;
    this.inside = new Float32Array(side * side).fill(-1);
  }

  /** One cluster about (x, y), `long` texels from its middle to its end and `thin` of that across, turned, with a scalloped edge. */
  lay(x: number, y: number, long: number, thin: number, turn: number, lobes: number, phase: number): void {
    const { side, inside } = this;
    const c = Math.cos(turn);
    const s = Math.sin(turn);
    const reach = Math.ceil(long * 1.4);
    for (let j = -reach; j <= reach; j += 1) {
      const row = ((Math.floor(y) + j + 4 * side) % side) * side;
      for (let i = -reach; i <= reach; i += 1) {
        const u = (i * c + j * s) / long;
        const v = (j * c - i * s) / (long * thin);
        const at = row + ((Math.floor(x) + i + 4 * side) % side);
        const out = Math.sqrt(u * u + v * v);
        const known = inside[at] ?? -1;
        // Most texels lie beyond the furthest scallop, or deeper in another cluster.
        if (1 + LOBE - out > known) inside[at] = Math.max(known, 1 + LOBE * Math.sin(lobes * Math.atan2(v, u) + phase) - out);
      }
    }
  }

  texture(name: string): DataTexture {
    const { side, inside } = this;
    const data = new Uint8Array(side * side * 4);
    inside.forEach((v, k) => {
      data[4 * k] = data[4 * k + 1] = data[4 * k + 2] = Math.round(255 * Math.min(1, Math.max(0, 0.5 + 1.1 * v)));
      data[4 * k + 3] = 255;
    });
    const texture = new DataTexture(data, side, side);
    texture.name = name;
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.magFilter = LinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
  }
}

function paint(): DataTexture {
  const random = seeded(4471);
  const clusters = new Clusters(SIDE);
  for (let k = 0; k < 92; k += 1) {
    const x = random() * SIDE;
    const y = random() * SIDE;
    const long = SIDE * (0.05 + 0.055 * random());
    const thin = 0.45 + 0.4 * random();
    const turn = random() * Math.PI;
    clusters.lay(x, y, long, thin, turn, 3 + Math.floor(3 * random()), k);
  }
  return clusters.texture('leaf-shade');
}

let tile: DataTexture | null = null;
export const shadeTile = (): DataTexture => (tile ??= paint());

const FRAY_SIDE = 256;
/** The frayed tile holds this many patches a side, one to each face of a lump. */
const PATCHES = 2;
/** The corners of a patch in its own square, whose side is 1: three equal sides. */
const CORNERS: readonly (readonly [number, number])[] = [[0.03, 0.09], [0.97, 0.09], [0.5, 0.09 + 0.94 * Math.sqrt(0.75)]];

/** The tile's coordinates for corner `k` of a face that shows patch `which`, turned `turn` corners round. */
export function frayUv(which: number, k: number, turn: number): readonly [number, number] {
  const [u, v] = CORNERS[(k + turn) % 3] ?? [0, 0];
  return [((which % PATCHES) + u) / PATCHES, ((Math.floor(which / PATCHES) % PATCHES) + v) / PATCHES];
}
export const FRAY_PATCHES = PATCHES * PATCHES;

/**
 * Three-sided patches of leaf clusters with nothing round them: a lump whose every face shows one has no straight edge in its shade. Close clusters fill the
 * middle; from there single sprays reach out to the sides, a hand's breadth or two apart.
 */
function fray(): DataTexture {
  const random = seeded(6113);
  const clusters = new Clusters(FRAY_SIDE);
  const cell = FRAY_SIDE / PATCHES;
  const sides = CORNERS.map(([x0, y0], k) => {
    const [x1, y1] = CORNERS[(k + 1) % 3] ?? [0, 0];
    const length = Math.hypot(x1 - x0, y1 - y0);
    return { x0, y0, along: [(x1 - x0) / length, (y1 - y0) / length] as const, length };
  });
  /** How far a point of a patch's square lies inside its three sides. */
  const depth = (u: number, v: number): number => Math.min(...sides.map(({ x0, y0, along: [ax, ay] }) => ax * (v - y0) - ay * (u - x0)));
  for (let patch = 0; patch < FRAY_PATCHES; patch += 1) {
    const lay = (u: number, v: number, long: number, thin: number, turn: number, lobes: number): void => {
      clusters.lay(((patch % PATCHES) + u) * cell, (Math.floor(patch / PATCHES) + v) * cell, long * cell, thin, turn, lobes, 6 * random());
    };
    for (let k = 0; k < 27; ) {
      const [u, v] = [random(), random()];
      if (depth(u, v) < 0.15) continue;
      lay(u, v, 0.045 + 0.04 * random(), 0.45 + 0.4 * random(), random() * Math.PI, 3 + Math.floor(3 * random()));
      k += 1;
    }
    for (const { x0, y0, along: [ax, ay], length } of sides) {
      for (let t = 0.02 + 0.06 * random(); t < length; t += 0.075 + 0.075 * random()) {
        // A spray's middle, its half length and how far it leans from square to the side; near a corner it leans into it.
        const long = 0.06 + 0.055 * random();
        const lean = 0.9 * (random() - 0.5) + 0.9 * (t / length - 0.5);
        const [ox, oy] = [ay * Math.cos(lean) + ax * Math.sin(lean), -ax * Math.cos(lean) + ay * Math.sin(lean)];
        const tip = 0.012 + 0.07 * random() ** 2;
        const [u, v] = [x0 + ax * t - ay * tip - ox * long, y0 + ay * t + ax * tip - oy * long];
        lay(u, v, long, 0.3 + 0.2 * random(), Math.atan2(oy, ox), 5);
      }
    }
  }
  return clusters.texture('leaf-shade-frayed');
}

let frayed: DataTexture | null = null;
export const frayedTile = (): DataTexture => (frayed ??= fray());
