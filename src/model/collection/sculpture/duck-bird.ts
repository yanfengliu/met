/** MacMonnies modelled the mother bird with small wads of clay. Her rough
 * breast contrasts with the smoother boy. The two fans are at different
 * heights, twisted apart behind the elbows. */
import { bell, loft, oval, place, shell, sweep, turn } from './carve.js';
import type { Out } from './out.js';
import { add, basisFrom, cross, mix, mul, noise, norm, rot, smooth, sub, Z } from './vec.js';
import type { V3 } from './vec.js';

function down([x, y, z]: V3, a: number, t: number): V3 {
  const broad = noise(x / 16, y / 14, z / 16);
  const flakes = noise(.13 * x, .14 * y + .031 * z, .13 * z);
  const hollow = bell((broad + .12 * flakes) * 7.4);
  const flake = Math.tanh(3.7 * flakes);
  const d = (4.4 * broad + 1.8 * flake - 4.52 * hollow + 1.3 * flakes) * (y > 528 ? .75 : 1);
  const r = d * smooth(0, .15, t) * smooth(1, .82, t);
  return [x + r * Math.sin(a), y, z + r * Math.cos(a)];
}

/** Two tapering bills leave a real sightline through the cry. The throat
 * between them is the dark end of the fountain nozzle. */
export function bill(out: Out, scale: number, closedAngle: number): void {
  for (const side of [-1, 1]) {
    place(out, [side * 7 * scale, 0, 0], turn(0, 0, -side * closedAngle), scale, () => {
      const top = side < 0;
      // Flatten the inner faces, give the upper mandible a hooked nail
      // and tuck the lower plate underneath. The cast edge is thin.
      loft(out, [
        [0, -9, 0, 10, 17], [0, 2, 0, 8, 15.8], [0, 14, 0, 6.1, 13.7],
        [.6 * side, 28, 0, 4.5, 12.6], [.5 * side, 39, 0, 5.1, 13.1],
        [-.7 * side, 45, 0, 4.2, 10.4], [-2.8 * side, 49, 0, 2.1, 4],
      ], [6, 16], ([x, y, z], a) => {
        const u = Math.abs(z), inside = Math.max(0, -side * Math.sin(a));
        const flare = smooth(2, 25, y);
        const keel = (top ? 1.73 : .6) * bell(z / 6) * bell((y - 13) / 19);
        const nostril = top ? 2.36 * bell((u - 8) / 2.8) * bell((y - 12) / 4.5) : 0;
        const lip = 1.44 * bell((u - 11.8) / 2.5) * bell((y - 29) / 11.4);
        const nail = top ? 1.28 * bell(z / 6.5) * bell((y - 42.5) / 4.3) : 0;
        const edge = 1.72 * inside * flare;
        return [x * (top ? 1 : 1 - .21 * flare) + side * (keel - nostril - lip + edge + nail),
          y - (top ? 0 : 2.9 * flare), z];
      }, (a, t) => 1 - .48 * Math.max(0, -side * Math.sin(a)) * Math.sin(t * Math.PI), 2);
    });
  }
  out.as('throat', () => out.part('outlet', () => { oval(out, [0, 10.2 * scale, 0],
    [7.5 * scale, 7 * scale, 8.8 * scale], undefined, [6, 13]); }));
}

function neck(out: Out): void {
  loft(out, [
    [86, 487, 80, 25, 26], [105, 504, 79, 44, 42], [128, 536, 79, 42, 40],
    [145, 562, 78, 33, 33], [155, 581, 78, 25, 26], [154, 604, 79, 20, 23],
    [148, 624, 80, 18, 20], [143, 644, 82, 23, 23], [137, 660, 83, 31, 33],
    [134, 678, 85, 35, 36], [135, 693, 88, 32, 34], [139, 704, 90, 24, 24],
    [146, 712, 91, 13, 12],
  ], [10, 35], down, undefined, 4);
  for (const s of [-1, 1]) {
    oval(out, [142, 679, 85 + s * 33.5], [5.6, 4.85, 3.4], turn(5), [6, 13]);
    if (!out.far) sweep(out, [[133, 676, 85 + s * 29, 1.6], [139, 683, 85 + s * 34, 2.7],
      [145, 684, 85 + s * 33, 2.6], [151, 680, 85 + s * 27, 1.3]], { sides: [4, 8] });
  }
  place(out, [153, 700, 90], turn(0, 12, -24), 1.12, () => { bill(out, 1, 12); });
}

interface Quill {
  readonly start: V3;
  readonly end: V3;
  readonly width: number;
  readonly arch: number;
  readonly tip?: number;
}

/** One flight feather. The blade twists at the tip, sweeping the long
 * outside edge back past the worn barbs of the shorter inside edge. */
export function vane(out: Out, { start, end, width, arch, tip = 1 }: Quill, id: number, broad: boolean): void {
  const delta = sub(end, start), axis = norm(delta);
  const [u, , v] = basisFrom(axis, Z);
  const phi = id * 2.71;
  const m = broad ? 19 : 8;
  shell(out, out.far ? 7 : broad ? 20 : 11, out.far ? 4 : m, (a, t) => {
    const s = Math.sin(a), c = Math.cos(a), k = Math.sin(Math.PI * t);
    const shaft = -.27 + .092 * Math.sin(4 * t + phi);
    const score = (t + .096 * Math.abs(s - shaft)) * 34 + phi;
    const wear = Math.cos(score) * smooth(.17, 1, t) * k;
    const taper = 1.035 + .05 * k - .48 * t ** 9 - .345 * t ** 25;
    const w = width * s * taper * (1 - .16 * s + .158 * wear);
    const dip = arch * Math.sin(t * 3.1) - width * (tip * .59 * t ** 6 + .09 * k * Math.cos(phi + t * 14));
    const midrib = bell((s - shaft) * 6) - .42 * bell((s - shaft - .25) * 8);
    const notch = .245 * bell((Math.sin(score) + .73) * 4.7) * k;
    const blade = Math.max(.126, (out.far ? .54 : .45) - .24 * t + .273 * midrib - notch);
    const f = width * taper * (c * blade + .08 * s * s + .21 * t * s + .071 * Math.sin(phi + 23 * t) * s * s);
    return add(add(start, mul(delta, t)), add(mul(u, w + dip), mul(v, f)));
  }, (a, t) => {
    const u = Math.sin(a), d = u + .27 - .092 * Math.sin(4 * t + phi);
    return 1 + Math.sin(Math.PI * t) * (.32 * bell(d * 7.5) - .18 * u ** 4 - .29 * bell((d - .25) * 10));
  });
}

