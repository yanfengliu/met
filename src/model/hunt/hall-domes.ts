/**
 * The Great Hall's three saucer domes (1901, Guastavino tile shells; Heckscher p. 36): in each bay pendentives with a three-cornered panel in a moulded
 * border, a ring of plain fasciae, a carved ovolo and scrolled brackets under a cornice, and a pale shell round an eye of white glass. The bays are as wide as the
 * nave to within 6 cm, so all of it is round. Heights, radii and forms: interior-images.md #150 and #161, the first read with its solved camera, the second straight up
 * into the middle dome, for the eye.
 */
import * as THREE from 'three';

import type { StepDef } from '../../build/types.js';
import { MeshBuilder, ProfilePen, sheet, type V2 } from '../lib/index.js';
import { latheInto } from '../lib/sweep.js';
import { NAVE_MID_Z } from './dims.js';
import { arc, archSweep, CLEAN, dust, lazy, Painted, part } from './hall-build.js';
import { lump } from './hall-carving.js';
import { BAYS, CROWN, NAVE_HALF, SPRING } from './hall-dims.js';
import { ARCH_FACE, FRET, FRET_CELLS } from './hall-finish.js';
import { hall } from './hall-materials.js';
import { Fittings, print } from './hall-print.js';
import { GLOBES } from './lamps.js';
import { scaled } from './shapes.js';

/** Half the square that a dome is drawn over, the arches' outer radius; the pendentives lie on a sphere through its corners about the arches' centre. */
const S = CROWN.outer;
const SPHERE = S * Math.SQRT2;
/** Over the arches' centres: the ring's lower edge and its radius, the ledge under its frieze and the frieze's radius, and its top, where the shell springs. */
const RING = { foot: 7.055, r: 6.905, ledge: 7.42, face: 6.87 } as const;
const RING_TOP = 8.17;
/** The shell's sphere: its middle over the arches' centres, its radius, and the radius it springs at. */
const SHELL = { y: 5.25, r: 6.84, from: 6.187 } as const;
/** The eye's opening, and where the shell ends over the band round it. */
const EYE = 2.72;
const SHELL_END = 3.47;
/** Brackets round the ring, 0.7 m apart. */
const BRACKETS = 60;
/** Steps round the ring and the shell: a chord strays 9 mm from the curve, seen from 13 m below at the nearest. */
const ROUND = 60;

/**
 * A bracket's front as (out from the frieze, up from the ledge), and its width: an S that rises out of a small foot, bends outward and swells under the cornice
 * (interior-images.md #150 across the middle bay). It is two rolls side by side, `GROOVE` the lean of their faces where they meet and at its edges.
 */
const BRACKET: readonly V2[] = [[0.085, 0.04], [0.078, 0.11], [0.112, 0.18], [0.19, 0.232], [0.295, 0.262], [0.385, 0.312], [0.42, 0.382], [0.37, 0.452]];
const WIDE = 0.18;
const GROOVE = 0.75;

/** One bracket, the frieze on z = 0 behind it and the ledge on y = 0, under a flared cap and on two small scrolls. */
function scrolled(b: MeshBuilder): void {
  const w = WIDE / 2;
  const faces = BRACKET.map(([out, up], k) => {
    const [o0, u0] = BRACKET[k - 1] ?? [out, up];
    const [o1, u1] = BRACKET[k + 1] ?? [out, up];
    const l = Math.hypot(o1 - o0, u1 - u0);
    return { out, up, ny: (o0 - o1) / l, nz: (u1 - u0) / l };
  });
  for (const s of [-1, 1]) {
    const rows = faces.map(({ out, up, ny, nz }) => [Math.min(0, s), Math.max(0, s)].map((x, i) => b.vertexAt(new THREE.Vector3(x * w, up, out), new THREE.Vector3(i === 0 ? -GROOVE : GROOVE, ny, nz).normalize(), x * w, up)));
    rows.slice(1).forEach(([left, right], k) => {
      const [foot, edge] = rows[k] ?? [];
      b.quad(foot ?? 0, edge ?? 0, right ?? 0, left ?? 0);
    });
    const [X, Y] = [new THREE.Vector3(0, 0, -s), new THREE.Vector3(0, 1, 0)];
    const cheek: V2[] = [[0.02 * s, 0.452], [0.02 * s, 0.04], ...BRACKET.map(([out, up]): V2 => [-s * out, up])];
    b.planar(cheek, [], new THREE.Vector3(s * w, 0, 0), X, Y);
    lump(b, s * 0.045, 0.045, 0.04, 0.05, 0.05, 0.075, 5);
  }
  for (const [y, sign] of [[0.04, 1], [0.452, -1]] as const) {
    const out = y < 0.1 ? 0.085 : 0.37;
    b.polygon([new THREE.Vector3(-w, y, -0.02), new THREE.Vector3(sign * w, y, sign > 0 ? -0.02 : out), new THREE.Vector3(w, y, out), new THREE.Vector3(-sign * w, y, sign > 0 ? out : -0.02)]);
  }
  b.box([-0.125, 0.405, -0.02], [0.125, 0.456, 0.4], ['-z']);
}

