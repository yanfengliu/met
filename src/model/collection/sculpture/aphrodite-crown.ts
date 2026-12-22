/** Coiffure of the Hamilton head. The fillet lies under the tips of two
 * lifted, uneven bows and above a low row of waves with drilled spiral ends. */
import { bell, curve, oval, shell, sweep, TAU, turn } from './carve.js';
import type { Node } from './carve.js';
import type { Out } from './out.js';
import { mix, smooth } from './vec.js';

function hair(o: Out): void {
  const n = o.far ? 36 : 136, bottom = o.far ? 7 : 28, tape = o.far ? 1 : 5;
  const steps = bottom + tape + (o.far ? 8 : 33);
  const shade = new Float32Array(n * (steps + 1));
  shell(o, n, steps, (a, t) => {
    const row = Math.round(t * steps), f = Math.min(a, TAU - a), c = Math.cos(a), s = Math.sin(a);
    const branch = Math.tanh(6 * s);
    const side = smooth(.185, 1.29, f), back = smooth(1.56, 2.21, f);
    const edge = 4.9 * bell(f / .208) + 38 + 7.7 * bell((f - .23) / .238) - 38.5 * side - 45 * back
      + 3 * branch * Math.sin(5.7 * f) + 2.6 * Math.sin(13.1 * f);
    const band = 29 + 47 * c + 3 * Math.sin(2 * a) - 1.5 * Math.cos(3 * a);
    let y: number, ridge: number, value = 1;
    if (row <= bottom) {
      const u = row / bottom, crest = Math.sin(Math.PI * u);
      const undulation = .115 * Math.sin(10.65 * f - 2.17 * u + .61 * branch)
        + .095 * Math.sin(17.5 * f + 1.19 * u + .46 * branch) + .048 * Math.cos(5 * f - .4 * u);
      const wave = u + crest * undulation * (1 - .61 * back);
      y = mix(edge, band - 4, wave);
      const roll = (u + .043 * Math.sin(4.6 * f + 4 * u) * crest) * (o.far ? 1.75 : 3.17) * TAU;
      const part = 1 - smooth(.017, .11, f);
      const grooves = Math.cos(roll + 1.15) + .23 * Math.cos(1.96 * roll - .96);
      ridge = -16 * (1 - smooth(0, .127, u)) + (1 - .65 * back) * (2.1 * crest
        + (o.far ? .63 : 2.2) * grooves * smooth(.027, .12, u) * smooth(1, .84, u)
        - 4 * part * smooth(1, .58, u)) - 2.1 * smooth(.97, 1, u)
        - 4.3 * smooth(1.42, .46, f) * smooth(.82, .33, u);
      value -= .279 * Math.max(0, -grooves) + .195 * part + .12 * smooth(.96, 1, u);
    } else if (row <= bottom + tape) {
      const u = (row - bottom) / tape;
      y = band - 4 + 8 * u;
      ridge = .69 + 1.06 * Math.sin(Math.PI * u) - 2.8 * smooth(.88, 1, u);
      value -= .2 * smooth(.97, 1, u);
    } else {
      const u = (row - bottom - tape) / (steps - bottom - tape);
      // Great circles from the ribbon to a point over the chignon let the
      // waves converge behind the head instead of standing up at the crown.
      const v = (band + 4 - 17) / 100, radius = Math.sqrt(1 - v * v);
      const up = .064, aft = -Math.sqrt(1 - up * up);
      const arc = Math.acos(v * up + c * radius * aft), sweep = u * .983 * arc;
      const from = Math.sin(arc - sweep) / Math.sin(arc), to = Math.sin(sweep) / Math.sin(arc);
      const flowing = 23 * a + 1.36 * Math.sin(10.8 * sweep + 3 * a)
        + .49 * Math.sin(14.4 * sweep - 6 * a) + .7 * Math.sin(a * 9);
      const channels = Math.sin(flowing) - .236 * Math.cos(2 * flowing);
      const fall = smooth(.01, .085, u) * smooth(.97, .6, u);
      const r = 1 + (o.far ? .006 : .025) * channels * fall;
      value -= .281 * Math.max(0, -channels) * fall;
      shade[row * n + Math.round(a * n / TAU)] = value;
      return [s * 84 * radius * from * r, 17 + 100 * (v * from + up * to) * r,
        -12 + 102 * (c * radius * from + aft * to) * r];
    }
    const u = Math.max(0, y - 17) / 100;
    const cap = Math.sqrt(Math.max(0, 1 - u * u));
    shade[row * n + Math.round(a * n / TAU)] = value;
    return [s * (84 + ridge) * cap, y, -12 + c * (102 + ridge) * cap];
  }, (a, t) => shade[Math.round(t * steps) * n + Math.round(a * n / TAU)] ?? 1);
}

