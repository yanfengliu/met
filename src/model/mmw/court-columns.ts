/**
 * Stone columns of the two courts (interior-images.md #P6, #25, #26 and #P7). Both orders are fluted on the court side,
 * including the upper Ionic order of the Roman court and the Ionic pairs under the armour galleries' balconies.
 *
 * Work in lower shaft diameters, with the origin at the foot and the Ionic volutes facing ±Z. A single skin runs from
 * the plinth over the Attic base, shaft and astragal to the capital. Each arris meets a vertex of the turning at each end.
 * There is no cylinder behind the flutes and no separate closed sleeves through the shaft.
 */
import { Matrix4, Vector3, type BufferGeometry } from 'three';

import { MeshBuilder, ORDER_PROPORTIONS, type V2 } from '../lib/index.js';
import { cached } from '../lib/cache.js';
import { ionicCapitalInto } from '../lib/capital-classic.js';
import { latheInto } from '../lib/sweep.js';

type Order = 'peristyle' | 'upper' | 'armour';
/** Where the shaft leaves the splay over its base, and its radius at the neck. The Roman court's Doric measures 0.81 m at the foot and 0.72 at the neck (#113). */
const FOOT: Record<Order, number> = { peristyle: 0.68, upper: 0.57, armour: 0.57 };
const TOP_RADIUS: Record<Order, number> = { peristyle: 0.444, upper: 5 / 12, armour: 5 / 12 };
const NECK = 0.11;
/** The Roman court's plinth: half its side and its height (#113: 1.16 m square and 0.22 high). */
const PLINTH = { half: 0.716, height: 0.272 } as const;

/** The lower torus, scotia and top roll above the square plinth, and the splay into the foot of the shaft. */
function base(b: MeshBuilder, sides: number, order: Order): void {
  const foot = FOOT[order];
  if (order === 'peristyle') {
    // Its bases stand at the visitors' knees: twice as many sides as the shaft has flutes, every second one under an arris.
    const { half, height: p } = PLINTH;
    b.box([-half, 0, -half], [half, p, half]);
    const points: readonly V2[] = [
      [0, p], [0.66, p], [0.705, p + 0.033], [0.705, p + 0.095], [0.655, p + 0.128], [0.622, p + 0.128], [0.622, p + 0.146],
      [0.576, p + 0.176], [0.602, p + 0.222], [0.602, p + 0.238], [0.638, p + 0.258], [0.638, p + 0.303],
      [0.566, p + 0.322], [0.566, p + 0.341], [0.5, foot],
    ];
    latheInto(b, { points, closed: false }, { segments: sides * 2, profileCreaseDeg: 62 });
    return;
  }
  const p = 1 / 6;
  b.box([-0.75, 0, -0.75], [0.75, p, 0.75]);
  const points: readonly V2[] = order === 'upper'
    ? [[0, p], [0.68, p], [0.75, 0.221], [0.73, 0.267], [0.65, 0.3], [0.60, 0.38], [0.65, 0.44], [0.54, 0.5], [0.5, foot]]
    : [
      [0, p], [0.68, p], [0.735, 0.185], [0.75, 0.23], [0.723, 0.28], [0.66, 0.298],
      [0.66, 0.324], [0.589, 0.354], [0.598, 0.395], [0.649, 0.417], [0.658, 0.453], [0.629, 0.493],
      [0.55, 0.5], [0.514, 0.533], [0.5, foot],
    ];
  latheInto(b, { points, closed: false }, { segments: sides, profileCreaseDeg: 70 });
}

