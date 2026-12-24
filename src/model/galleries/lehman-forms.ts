/**
 * Forms of the Lehman Wing's records, each in the unit box of ../collection/kinds.ts (front toward +Z, standing on Y = 0) and finished by
 * ../roche-south/lehman-finish.ts: painted dishes, glasses, a flask, a drinking horn, a trilobed cistern and a round mirror; the chests, the table, the
 * credenza and the tabernacle frames; old picture frames shown empty; tapestries; and the court's fountain. Read by eye from the records' pages on
 * metmuseum.org (docs/research/interior-images.md #172); each is a plain form of the right kind and no copy.
 */
import { BufferAttribute, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { MAIN_FLOOR_Y } from '../frame.js';
import { lathe, MeshBuilder } from '../lib/index.js';
import { skin } from '../roche-south/lehman-finish.js';
import { FACE, Fit } from '../roche-south/lehman-fit.js';
import { balusterTable, chest, credenza, WALNUT, type Spot } from '../roche-south/lehman-forms.js';
import { pictureFrame, type FrameStyle } from '../roche-south/lehman-frames.js';
import { panel, turned } from '../roche-south/lehman-joinery.js';
import { Run, type Skin } from '../roche-south/lehman-run.js';
import type { P2 } from '../roche-south/poly.js';

const once = <T>(make: () => T): (() => T) => {
  let made: T | undefined;
  return () => (made ??= make());
};

/** Fits a form to the unit box: its middle on the axis, its foot on Y = 0. */
function boxed(g: BufferGeometry): BufferGeometry {
  if (!g.boundingBox) g.computeBoundingBox();
  const box = g.boundingBox;
  if (!box) throw new Error('lehman-forms.ts: a form without bounds');
  const { x: w, y: h, z: d } = box.getSize(new Vector3());
  const middle = box.getCenter(new Vector3());
  const [at, face] = [g.getAttribute('position').array, g.getAttribute('normal').array];
  for (let i = 0; i < at.length; i += 3) {
    at[i] = ((at[i] ?? 0) - middle.x) / w;
    at[i + 1] = ((at[i + 1] ?? 0) - box.min.y) / h;
    at[i + 2] = ((at[i + 2] ?? 0) - middle.z) / d;
    // What is stretched one way turns its faces the other.
    const x = (face[i] ?? 0) * w;
    const y = (face[i + 1] ?? 0) * h;
    const z = (face[i + 2] ?? 0) * d;
    const l = Math.sqrt(x * x + y * y + z * z) || 1;
    face[i] = x / l;
    face[i + 1] = y / l;
    face[i + 2] = z / l;
  }
  g.computeBoundingBox();
  return g;
}

/** Gives a plain geometry the fit-out's attributes: one finish, or each point's, and its place on it. */
function dressed(g: BufferGeometry, given: Skin | ((x: number, y: number, z: number) => Skin), place: (x: number, y: number, z: number) => P2): BufferGeometry {
  const at = g.getAttribute('position');
  const n = at.count;
  const [colour, make] = [new Float32Array(n * 3), new Float32Array(n * 4)];
  for (let i = 0; i < n; i++) {
    const x = at.getX(i);
    const y = at.getY(i);
    const z = at.getZ(i);
    const own = typeof given === 'function' ? given(x, y, z) : given;
    const where = place(x, y, z);
    colour[3 * i] = own.rgb[0];
    colour[3 * i + 1] = own.rgb[1];
    colour[3 * i + 2] = own.rgb[2];
    make[4 * i] = own.code;
    make[4 * i + 1] = where[0];
    make[4 * i + 2] = where[1];
    make[4 * i + 3] = own.seed ?? 0;
  }
  g.setAttribute('color', new BufferAttribute(colour, 3));
  g.setAttribute('make', new BufferAttribute(make, 4));
  for (const lamp of ['lampA', 'lampB']) g.setAttribute(lamp, new BufferAttribute(new Float32Array(n * 4), 4));
  g.setAttribute('inward', new BufferAttribute(new Float32Array(n * 2), 2));
  g.deleteAttribute('uv');
  return g;
}

const round = (points: [number, number][], own: Skin, segments = 12): (() => BufferGeometry) =>
  once(() => dressed(lathe({ closed: false, points }, { segments }), own, (x, y, z) => [Math.atan2(x, z), y]));

const clear = skin('glass', '#cfcaba', 0);
const gilded = skin('glass', '#cfcaba', 1);
export const goblet = round([[0, 0], [0.38, 0], [0.36, 0.03], [0.09, 0.09], [0.05, 0.2], [0.12, 0.3], [0.05, 0.4], [0.09, 0.47], [0.36, 0.58], [0.48, 0.78], [0.5, 1], [0.46, 1], [0.42, 0.78], [0, 0.55]], gilded);
export const coveredGoblet = round([[0, 0], [0.4, 0], [0.38, 0.025], [0.09, 0.08], [0.05, 0.16], [0.13, 0.24], [0.05, 0.32], [0.34, 0.42], [0.47, 0.54], [0.5, 0.64], [0.42, 0.72], [0.17, 0.8], [0.05, 0.85], [0.1, 0.91], [0.03, 0.97], [0, 1]], clear);
export const flask = once(() => {
  const g = lathe({ closed: false, points: [[0, 0], [0.26, 0], [0.24, 0.05], [0.1, 0.1], [0.32, 0.2], [0.49, 0.38], [0.5, 0.48], [0.4, 0.66], [0.17, 0.77], [0.09, 0.86], [0.1, 0.95], [0.15, 1], [0, 1]] }, { segments: 12 });
  return boxed(dressed(g, gilded, (x, y, z) => [Math.atan2(x, z), y]));
});

/** A horn that curls up from its tip to an open mouth. */
export const horn = once(() => {
  const b = new MeshBuilder();
  const rings = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8;
    const a = -1.9 + 2.35 * t;
    const [cx, cy, r] = [0.34 * Math.sin(a) - 0.02, 0.62 - 0.38 * Math.cos(a) * (1 - 0.25 * t), 0.025 + 0.15 * t ** 1.3];
    const [tx, ty] = [Math.cos(a), Math.sin(a)];
    return Array.from({ length: 10 }, (_, k) => {
      const q = (k * Math.PI) / 5;
      return new Vector3(cx - ty * Math.cos(q) * r, cy + tx * Math.cos(q) * r, Math.sin(q) * r);
    });
  });
  b.grid(rings, { wrapU: true });
  b.polygon([...(rings[0] ?? [])].reverse());
  b.polygon(rings.at(-1) ?? []);
  return boxed(dressed(b.build(), clear, (x, y) => [x, y]));
});

