/**
 * Roche's Great Hall desk, after the north balcony view in interior-images.md #P1: an octagon 5.7 m across, its pale counter over a long sloping rack of
 * guides, a buff stone body on a dark foot, a lower working surface inside over dark cupboards, and in the middle two eight-sided tiers under a faceted, flared vase.
 * Sizes are read from P1 against the desk's width: the counter 1.15 m high, the tiers 1.07 m and 1.37 m, 1.49 m and 0.85 m wide, the vase's lip 1.98 m,
 * 0.67 m wide over a body that widens from 0.42 m to 0.56 m.
 * Distances in the profiles are face distances from the desk's axis, in metres.
 */
import { Color, Matrix4, MeshStandardMaterial } from 'three';
import type { BufferGeometry } from 'three';

import { surfaced } from '../finishes.js';
import type { V2 } from '../lib/builder.js';
import { seededRandom } from '../lib/organic.js';
import { lathe } from '../lib/sweep.js';
import { EGYPT, KEYS, ROME } from './desk-map.js';
import { Painted } from './hall-build.js';
import { Fittings, GUIDES, PLAN } from './hall-print.js';

const FACE = Math.PI / 8;
function octagon(points: readonly V2[], closed = true): BufferGeometry {
  const profile = points.map(([r, h]): V2 => [r / Math.cos(FACE), h]);
  const g = lathe({ points: profile, closed }, { segments: 8, start: FACE }).toNonIndexed();
  // A mitred joint has two different normals along each corner.
  g.computeVertexNormals();
  return g;
}

/** The desk's stones, each in a colour of its own. */
export const counterStone = surfaced(new MeshStandardMaterial({ name: 'huntCounterStone', color: new Color('#ffffff'), vertexColors: true, roughness: 0.42 }), 'statuary');

const FOOT = '#5f4a38';
const BUFF = '#c6b18c';
const PALE = '#e4ddce';
const ROSE = '#b39884';
const VASE = '#dccfc1';

/** The rack's slope, from its ledge up to the counter: P1 shows the guides lying back on 0.4 m of it. */
const LEDGE = { r: 2.79, h: 0.8 } as const;
const HEAD = { r: 2.55, h: 1.125 } as const;
export const DESK = { half: 2.841, counter: 1.15, tier: 1.37, mouth: 1.98 } as const;

/** All the stone: the ring of counters, the tiers and the vase, whose mouth is open 0.12 m deep. */
export function deskStone(): BufferGeometry {
  const p = new Painted();
  const add = (colour: string, points: readonly V2[], closed = true): void => { p.paint(colour, (b) => { b.append(octagon(points, closed)); }); };
  // The foot runs in under the working surface and up as its cupboards, so no dark hollow is left in there.
  add(FOOT, [[2.07, 0], [2.6, 0], [2.6, 0.1], [2.37, 0.1], [2.37, 0.73], [2.07, 0.73]]);
  add(BUFF, [[2.36, 0.095], [2.66, 0.095], [2.68, 0.115], [2.68, 0.69], [2.72, 0.73], [2.36, 0.73]]);
  add(PALE, [
    [2.02, 0.725], [2.8, 0.725], [DESK.half, 0.755], [DESK.half, 0.83], [2.815, 0.835], [2.81, LEDGE.h], [LEDGE.r, LEDGE.h], [HEAD.r, HEAD.h], [2.55, 1.14], [2.54, DESK.counter],
    [2.36, DESK.counter], [2.35, 1.14], [2.35, 1.1], [2.42, 1.1], [2.42, 0.77], [2.02, 0.77],
  ]);
  add(ROSE, [[0, 0], [0.75, 0], [0.75, 0.12], [0.735, 0.135], [0.715, 0.14], [0.715, 0.985], [0.725, 1.0], [0.725, 1.02], [0, 1.02]], false);
  add(PALE, [[0, 1.015], [0.735, 1.015], [0.76, 1.03], [0.76, 1.055], [0.745, 1.07], [0, 1.07]], false);
  add(ROSE, [[0, 1.065], [0.445, 1.065], [0.445, 1.1], [0.43, 1.115], [0.405, 1.12], [0.405, 1.315], [0.415, 1.33], [0, 1.33]], false);
  add(PALE, [[0, 1.325], [0.42, 1.325], [0.44, 1.335], [0.44, 1.355], [0.425, DESK.tier], [0, DESK.tier]], false);
  // The vase: a plinth, a torus and a hollow under the waist, eight tall faces, and a lip that turns out over a fillet.
  add(VASE, [
    [0, DESK.tier - 0.005], [0.255, DESK.tier - 0.005], [0.255, 1.402], [0.243, 1.407], [0.252, 1.425], [0.243, 1.443], [0.222, 1.449], [0.205, 1.463], [0.203, 1.479], [0.213, 1.49], [0.224, 1.6], [0.246, 1.72],
    [0.276, 1.832], [0.288, 1.836], [0.288, 1.852], [0.28, 1.86], [0.293, 1.89], [0.32, 1.912], [0.335, 1.925], [0.335, 1.962], [0.322, DESK.mouth],
    [0.284, DESK.mouth], [0.272, 1.965], [0.25, 1.86], [0, 1.86],
  ], false);
  return p.build();
}

