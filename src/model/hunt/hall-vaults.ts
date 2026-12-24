/**
 * The Great Hall (1900–1902), vaults over the balcony: behind each arch of the long walls a plain plaster barrel as wide as the bay, into whose haunches the
 * passages from bay to bay cut a three-cornered lunette each (interior-images.md #151), and a smaller barrel over each corner of the hall. The outer
 * walls they end on are in ./hall-outer.ts, the arches in ./hall-arches.ts, the domes and the end bays in ./hall-domes.ts and ./hall-ends.ts.
 */
import * as THREE from 'three';

import type { Kit, StepDef } from '../../build/types.js';
import { MeshBuilder, type V2 } from '../lib/index.js';
import { HALL_X, PIER_X } from './dims.js';
import { passage, PASSAGE, transverseArches, WALL_ARCH, wallArch } from './hall-arches.js';
import { arc, archPoint, lazy, plate } from './hall-build.js';
import { BAND, BAYS, BAY_HALF, PIER, PLINTH, SIDES, SPRING, VAULT, WAY, WEST, type Side } from './hall-dims.js';
import { domeSteps } from './hall-domes.js';
import { endSteps } from './hall-ends.js';
import { cornersInto } from './hall-linings.js';
import { hall } from './hall-materials.js';
import { outerWalls } from './hall-outer.js';
import { at } from './shapes.js';

/** From the backs of the piers' arms to the outer wall, and a centimetre into the arch's stone. */
const INTO = 0.01;
const vaultLength = (side: Side): number => Math.abs(side.back - side.z) - PIER.depth + INTO;
const LENGTH = vaultLength(WEST);
/** Where the middle of the passages lies on a vault's local z, which runs from 0 at the arch's back to −LENGTH at the outer wall. */
const MID = PIER.depth - INTO - WAY;
/** The plaster's foot, a hair into the imposts' tops. */
const FOOT = -PLINTH - 0.005;
/**
 * The masonry whose underside a vault is: half its length along the wall, a little past the middle of the piers, its top over the arches' centres, in the slab
 * round the domes (./hall-domes.ts), how far it reaches forward over the long wall's arch, and where in that arch's band its underside lies there.
 */
const MASS = { half: BAY_HALF + PIER.nave + 0.03, top: 8.4, front: PIER.depth - INTO - 0.01, lie: 0.8 } as const;

/**
 * The lunette over a passage is part of a cone about the passage's axis, which widens toward the bay: its radius over the piers' faces, how fast it grows with
 * the distance from the pier's middle, and the heights its crease with the barrel is drawn at. It meets the crease that interior-images.md #151 shows within 2 cm. Inside
 * the stone arch it goes on to a plain tunnel, which that stone fills.
 */
const LUNETTE = { r: 2.42, slope: 1.03, rows: [FOOT, 0, 0.5, 1, 1.5, 1.95, 2.3, 2.55, 2.72, 2.81, 2.85] } as const;
const TUNNEL = { r: 2.2, from: 1.25 } as const;

/** A point of the crease between a barrel and a lunette: how far it lies from the bay's middle, its height, and how far from the passage's middle; and the tunnel's point on the same line of the cone. */
interface Crease {
  readonly x: number;
  readonly y: number;
  readonly out: number;
  readonly tunnel: V2;
}
const CREASE: readonly Crease[] = LUNETTE.rows.map((y, k) => {
  const x = y > 0 ? VAULT.half * Math.sqrt(1 - (y / VAULT.rise) ** 2) : VAULT.half;
  const r = LUNETTE.r + LUNETTE.slope * (BAY_HALF - x);
  const up = y - PASSAGE.centre;
  const out = k === LUNETTE.rows.length - 1 ? 0 : Math.sqrt(r * r - up * up);
  const a = Math.atan2(up, out);
  return { x, y, out, tunnel: k === 0 ? [Math.sqrt(TUNNEL.r ** 2 - up * up), y] : [TUNNEL.r * Math.cos(a), PASSAGE.centre + TUNNEL.r * Math.sin(a)] };
});
/** The mouth of the tunnel as (distance from the passage's middle toward the nave, height), from its foot by the outer wall over to the one by the pier. */
const MOUTH: readonly V2[] = [...CREASE.map(({ tunnel: [z, y] }): V2 => [-z, y]), ...[...CREASE].reverse().slice(1).map(({ tunnel }) => tunnel)];

const P = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
const [X, Y, Z] = [P(1, 0, 0), P(0, 1, 0), P(0, 0, 1)];
const flip = (loop: readonly V2[]): V2[] => loop.map(([x, y]) => [-x, y]);