/** A dish standing upright, its face forward, placed from its middle. */
export const dishForm = once(() => {
  const g = lathe({ closed: false, points: [[0, 0], [0.32, 0], [0.5, 0.8], [0.5, 1], [0.33, 0.36], [0, 0.3]] }, { segments: 18 });
  g.rotateX(Math.PI / 2);
  return boxed(dressed(boxed(g), skin('maiolica', '#c8bd96', 0), (x, y) => [x, y - 0.5]));
});

/** A basin of three lobes on a moulded foot. */
export const cistern = once(() => {
  const b = new MeshBuilder();
  const n = 24;
  const ring = (r: number, y: number): Vector3[] => Array.from({ length: n }, (_, k) => {
    const a = (k / n) * 2 * Math.PI;
    const lobe = 0.8 + 0.2 * Math.abs(Math.cos(1.5 * a));
    return new Vector3(Math.cos(a) * r * lobe, y, -Math.sin(a) * r * lobe);
  });
  const rings = [ring(0.3, 0), ring(0.3, 0.12), ring(0.22, 0.22), ring(0.42, 0.42), ring(0.47, 0.85), ring(0.5, 0.95), ring(0.5, 1), ring(0.45, 1), ring(0.41, 0.6), ring(0.2, 0.42)];
  b.grid(rings, { wrapU: true });
  b.polygon([...(rings[0] ?? [])].reverse());
  b.polygon(rings.at(-1) ?? []);
  return boxed(dressed(b.build(), skin('maiolica', '#c8bd96', 1), (x, y, z) => [Math.atan2(x, z), y]));
});

