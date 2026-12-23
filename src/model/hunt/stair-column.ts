/**
 * The Corinthian column of the Grand Staircase's arcades (P3, 颐园居 2024), twenty-four times over: a base and a fluted shaft turned in one surface
 * (../lib/turned-column.ts), which visitors pass on the second floor, under a capital that nobody sees from nearer than the column's own height. The capital
 * keeps the size and the parts of ../lib/capital-corinthian.ts, two rows of eight leaves, eight stalks, corner volutes, helices, a flower on each side and a
 * hollowed abacus, with a third of its triangles: leaves are folded once along their middle, and the scrolls and flowers have fewer steps.
 * Units metres; the plinth's foot is on y = 0, its sides face ±X and ±Z.
 */
import * as THREE from 'three';

import { discInto, scrollInto, spiral } from '../lib/acanthus.js';
import { MeshBuilder, ProfilePen, type V2 } from '../lib/index.js';
import { CORINTHIAN_HEIGHT } from '../lib/capital-corinthian.js';
import { BASE_HEIGHT } from '../lib/column.js';
import { shaftRadius, type ShaftSpec } from '../lib/shaft.js';
import { latheInto } from '../lib/sweep.js';
import { disc, FLUTES, turnedColumnInto, type Cut } from '../lib/turned-column.js';

/** The shaft's upper diameter as a share of the lower. */
const TAPER = 5 / 6;
/** Half as fine round the base as the Great Hall's columns, which stand in the visitors' way. */
const CUT: Cut = { round: 24, torus: 4, scotia: 3, sweep: 2, astragal: 2, across: 2, ends: [2, 1] };
const dir = (a: number): THREE.Vector3 => new THREE.Vector3(Math.sin(a), 0, Math.cos(a));

/** The bell's radius at height y, D = 1. */
const bell = (y: number): number => TAPER / 2 + (0.5 - TAPER / 2) * Math.min(1, y) ** 1.6;

/** A leaf's middle line as (height over its foot, distance off the bell, half width), D = 1: it hugs the bell, leans out and turns over at the tip. */
const leafLine = (rise: number, curl: number): readonly (readonly [number, number, number])[] => [
  [0, 0.012, 0.125], [0.6 * rise, 0.06, 0.155], [rise + 0.75 * curl, 0.075 + 0.35 * curl, 0.14], [rise + 0.5 * curl, 0.075 + 1.75 * curl, 0.03],
];

/**
 * A leaf at azimuth `a`, its foot at height `foot`: a ridge down its middle, its edges lying back toward the bell, its back flat between them. Its thickness
 * is square to its middle line, so where it turns over at the tip its outer face is the lower one.
 */
function leaf(b: MeshBuilder, a: number, foot: number, rise: number, curl: number): void {
  const out = dir(a);
  const across = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
  const front: THREE.Vector3[][] = [];
  const line = leafLine(rise, curl);
  line.forEach(([h, off, half], i) => {
    const [h0, o0] = line[i - 1] ?? [h, off];
    const [h1, o1] = line[i + 1] ?? [h, off];
    const length = i === 0 ? 1 : Math.hypot(h1 - h0, o1 - o0);
    const [no, ny] = i === 0 ? [1, 0] : [(h1 - h0) / length, (o0 - o1) / length];
    const at = (s: number, by: number): THREE.Vector3 => {
      const y = foot + h + by * ny;
      const turn = s / bell(y);
      return out.clone().multiplyScalar(Math.cos(turn)).addScaledVector(across, Math.sin(turn)).multiplyScalar(bell(y) + off + by * no).setY(y);
    };
    front.push([at(-half, -0.028), at(0, 0.018), at(half, -0.028)]);
  });
  b.grid(front, { flattest: true });
  b.grid(front.map(([l, , r]) => [r ?? new THREE.Vector3(), l ?? new THREE.Vector3()]), { flattest: true });
  const end = (row: readonly THREE.Vector3[] | undefined, up: boolean): void => {
    if (row !== undefined) b.polygon(up ? row : [...row].reverse());
  };
  end(front[0], false);
  end(front.at(-1), true);
}

/** Scroll in the upright plane through `centre` along `along`, facing `normal`, as (along, height) points. */
function scroll(b: MeshBuilder, path: readonly V2[], centre: THREE.Vector3, along: THREE.Vector3, normal: THREE.Vector3, width: number, thick: number): void {
  scrollInto(b, path, (s, y) => centre.clone().addScaledVector(along, s).setY(y), normal, width, thick);
}