/** Twenty Doric channels and the Ionic orders' narrower flutes. Keep the upper columns' backs plain where they stand against the wall. */
function shaft(b: MeshBuilder, sides: number, top: number, order: Order): void {
  const upper = order === 'upper';
  const foot = FOOT[order];
  const neck = TOP_RADIUS[order];
  const pitch = Math.PI * 2 / sides;
  const length = top - foot;
  const rows = upper ? [0, 0.52, 1] : [0, 0.34, 0.65, 1];
  const angle = (k: number): number => (Math.PI * 2 * (k % sides)) / sides;
  for (let i = 0; i < sides; i++) {
    const back = upper && i < sides / 2;
    const start = angle(i);
    const end = angle(i + 1);
    // Sharp arrises at the rim, with normals on the two lips following the hollow of the flute independently.
    // Only the ends of the channel curve up. Across its broad centre the projected curvature comes from the normals.
    const across = back ? [0, 1] : [0, 0.22, 0.78, 1];
    const rings = rows.map((t) => {
      const a = Math.max(0, t - 1 / 3) * Math.PI * 0.75;
      const radius = neck + (0.5 - neck) * Math.cos(a);
      const taper = (0.5 - neck) * Math.sin(a) * Math.PI * 0.75 / length;
      return across.map((u) => {
        const phi = u === 0 ? start : u === 1 ? end : start + u * pitch;
        const q = u * 2 - 1;
        const shape = back ? 0 : Math.sqrt(1 - q * q);
        const r = radius * (1 - pitch * 0.29 * shape);
        const y = foot + t * length + (t === 0 ? 1 : t === 1 ? -1 : 0) * 0.036 * shape;
        const slope = back ? 0 : 0.58 * q / Math.max(0.36, shape);
        const c = Math.cos(phi), s = Math.sin(phi);
        const n = new Vector3(c + slope * s, taper, -s + slope * c).normalize();
        const p = new Vector3(r * c, y, -r * s);
        return { p, id: b.vertexAt(p, n) };
      });
    });
    for (let j = 1; j < rings.length; j++) {
      const low = rings[j - 1] ?? [], high = rings[j] ?? [];
      for (let k = 1; k < across.length; k++) {
        const a = low[k - 1], c = low[k], d = high[k], e = high[k - 1];
        if (a && c && d && e) b.quad(a.id, c.id, d.id, e.id);
      }
    }
    if (!back) {
      const floor = (rings[0] ?? []).map(({ p }) => p).reverse();
      // The Doric base has a corner between every two arrises, which the channel's floor must meet.
      const between = (start + (i + 1 === sides ? Math.PI * 2 : end)) / 2;
      if (order === 'peristyle') floor.push(new Vector3(0.5 * Math.cos(between), foot, -0.5 * Math.sin(between)));
      b.polygon(floor);
      b.polygon((rings.at(-1) ?? []).map(({ p }) => p));
    }
  }
}

/** A bead and fillet under each order. The Doric neck and echinus continue up to a stepped square abacus. */
function crown(b: MeshBuilder, sides: number, seat: number, order: Order): void {
  const r = TOP_RADIUS[order];
  const profile: V2[] = [[r, -NECK], [r + 0.026, -0.1], [r + 0.049, -0.061], [r + 0.035, -0.023], [r, 0]];
  if (order === 'peristyle') {
    profile.push([r, 0.165], [r + 0.019, 0.165], [r + 0.019, 0.192], [r + 0.036, 0.192], [r + 0.036, 0.219],
      [0.542, 0.244], [0.585, 0.28], [0.595, 0.335], [0, 0.335]);
    b.box([-0.6, seat + 0.335, -0.6], [0.6, seat + 0.437, 0.6]);
    b.box([-0.58, seat + 0.437, -0.58], [0.58, seat + 0.47, 0.58]);
    b.box([-0.615, seat + 0.47, -0.615], [0.615, seat + 0.5, 0.615]);
  } else {
    profile.push([0, 0]);
    const mark = b.vertexCount;
    ionicCapitalInto(b, { diameter: 1, topDiameter: r * 2, detail: order === 'armour' ? 'medium' : 'low' });
    b.transform(mark, new Matrix4().makeTranslation(0, seat, 0));
  }
  const points = profile.map(([x, y]) => [x, seat + y] as const);
  latheInto(b, { points, closed: false }, { segments: sides, profileCreaseDeg: 70 });
}

export function courtColumn(order: Order, diameter: number, height: number): BufferGeometry {
  return cached('mmw-court-column', { order, diameter, height }, () => {
    const b = new MeshBuilder();
    const seat = height / diameter - ORDER_PROPORTIONS[order === 'peristyle' ? 'doric' : 'ionic'].capital;
    const sides = order === 'armour' ? 24 : 20;
    base(b, sides, order);
    shaft(b, sides, seat - NECK, order);
    crown(b, sides, seat, order);
    b.transform(0, new Matrix4().makeScale(diameter, diameter, diameter));
    return b.build();
  });
}
