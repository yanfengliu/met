/**
 * The dark iron hung in the Arms and Armor Court: the ring chandeliers on their chains, and the fourteen banners' brackets, poles and gilt points
 * (docs/research/interior-images.md #P7, #77 and #78). Drawn with the armours' far material, whose steel mirrors the court.
 */
import { Matrix4 } from 'three';
import type { BufferGeometry } from 'three';

import { AXIS_Z, CROWN } from './armor-dims.js';
import { BOWL, BOWLS, CHANDELIERS_X, RING } from './armor-lamps.js';
import { Pen, tone } from './armor-mesh.js';
import type { P2, P3 } from './armor-mesh.js';

export const IRON = tone('#3a332d', 0.5, 0.75);
export const GILT = tone('#c9a05a', 0.32, 0.85);
const BRACKET = tone('#b9b5ab', 0.5, 0.1);
const POLE = tone('#2a221c', 0.5, 0);
const BRASS = tone('#7d5f35', 0.4, 0.8);

/** A chain: a wire, and on it its links, flat lozenges set across each other by turns. The links of #P7 are about 0.07 m long. */
function chain(pen: Pen, from: P3, to: P3, link = 0.1): void {
  const way: P3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const long = Math.hypot(...way);
  const [x, y, z] = [way[0] / long, way[1] / long, way[2] / long];
  // Two ways across it: a level one, and the one square to both.
  const level = Math.hypot(x, z);
  const [a, c] = level < 1e-6 ? [1, 0] : [-z / level, x / level];
  const across: readonly P3[] = [[a, 0, c], [y * c, z * a - x * c, -y * a]];
  pen.tube([from, to], 0.006, 3);
  const count = Math.round(long / link);
  for (let k = 0; k < count; k += 1) {
    const { 0: u, 1: v, 2: w } = across[k % 2] ?? [1, 0, 0];
    const put = (along: number, out: number): P3 => {
      const t = ((k + 0.5 + along) * long) / count;
      return [from[0] + x * t + u * out, from[1] + y * t + v * out, from[2] + z * t + w * out];
    };
    pen.face([put(-0.6, 0), put(0, 0.021), put(0.6, 0), put(0, -0.021)]);
  }
}

const knop: readonly P2[] = [[0, -0.055], [0.03, -0.03], [0.046, 0], [0.03, 0.03], [0, 0.055]];

/** One chandelier's iron, from the ring's middle. */
function ring(pen: Pen): void {
  const r = RING.radius;
  const at = (angle: number, radius: number, y: number): P3 => [radius * Math.cos(angle), y, radius * Math.sin(angle)];
  pen.use(IRON);
  pen.tube(Array.from({ length: 36 }, (_, k) => at((2 * Math.PI * k) / 36, r, 0)), 0.034, 6, true);
  const [hub, top] = [RING.hub - RING.y, CROWN - RING.y - 0.14];
  for (let k = 0; k < RING.chains; k += 1) {
    const angle = (2 * Math.PI * k) / RING.chains;
    pen.at(new Matrix4().setPosition(r * Math.cos(angle), 0, r * Math.sin(angle)));
    pen.lathe(knop.map(([d, y]): P2 => [d * 1.35, y * 1.2]), 6);
    pen.at(null);
    chain(pen, at(angle, r, 0.05), at(angle, 0.09, hub - 0.06));
    // The knops halfway up stand a little higher on every other chain.
    const t = k % 2 === 0 ? 0.44 : 0.52;
    pen.at(new Matrix4().setPosition(...at(angle, r + (0.09 - r) * t, 0.05 + (hub - 0.11) * t)));
    pen.lathe(knop, 6);
    pen.at(null);
  }
  pen.at(new Matrix4().setPosition(0, hub, 0));
  pen.lathe([[0, -0.2], [0.05, -0.14], [0.1, -0.08], [0.12, -0.03], [0.06, 0.03], [0.03, 0.12], [0, 0.14]], 9);
  pen.at(null);
  chain(pen, [0, hub + 0.12, 0], [0, top, 0]);
  pen.use(BRASS);
  for (let k = 0; k < RING.bells; k += 1) {
    const angle = (2 * Math.PI * (k + 0.5)) / RING.bells;
    pen.at(new Matrix4().setPosition(...at(angle, r, 0)));
    pen.lathe([[0.028, -0.17], [0.021, -0.105], [0.015, -0.02]], 3, 100);
  }
  pen.at(null);
}