/** A corner of a quad: where it is, and the normal it is shaded with. */
type Corner = readonly [THREE.Vector3, THREE.Vector3];
/** A quad whose front is the side its corners' normals point to. */
function facing(b: MeshBuilder, corners: readonly [Corner, Corner, Corner, Corner]): void {
  const [[p], [q], , [s]] = corners;
  const out = corners.reduce((sum, [, n]) => sum.add(n), P(0, 0, 0));
  const front = q.clone().sub(p).cross(s.clone().sub(p)).dot(out) > 0;
  const [i = 0, j = 0, k = 0, l = 0] = corners.map(([place, n]) => b.vertexAt(place, n));
  if (front) b.quad(i, j, k, l);
  else b.quad(l, k, j, i);
}

/** The barrel's underside, one strip along the vault for each step round it, or two where a lunette cuts it; and its section, from the springing at +x over to the one at −x. */
function barrel(b: MeshBuilder): V2[] {
  const start = Math.asin(LUNETTE.rows[10] / VAULT.rise);
  const over = Array.from({ length: 23 }, (_, k) => start + ((Math.PI - 2 * start) * (k + 1)) / 24).map((t) => ({ x: VAULT.half * Math.cos(t), y: VAULT.rise * Math.sin(t), out: 0 }));
  const round = [...CREASE, ...over, ...[...CREASE].reverse().map(({ x, y, out }) => ({ x: -x, y, out }))];
  const inward = ({ x, y }: { readonly x: number; readonly y: number }): THREE.Vector3 => (y > 0 ? P(-x / VAULT.half ** 2, -y / VAULT.rise ** 2, 0).normalize() : P(-Math.sign(x), 0, 0));
  round.slice(1).forEach((q, k) => {
    const p = round[k] ?? q;
    const strips = p.out + q.out > 0 ? [[0, 0, MID + p.out, MID + q.out], [MID - p.out, MID - q.out, -LENGTH, -LENGTH]] : [[0, 0, -LENGTH, -LENGTH]];
    const [np, nq] = [inward(p), inward(q)];
    for (const [p0 = 0, q0 = 0, p1 = 0, q1 = 0] of strips) facing(b, [[P(p.x, p.y, p0), np], [P(q.x, q.y, q0), nq], [P(q.x, q.y, q1), nq], [P(p.x, p.y, p1), np]]);
  });
  return round.map(({ x, y }) => [x, y]);
}

/** One of the two lunettes, on the side `s` of the bay, with the tunnel behind its stone arch and the masonry's foot over the pier and the outer wall's post. */
function lunette(b: MeshBuilder, s: 1 | -1): void {
  const inner = BAY_HALF + PIER.nave - TUNNEL.from;
  const { half } = MASS;
  for (const w of [-1, 1]) {
    // The normal looks to the passage's axis, on the cone toward the bay as well.
    const normal = ({ out, y }: Crease, slope: number): THREE.Vector3 => {
      const r = Math.hypot(y - PASSAGE.centre, out);
      return P(-s * slope, -(y - PASSAGE.centre) / r, (-w * out) / r).normalize();
    };
    const mouth = ({ tunnel: [z, y] }: Crease, x: number): THREE.Vector3 => P(s * x, y, MID + w * z);
    const crease = ({ x, y, out }: Crease): THREE.Vector3 => P(s * x, y, MID + w * out);
    CREASE.slice(1).forEach((q, k) => {
      const p = CREASE[k] ?? q;
      const [cp, cq, tp, tq] = [normal(p, LUNETTE.slope), normal(q, LUNETTE.slope), normal(p, 0), normal(q, 0)];
      facing(b, [[crease(p), cp], [crease(q), cq], [mouth(q, inner), cq], [mouth(p, inner), cp]]);
      facing(b, [[mouth(p, inner), tp], [mouth(q, inner), tq], [mouth(q, half), tq], [mouth(p, half), tp]]);
    });
    const c = CREASE[0];
    if (c === undefined) continue;
    const far = w > 0 ? 0 : -LENGTH;
    const loop = [P(s * c.x, FOOT, far), P(s * half, FOOT, far), mouth(c, half), mouth(c, inner), crease(c)];
    b.polygon(s * w > 0 ? loop.reverse() : loop);
  }
}