/** The ring, from the pendentives' edge to the shell. The profile runs down its inner face, so that the face looks in; its back lies in the masonry round it. */
function ring(p: Painted): void {
  const [ledge, back] = [RING.ledge, 7.75];
  const profile = new ProfilePen(back, RING_TOP).to(6.16, RING_TOP)
    .to(6.16, 8.135).cyma(0.11, -0.1, 'reversa', 2)
    .to(6.25, 8.01).to(6.3, 7.98).to(6.3, 7.87)
    .to(6.74, 7.87).quarter(0.13, -0.08, false, 2)
    .to(RING.face, ledge).to(6.79, ledge)
    .to(6.79, 7.378).to(6.8, 7.37).cyma(0.08, -0.08, 'recta', 2)
    .to(6.895, 7.285).to(RING.r - 0.004, 7.185)
    .to(6.93, 7.18).to(6.93, 7.16).to(RING.r, 7.155)
    .to(RING.r, RING.foot).to(back, 7)
    .open();
  // The ovolo's carving and the shade that the brackets stand in are darker with dust.
  p.paint(CLEAN, (b) => {
    latheInto(b, profile, { segments: ROUND });
    const bracket = part(scrolled);
    for (let k = 0; k < BRACKETS; k++) b.append(bracket, new THREE.Matrix4().makeRotationY(((k + 0.5) / BRACKETS) * Math.PI * 2).multiply(new THREE.Matrix4().makeTranslation(0, ledge, -RING.face)));
  });
}

/**
 * The loops a pendentive is drawn by: how far each lies in from the arches and from the ring, how far it stands off the sphere, and how clean the strip is that ends in
 * it (interior-images.md #150 at the pendentive south of the middle bay's west arch): a margin 0.21 m wide that lies in the shade of the archivolt and
 * the ring, a flat border that stands proud of it, a quirk, a broad slope that falls to a second quirk, a small fillet, and the panel's plain field.
 */
const LOOPS: readonly (readonly [inset: number, lift: number, clean: number])[] = [
  [0, 0, 1], [0.05, 0, 0.62], [0.205, 0, 0.8], [0.215, 0.034, 0.85], [0.335, 0.036, 1], [0.341, 0.016, 0.8], [0.357, 0.016, 0.72], [0.363, 0.034, 0.92],
  [0.462, 0.002, 0.95], [0.468, -0.02, 0.62], [0.486, -0.02, 0.52], [0.492, 0.01, 0.85], [0.532, 0.01, 1], [0.54, -0.004, 0.85], [0.66, -0.004, 1],
];
/** Pieces of each of a loop's three sides. */
const SIDE_STEPS = 8;

/**
 * One pendentive, between the arches in the planes x and z = ±S and the ring, its curved face looking into the bay. Loops that keep the same distance in from the arches
 * and under the ring's lower edge carry the panel's border, and close on the panel's middle.
 */
