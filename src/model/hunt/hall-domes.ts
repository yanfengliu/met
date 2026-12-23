/**
 * The Great Hall's three saucer domes (1901, Guastavino tile shells; Heckscher p. 36): in each bay pendentives with a raised three-cornered panel between
 * double mouldings, a ring of a round moulding, beads and upright scrolled brackets under a cornice, and a pale shell round an eye of white glass.
 * Forms: P2 (TheCatalyst31 2025) for the pendentives and the ring from below, P1 (Daderot 2020) for the ring across the nave, interior-images.md #2
 * (WestportWiki 2012) for the eye. The ring's lower edge stands
 * at Y 22.53 on an ellipse of 6.81 by 7.81 m, both read from P2: the bays are 1.75 m narrower than the nave, so everything here is round and drawn in.
 */
import * as THREE from 'three';

import type { StepDef } from '../../build/types.js';
import { MeshBuilder, ProfilePen, sheet, type V2 } from '../lib/index.js';
import { latheInto } from '../lib/sweep.js';
import { NAVE_MID_Z } from './dims.js';
import { arc, archSweep, CLEAN, dust, lazy, Painted } from './hall-build.js';
import { bracket } from './hall-carving.js';
import { BAYS, NAVE_HALF, SPRING } from './hall-dims.js';
import { ARCH_FACE, FRET } from './hall-finish.js';
import { hall } from './hall-materials.js';
import { Fittings, print } from './hall-print.js';
import { scaled } from './shapes.js';

/** The pendentives lie on a sphere about the bay's middle at the springing. */
const SPHERE = NAVE_HALF * Math.SQRT2;
/** Heights over the springing: the ring's frieze and its top, where the shell springs. */
const FRIEZE = { foot: 8.6, head: 9.16, r: 8.1 } as const;
const RING_TOP = 9.44;
const SHELL_R = 7.5;
const SHELL_RISE = 2.95;
const EYE = 2.3;
/** Brackets round the ring: about 0.75 m apart along the ellipse, as P2 shows. */
const BRACKETS = 64;
/** Steps round the ring and the shell: a chord strays 12 mm from the curve, seen from 13 m below at the nearest. */
const ROUND = 56;

/** The ring, from the pendentives' edge to the shell. The profile runs down its inner face, so that the face looks in; its back lies in the masonry round it. */
function ring(p: Painted): void {
  const f = FRIEZE;
  const profile = new ProfilePen(8.7, RING_TOP).to(SHELL_R, RING_TOP)
    .to(SHELL_R, RING_TOP - 0.05)
    .cyma(0.13, -0.12, 'reversa', 2)
    .to(7.65, 9.27).to(7.65, f.head + 0.01)
    .to(7.98, f.head + 0.01).to(7.98, f.head - 0.03)
    .quarter(0.12, -0.06, false, 2)
    .to(f.r, f.foot)
    .to(7.985, f.foot - 0.05)
    .half(0.02, -0.05, 0.022, 2)
    .to(7.94, 8.48)
    .half(0.22, -0.36, 0.17, 6)
    .to(8.34, 8.08)
    .to(8.7, 8.02)
    .open();
  p.paint(CLEAN, (b) => {
    latheInto(b, profile, { segments: ROUND });
    // Scrolled brackets standing on the ring, deepest at the head (P2).
    const side: V2[] = [[-0.03, 0], [0.15, 0], [0.12, 0.17], [0.17, 0.33], [0.33, 0.42], [0.35, 0.57], [-0.03, 0.57]];
    for (let k = 0; k < BRACKETS; k++) {
      const a = ((k + 0.5) / BRACKETS) * Math.PI * 2;
      bracket(b, side, 0.2, new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(0, f.foot, -f.r)));
    }
  });
}

/**
 * The loops a pendentive is drawn by: how far each lies in from the arches, how far it stands off the sphere, and how clean the strip is that ends in it.
 * Dust darkens the edge beside the arch and two quirks a finger wide, which bound the band round the raised panel (P2 at the west pendentive of the north bay:
 * 0.35 and 0.57 m in from the arch, the inner one the darker).
 */
