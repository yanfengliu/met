/** The fallen fragment beneath the lifted skirt. The Met's 270468 shows
 * the near carved face, Postdlf 03 the return on the opposite side. */
import { bell, curve, oval, place, shell, spow, sweep, turn } from './carve.js';
import type { Out } from './out.js';
import { clamp, mix, noise, smooth } from './vec.js';
import type { V3 } from './vec.js';

function bed(o: Out): void {
  const edge = o.far ? [[0, 296], [3, 299], [73, 299], [76, 296]] :
    [[0, 295], [3, 298], [21, 299], [29, 299], [32, 299], [44, 299], [47, 299], [52, 299], [75.6, 298], [76, 296]];
  const recess = (a: number, t: number): boolean => !o.far && Math.abs(a - 3.267) < .04 && Math.abs(t - .5) < .063;
  shell(o, o.far ? 42 : 101, edge.length - 1, (a, t) => {
    const [h = 0, width = 0] = edge[Math.round(t * (edge.length - 1))] ?? [];
    const radius = width + .74 * Math.sin(6 * a) + .8 * Math.cos(3 * a + t * 2);
    const r = radius - (recess(a, t) ? 4 : 0);
    return [r * Math.sin(a), h, r * Math.cos(a)];
  }, (a, t) => {
    return recess(a, t) ? .11 : .96;
  });
}

// The abacus has a hollow side and two stepped lips. X runs along
// the axis of the fallen capital. Y and Z are its two returns.
function stone(o: Out): void {
  const cuts = [
    [-75, 82], [-72, 85], [-55, 85], [-21, 91], [2, 97], [8, 102],
    [13, 107], [17, 107], [18, 104], [24, 104], [26, 110], [33, 110],
    [34, 107], [41, 107], [46, 115], [57, 115],
  ] as const;
  const steps = o.far ? cuts.filter((_, i) => [0, 2, 4, 6, 9, 11, 13, 15].includes(i)) : cuts;
  shell(o, o.far ? 16 : 40, steps.length - 1, (a, t) => {
    const [x, span] = steps[Math.round(t * (steps.length - 1))] ?? [0, 0];
    const k = smooth(-40, 28, x);
    const y = spow(-Math.sin(a), .21), z = spow(Math.cos(a), .21);
    const edge = 8 * k * (y * y + z * z - 1);
    const ratio = 1.055 - k * .086;
    const chip = o.far ? 0 : 3.85 * smooth(-39, -70, x) * noise(6 * y, 5 * z);
    return [x + edge - 1 + chip, span * y + 11 * k * y * z * z, span * z * ratio + 13 * k * y * y * z];
  });
}

/** A bent, keeled leaf on one of the two faces of the capital. Lateral
 * incisions give the silhouette its serrations, including in side light. */
function leaf(o: Out, root: V3, tip: V3, width: number, rise: number, bend: number, teeth = false): void {
  const [x, y, z] = root, dx = tip[0] - x, dy = tip[1] - y;
  const l = Math.hypot(dx, dy), nx = dy / l, ny = -dx / l;
  const depth = .19 + .32 * smooth(1.4, 3.6, l / width);
  shell(o, o.far ? 5 : teeth ? 12 : 7, o.far ? 3 : teeth ? 19 : 6, (a, t) => {
    const v = Math.cos(a), m = Math.sin(a);
    const w = Math.sin((.058 + .91 * t) * Math.PI);
    const primary = teeth ? .93 + .48 * t : .88 + .24 * t;
    const cut = teeth ? depth * Math.max(0, Math.cos(9.1 * Math.PI * t + m * m * .49)) ** 2 : 0;
    const side = w * (m * width * (primary - cut) + bend);
    const crown = rise * Math.pow(w, .65);
    const keel = .5 + .24 * bell(m / .22) - .15 * bell((Math.abs(m) - .42) / .19);
    return [x + t * dx + nx * side, y + t * dy + ny * side,
      mix(z, tip[2], t) + crown * (.45 + v * keel + cut * .08)];
  }, (a, t) => .98 - .096 * bell(Math.sin(a) / .34) - .14 * smooth(.48, 0, t));
}

function rosette(o: Out, x: number, y: number, z: number, scale: number): void {
  const n = scale > .9 ? 4 : 5;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * 2 * i / n + .71;
    const r = 19 * scale;
    leaf(o, [x, y, z], [x + r * Math.sin(a), y + r * Math.cos(a), z + 3],
      10.8 * scale, 9.3 * scale, 1.42);
  }
  oval(o, [x, y, z + 5 * scale], [6.1 * scale, 6.1 * scale, 6 * scale], undefined, [5, 11],
    ([a, b, c]) => [a, b, c - 3.6 * scale * bell(Math.hypot(a, b) / (2.5 * scale)) * clamp(c, 0, 1)]);
}

function ornament(o: Out): void {
  rosette(o, 29, 1, 101, 1);
  leaf(o, [-38, 0, 88], [13, 0, 105], 6, 11, 0);
  for (const sign of [-1, 1]) {
    const v = sign * 70;
    const y = sign * 40;
    leaf(o, [-68, v * .82, 81], [-1, v * 1.22, 103], 16, 14, -1, true);
    leaf(o, [-75, v, 81], [-29, v * 1.22, 98], 13, 13, 4);
    leaf(o, [-70, 0, 82], [-42, .1 * y, 100], 21, 13, sign * 13, !o.far);
    leaf(o, [-32, sign * 2, 96], [4, .39 * y, 107], 5.7, 8, sign * 6);
    if (o.far) continue;
    leaf(o, [-47, v * .84, 82], [-21, v * 1.29, 91], 10, 20, sign * 6, true);
    leaf(o, [-70, .64 * v, 84], [-14, v * .75, 102], 13, 18, sign * 7, true);
    leaf(o, [-36, sign * 6, 91], [-5, y * .61, 105], 5.6, 9, sign * 6.1);
    leaf(o, [-38, sign * 8, 88], [-17, y * .77, 98], 6.2, 10, sign * 3);
    leaf(o, [-52, y * .64, 86], [-11, y * .83, 95], 4, 7, sign * 5);
    leaf(o, [-57, y * .68, 87], [-45, 1.02 * y, 95], 5, 7, sign * 2.6);
    rosette(o, 3, 1.11 * y, 97, .54);
    sweep(o, [[-49, y * .55, 89, 2], [-41, y * .88, 93, 4], [-18, y * 1.22, 96, 4.2],
      [6, y * 1.27, 98, 4.5], [11, y * 1.12, 99, 4], [8, y, 99, 2.9]], { sides: [5, 7], steps: 2 });
  }
  oval(o, [-48, 0, 100], [9, 21, 11], turn(0, 0, -3), [6, 13]);
  oval(o, [-38, 0, 99], [6, 8, 7], undefined, [5, 10]);
}

/** The exposed end has a slightly warmer, darker cast than the moulding. */
function bearing(o: Out): void {
  const first = o.vertexCount;
  stone(o);
  ornament(o);
  place(o, [0, 0, 0], turn(0, 180), 1, () => { ornament(o); });
  const camber = [[-135, -1], [-55, .2], [40, 1.1], [130, .5]];
  for (let i = first; i < o.vertexCount; i++) {
    const x = o.pos[3 * i] ?? 0;
    o.shade[i] = (o.shade[i] ?? 1) * (.938 + .028 * curve(camber, (x + 135) / 91, 1));
  }
}

export function capital(o: Out): void {
  o.part('base', () => { bed(o); });
  o.part('fragment', () => { place(o, [-213, 184, 71], turn(-13, 0, 13), 1, () => { bearing(o); }); });
}
