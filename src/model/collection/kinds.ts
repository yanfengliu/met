/**
 * The placeholder forms of the collection (docs/design/spec.md, Collection): one unit geometry per form, each filling the box X −0.5..0.5 (across),
 * Y 0..1 (up), Z −0.5..0.5 (front to back, front toward +Z) and centred in X and Z, so a piece's matrix scales it to the object's real width, height and
 * depth and its translation is its base centre. Shared by every artwork of the form (one instanced mesh per form and step, whatever the colours:
 * src/model/collection/material.ts colours each instance). Built once, on first use; never mutate them.
 * Forms: a standing figure (statues, armours), a group (a figure with a smaller one beside it: wider than a single figure), a recumbent figure
 * (a sphinx, a crab: longer than high), a bust, a jar and a dish (vessels), a slab
 * (reliefs, panels, shields), a block (capitals, chests: the `plinth` kind), a canvas (a painting's surface, its front face at Z = +0.5), and the unit
 * box the plinths, vitrines and frames are made of.
 */
import { Matrix4, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { lathe, MeshBuilder } from '../lib/index.js';
import type { V2 } from '../lib/index.js';
import { portraitBust } from './portrait.js';

const lazy = <T>(make: () => T): (() => T) => {
  let value: T | undefined;
  return () => (value ??= make());
};

const SEGMENTS = 16;

/**
 * A body of revolution from an open profile (radius, height) that starts and ends on the axis; its widest radius is 0.5. A thrown pot has no edge round its
 * belly, so only the sharp turns at foot and lip stay sharp.
 */
const turned = (points: readonly V2[]): BufferGeometry => lathe({ closed: false, points }, { segments: SEGMENTS, profileCreaseDeg: 52 });

/** Height, centre in plan, half width and half depth. The smaller
 * gallery silhouettes have a weight-bearing and a free side. A strip
 * of narrower faces runs down the front, modelling the brow, nose
 * and folded robe without spending the same number on the smooth back. */
type Section = readonly [number, number, number, number, number];
const drape: Section[] = [
  [0,    0,     .03,  .382, .373],
  [.045,-.02,   .021, .329, .326],
  [.27,  .007,  .083, .247, .282],
  [.46, -.047, -.03,  .31,  .297],
  [.584,-.014,  .014, .24,  .241],
  [.71,  .04,   .029, .307, .287],
  [.779, .038, -.005, .322, .222],
  [.811, .018, -.021, .204, .179],
  [.858, .013,  .017, .098, .121],
  [.88,  .057,  .087, .139, .178],
  [.908, .047,  .066, .159, .201],
  [.953, .05,   .047, .184, .244],
  [.99,  .03,   .016, .122, .143],
  [1,    .025,  .016, .04,  .062],
];

const sleeve: Section[] = [
  [.383,-.287, .155, .027, .038],
  [.441,-.367, .16,  .069, .09],
  [.51, -.392, .117, .049, .064],
  [.626,-.375,-.032, .094, .118],
  [.754,-.282,-.005, .128, .17],
  [.795,-.227, .012, .085, .112],
];

const fold: Section[] = [
  [.548, .365, .116, .053, .06],
  [.617, .387, .092, .107, .143],
  [.753, .315, .012, .138, .174],
  [.804, .246, .005, .086, .093],
];

const hand: Section[] = [
  [.558, .362, .15, .033, .038],
  [.617, .309, .23, .095, .115],
  [.703, .14, .329, .069, .066],
  [.747, .032, .31, .097, .078],
  [.771,-.031, .257, .035, .052],
];

function loft(b: MeshBuilder, shape: Section[], smaller: boolean): void {
  const count = shape === drape ? 7 : 5;
  const rows = shape.map(([y, cx, cz, rx, rz]) => Array.from({ length: count }, (_, i) => {
    const a = (2 * Math.PI * i) / count;
    const face = shape === drape && y >= .876;
    const angle = face ? a - .4 * Math.sin(a) + (smaller ? -.34 : .22) : a;
    let z = cz + Math.cos(angle) * rz;
    if (face && i === 0) z += y === .908 ? .038 : y === .88 ? .012 : 0;
    if (shape === drape && y <= .46 && i === 0) z -= y === 0 ? .056 : .094;
    if (shape === drape && y <= .27 && i === 1) z += y === 0 ? .036 : .091;
    const x = cx + Math.sin(angle) * rx;
    const shoulder = shape === drape ? .029 * x * Math.max(0, 1 - Math.abs(y - .779) / .098) : 0;
    if (smaller) {
      if (shape === hand || shape === fold) return new Vector3(x, y - Math.max(0, .754 - y) * .45, z);
      if (face) return new Vector3(x - .052, y - .01 * Math.sin(a) * (1 - y), z);
    }
    return new Vector3(x, y + shoulder, z);
  }));
  const lower = rows[0], upper = rows.at(-1);
  if (!lower || !upper) throw new Error('Missing figure rings');
  b.grid(rows, { wrapU: true, flattest: true });
  b.polygon([...lower].reverse());
  b.polygon(upper);
}

const figure = (smaller: boolean) => lazy(() => {
  const b = new MeshBuilder();
  for (const part of [drape, sleeve, fold, hand]) loft(b, part, smaller);
  return b.build();
});

const drapedFigure = figure(false), companion = figure(true);

function body(builder: MeshBuilder, at: Matrix4): void {
  builder.append(drapedFigure(), at);
}

/** A single figure on a thin stone octagon. */
export const standingFigure = lazy(() => {
  const b = new MeshBuilder();
  const corner = .5 * Math.tan(Math.PI / 8);
  const edge = [corner, .5, .5, corner, -corner, -.5, -.5, -corner];
  const ring = (y: number) => edge.map((x, i) => new Vector3(x, y, edge[(i + 2) % 8]));
  const foot = ring(0), seat = ring(.03);
  b.grid([foot, seat], { wrapU: true, flat: true });
  b.polygon(foot.reverse());
  b.polygon(seat);
  body(b, new Matrix4().makeTranslation(0, 0.03, 0).multiply(new Matrix4().makeScale(1, 0.97, 1)));
  return b.build();
});

/** A group, wider than a single figure: a taller figure and a smaller one beside it, a little forward, on one base. */
export const figureGroup = lazy(() => {
  const b = new MeshBuilder();
  b.box([-0.5, 0, -0.5], [0.5, 0.04, 0.5]);
  // The two robes overlap at the centre, with the smaller figure a step in front.
  body(b, new Matrix4().makeTranslation(-0.13, 0.04, -0.05).multiply(new Matrix4().makeScale(0.62, 0.96, 1.1)));
  b.append(companion(), new Matrix4().makeTranslation(0.236, 0.04, 0.102).multiply(new Matrix4().makeScale(0.414, 0.562, 0.86)));
  return b.build();
});

/** A recumbent figure, longest front to back: a base, a long body, forelegs reaching forward and a raised head and chest at the front (+Z). */
export const recumbentFigure = lazy(() => {
  const b = new MeshBuilder();
  b.box([-0.5, 0, -0.5], [0.5, 0.08, 0.5]);
  const body = turned([
    [0, 0],
    [0.24, 0.02],
    [0.3, 0.2],
    [0.3, 0.55],
    [0.22, 0.72],
    [0, 0.75],
  ]);
  // The body lies along Z from −0.48 to 0.27, its axis 0.36 up; scaled to 0.84 across and 0.5 high.
  b.append(body, new Matrix4().makeTranslation(0, 0.33, -0.48).multiply(new Matrix4().makeRotationX(Math.PI / 2)).multiply(new Matrix4().makeScale(1.4, 1, 0.85)));
  b.box([-0.32, 0.08, 0.12], [-0.14, 0.2, 0.5]);
  b.box([0.14, 0.08, 0.12], [0.32, 0.2, 0.5]);
  b.append(
    turned([
      [0, 0],
      [0.18, 0.04],
      [0.22, 0.2],
      [0.17, 0.38],
      [0, 0.42],
    ]),
    new Matrix4().makeTranslation(0, 0.58, 0.24),
  );
  return b.build();
});

/** A bust on a short socle: head, neck and draped chest (portrait.ts). */
export const bust = lazy(portraitBust);

/** A jar or vase: foot, swelling body, shoulder, neck and lip. */
export const jar = lazy(() =>
  turned([
    [0, 0],
    [0.3, 0],
    [0.3, 0.04],
    [0.27, 0.08],
    [0.43, 0.23],
    [0.5, 0.42],
    [0.46, 0.61],
    [0.32, 0.77],
    [0.17, 0.86],
    [0.19, 0.96],
    [0.24, 1],
    [0, 0.97],
  ]),
);

/** A dish or plate: a low foot and a wide shallow bowl, open on top. */
const dished = (foot: readonly V2[]) => lazy(() =>
  turned([
    ...foot,
    [0.3, 0],
    [0.3, 0.18],
    [0.47, 0.75],
    [0.5, 1],
    [0.45, 0.92],
    [0.3, 0.4],
    [0, 0.34],
  ]),
);
/** Lying on its deck it never shows its underside, so its foot is flat. */
export const dish = dished([[0, 0]]);
/** Stood on its edge it shows the ring of its foot. */
export const ringedDish = dished([[0, 0.12], [0.24, 0.12], [0.26, 0]]);

/** A relief or panel: a back slab and a raised field on its front. */
export const slab = lazy(() => {
  const b = new MeshBuilder();
  b.box([-0.5, 0, -0.5], [0.5, 1, 0.1]);
  b.box([-0.43, 0.07, 0.1], [0.43, 0.93, 0.5], ['-z']);
  return b.build();
});

/** A block: a box with a narrower top course, for capitals, chests and other box-like objects. */
export const block = lazy(() => {
  const b = new MeshBuilder();
  b.box([-0.5, 0, -0.5], [0.5, 0.9, 0.5]);
  b.box([-0.46, 0.9, -0.46], [0.46, 1, 0.46]);
  return b.build();
});

/** A painting's surface on its stretcher: a thin box whose front face, at Z = +0.5, carries the painting's colour grid. */
export const canvas = lazy(() => {
  const b = new MeshBuilder();
  b.box([-0.5, 0, -0.5], [0.5, 1, 0.5]);
  return b.build();
});

/** The unit box: plinths, vitrine bases and glass, and the four bars of a frame. */
export const unitBox = lazy(() => {
  const b = new MeshBuilder();
  b.box([-0.5, 0, -0.5], [0.5, 1, 0.5]);
  return b.build();
});