/** The capital for D = 1, its foot on y = 0. */
function capitalInto(b: MeshBuilder): void {
  const high = CORINTHIAN_HEIGHT;
  const under = high - high / 7;
  const pen = new ProfilePen(0, 0).to(bell(0), 0).to(bell(0.5 * under), 0.5 * under).to(bell(0.95 * under), 0.95 * under).to(0.52, under - 0.02).to(0.49, under + 0.004).to(0, under + 0.004);
  latheInto(b, pen.open(), { segments: 8 });
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    leaf(b, a, 0.03, 0.44, 0.09);
    leaf(b, a + Math.PI / 8, 0, 0.22, 0.085);
    // The stalk between two upper leaves, a flared cup on a stem.
    const mark = b.vertexCount;
    latheInto(b, new ProfilePen(0, 0.4).to(0.042, 0.42).to(0.075, 0.645).to(0, 0.62).open(), { segments: 3 });
    const at = dir(a + Math.PI / 8).multiplyScalar(bell(0.5) + 0.02);
    b.transform(mark, new THREE.Matrix4().makeTranslation(at.x, 0, at.z));
  }
  const Y = new THREE.Vector3(0, 1, 0);
  for (let k = 0; k < 4; k++) {
    // A volute under each corner of the abacus.
    const out = dir(Math.PI / 4 + (k * Math.PI) / 2);
    const side = Y.clone().cross(out);
    const eye = under - 0.13;
    scroll(b, [[0.44, 0.6], [0.56, 0.93 * eye], ...spiral(0.75, eye, 0.12, 0.034, Math.PI / 2, 1.25, 7, true)], new THREE.Vector3(), out, side, 0.1, 0.042);
    discInto(b, out.clone().multiplyScalar(0.75).setY(eye), side, 0.046, 0.13, 5);
    // Two helices meet under the flower on each side.
    const front = dir((k * Math.PI) / 2);
    const right = Y.clone().cross(front);
    for (const s of [1, -1]) {
      const coil = spiral(0.09 * s, under - 0.14, 0.06, 0.022, s > 0 ? 0 : Math.PI, 0.95, 3, s < 0);
      scroll(b, [[0.19 * s, 0.62], ...coil], front.clone().multiplyScalar(0.49), right, front, 0.07, 0.03);
    }
    const mark = b.vertexCount;
    latheInto(b, new ProfilePen(0, -0.03).to(0.085, -0.01).to(0.05, 0.035).to(0, 0.055).open(), { segments: 5 });
    b.transform(mark, new THREE.Matrix4().makeRotationY((k * Math.PI) / 2).multiply(new THREE.Matrix4().makeTranslation(0, under + 0.075, 0.6)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)));
  }
  abacus(b, under, high);
}

/** The abacus: four sides hollowed toward the bell between corners cut square to the diagonal, a fillet under a rounded edge. */
function abacus(b: MeshBuilder, foot: number, top: number): void {
  const steps = 3;
  const plan = (half: number): V2[] => {
    const side = Array.from({ length: steps + 1 }, (_, k): V2 => {
      const t = (2 * k) / steps - 1;
      return [(half - 0.035) * t, half - 0.1 * (1 - t * t)];
    });
    return [[1, 0], [0, -1], [-1, 0], [0, 1]].flatMap(([c = 1, s = 0]) => side.map(([x, z]): V2 => [x * c - z * s, x * s + z * c]));
  };
  const h = top - foot;
  const levels = [[0.67, 0], [0.64, 0.5], [0.67, 0.84], [0.67, 1]].map(([half = 0, t = 0]) => plan(half).map(([x, z]) => new THREE.Vector3(x, foot + t * h, z)));
  for (let j = 0; j + 1 < levels.length; j++) {
    const [lower, upper] = [levels[j] ?? [], levels[j + 1] ?? []];
    lower.forEach((p, k) => {
      const n = (k + 1) % lower.length;
      b.polygon([p, lower[n] ?? p, upper[n] ?? p, upper[k] ?? p]);
    });
  }
  const [X, Z] = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1)];
  b.planar(plan(0.67), [], new THREE.Vector3(0, foot, 0), X, Z);
  b.planar(plan(0.67).map(([x, z]) => [z, x] as const), [], new THREE.Vector3(0, top, 0), Z, X);
}

/** The whole column in one piece. */
export function stairColumn(diameter: number, height: number): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const foot = height - CORINTHIAN_HEIGHT * diameter;
  const spec: ShaftSpec = { diameter, height: foot - BASE_HEIGHT * diameter, taper: TAPER, fluted: true, flutes: FLUTES, detail: 'low' };
  turnedColumnInto(b, spec, CUT);
  disc(b, shaftRadius(spec, spec.height), foot, FLUTES, true);
  const mark = b.vertexCount;
  capitalInto(b);
  b.transform(mark, new THREE.Matrix4().makeScale(diameter, diameter, diameter).setPosition(0, foot, 0));
  return b.build();
}