/** One bay's vault: the underside of a block of masonry, as in the building. The light that is traced would find that of the roof space behind a thin shell. */
const vault = lazy(() => {
  const b = new MeshBuilder();
  const { half, top, front, lie } = MASS;
  const section = barrel(b);
  for (const s of [-1, 1] as const) lunette(b, s);
  // Forward of the arch's back the underside lies in the arch's stone.
  const stone = Array.from({ length: 17 }, (_, i) => archPoint(WALL_ARCH, BAND, (Math.PI * i) / 16, lie * BAND));
  const reach = stone[0]?.[0] ?? 0;
  const under: V2[] = [[reach, FOOT], ...stone, [-reach, FOOT]];
  under.slice(1).forEach(([x1, y1], k) => {
    const [x0, y0] = under[k] ?? [x1, y1];
    b.polygon([P(x0, y0, front), P(x1, y1, front), P(x1, y1, 0), P(x0, y0, 0)]);
  });
  for (const s of [-1, 1]) {
    const loop = [P(s * reach, FOOT, 0), P(s * reach, FOOT, front), P(s * half, FOOT, front), P(s * half, FOOT, 0)];
    b.polygon(s > 0 ? loop.reverse() : loop);
  }
  // At the arch's back, toward the outer wall: from the barrel down to that stone. Then the block's front, its far end, its top and its two sides round the tunnels.
  const back = X.clone().negate();
  b.planar(flip([...section, ...[...under].reverse()]), [], P(0, 0, 0), back, Y);
  b.planar([...[...under].reverse(), [half, FOOT], [half, top], [-half, top], [-half, FOOT]], [], P(0, 0, front), X, Y);
  b.planar(flip([[half, FOOT], ...section, [-half, FOOT], [-half, top], [half, top]]), [], P(0, 0, -LENGTH), back, Y);
  b.polygon([P(-half, top, front), P(half, top, front), P(half, top, -LENGTH), P(-half, top, -LENGTH)]);
  const side: V2[] = [[-LENGTH, FOOT], ...MOUTH.map(([z, y]): V2 => [MID + z, y]), [front, FOOT], [front, top], [-LENGTH, top]];
  b.planar(side, [], P(-half, 0, 0), Z, Y);
  b.planar(flip(side), [], P(half, 0, 0), Z.clone().negate(), Y);
  return b.build();
});

/** The place of one side's vaults, their local z from the arches' backs: the west side's are a few centimetres shorter than the east's, so one shape serves both, stretched. */
const sideFrame = (side: Side, x = 0, sx = 1): THREE.Matrix4 =>
  at(x, SPRING, side.z + side.out * (PIER.depth - INTO), side.out > 0 ? Math.PI : 0).multiply(new THREE.Matrix4().makeScale(sx, 1, vaultLength(side) / LENGTH));

/** The vaults over the hall's four corners, in world coordinates: past the stone arch by the last pier a barrel along the hall, on the walls to either side, up to the end wall, and the plaster under them. */
const corners = lazy(() => {
  const b = new MeshBuilder();
  const top = 3.2;
  const [near, face, far] = [PIER_X[3] - 0.03, PIER_X[3] + PIER.nave, HALL_X + 0.005];
  // Both outlines are drawn from the pier's back to the outer wall, and carried along the hall.
  const tunnel = [...MOUTH].reverse().map(([z, y]): V2 => [-MID - z, y]);
  const round = arc(LENGTH / 2, FOOT, CORNER_R, CORNER_R, Math.PI, 0, 20);
  const outline = (under: readonly V2[]): V2[] => [[0, FOOT], ...under, [LENGTH, FOOT], [LENGTH, top], [0, top]];
  const turn = new THREE.Matrix4().makeRotationY(Math.PI / 2);
  for (const side of SIDES) {
    for (const s of [-1, 1]) {
      const mark = b.vertexCount;
      for (const [under, x0, x1] of [[tunnel, near, face], [round, face, far]] as const) plate(b, outline(under), [], Math.min(s * x0, s * x1), Math.max(s * x0, s * x1));
      b.transform(mark, sideFrame(side).multiply(turn));
    }
  }
  cornersInto(b);
  return b.build();
});
const CORNER_R = LENGTH / 2 - 0.05;

const passages = lazy(() => passage(LENGTH + MID, -MID));

function arches(kit: Kit): void {
  kit.add(transverseArches(), hall.arch, at(0, 0, 0));
  const through = new THREE.Matrix4().makeTranslation(0, 0, MID).multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2));
  for (const side of SIDES) {
    for (const bay of BAYS) {
      const sx = bay.half / BAY_HALF;
      kit.add(wallArch(), hall.arch, at(bay.x, SPRING, side.z, side.out > 0 ? Math.PI : 0).multiply(new THREE.Matrix4().makeScale(sx, 1, 1)));
      kit.add(vault(), hall.tan, sideFrame(side, bay.x, sx));
    }
    for (const x of PIER_X) kit.add(passages(), hall.arch, sideFrame(side, x).multiply(through));
  }
  kit.add(corners(), hall.tan, at(0, 0, 0));
  outerWalls(kit);
}

export const vaultSteps: readonly StepDef[] = [
  {
    id: 'great-hall-arches',
    chapter: 'hunt-1902',
    year: '1901',
    title: 'Turn the Great Hall arches and balcony vaults',
    detail: 'Moulded limestone arches spring from the piers across the nave and along both long walls; behind them the balcony gets its plain barrel vaults, closed by terracotta lunettes.',
    build: arches,
  },
  ...domeSteps,
  ...endSteps,
];