/** The guides on their ledge and what the staff work with, screens and keyboards interleaved with papers. */
export function deskContents(): BufferGeometry {
  const f = new Fittings();
  const random = seededRandom(1970);
  const slope = Math.atan2(LEDGE.r - HEAD.r, HEAD.h - LEDGE.h);
  const rack = new Matrix4().makeRotationX(-slope).setPosition(0, LEDGE.h, LEDGE.r);
  // A rack is stocked in runs, with the most-used guides close to its service point. A dash is an empty slot.
  const stock = ['0000000-112', '33222-00000', '1110033-222', '0000-111222', '00-33200011', '003322-1100', '22200000-33', '1100022-000'];
  stock.forEach((plan, i) => {
    const mark = f.vertexCount;
    for (let j = 0; j < 11; j++) {
      const cover = GUIDES[Number(plan[j])];
      if (plan[j] === '-' || cover === undefined) continue;
      const from = f.vertexCount;
      const thick = 0.004 + random() * 0.022;
      const high = [0.3, 0.27, 0.29, 0.25][Number(plan[j])] ?? 0.29;
      const slant = (random() - 0.5) * 0.03;
      f.board(cover, new Matrix4().makeTranslation(0, high / 2, thick), 0.168, high, thick, '#ddd0ba', { rough: 0.8 });
      const lay = new Matrix4().makeRotationZ(slant).setPosition((j - 5) * 0.187 + 0.006 * (random() - 0.5), 0.09 * Math.abs(Math.sin(slant)), 0);
      f.move(from, lay.premultiply(rack));
    }
    // The cupboard fronts stop short of the floor and the underside of the stone.
    for (const x of [-0.55, 0, 0.55]) {
      f.plain('#715641', { rough: 0.55 }, (b) => {
        b.box([x - 0.269, 0.074, 2.051], [x + 0.269, 0.714, 2.072]);
      });
      f.plain('#9a8569', { rough: 0.36, metal: true }, (b) => {
        b.box([x - 0.069, 0.62, 2.032], [x + 0.069, 0.641, 2.053]);
      });
    }
    if (i % 2 === 1) {
      // A screen on the working surface, its face to the staff.
      f.plain('#2a2a2c', { rough: 0.4 }, (b) => {
        b.box([-0.13, 0.77, 2.151], [0.13, 0.783, 2.3]);
        b.box([-0.025, 0.78, 2.2], [0.025, 0.98, 2.225]);
        b.box([-0.27, 0.9, 2.17], [0.27, 1.22, 2.2]);
      });
      // The same bezel, with the picture turned inward. The keys sit on the lip just clear of the foot.
      const display = new Matrix4().makeRotationY(Math.PI).setPosition(0, 1.06, 2.1655);
      f.board(i % 4 === 1 ? EGYPT : ROME, display, 0.51, 0.29, 0.0055, '#22232b', { rough: 0.48 }, new Color(0.079, 0.086, 0.094));
      const keys = new Matrix4().makeRotationX(Math.PI / 2).multiply(new Matrix4().makeRotationY(Math.PI));
      f.board(KEYS, keys.setPosition(0, 0.785, 2.085), 0.337, 0.109, 0.015, '#28272a', { rough: 0.76 });
    } else {
      f.plain('#efece4', { rough: 0.8 }, (b) => {
        b.box([-0.62, 0.768, 2.12], [-0.4, 0.81, 2.41]);
        b.box([0.1, 0.768, 2.1], [0.31, 0.782, 2.4]);
      });
      const sheet = new Matrix4().makeRotationX(Math.PI / 2).multiply(new Matrix4().makeRotationY(Math.PI));
      sheet.multiply(new Matrix4().makeRotationZ(Math.PI / 2 + Math.cos(i) * 0.03));
      f.board(PLAN, sheet.setPosition(-0.51, 0.813, 2.26), 0.268, 0.14, 0.003, '#e7dcc0', { rough: 0.8 });
      f.plain('#8d2c2a', { rough: 0.6 }, (b) => { b.box([0.48, 0.768, 2.14], [0.64, 0.87, 2.36]); });
    }
    f.move(mark, new Matrix4().makeRotationY((i * Math.PI) / 4));
  });
  return f.build();
}
