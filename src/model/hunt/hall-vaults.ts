/**
 * The Great Hall (1900–1902), arches and vaults: transverse arches across the nave on the four pier lines, the long walls' arches and the balcony's plain
 * barrel vaults behind them (LPC77: they spring from the piers that carry the domes), closed at the outer walls by a second stone arch round a terracotta
 * lunette, and the arched passages through the walls between the vaults. The domes and the end bays are in ./hall-domes.ts and ./hall-ends.ts.
 * Forms and sizes: P2 (TheCatalyst31 2025) for the archivolts' mouldings, the sunk panel under each long wall's arch and the lunettes, P1 (Daderot 2020)
 * for the smooth soffits and the passages; every arch springs at the imposts' tops and the arches of a bay crown together (./hall-dims.ts).
 */
import * as THREE from 'three';

import type { Kit, StepDef } from '../../build/types.js';
import { MeshBuilder, ProfilePen, type V2 } from '../lib/index.js';
import { ARCH_INNER_SPAN, ARCH_SPRING_Y, BAY_X, NAVE_MID_Z, PIER_X, SECOND } from './dims.js';
import { against, arc, archPoint, archSweep, lazy, plate, type ArchLines } from './hall-build.js';
import { ARCH_R, BAND, BAYS, BAY_HALF, EAST, LUNETTE, NAVE_HALF, PIER, SECOND_ARCH, SIDES, SILL_TOP, SPRING, WALL_ARCH_HALF, WEST, type Side } from './hall-dims.js';
import { domeSteps } from './hall-domes.js';
import { endSteps } from './hall-ends.js';
import { ARCH_FACE } from './hall-finish.js';
import { hall } from './hall-materials.js';
import { IMPOST_PROFILE } from './hall-piers.js';
import { at } from './shapes.js';

/** The long walls' arches, and the transverse ones, from their intrados to the lines the pendentives spring from. */
const WALL_ARCH: ArchLines = { inner: [WALL_ARCH_HALF, ARCH_R], outer: [BAY_HALF, NAVE_HALF] };
const NAVE_ARCH: ArchLines = { inner: [ARCH_R, ARCH_R], outer: [NAVE_HALF, NAVE_HALF] };

/**
 * An archivolt's face at `h` along the arch's thickness, from its outer edge in to the soffit: a carved moulding, a fascia, a row of beads, a second fascia
 * set back and a rounded edge (P2). ./hall-finish.ts draws the carving and the beads at these distances from the intrados.
 */
const face = (h: number): V2[] => [
  [1.18, h - 0.3], [1.18, h + 0.15], [1.125, h + 0.155], [1.11, h + 0.135], [0.9, h + 0.075], [0.872, h + 0.07], [0.87, h + 0.045],
  [0.49, h + 0.045], [0.455, h + 0.056], [0.45, h], [0.045, h], [0.013, h - 0.014], [0, h - 0.045],
];
const mirror = (points: readonly V2[]): V2[] => [...points].reverse().map(([d, y]) => [d, -y]);

/**
 * The edge of the field sunk in a transverse arch's soffit, `h` from the arch's middle (P1 at the middle piers): a plain margin, a step, a fillet and a
 * hollow. It closes `foot` radians up from the impost, about 0.4 m, and so does the long walls' panel.
 */
const SOFFIT = { margin: 0.27, sunk: 0.1, foot: 0.055 } as const;
const soffit = (h: number): V2[] => [[0, h - SOFFIT.margin], [0.03, h - 0.28], [0.03, h - 0.33], [0.075, h - 0.385], [SOFFIT.sunk, h - 0.4]];

/** The two blocks that close a sunk field at its feet: `from` to `to` across the soffit, `deep` into it and a finger into the stone behind. */
function feet(b: MeshBuilder, arch: ArchLines, foot: number, from: number, to: number, deep: number): void {
  const points: V2[] = [[0, to], [0, from], [deep + 0.02, from], [deep + 0.02, to]];
  for (const [a, c] of [[0, foot], [Math.PI - foot, Math.PI]] as const) archSweep(b, { points, closed: true }, arch, BAND, 1, { from: a, to: c });
}