/** A woman seated on her heels, wrapped in coils, her hands on her thighs and a disc at her brow: the two bronzes of the court (830453, 830456). */
export const seatedForm = once(() => {
  const b = new MeshBuilder();
  const ellipse = (y: number, z: number, rx: number, rz: number, n = 10): Vector3[] => Array.from({ length: n }, (_, k) => {
    const a = (k / n) * 2 * Math.PI;
    return new Vector3(Math.sin(a) * rx, y, z + Math.cos(a) * rz);
  });
  const loft = (rings: Vector3[][]): void => {
    b.grid(rings, { wrapU: true });
    b.polygon([...(rings[0] ?? [])].reverse());
    b.polygon(rings.at(-1) ?? []);
  };
  loft(([
    [0, 0, 0.4, 0.53], [0.12, 0, 0.425, 0.56], [0.3, 0.02, 0.4, 0.51], [0.43, -0.07, 0.33, 0.38], [0.54, -0.17, 0.265, 0.25], [0.78, -0.2, 0.185, 0.145], [1.02, -0.19, 0.225, 0.17],
    [1.25, -0.2, 0.275, 0.135], [1.34, -0.2, 0.19, 0.1], [1.42, -0.19, 0.075, 0.075], [1.55, -0.17, 0.072, 0.078], [1.62, -0.14, 0.09, 0.115], [1.76, -0.14, 0.108, 0.135], [1.9, -0.16, 0.088, 0.115], [2, -0.17, 0.03, 0.04],
  ] as const).map(([y, z, rx, rz]) => ellipse(y, z, rx, rz)));
  for (const side of [-1, 1]) {
    // Shoulder, elbow, wrist and hand, in four-sided sections.
    const arm = ([[0.245, 1.26, -0.2, 0.062], [0.345, 0.88, -0.13, 0.05], [0.255, 0.6, 0.08, 0.04], [0.2, 0.46, 0.27, 0.03]] as const).map(([x, y, z, r]) =>
      [[-1, 0.7], [1, 0.7], [1, -0.7], [-1, -0.7]].map(([u = 0, v = 0]) => new Vector3(side * x + u * r, y + v * r * 0.7, z + v * r)));
    loft(arm.reverse());
  }
  const disc = lathe({ closed: false, points: [[0, 0], [0.15, 0], [0.15, 0.02], [0, 0.03]] }, { segments: 14 });
  disc.rotateX(Math.PI / 2 - 0.12).translate(0, 1.84, -0.03);
  b.append(disc);
  return boxed(dressed(b.build(), skin('bronze', '#6f5434', 5), (x, y, z) => [Math.atan2(x, z) * 0.3, y]));
});

/** A convex mirror, dim with age, in a round gilt frame, its back to the wall. */
export const mirror = once(() => {
  const g = lathe({ closed: false, points: [[0, 0], [0.5, 0], [0.5, 0.35], [0.47, 0.7], [0.42, 0.55], [0.38, 0.8], [0.35, 0.45], [0.2, 0.6], [0, 0.66]] }, { segments: 20 });
  g.rotateX(Math.PI / 2);
  const [gold, glass] = [skin('gilt', '#c0904a', 1), skin('bronze', '#a9aba6', 2)];
  return boxed(dressed(g, (x, y, z) => (Math.hypot(x, y) < 0.351 && z > 0.4 ? glass : gold), (x, y) => [x, y]));
});

/** A piece built in metres against a run: its back at z = 0, its front toward +Z. Finishes read heights from the main floor. */
const Y0 = MAIN_FLOOR_Y;
const alone = (w: number, d: number, make: (fit: Fit, spot: Spot) => void): (() => BufferGeometry) => once(() => {
  const fit = new Fit();
  make(fit, { run: new Run([-w / 2, 0], [w / 2, 0]), s0: 0, s1: w, back: 0, front: d, y0: Y0 });
  return boxed(fit.build());
});

export const chestForm = alone(1.8, 0.6, (fit, spot) => { chest(fit, spot, 0.768, WALNUT, 1); });
export const tableForm = alone(1.841, 1.156, (fit, spot) => { balusterTable(fit, spot, 0.743, skin('wood', '#6b4229', 2)); });
export const credenzaForm = alone(3.569, 0.832, (fit, spot) => { credenza(fit, spot, 1.207, skin('wood', '#6b4429', 1), skin('wood', '#2b211b', 3), 3, 0.42); });

const wood = skin('wood', '#5e3f29', 21);
const carved = skin('ornament', '#7a5434', 0);
/** A small tabernacle: a scrolled foot, two pilasters round a dark field, an entablature and an arched pediment. Against a wall, or in a case. */
export const tabernacleForm = alone(0.37, 0.07, (fit, { run, s0, s1, front, y0 }) => {
  const y = (v: number): number => y0 + v;
  const all = FACE.front | FACE.back | FACE.left | FACE.right | FACE.top | FACE.bottom;
  fit.box(run, s0 + 0.08, s1 - 0.08, y(0), y(0.05), 0, front * 0.5, carved, all);
  fit.box(run, s0 + 0.03, s1 - 0.03, y(0.05), y(0.11), 0, front * 0.7, wood, all);
  fit.box(run, s0, s1, y(0.11), y(0.15), 0, front, wood, all);
  fit.box(run, s0 + 0.02, s1 - 0.02, y(0.15), y(0.52), 0, 0.02, skin('paint', '#26211d'), all);
  for (const s of [s0 + 0.02, s1 - 0.068]) {
    fit.box(run, s, s + 0.048, y(0.15), y(0.52), 0.02, front * 0.75, skin('fluted', '#5e3f29', 2), FACE.front | FACE.left | FACE.right | FACE.top | FACE.bottom);
  }
  fit.box(run, s0 + 0.01, s1 - 0.01, y(0.52), y(0.575), 0, front * 0.85, carved, all);
  fit.box(run, s0, s1, y(0.575), y(0.605), 0, front, wood, all);
  // The arched pediment, in strips up its curve.
  const n = 8;
  const m = (s0 + s1) / 2;
  const arc = (k: number): P2 => [m - Math.cos((k * Math.PI) / n) * (s1 - s0) * 0.5, y(0.605) + Math.sin((k * Math.PI) / n) * 0.145];
  const [f, foot] = [front * 0.8, y(0.605)];
  for (let k = 0; k < n; k++) {
    const [p, q] = [arc(k), arc(k + 1)];
    const place = (v: P2): P2 => [v[0], v[1] - foot];
    fit.quad(run.at(p[0], foot, f), run.at(q[0], foot, f), run.at(q[0], q[1], f), run.at(p[0], p[1], f), wood, [p[0], 0], [q[0], 0], place(q), place(p));
    fit.quad(run.at(q[0], foot, 0), run.at(p[0], foot, 0), run.at(p[0], p[1], 0), run.at(q[0], q[1], 0), wood, [q[0], 0], [p[0], 0], place(p), place(q));
    fit.quad(run.at(p[0], p[1], f), run.at(q[0], q[1], f), run.at(q[0], q[1], 0), run.at(p[0], p[1], 0), carved, [p[0], 0], [q[0], 0], [q[0], 0.05], [p[0], 0.05]);
    fit.quad(run.at(p[0], foot, 0), run.at(q[0], foot, 0), run.at(q[0], foot, f), run.at(p[0], foot, f), wood, [p[0], 0], [q[0], 0], [q[0], 0.05], [p[0], 0.05]);
  }
});