/** How much of its lamp's light the glass gives at each height of a bell (#105): bright in its mouth, dying away toward its socket. */
const GLOW = [1, 0.62, 0.34, 0.16].map((v) => tone('#ffffff', 0.35, 0, v));
const BELL: readonly P2[] = [[0, -0.126], [0.066, -0.122], [0.052, -0.062], [0.031, -0.02], [0.023, 0.006]];
const BASIN: readonly P2[] = [[0, -0.2], [0.13, -0.17], [0.2, -0.1], [BOWL.radius, 0]];
/** The court's lit glass: a frosted bell under each socket of the chandeliers, and the passages' bowls. */
export function lampGlasses(): BufferGeometry {
  const pen = new Pen();
  const turned = (line: readonly P2[], sides: number, glow: (j: number) => number): Pen => {
    const own = new Pen();
    own.skin(sides, line.length - 1, (i, j) => {
      const [r, y] = line[j] ?? [0, 0];
      return [r * Math.cos((2 * Math.PI * i) / sides), y, r * Math.sin((2 * Math.PI * i) / sides)];
    }, true, (_, j) => {
      own.use(GLOW[glow(j)] ?? IRON);
      return [0, 0];
    });
    return own;
  };
  const [bell, basin] = [turned(BELL, 6, (j) => Math.max(0, j - 1)), turned(BASIN, 12, (j) => Math.min(1, Math.floor(j / 2)))];
  for (const x of CHANDELIERS_X) {
    for (let k = 0; k < RING.bells; k += 1) {
      const angle = (2 * Math.PI * (k + 0.5)) / RING.bells;
      pen.join(bell, new Matrix4().setPosition(x + RING.radius * Math.cos(angle), RING.y - 0.165, AXIS_Z + RING.radius * Math.sin(angle)));
    }
  }
  for (const [x, z] of BOWLS) pen.join(basin, new Matrix4().setPosition(x, BOWL.y, z));
  return pen.stone();
}

/** The banners' poles: where one meets its wall, and how far the wall's plate, the socket, the cloth and the point stand out. */
export const POLE_Y = 11.5;
export const POLE_RISE = Math.tan((2.5 * Math.PI) / 180);
export const CLOTH = { from: 1.6, to: 3.45, drop: 1.85 } as const;
const REACH = 3.55;

/** One banner's iron: a plate shaped as a long cross, a trumpet socket, the pole through the cloth's sleeve and a gilt spear point; out along +Z. */
function bracket(pen: Pen): void {
  const along = (out: number): P3 => [0, out * POLE_RISE, out];
  pen.use(BRACKET);
  pen.box(-0.013, -0.22, 0, 0.013, 0.2, 0.012, 'z');
  pen.box(-0.1, -0.013, 0, 0.1, 0.013, 0.014, 'z');
  pen.tube([along(0.01), along(0.06), along(0.16), along(0.34), along(0.55)], [0.07, 0.042, 0.03, 0.025, 0.028], 8);
  pen.use(POLE).tube([along(0.5), along(1.2), along(REACH)], [0.018, 0.016, 0.012], 6);
  pen.use(GILT).tube([along(REACH - 0.02), along(REACH + 0.03), along(REACH + 0.06), along(REACH + 0.1), along(REACH + 0.17), along(REACH + 0.32)], [0.013, 0.026, 0.012, 0.022, 0.018, 0], 6);
}

/** Draws all of it; `poles` are the banners' frames. */
export function ironwork(pen: Pen, poles: readonly Matrix4[]): void {
  const [one, hung] = [new Pen(), new Pen()];
  bracket(one);
  ring(hung);
  // The balcony's eye is lower than the rings: nobody sees their tops.
  hung.hide(0, [0, 1, 0]);
  for (const x of CHANDELIERS_X) pen.join(hung, new Matrix4().setPosition(x, RING.y, AXIS_Z));
  for (const at of poles) pen.join(one, at);
  // The bowls' rims, stems and roses against the ceiling.
  pen.use(BRASS);
  for (const [x, z] of BOWLS) {
    pen.at(new Matrix4().setPosition(x, BOWL.y, z));
    pen.lathe([[BOWL.radius, -0.012], [BOWL.radius + 0.012, 0], [BOWL.radius, 0.012], [0.014, 0.03], [0.014, BOWL.stem], [0.07, BOWL.stem], [0.07, BOWL.stem + 0.02]], 12);
  }
  pen.at(null);
}