function curls(o: Out, s: number): void {
  if (o.far) return;
  // The close photograph has two little turns with dark drilled cores on
  // the proper right, and one still legible on the repaired side.
  const spiral = (cx: number, h: number, z: number, size: number): void => {
    const coil: Node[] = [];
    const pitch = cx / 87;
    for (let j = 0; j < 10; j++) {
      const a = j * .728, r = size * (1.46 - j * .115);
      const u = r * Math.sin(a), y = h + r * Math.cos(a);
      const d = smooth(6, 9, j);
      coil.push([s * (cx + u), y, z - u * pitch - 3.8 * d, size * (.72 - j * .022 - .31 * d)]);
    }
    sweep(o, coil, { sides: [5, 9], steps: 2,
      shade: (a, t) => 1 - .48 * smooth(.72, 1, t) - .15 * Math.cos(a),
    });
  };
  spiral(s < 0 ? 31 : 39, s < 0 ? 36 : 33, s < 0 ? 74 : 69, 4.66);
  if (s < 0) spiral(55, 24, 58, 4.03);
  // Loose hair turning down over the partly covered ears.
  sweep(o, [[79 * s, 12, 19, 5], [71 * s, 3, 14, 5], [70 * s, -5, 13, 4.5],
    [73 * s, -13, 12, 4.1], [70 * s, -20, 9, 3.5], [67 * s, -26, 15, 2.5],
    [61 * s, -28, 17, 1]], { steps: 3, sides: [5, 10] });
  sweep(o, [[70 * s, 28, 6, 6], [78 * s, 20, -9, 8.5], [83 * s, 13, -22, 8.5],
    [76 * s, 12, -39, 9], [74 * s, 3, -57, 9], [61 * s, -2, -69, 7],
    [53 * s, -15, -83, 6], [41 * s, -13, -86, 3]], {
    steps: 3, sides: [5, 12], shade: (a, t) => .86 + .22 * Math.cos(3 * a + 4 * t),
  });
}

function lowKnot(o: Out): void {
  // Long folds emerging from the smooth nape turn in on themselves.
  oval(o, [4, -15, -119], [47, 44, 41], turn(-17, 12, 18), [13, 40], ([x, y, z], a, t) => {
    const path = 31 * t + 2.43 * Math.sin(3 * a + 4.7 * t) + .76 * Math.sin(6 * a - 3 * t) + .013 * z;
    const groove = .067 * Math.cos(path) - .024 * Math.sin(1.93 * path);
    return [x * (1 + groove), y, z * (1 + groove) - 4 * Math.sin(t * 9)];
  });
}

function top(o: Out, s: number): void {
  const left = s < 0;
  const lift = left ? -6.5 : 5.4;
  oval(o, [s * 44, 110 + lift, -8.5], [25, 29, 25], turn(19 * s, -16, s * 17), [11, 37],
    ([x, y, z], a, t) => {
      const p = 33 * t + 1.76 * Math.cos(3 * a + 4.6 * t + .76 * s);
      const r = 1 + .091 * Math.cos(p) + .031 * Math.sin(1.86 * p);
      return [x * r, y, z * r];
    });
  const fold = (path: Node[], side: number): void => {
    const route: Node[] = path.map(([x, y, z, r]) => {
      const shift = left ? 2.1 * Math.sin(y * .13 + z * .17) : 0;
      const fall = smooth(64, 112, y);
      return [s * x - shift, y + lift, z + .64 * shift - (left ? 14 : 9) * fall, r];
    });
    sweep(o, route, {
      sides: [7, side], steps: 4,
      shade: (a, t) => .8 + .29 * Math.cos(4 * a + s * 5.1 * t),
      warp: ([x, y, z], a, t) => {
        const u = t * (path.length - 1), phase = 4 * a + s * 5.1 * t;
        const v = smooth(1, .82, t) * (o.far ? .057 : .114)
          * (Math.cos(phase) - .35 * Math.cos(phase * 2 + 2.1));
        return [x + (x - curve(route, u, 0)) * v, y + (y - curve(route, u, 1)) * v,
          z + (z - curve(route, u, 2)) * v];
      },
    });
  };
  fold([[43, 111, 11, 6], [37, 105, 27, 12], [41, 97, 34, 13], [48, 89, 43, 10],
    [45, 78, 54, 11], [48, 66, 60, 9], [43, 58, 64, 8], [28, 55, 65, 4]], 19);
  fold([[40, 105, 22, 6], [25, 115, 28, 11], [32, 129, 19, 10],
    [47, 132, 11, 10], [61, 128, 16, 8], [57, 116, 7, 4]], 17);
  fold([[19, 94, 24, 7], [35, 110, 33, 12], [51, 112, 27, 11],
    [60, 104, 24, 10], [55, 90, 18, 9], [41, 78, 8, 5]], 15);
}

export function coiffure(o: Out): void {
  hair(o);
  lowKnot(o);
  for (const s of [-1, 1]) {
    top(o, s);
    curls(o, s);
  }
}