/** A transverse arch, its thickness centred on z = 0. */
function transverse(b: MeshBuilder, half: boolean): void {
  const h = PIER.nave;
  // The end arches are half as thick. Their back is plain, with one flat moulding at its edge, up into the end bay's higher barrel.
  const back: V2[] = half ? [[SOFFIT.sunk, 0.2], [0.03, 0.17], [0, 0.14], [0, 0.02], [0.03, -0.01], [0.24, -0.01], [0.26, 0.03], [1.68, 0.03]] : [...mirror(soffit(h)), ...mirror(face(h))];
  // ./hall-finish.ts draws beads and carving where v says: on the faces alone. The back keeps under the beads' line, so that no part between them crosses it.
  const v = (d: number, y: number): number => (half && y < 0.1 ? Math.min(d, ARCH_FACE.bead - 0.1) : d);
  archSweep(b, { points: [...face(h), ...soffit(h), ...back], closed: true }, NAVE_ARCH, BAND, 32, { v });
  feet(b, NAVE_ARCH, SOFFIT.foot, half ? 0.14 : SOFFIT.margin - h, h - SOFFIT.margin, SOFFIT.sunk);
}

/**
 * The masonry over a transverse arch, from `z0` to `z1` through its thickness: from inside its stone up into the slab round the domes (./hall-domes.ts). Its two
 * faces lie in the pendentives and its ends in the balconies' masonry, so they are left off. A hollow there would tell the light that is traced of the dark in it.
 */