function pendentive(p: Painted): void {
  const s = S;
  const under = Math.asin(RING.foot / SPHERE);
  const loop = (inset: number, lift: number): THREE.Vector3[] => {
    const side = s - inset;
    const top = inset === 0 ? s : SPHERE * Math.sin(under - inset / SPHERE);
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
  const field = SPHERE + 0.004;
  const middle = new THREE.Vector3(1, 1.02, 1).normalize().multiplyScalar(field);
  const [X, Y, Z] = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
  p.paint(CLEAN, (b) => {
    b.grid([last, last.map((q) => q.clone().lerp(middle, 0.5).setLength(field)), last.map(() => middle)], { wrapU: true, flip: true });
    // The plaster's back: the wall over each arch up to its crown's level, and the level itself round the ring.
    const run = (from: number): THREE.Vector3[] => Array.from({ length: SIDE_STEPS + 1 }, (_, k) => edge[(from + k) % edge.length] ?? new THREE.Vector3());
    const O = new THREE.Vector3();
    b.planar([...run(0).map((q): V2 => [-q.z, q.y]), [-s, s]], [], O.clone().setX(s), Z.clone().negate(), Y);
    b.planar([...run(SIDE_STEPS).map((q): V2 => [q.z, q.x]), [s, s]], [], O.clone().setY(s), Z, X);
    b.planar([...run(2 * SIDE_STEPS).map((q): V2 => [q.x, q.y]), [s, s]], [], O.clone().setZ(s), X, Y);
  });
}

/** The pendentives, their panels and the ring of one bay; the origin is the bay's middle at the arches' centres. */
const crown = lazy(() => {
  const p = new Painted();
  for (let k = 0; k < 4; k++) p.turned(new THREE.Matrix4().makeRotationY((k * Math.PI) / 2), () => { pendentive(p); });
  ring(p);
  return p.build();
});

/** The shell's curve: its height over the ring's top at radius `r`. */
const shellY = (r: number): number => SHELL.y + Math.sqrt(SHELL.r * SHELL.r - r * r) - RING_TOP;
/** The height of the eyes' glass. */
export const eyeGlassY = (): number => SPRING + RING_TOP + shellY(SHELL_END) + GLASS.up;
/**
 * The masonry round a shell and its ring, over the pendentives and the arches, measured from the ring's top. Along the hall it goes on into the next bay's
 * toward the middle, and outward to the end arches' backs, a little farther at its top. Across, it covers the front of the vaults' masonry
 * (./hall-vaults.ts). Then its foot, its top, and the steps of its edge inside the ring. A hollow there would tell the light that is traced of the dark in it.
 */
const SLAB = { inward: -8.72, outward: [8.6, 8.68], z: 8.2, low: -0.985, high: 1.5, ring: 7.6, steps: 16 } as const;

/**
 * The saucer from its springing at y = 0 to the band round the eye, turned in one piece. Its back is a flat bed of masonry, not the thin tiles that stand there, in a lower slab
 * that covers the bay: nobody sees them, and the light that is traced in the glazed roof space would show through a thin shell. The bed lies more than half a
 * step of the light's coarser grid over the eye's edge, so that a probe in the masonry beside it finds its way out into the hall and not up there.
 */
const shell = lazy(() => {
  const b = new MeshBuilder();
  const steps = 6;
  const inner = Array.from({ length: steps + 1 }, (_, k): V2 => {
    const r = SHELL_END + (SHELL.from - SHELL_END) * (k / steps);
    return [r, k === steps ? 0 : shellY(r)];
  });
  const [bed, out, lid] = [shellY(SHELL_END) + 0.8, SHELL.from + 0.35, shellY(SHELL_END) + 0.01];
  latheInto(b, { points: [[EYE + 0.06, lid], [SHELL_END, lid], ...inner, [out, 0], [out, bed], [EYE + 0.06, bed]], closed: true }, { segments: ROUND });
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
 * What the eye is made of (interior-images.md #161): pale glass in eight parts round a disc of a third of its radius, held by flat ribs with a stepped edge and one
 * ring of dark bronze, and round its edge forty frosted lamps, five to a part (./lamps.ts). `up` is the pane's height over the shell's end and `pane` its radius, inside the
 * band; `ring` is the middle ring's radius, and `wide` and `deep` are the bars'.
 */
const GLASS = { up: -0.045, pane: EYE + 0.05, ribs: 8, ring: 0.895, wide: 0.19, deep: 0.1 } as const;

/** The pane, flat at y = 0, its uv metres from the middle for ./hall-finish.ts `eyeGlass`. */
const pane = lazy(() => {
  const b = new MeshBuilder();
  b.polygon(Array.from({ length: 24 }, (_, k) => new THREE.Vector3(GLASS.pane * Math.cos((k * Math.PI) / 12), 0, GLASS.pane * Math.sin((k * Math.PI) / 12))));
  const g = sheet(b.build());
  const [spot, uv] = [g.getAttribute('position'), g.getAttribute('uv')];
  for (let k = 0; k < uv.count; k++) uv.setXY(k, spot.getX(k), spot.getZ(k));
  return g;
});

/** The bars under the pane at y = 0, a finger's breadth through it, and the lamps. The ribs end inside the ring and inside the band. */
const bars = lazy(() => {
  const f = new Fittings();
  const { ribs, ring: r, wide, deep } = GLASS;
  const [top, edge] = [0.01, EYE + 0.02];
  f.plain('#4a3c2c', { rough: 0.55 }, (b) => {
    for (let k = 0; k < ribs; k++) {
      const mark = b.vertexCount;
      b.box([r, -deep, -wide * 0.32], [edge, -deep * 0.5, wide * 0.32], ['-x', '+x']);
      b.box([r, -deep * 0.5, -wide / 2], [edge, top, wide / 2], ['-x', '+x']);
      b.transform(mark, new THREE.Matrix4().makeRotationY(((k + 0.5) * 2 * Math.PI) / ribs));
    }
    const h = wide / 2;
    latheInto(b, { points: [[r - h, top], [r - h, -deep * 0.6], [r - h * 0.6, -deep], [r + h * 0.6, -deep], [r + h, -deep * 0.6], [r + h, top]], closed: true }, { segments: 24 });
  });
  const lamp = part((b) => { latheInto(b, { points: [[0, -0.24], [0.108, -0.18], [0.108, -0.06], [0, 0]], closed: false }, { segments: 6 }); });
  f.glow('#fff4de', 0.9, (b) => {
    for (let k = 0; k < GLOBES.round; k++) b.append(lamp, new THREE.Matrix4().makeRotationY(((k + 0.5) / GLOBES.round) * 2 * Math.PI).multiply(new THREE.Matrix4().makeTranslation(GLOBES.r, -0.01, 0)));
  });
  return f.build();
});

/**
 * The broad level band round the eye (interior-images.md #161), hung from the shell's end at y = 0: from its outer edge in, a row of leaves, a field of Greek
 * fret with a flower at every rib (LPC77 p. 4 names both), a plain field, a small rope and the moulding that the glass lies in. ./hall-finish.ts carves
 * the leaves and the fret where v says; u counts the fret's `FRET_CELLS` round it. The profile is (out from `r`, down).
 */
const WREATH = { r: EYE - 0.02, wide: 0.93, leaves: [0.795, 0.895], fret: [0.355, 0.735] } as const;
const wreath = lazy(() => {
  const b = new MeshBuilder();
  const { r, wide, leaves: [l0, l1], fret: [f0, f1] } = WREATH;
  const points: V2[] = [
    [wide, 0.03], [wide, 0.17], [0.905, 0.2], [l1, 0.212], [0.845, 0.24], [l0, 0.212], [0.785, 0.202], [f1 + 0.01, 0.2], [f1, 0.198], [f0, 0.192], [f0 - 0.01, 0.2],
    [0.185, 0.2], [0.157, 0.225], [0.13, 0.2], [0.115, 0.165], [0.06, 0.15], [0.03, 0.11], [0, 0.1], [0, -0.03],
  ];
  const [v0, v1] = ARCH_FACE.carved;
  // From the glass out v only falls, from the fret's range to the carving's, so that no fillet between them shows a sliver of either.
  const v = (d: number): number => (d <= f1 ? FRET[1] - ((d - f0) / (f1 - f0)) * (FRET[1] - FRET[0]) : d < l0 ? 1.5 : d <= l1 ? v1 - ((d - l0) / (l1 - l0)) * (v1 - v0) : ARCH_FACE.plainTo + 0.01);
  archSweep(b, { points, closed: true }, { inner: [r, r], outer: [r + wide, r + wide] }, wide, 48, { from: 0, to: 2 * Math.PI, stones: FRET_CELLS / 2, v });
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
      const eye = SPRING + RING_TOP + shellY(SHELL_END);
      for (const bay of BAYS) {
        const place = (y: number): THREE.Matrix4 => scaled(bay.x, y, NAVE_MID_Z, bay.half / S, 1, NAVE_HALF / S);
        kit.add(crown(), hall.olive, place(SPRING));
        kit.add(shell(), hall.dome, place(SPRING + RING_TOP).multiply(new THREE.Matrix4().makeRotationY(bay.x < 0 ? Math.PI : 0)));
        kit.add(wreath(), hall.arch, place(eye));
        kit.add(bars(), print, place(eye + GLASS.up));
        kit.add(pane(), hall.oculus, place(eye + GLASS.up));
      }
    },
  },
];