// The long right fan spreads to nine different tips. The other curls back
// behind the tail. Several of its quills disappear behind the webbed foot.
const flying: Quill[] = [
  { start: [119, 537, 57], end: [309, 580, 17], width: 15, arch: -8 },
  { start: [130, 531, 56], end: [326, 550, 9], width: 19, arch: -6 },
  { start: [133, 524, 52], end: [306, 524, 6], width: 17, arch: -5 },
  { start: [127, 523, 47], end: [291, 476, -4], width: 19, arch: 3 },
  { start: [107, 479, 60], end: [258, 451, -6], width: 18, arch: -17 },
  { start: [107, 478, 59], end: [222, 425, 0], width: 16, arch: -7 },
  { start: [104, 474, 54], end: [202, 407, 10], width: 16, arch: 1 },
  { start: [99, 470, 56], end: [155, 401, 22], width: 15, arch: 9 },
  { start: [95, 472, 60], end: [105, 384, 32], width: 14, arch: 8 },
];

const trailing: Quill[] = [
  { start: [-37, 454, 65], end: [-211, 450, 12], width: 17, arch: 8 },
  { start: [-48, 446, 65], end: [-230, 426, 5], width: 17, arch: 15 },
  { start: [-56, 439, 70], end: [-251, 398, 6], width: 15, arch: 16 },
  { start: [-65, 429, 73], end: [-244, 389, 14], width: 13, arch: 12 },
  { start: [-70, 417, 77], end: [-185, 394, 17], width: 14, arch: 9 },
];

function fans(out: Out, group: Quill[]): void {
  for (const [i, vaneShape] of group.entries()) {
    vane(out, vaneShape, i, group === flying || i % 2 === 0);
    if (out.far) continue;
    const { start, end, width, arch } = vaneShape;
    const chord = sub(end, start);
    const offset: V3 = [0, 0, 8];
    vane(out, { start, end: add(add(start, mul(chord, .56 + Math.sin(i) * .059)), offset),
      width: width * .9, arch: arch * .85 }, i + 3, false);
  }
}

function web(out: Out, start: V3, bend: V3, ankle: V3, end: V3, up: V3): void {
  const longitudinal = norm(sub(end, ankle)), normal = norm(up), across = norm(cross(longitudinal, normal));
  // Seat the shank inside the web and spread the three toe roots slightly.
  // Coincident cap centres here would intersect at the same exact point.
  const seat = add(ankle, mul(longitudinal, 2.8));
  sweep(out, [[...start, 9.4], [...bend, 8], [...seat, 5.6]], { sides: [6, 11], steps: 3 });
  const here = (x: number, y: number, z: number): V3 => add(ankle, rot(basisFrom(longitudinal, normal), [x, y, z]));
  const length = Math.hypot(...sub(end, ankle));
  shell(out, out.far ? 14 : 28, out.far ? 5 : 10, (a, t) => {
    const s = Math.sin(a), v = Math.cos(a);
    const y = t * (length - 8 * Math.sin(s * Math.PI) ** 2 * t * t - 8 * s * s);
    return here((6 + 29 * t) * s, y, v * mix(6.4, 2.8, t) + 4.1 * Math.sin(Math.PI * t) * Math.cos(s * 6) + 3 * t * s);
  });
  for (const i of [-1, 0, 1]) {
    const tip = add(add(end, mul(across, i * 35)), mul(longitudinal, -i * i * 7));
    sweep(out, [[...here(i * 1.8, .8, .6), 4], [...here(i * 17, length * .52, 4.1), 4.4], [...tip, 3.5],
      [...add(add(tip, mul(longitudinal, 4)), mul(normal, -3)), 1.6]], { sides: [4, 7], steps: 2 });
  }
}

export function mother(out: Out): void {
  out.part('duck', () => { place(out, [-18, 446, 90], turn(0, 0, -55), 1, () => {
    loft(out, [
      [0, -171, 0, 13, 17], [0, -162, -1, 38, 33], [2, -138, 1, 60, 53],
      [3, -103, 2, 67, 62], [4, -62, 3, 70, 66], [4, -12, 1, 73, 65],
      [2, 34, -2, 80, 66], [-2, 73, -6, 81, 68], [-3, 108, -8, 75, 60],
      [0, 136, -9, 61, 44], [3, 161, -11, 32, 26], [2, 173, -12, 13, 13],
    ], [22, 72], down, undefined, 8);
  }); });
  out.part('neck', () => { neck(out); });
  out.part('wing', () => { fans(out, flying); });
  out.part('trailing', () => { fans(out, trailing); });
  out.part('webbed', () => {
    web(out, [-60, 376, 122], [-93, 339, 125], [-119, 331, 126], [-182, 308, 131], [.09, 0, 1]);
    web(out, [-58, 472, 108], [-110, 432, 148], [-135, 432, 144], [-178, 445, 117], [-.41, -.31, 1]);
  });
}