const LOOPS: readonly (readonly [inset: number, lift: number, clean: number])[] = [
  [0, 0, 1], [0.03, 0, 0.55], [0.35, 0, 1], [0.356, -0.014, 0.8], [0.374, -0.014, 0.68], [0.382, 0.016, 0.88], [0.41, 0.022, 1], [0.56, 0.012, 1], [0.566, -0.016, 0.68], [0.584, -0.016, 0.5],
  [0.592, 0.028, 0.8], [0.62, 0.032, 1], [1.05, 0.022, 1],
];
/** Pieces of each of a loop's three sides. */
const SIDE_STEPS = 8;
/** The ring's round moulding hides the top of the pendentive: there the loops lie lower by up to this much. */
const UNDER_RING = 0.3;

/**
 * One pendentive, between the arches in the planes x and z = ±NAVE_HALF and the ring at y = NAVE_HALF, its curved face looking into the bay. Loops that
 * keep the same distance in from the arches carry the panel's double border, and close on the panel's middle.
 */
function pendentive(p: Painted): void {
  const s = NAVE_HALF;
  const loop = (inset: number, lift: number): THREE.Vector3[] => {
    const side = s - inset;
    const top = side - UNDER_RING * Math.min(1, inset / 0.35);
    const reach = Math.sqrt(2 * s * s - side * side);
    // Up the arch in the plane x = side, along the ring at y = top, and down the other arch.
    const foot = Math.atan2(Math.sqrt(Math.max(0, 2 * s * s - 2 * side * side)), side);
    const head = Math.atan2(top, Math.sqrt(Math.max(0, 2 * s * s - side * side - top * top)));
    const edge = (t: number): V2 => {
      const a = foot + (head - foot) * t;
      return [reach * Math.sin(a), reach * Math.cos(a)];
    };
    const points: THREE.Vector3[] = [];
    for (let k = 0; k < SIDE_STEPS; k++) {
      const [y, z] = edge(k / SIDE_STEPS);
      points.push(new THREE.Vector3(side, y, z));
    }
    const wide = Math.sqrt(2 * s * s - top * top);
    const a0 = Math.acos(Math.min(1, side / wide));
    for (let k = 0; k < SIDE_STEPS; k++) {
      const a = a0 + (Math.PI / 2 - 2 * a0) * (k / SIDE_STEPS);
      points.push(new THREE.Vector3(wide * Math.cos(a), top, wide * Math.sin(a)));
    }
    for (let k = 0; k < SIDE_STEPS; k++) {
      const [y, x] = edge(1 - k / SIDE_STEPS);
      points.push(new THREE.Vector3(x, y, side));
    }
    return points.map((q) => q.multiplyScalar(1 - lift / SPHERE));
  };
  const rows = LOOPS.map(([inset, lift]) => loop(inset, lift));
  const edge = rows[0] ?? [];
  for (let k = 1; k < rows.length; k++) p.paint(dust(LOOPS[k]?.[2] ?? 1), (b) => { b.grid([rows[k - 1] ?? [], rows[k] ?? []], { wrapU: true, flip: true }); });
  const last = rows.at(-1) ?? [];
  const middle = new THREE.Vector3(1, 1.02, 1).normalize().multiplyScalar(SPHERE - 0.022);
  const [X, Y, Z] = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
  p.paint(CLEAN, (b) => {
    b.grid([last, last.map((q) => q.clone().lerp(middle, 0.5).setLength(SPHERE - 0.022)), last.map(() => middle)], { wrapU: true, flip: true });
    // The plaster's back: the wall over each arch up to the ring's level, and the level itself round the ring.
    const run = (from: number): THREE.Vector3[] => Array.from({ length: SIDE_STEPS + 1 }, (_, k) => edge[(from + k) % edge.length] ?? new THREE.Vector3());
    const O = new THREE.Vector3();
    b.planar([...run(0).map((q): V2 => [-q.z, q.y]), [-s, s]], [], O.clone().setX(s), Z.clone().negate(), Y);
    b.planar([...run(SIDE_STEPS).map((q): V2 => [q.z, q.x]), [s, s]], [], O.clone().setY(s), Z, X);
    b.planar([...run(2 * SIDE_STEPS).map((q): V2 => [q.x, q.y]), [s, s]], [], O.clone().setZ(s), X, Y);
  });
}