/** Old frames shown empty, their backs on the wall. */
const frame = (style: FrameStyle): (() => BufferGeometry) => once(() => {
  const fit = new Fit();
  const [w, h, border] = [1, 1.2, 0.165];
  pictureFrame(fit, new Run([-1, 0], [1, 0]), { s: 1, y: Y0 + h / 2, w: w - 2 * border, h: h - 2 * border, border: [border, border], lip: 0.03, style });
  return boxed(fit.build());
});
export const italianFrame = frame('cassetta');
export const leafFrame = frame('pierced');

/** A tapestry: woven cloth on the wall, its figures and its border drawn by the finish. */
export const tapestryForm = alone(3.47, 0.03, (fit, { run, s0, s1, front, y0 }) => {
  const [w, h] = [s1 - s0, 3.4];
  panel(fit, run, [s0, s1, y0, y0 + h], front, { s: (s0 + s1) / 2, y: y0 + h / 2, w, h }, skin('tapestry', '#7d6b57', 2));
  fit.box(run, s0, s1, y0, y0 + h, 0, front, skin('cloth', '#4a4034'), FACE.back | FACE.left | FACE.right | FACE.top | FACE.bottom);
});

/** A canvas whose record has no picture, painted broadly by its finish (../roche-south/lehman-painted.ts); each instance's tint picks what is on it. */
export const toneForm = alone(1, 0.05, (fit, { run, s1, front, y0 }) => {
  const own = skin('canvas', '#bcbcbc');
  fit.quad(run.at(0, y0, front), run.at(s1, y0, front), run.at(s1, y0 + 1, front), run.at(0, y0 + 1, front), own, [-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]);
  fit.box(run, 0, s1, y0, y0 + 1, 0, front, skin('paint', '#26211c'), FACE.back | FACE.left | FACE.right | FACE.top | FACE.bottom);
});

/** The marble fountain of the Pazzi (198997): a baluster foot, a wide basin with a moulded lip and a small spout in its middle, 1.7 m across. */
export const fountainForm = alone(1.695, 1.695, (fit, { run, s1, front, y0 }) => {
  const marble = skin('marble', '#cfc6b5', 1);
  const cut = skin('fluted', '#c8bfae', 2);
  const lift = (points: readonly P2[]): P2[] => points.map(([r, y]) => [r, y0 + y]);
  const full = [-Math.PI, Math.PI] as const;
  const [s, d] = [s1 / 2, front / 2];
  turned(fit, run, s, d, lift([[0.46, 0], [0.46, 0.08], [0.4, 0.1], [0.37, 0.16], [0.2, 0.2], [0.17, 0.27], [0.25, 0.42], [0.22, 0.52], [0.15, 0.57], [0.19, 0.61]]), 14, (i) => (i > 3 && i < 7 ? cut : marble), ...full);
  turned(fit, run, s, d, lift([[0.19, 0.61], [0.5, 0.67], [0.76, 0.78], [0.8475, 0.86], [0.8475, 0.93], [0.79, 0.93], [0.73, 0.85], [0.45, 0.76], [0.1, 0.73]]), 20, (i) => (i === 1 ? cut : marble), ...full);
  turned(fit, run, s, d, lift([[0.1, 0.73], [0.06, 0.84], [0.13, 0.96], [0.05, 1.04], [0.07, 1.1], [0.001, 1.156]]), 8, marble, ...full);
});