function overArch(b: MeshBuilder, z0: number, z1: number): void {
  const [r, out, foot, top] = [8, 8.3, 0.05, 8.3];
  const t = Math.asin(foot / r);
  const under: V2[] = [[-out, foot], ...arc(0, 0, r, r, Math.PI - t, t, 8), [out, foot]];
  const strip = ([x0, y0]: V2, [x1, y1]: V2, a: number, c: number): void => {
    b.polygon([[x0, y0, a], [x1, y1, a], [x1, y1, c], [x0, y0, c]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  };
  under.slice(1).forEach((q, k) => { strip(under[k] ?? q, q, z0, z1); });
  strip([-out, top], [out, top], z1, z0);
}

const transverseArches = lazy(() => {
  const b = new MeshBuilder();
  PIER_X.forEach((x) => {
    const end = Math.abs(x) > 20;
    const mark = b.vertexCount;
    transverse(b, end);
    // Over the end arches it starts in the end bays' masonry (./hall-ends.ts).
    overArch(b, end ? 0.03 : -PIER.nave - 0.005, PIER.nave + 0.005);
    b.transform(mark, at(x, SPRING, NAVE_MID_Z, x > 0 ? -Math.PI / 2 : Math.PI / 2));
  });
  return b.build();
});

/** The barrel behind a long wall's arch: a little wider than the arch, so the stone's back edge shows against it. */
const VAULT = { half: WALL_ARCH_HALF + 0.055, rise: ARCH_R + 0.055 } as const;
/** From the wall line's arch to the outer wall, and a centimetre into the arch's stone. */
const INTO = 0.01;
const vaultLength = (side: typeof EAST): number => Math.abs(side.back - side.z) - PIER.depth + INTO;
const LENGTH = vaultLength(WEST);
/**
 * One bay of a long wall, from the wall line back: the arch with its face toward the nave (+Z) and a long sunk panel in its soffit, which starts half a
 * metre over the impost (P2).
 */
const wallArch = lazy(() => {
  const b = new MeshBuilder();
  const back = -PIER.depth;
  const edge: V2[] = [[0, back + 0.05], [0.02, back + 0.015], [0.06, back], [0.45, back]];
  const panel: V2[] = [[0, -0.43], [0.022, -0.445], [0.024, -0.475], [0.07, -0.5], [0.07, -1.11], [0.024, -1.135], [0.022, -1.165], [0, -1.18]];
  archSweep(b, { points: [...face(0), ...panel, ...edge], closed: true }, WALL_ARCH, BAND, 32);
  // The foot of the panel: 0.5 m up an arch of about 7 m.
  feet(b, WALL_ARCH, 0.078, -1.18, -0.43, 0.07);
  return b.build();
});

/** The angle on the second arch where its outer edge stands on the cornice. */
const SECOND_FOOT = Math.asin((SILL_TOP - 0.01) / SECOND_ARCH.outer[1]);
/** The second arch, on the wall (z = 0). From the outer edge in: a carved moulding, two broad bands with fillets between them, and a rounded inner edge (P2). */
const secondArch = lazy(() => {
  const b = new MeshBuilder();
  const { face: f, back, band } = SECOND_ARCH;
  const [c0, c1] = [0.72, 0.98];
  const points: V2[] = [
    [band, back], [band, f + 0.05], [1.0, f + 0.065], [c1, f + 0.05], [c0, f - 0.005], [0.7, f + 0.012], [0.665, f + 0.012], [0.655, f - 0.03],
    [0.44, f - 0.02], [0.43, f + 0.005], [0.39, f + 0.005], [0.38, f - 0.025], [0.19, f - 0.02], [0.18, f], [0.145, f], [0.135, f - 0.02], [0.03, f - 0.02], [0, f - 0.05],
    [0, back],
  ];
  // No beads here and no joints that P2 would show; ./hall-finish.ts carves the outer moulding where v says.
  const [v0, v1] = ARCH_FACE.carved;
  const v = (d: number): number => (d < c0 ? ARCH_FACE.plainTo + 0.01 : v0 + ((d - c0) / (c1 - c0)) * (v1 - v0));
  archSweep(b, { points, closed: true }, SECOND_ARCH, band, 24, { stones: 55, v, from: SECOND_FOOT, to: Math.PI - SECOND_FOOT });
  return b.build();
});

/**
 * The passages' tunnels through the haunches between the vaults: `r` wide for `half` either side of a pier's middle, and beyond that wide enough for the
 * stone arch that stands there, which covers the edge.
 */
const TUNNEL = { r: 1.5, half: 1.62, wide: 2.12 } as const;
/**
 * The masonry over one side's balcony: its top over the springing, in the slab round the domes (./hall-domes.ts), its ends in |x| at the stone arches of the
 * hall's corners, and how far it reaches forward over the long wall's arches, just short of the line that the end bays' vaults spring from. Its underside
 * there lies in their stone, as ellipses that end at `lie[0]` and `lie[1]` out from the arch's inner line.
 */
const MASS = { top: 9.46, end: PIER_X[3] + TUNNEL.half, front: 1.57, lie: [0.35, 1] } as const;

/**
 * The plain plaster vaults of one side, all three: the underside of one block of masonry, which fills their haunches as in the building, with the passages'
 * tunnels through it. Behind thin shells, and in any gap left between two of them, the light that is traced would be that of the roof space or none at all.
 * Local z runs from 0 at the arches' backs to −LENGTH at the outer wall.
 */
const vaults = lazy(() => {
  const b = new MeshBuilder();
  const mid = -LENGTH / 2;
  const { top, end, front, lie } = MASS;
  const { r, half: deep, wide } = TUNNEL;
  /** Heights the wide ends of the tunnels are cut at, and how far from the middle of the wall each reaches there. */
  const cuts = [0, 0.57, 1.08, 1.48, 1.82, 2.03, wide].map((y) => ({ y, t: Math.asin(y / VAULT.rise), g: Math.sqrt(wide * wide - y * y) }));
  const first = cuts.at(-1)?.t ?? 0;
  const low = cuts.map(({ t, g }) => ({ t, g }));
  const over = Array.from({ length: 25 }, (_, k) => ({ t: first + ((Math.PI - 2 * first) * (k + 1)) / 26, g: 0 }));
  const round = [...low, ...over, ...[...low].reverse().map(({ t, g }) => ({ t: Math.PI - t, g }))];
  const P = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
  const [X, Y, Z] = [P(1, 0, 0), P(0, 1, 0), P(0, 0, 1)];
  const bays = BAYS.map((bay) => ({ x: bay.x, s: bay.half / BAY_HALF, half: (VAULT.half * bay.half) / BAY_HALF }));
  const back: V2[] = [[-end, 0]];
  const face: V2[] = [[-end, 0]];
  /** Where the block's underside lies in the stone of the arch: `k` 0 at the arch's back and 1 at the block's front. */
  const inStone = ({ x, s }: { x: number; s: number }, k: 0 | 1): V2[] =>
    Array.from({ length: 13 }, (_, i) => archPoint(WALL_ARCH, BAND, Math.PI * (1 - i / 12), lie[k])).map(([u, v]): V2 => [x + s * u, Math.abs(v) < 1e-9 ? 0 : v]);
  for (const bay of bays) {
    const { x, half } = bay;
    const line = [...round].reverse().map(({ t }): V2 => [x + half * Math.cos(t), VAULT.rise * Math.sin(t)]);
    back.push(...line);
    const [far, near] = [inStone(bay, 0), inStone(bay, 1)];
    face.push(...near);
    b.planar([...line, ...[...far].reverse()], [], P(0, 0, 0), X, Y);
    for (let i = 0; i < 12; i++) {
      const [p, q, u, v] = [far[i], far[i + 1], near[i + 1], near[i]].map(([m, n] = [0, 0], k) => P(m, n, k < 2 ? 0 : front)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];
      b.polygon([p, q, u, v]);
    }
    const point = (t: number, z: number): number => b.vertexAt(P(x + half * Math.cos(t), VAULT.rise * Math.sin(t), z), P(-Math.cos(t) / half, -Math.sin(t) / VAULT.rise, 0).normalize(), z, t * half);
    for (let k = 0; k + 1 < round.length; k++) {
      const [p, q] = [round[k] ?? { t: 0, g: 0 }, round[k + 1] ?? { t: 0, g: 0 }];
      // Along the vault: one strip, or two either side of the tunnel.
      const strips = p.g + q.g > 0 ? [[0, 0, mid + p.g, mid + q.g], [mid - p.g, mid - q.g, -LENGTH, -LENGTH]] : [[0, 0, -LENGTH, -LENGTH]];
      for (const [p0 = 0, q0 = 0, p1 = 0, q1 = 0] of strips) b.quad(point(p.t, p0), point(q.t, q0), point(q.t, q1), point(p.t, p1));
    }
  }
  const mouth = arc(0, 0, r, r, Math.PI, 0, 24).map(([z, y]): V2 => [z, Math.abs(y) < 1e-9 ? 0 : y]);
  const edge = [...cuts.map(({ y, g }): V2 => [-g, y]), ...[...cuts].reverse().slice(1).map(({ y, g }): V2 => [g, y])];
  PIER_X.forEach((pier, i) => {
    const [before, after] = [bays[i - 1], bays[i]];
    const [a0, a1] = [pier - deep, pier + deep];
    // The masonry's level foot either side of the tunnel, and over the piers.
    const [x0, x1] = [before === undefined ? a0 : before.x + before.half, after === undefined ? a1 : after.x - after.half];
    for (const [u0, u1, z0, z1] of [[x0, x1, mid + wide, 0], [x0, x1, -LENGTH, mid - wide], [a0, a1, mid + r, mid + wide], [a0, a1, mid - wide, mid - r]] as const) b.polygon([P(u0, 0, z0), P(u1, 0, z0), P(u1, 0, z1), P(u0, 0, z1)]);
    const foot = (bay: typeof before, sign: 1 | -1, k: 0 | 1): number => (bay === undefined ? sign * -end : bay.x + sign * bay.s * archPoint(WALL_ARCH, BAND, 0, lie[k])[0]);
    b.polygon([P(foot(before, 1, 0), 0, 0), P(foot(after, -1, 0), 0, 0), P(foot(after, -1, 1), 0, front), P(foot(before, 1, 1), 0, front)]);
    // The tunnel, and at each end toward a bay the wider hole for the stone arch, with a level shoulder between them.
    const ring = (x: number): number[] => mouth.map(([z, y]) => b.vertexAt(P(x, y, mid + z), P(0, -y / r, -z / r), z, x));
    const [p, q] = [ring(a0), ring(a1)];
    for (let k = 0; k < 24; k++) b.quad(p[k] ?? 0, q[k] ?? 0, q[k + 1] ?? 0, p[k + 1] ?? 0);
    for (const [bay, sign, at] of [[before, 1, a0], [after, -1, a1]] as const) {
      if (bay === undefined) continue;
      const [inner, outer] = [mouth, edge].map((line) => line.map(([z, y]): V2 => [sign * z, y])) as [V2[], V2[]];
      const loop = [...outer, ...inner.reverse()];
      b.planar(loop, [], P(at, 0, mid), Z.clone().multiplyScalar(sign), Y);
      for (let k = 0; k + 1 < cuts.length; k++) {
        const [c, d] = [cuts[k] ?? { y: 0, t: 0, g: 0 }, cuts[k + 1] ?? { y: 0, t: 0, g: 0 }];
        for (const s of [1, -1]) {
          const quad = [P(bay.x + sign * bay.half * Math.cos(c.t), c.y, mid + s * c.g), P(bay.x + sign * bay.half * Math.cos(d.t), d.y, mid + s * d.g), P(at, d.y, mid + s * d.g), P(at, c.y, mid + s * c.g)];
          b.polygon(s * sign > 0 ? quad : quad.reverse());
        }
      }
    }
  });
  back.push([end, 0], [end, top], [-end, top]);
  face.push([end, 0], [end, top], [-end, top]);
  b.planar(face, [], P(0, 0, front), X, Y);
  b.planar(back.map(([x, y]): V2 => [-x, y]).reverse(), [], P(0, 0, -LENGTH), X.clone().negate(), Y);
  b.polygon([P(-end, top, front), P(end, top, front), P(end, top, -LENGTH), P(-end, top, -LENGTH)]);
  // The two ends, each round the mouth of its tunnel.
  b.planar([[mid - front, 0], ...mouth, [-mid, 0], [-mid, top], [mid - front, top]], [], P(end, 0, mid), Z.clone().negate(), Y);
  b.planar([[mid, 0], ...mouth, [front - mid, 0], [front - mid, top], [mid, top]], [], P(-end, 0, mid), Z, Y);
  return b.build();
});

/**
 * A passage through the wall between two vaults, from the springing up (P1, P2): toward each bay a moulded stone arch that lands on the piers' imposts, and
 * a metre behind it the narrower plaster tunnel (`vaults`) on corbels. Both photographs show the two in step, and P2 the corbel behind the north-east pier.
 * Local x runs across the passage, from the outer wall to the pier's back; z runs through it.
 */
const PASSAGE = { arch: { inner: [1.96, 1.88], outer: [2.28, 2.24] }, band: 0.32, face: 2.7, step: TUNNEL.half } as const;
/** The pilaster that answers the pier on the outer wall: too flat to stand in the way of the balcony's cases. */
const PILASTER_PROUD = 0.06;
/** A corbel as (projection, height over the springing): an S-shaped foot under mouldings in line with the piers' imposts, and half its length at the foot. */
const CORBEL: readonly V2[] = new ProfilePen(0.02, 13.06 - SPRING)
  .to(0.05, 13.09 - SPRING).to(0.05, 13.13 - SPRING)
  .cyma(0.61, 0.8, 'reversa', 6)
  .to(0.7, 13.93 - SPRING).to(0.7, 13.99 - SPRING).to(0.82, 13.99 - SPRING).to(0.82, 14.1 - SPRING).to(0.84, 14.125 - SPRING)
  .cyma(0.09, 0.145, 'recta', 3)
  .to(0.95, 14.27 - SPRING).to(0.95, 0)
  .open().points;
const CORBEL_HALF = 0.7;

const passage = lazy(() => {
  const b = new MeshBuilder();
  const { arch, band, face: f, step } = PASSAGE;
  // Each arch is open at its back, which stands on the shoulder round the tunnel.
  const front: V2[] = [[band, step], [band, f + 0.02], [0.275, f + 0.03], [0.245, f + 0.01], [0.23, f - 0.03], [0.12, f - 0.04], [0.11, f - 0.065], [0.025, f - 0.07], [0, f - 0.095], [0, step]];
  for (const points of [front, mirror(front)]) archSweep(b, { points, closed: false }, arch, band, 20, { stones: 11 });
  const g = LENGTH / 2;
  const stand = (x: number, half: number, proud: number, profile: readonly V2[]): void => {
    const mark = b.vertexCount;
    against(b, -half, half, proud, profile);
    b.transform(mark, at(x, 0, 0, x < 0 ? Math.PI / 2 : -Math.PI / 2));
  };
  stand(-g, PIER.arm, PILASTER_PROUD, [[0, SECOND - SPRING], ...IMPOST_PROFILE.map(([d, y]): V2 => [d, y - SPRING])]);
  stand(-g + PILASTER_PROUD, CORBEL_HALF, 0, CORBEL);
  stand(g, CORBEL_HALF, 0, CORBEL);
  return b.build();
});

/** The lunettes' feet, behind the cornice that carries them; the west wall's second-floor doors end under it, at Y 14.77 (./walls.ts). */
const SILL = 0.56;
/** Points of a lunette's outline: a half ellipse cut off level at `foot`. */
function lunette(half: number, rise: number, foot: number, segments: number): V2[] {
  const t = Math.asin(foot / rise);
  return arc(0, 0, half, rise, t, Math.PI - t, segments);
}

/** The outer wall of one bay: a frame on its face at the springing, +z into the hall, and how much wider than drawn its second arch is. */
interface OuterBay {
  readonly side: Side;
  readonly x: number;
  readonly frame: THREE.Matrix4;
  readonly wide: number;
  /** The middle of the facade's window, on the frame's own x. */
  readonly window: number;
}
const OUTER_BAYS: readonly OuterBay[] = SIDES.flatMap((side) => BAYS.map((bay): OuterBay => {
  // The facade's windows stand 0.26 m nearer the entrance axis than the vaults' middles.
  const near = BAY_X.find((x) => Math.sign(x) === Math.sign(bay.x)) ?? 0;
  return { side, x: bay.x, frame: at(bay.x, SPRING, side.back, side.out > 0 ? Math.PI : 0), wide: (bay.half / BAY_HALF) * (side === EAST ? SECOND_ARCH.east : 1), window: side.out > 0 ? bay.x - near : near - bay.x };
}));
const isStair = (bay: OuterBay): boolean => bay.side === WEST && bay.x === 0;

/** The ring round a west lunette's lighter field (P2): its two lines, and a low moulding that turns a hollow to the light on the cornice. */
const RING = { inner: [2.42, 3.38], outer: [2.58, 3.54], band: 0.16, face: [[0.16, -LUNETTE], [0.16, 0.02], [0.125, 0.05], [0.08, 0.05], [0.055, 0.03], [0.03, -0.005], [0, -0.02], [0, -LUNETTE]] as readonly V2[] } as const;

/**
 * The plaster of the outer walls over the springing. Tan between the second arch and the vault, and on that arch's soffit; inside it dark terracotta, on
 * the west round a lighter field behind a small ring (P2), on the east round the facade's window. The middle bay on the west opens on the stair, and is stone.
 */
const lunettes = lazy(() => {
  const field = new MeshBuilder();
  const surround = new MeshBuilder();
  const tan = new MeshBuilder();
  const { face, inner: [a, c], band } = SECOND_ARCH;
  for (const bay of OUTER_BAYS.filter((v) => !isStair(v))) {
    const marks = [field, surround, tan].map((b) => [b, b.vertexCount] as const);
    const w = bay.wide;
    // Its edges lie inside the vault and behind the arch's carved moulding.
    plate(tan, [...lunette(VAULT.half + 0.1, VAULT.rise + 0.1, SILL - 0.06, 12), ...lunette((a + band - 0.05) * w, c + band - 0.05, SILL - 0.06, 12).reverse()], [], 0, 0.02, false);
    archSweep(tan, { points: [[0.03, 0.03], [0.03, face - 0.05], [0, face - 0.06], [0, 0.03]], closed: false },
      { inner: [(a - 0.015) * w, c - 0.015], outer: [(a + 0.015) * w, c + 0.015] }, 0.03, 24, { from: SECOND_FOOT, to: Math.PI - SECOND_FOOT });
    const edge = lunette((a + 0.035) * w, c + 0.035, SILL, 20);
    if (bay.side === WEST) {
      plate(surround, [...edge, ...lunette(RING.inner[0] + 0.08, RING.inner[1] + 0.08, SILL, 20).reverse()], [], 0, LUNETTE, false);
      plate(field, lunette(RING.inner[0] + 0.06, RING.inner[1] + 0.06, SILL, 20), [], 0, LUNETTE - 0.02, false);
      const from = Math.asin(SILL / RING.inner[1]);
      archSweep(field, { points: RING.face.map(([d, z]): V2 => [d, LUNETTE + z]), closed: false }, RING, RING.band, 24, { from, to: Math.PI - from });
    } else {
      const r = ARCH_INNER_SPAN / 2 + 0.36;
      const drop = ARCH_SPRING_Y - SPRING;
      const t = Math.asin((SILL - drop) / r);
      plate(surround, [...edge, ...arc(bay.window, drop, r, r, Math.PI - t, t, 20)], [], 0, LUNETTE, false);
    }
    for (const [b, mark] of marks) b.transform(mark, bay.frame);
  }
  return { field: field.build(), surround: surround.build(), tan: tan.build() };
});
/** Stone on the outer walls: the coved cornice that carries the second arches, whole under the west lunettes, and the frame round each of the facade's windows. */
const outerTrim = lazy(() => {
  const b = new MeshBuilder();
  const sill = new ProfilePen(0, 0.36).to(0.03, 0.36).to(0.03, 0.4).quarter(0.27, 0.1, false, 3).to(0.32, 0.5).to(0.32, 0.565).cyma(0.08, 0.05, 'recta', 2).to(0.42, 0.615).to(0.42, SILL_TOP).open().points;
  for (const bay of OUTER_BAYS) {
    const mark = b.vertexCount;
    const east = bay.side === EAST;
    // The cornice returns on itself: at its top it runs as far past these ends as it stands out.
    if (!east && bay.x !== 0) against(b, -5.43, 5.43, 0, sill);
    else {
      for (const s of [-1, 1]) {
        const ends = east ? [bay.window + s * 4.67, s * 5.5] : [s * 4.17, s * 5.43];
        against(b, Math.min(...ends), Math.max(...ends), 0, sill);
      }
    }
    if (east) {
      const r = ARCH_INNER_SPAN / 2;
      const head = b.vertexCount;
      archSweep(b, { points: [[0.4, 0], [0.4, 0.13], [0.33, 0.15], [0.29, 0.11], [0.14, 0.1], [0.13, 0.07], [0.02, 0.07], [0, 0.05], [0, 0]], closed: true }, { inner: [r, r], outer: [r + 0.4, r + 0.4] }, 0.4, 24);
      b.transform(head, at(bay.window, ARCH_SPRING_Y - SPRING, 0));
    }
    b.transform(mark, bay.frame);
  }
  return b.build();
});

function arches(kit: Kit): void {
  kit.add(transverseArches(), hall.arch, at(0, 0, 0));
  for (const side of SIDES) {
    const turn = side.out > 0 ? Math.PI : 0;
    // The west side's plain vault is a few centimetres shorter than the east's: one shape serves both, stretched.
    const stretch = vaultLength(side) / LENGTH;
    for (const bay of BAYS) {
      const sx = bay.half / BAY_HALF;
      const front = at(bay.x, SPRING, side.z, turn).multiply(new THREE.Matrix4().makeScale(sx, 1, Math.abs(side.back - side.z) / Math.abs(WEST.back - WEST.z)));
      kit.add(wallArch(), hall.arch, front);
    }
    kit.add(vaults(), hall.tan, at(0, SPRING, side.z + side.out * (PIER.depth - INTO), turn).multiply(new THREE.Matrix4().makeScale(1, 1, stretch)));
    for (const x of PIER_X) {
      const z = (side.z + side.out * PIER.depth + side.back) / 2;
      const m = at(x, SPRING, z, side.out > 0 ? Math.PI / 2 : -Math.PI / 2).multiply(new THREE.Matrix4().makeScale(stretch, 1, 1));
      kit.add(passage(), hall.trim, m);
    }
  }
  for (const { frame, wide } of OUTER_BAYS) kit.add(secondArch(), hall.arch, frame.clone().multiply(new THREE.Matrix4().makeScale(wide, 1, 1)));
  kit.add(lunettes().tan, hall.tan, at(0, 0, 0));
  kit.add(outerTrim(), hall.trim, at(0, 0, 0));
  kit.add(lunettes().field, hall.terracotta, at(0, 0, 0));
  kit.add(lunettes().surround, hall.terracottaDark, at(0, 0, 0));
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