/** The pendentives, their panels and the ring of one bay, round; the origin is the bay's middle at the springing. */
const crown = lazy(() => {
  const p = new Painted();
  for (let k = 0; k < 4; k++) p.turned(new THREE.Matrix4().makeRotationY((k * Math.PI) / 2), () => { pendentive(p); });
  ring(p);
  return p.build();
});

/** The shell's curve: the sphere through its springing and its crown, as the height at radius `r`. */
const SPRING_R = SHELL_R + 0.06;
const RHO = (SPRING_R * SPRING_R + SHELL_RISE * SHELL_RISE) / (2 * SHELL_RISE);
const shellY = (r: number): number => SHELL_RISE - RHO + Math.sqrt(RHO * RHO - r * r);
/**
 * The masonry round a shell and its ring, over the pendentives and the arches, measured from the springing. Along the hall, in the round bay's own measure, it
 * goes on into the next bay's toward the middle, and outward to the end arches' backs, a little farther at its top. Across, it covers the vaults' masonry
 * (./hall-vaults.ts). Then its foot, its top, and the steps of its edge inside the ring. A hollow there would tell the light that is traced of the dark in it.
 */
const SLAB = { inward: -10, outward: [9.86, 9.95], z: 9.3, low: -1.2, high: 1.5, ring: 8.6, steps: 16 } as const;

/**
 * The saucer from its springing at y = 0 to the eye, turned in one piece. Its back is a flat bed of masonry, not the thin tiles that stand there, in a lower slab
 * that covers the bay: nobody sees them, and the light that is traced in the glazed roof space would show through a thin shell. The bed lies more than half a
 * step of the light's coarser grid over the eye's edge, so that a probe in the masonry beside it finds its way out into the hall and not up there.
 */
const shell = lazy(() => {
  const b = new MeshBuilder();
  const steps = 5;
  const inner = Array.from({ length: steps + 1 }, (_, k): V2 => {
    const r = EYE + (SPRING_R - EYE) * (k / steps);
    return [r, shellY(r)];
  });
  const [bed, out] = [shellY(EYE) + 0.8, SPRING_R + 0.35];
  latheInto(b, { points: [...inner, [out, 0], [out, bed], [EYE, bed]], closed: true }, { segments: ROUND });
  const { inward, outward: [foot, head], z, low, high } = SLAB;
  const plan = (end: number): V2[] => [[inward, -z], [end, -z], [end, z], [inward, z]];
  const loop = (r: number, n: number): V2[] => arc(0, 0, r, r, 0, 2 * Math.PI, n).slice(0, -1);
  const [along, across] = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1)];
  const [hole, wide] = [loop(out, ROUND), loop(SLAB.ring, SLAB.steps)];
  b.planar(plan(foot), [wide], new THREE.Vector3(0, low, 0), along, across);
  b.planar(wide, [hole], new THREE.Vector3(0, -0.1, 0), along, across);
  b.planar(plan(head), [hole], new THREE.Vector3(0, high, 0), along, across.clone().negate());
  const [under, over] = [plan(foot).map(([u, v]) => new THREE.Vector3(u, low, v)), plan(head).map(([u, v]) => new THREE.Vector3(u, high, v))];
  under.forEach((p, k) => {
    const [q, r, s] = [under[(k + 1) % 4], over[(k + 1) % 4], over[k]];
    if (q !== undefined && r !== undefined && s !== undefined) b.polygon([p, s, r, q]);
  });
  return b.build();
});

/**
 * What the eye is made of (interior-images.md #2, seen from the balcony): white glass in eight parts round a disc of a third of its radius, held by eight thin
 * ribs and one ring of dark bronze. `up` is the pane's height over the shell's edge and `pane` its radius, inside the shell; `ring` is the ring's radius, and `wide` and
 * `deep` are the bars'.
 */
const GLASS = { up: 0.08, pane: 2.42, ribs: 8, ring: 0.32 * EYE, wide: 0.055, deep: 0.1 } as const;

/** The pane, flat at y = 0. */
const pane = lazy(() => {
  const b = new MeshBuilder();
  b.polygon(Array.from({ length: 24 }, (_, k) => new THREE.Vector3(GLASS.pane * Math.cos((k * Math.PI) / 12), 0, GLASS.pane * Math.sin((k * Math.PI) / 12))));
  return sheet(b.build());
});

/** The bars under the pane at y = 0, a finger's breadth through it. The ribs end inside the ring and inside the band. */
const bars = lazy(() => new Fittings().plain('#463826', { rough: 0.5 }, (b) => {
  const { ribs, ring: r, wide, deep } = GLASS;
  const [top, half] = [0.01, wide / 2];
  for (let k = 0; k < ribs; k++) {
    const mark = b.vertexCount;
    b.box([r, -deep, -half], [EYE + 0.05, top, half], ['-x', '+x']);
    b.transform(mark, new THREE.Matrix4().makeRotationY((k * 2 * Math.PI) / ribs));
  }
  latheInto(b, { points: [[r - half, top], [r - half, -deep], [r + half, -deep], [r + half, top]], closed: true }, { segments: 24 });
}).build());

/**
 * The broad band round the eye, a quarter of its radius wide (interior-images.md #2), hung from the shell's edge at y = 0: from its outer edge in, a wreath
 * between fillets and a flat field of Greek fret (LPC77 p. 4 names both). ./hall-finish.ts carves them where v says. The profile is (out from `r`, down).
 */
const WREATH = { r: EYE - 0.03, wide: 0.58, leaves: [0.3, 0.52], fret: [0.06, 0.25] } as const;
const wreath = lazy(() => {
  const b = new MeshBuilder();
  const { r, wide, leaves: [l0, l1], fret: [f0, f1] } = WREATH;
  const points: V2[] = [
    [wide, -0.1], [wide, 0.17], [0.53, 0.185], [l1, 0.15], [0.44, 0.199], [0.38, 0.199], [l0, 0.15], [0.29, 0.155], [0.255, 0.145], [f1, 0.09], [f0, 0.05], [0.05, 0.085], [0, 0.065],
    [0, -0.1],
  ];
  const [v0, v1] = ARCH_FACE.carved;
  // From the glass out v only falls, from the fret's range to the carving's, so that no fillet between them shows a sliver of either.
  const v = (d: number): number => (d <= f1 ? FRET[1] - ((d - f0) / (f1 - f0)) * (FRET[1] - FRET[0]) : d < l0 ? 1.5 : d <= l1 ? v1 - ((d - l0) / (l1 - l0)) * (v1 - v0) : ARCH_FACE.plainTo + 0.01);
  archSweep(b, { points, closed: true }, { inner: [r, r], outer: [r + wide, r + wide] }, wide, 32, { from: 0, to: 2 * Math.PI, stones: 16, v });
  b.transform(0, new THREE.Matrix4().makeRotationX(Math.PI / 2));
  return b.build();
});

export const domeSteps: readonly StepDef[] = [
  {
    id: 'great-hall-domes',
    chapter: 'hunt-1902',
    year: '1901',
    title: 'Vault the three saucer domes',
    detail: "Guastavino's thin tile shells: panelled pendentives rise from the piers to a ring of scrolled brackets in each bay, and a saucer dome closes over it round an eye of white glass.",
    build(kit) {
      const eye = SPRING + RING_TOP + shellY(EYE);
      for (const bay of BAYS) {
        const sx = bay.half / NAVE_HALF;
        const place = (y: number): THREE.Matrix4 => scaled(bay.x, y, NAVE_MID_Z, sx, 1, 1);
        kit.add(crown(), hall.olive, place(SPRING));
        kit.add(shell(), hall.dome, place(SPRING + RING_TOP).multiply(new THREE.Matrix4().makeRotationY(bay.x < 0 ? Math.PI : 0)));
        kit.add(wreath(), hall.arch, place(eye));
        kit.add(bars(), print, place(eye + GLASS.up));
        kit.add(pane(), hall.oculus, place(eye + GLASS.up));
      }
    },
  },
];
