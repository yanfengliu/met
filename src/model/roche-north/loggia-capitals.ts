/** Four different flower heads in three stages of growth. See the detail
 * photographs in docs/research/loggia.md for the cut glass and glazed clay. */
import { Color, Vector3 } from 'three';

import { BAY, DEPTH, HALF, type Inlay, shell, turned } from './loggia-parts.js';
import { TAU } from './loggia-pen.js';

interface Blossom {
  readonly petal: number;
  readonly throat: number;
  readonly heart: number;
  readonly pod: number;
  readonly lobes: number;
  readonly open: number;
}

// The Met record and the curator disagree on the second flower's name.
// Its broad crimson petals and golden centre are clear from either side.
const blooms: readonly Blossom[] = [
  { petal: 0xfff3da, throat: 0xd88486, heart: 0xf5d269, pod: 0xa4884b, lobes: 5, open: .57 },
  { petal: 0x99113a, throat: 0x4d1029, heart: 0xfab02c, pod: 0xa6874d, lobes: 6, open: 1 },
  { petal: 0xc64629, throat: 0x301f1c, heart: 0xe7b83e, pod: 0xd29e43, lobes: 4, open: .98 },
  { petal: 0xf4cfca, throat: 0x9c4653, heart: 0xffb73d, pod: 0xaf876b, lobes: 5, open: .9 },
];

/** The base is a splayed square with slightly bowed faces, with a short
 * square-to-octagon block between it and the many-sided pale shaft. */
function column(stone: Inlay, x: number): void {
  stone.finish(0xaaa29c, (p, n, c) => {
    c.multiplyScalar(.77 + .29 * Math.min(1, p.y * 6) - .08 * (n.z < 0 ? 1 : 0));
    return undefined;
  });
  const square = (y: number, radius: number): Vector3[] => {
    const l = Math.max(-HALF, x - radius), r = Math.min(HALF, x + radius);
    return [new Vector3(l, y, DEPTH + radius), new Vector3(r, y, DEPTH + radius),
      new Vector3(r, y, DEPTH - radius), new Vector3(l, y, DEPTH - radius)];
  };
  shell(stone, [square(0, .353), square(.028, .359), square(.13, .356), square(.263, .339),
    square(.42, .311), square(.566, .272), square(.69, .224), square(.789, .179)]);
  stone.finish(0xded1bc);
  shell(stone, [square(.789, .179), square(.958, .179), square(.984, .158)]);
  const n = Math.abs(x) > 3 ? 12 : 16;
  stone.finish(0xe9decb, (p, _, c) => {
    c.multiplyScalar((p.y < 2 ? .96 : .87) + .038 * Math.sin(58 * p.x + 29 * p.z));
    return undefined;
  });
  turned(stone, x, n, [[.16, .984], [.16, 3.93]]);
  stone.finish(0xd7c6aa);
  turned(stone, x, n, [[.16, 3.93], [.177, 3.941], [.177, 3.953]]);
  stone.finish(0xded0ba, (p, _, c) => {
    c.multiplyScalar(p.y < 4.829 ? .42 : .83);
    return undefined;
  });
  turned(stone, x, n, [[.247, 4.589], [.287, 4.738], [.303, 4.801], [.251, 4.831], [.251, 4.931]]);
}

function stems(glass: Inlay, x: number): void {
  const n = Math.abs(x) > 3 ? 15 : 24;
  // Open the drawing at an edge on the back, or inside the reveal.
  // Unwrap both vertices to the side containing their facet's normal.
  const start = n === 24 ? .5 + .5 / n : Math.sign(x) * .25;
  const strip = (p: Vector3, norm: Vector3, y: number): readonly [number, number] | undefined => {
    if (Math.abs(norm.y) > .99 || (n === 15 && Math.abs(norm.x) > .999)) return undefined;
    const point = Math.atan2(p.x - x, p.z - DEPTH) / TAU - start;
    const mid = Math.atan2(norm.x, norm.z) / TAU - start;
    const u = point + Math.round(mid - point) - Math.floor(mid);
    return [(1024 + u * 1008) / 2048, y / 1280];
  };
  glass.finish(0xffffff, (p, norm) => strip(p, norm, 450 + (4.66 - p.y) * 588));
  turned(glass, x, n, [[.174, 3.953], [.203, 4.172], [.23, 4.372], [.264, 4.527], [.279, 4.66]]);
  // The three strands bind the splayed stems just above the shaft.
  glass.finish(0xffffff, (p, norm) => strip(p, norm, 886 + (4.126 - p.y) * 1120));
  turned(glass, x, n, [[.191, 4.053], [.21, 4.065], [.216, 4.117], [.20, 4.128]]);
}

/** Local coordinates across the blossom, up the petals and out from the
 * stem. A modest downward tilt exposes the stamens from the court floor. */
function blossom(b: Inlay, x: number, a: number, i: number, f: Blossom): void {
  const sin = Math.sin(a), cos = Math.cos(a);
  const tilt = .16 + .07 * Math.cos(23 * a), pitch = Math.cos(tilt), dip = Math.sin(tilt);
  const point = (s: number, t: number, r: number, h: number): Vector3 =>
    new Vector3(x + sin * r + cos * s, h + t, DEPTH + cos * r - sin * s);
  const sides = f.open === .98 || f.open === .9 ? 3 : 2;
  const n = f.lobes * sides;
  const h = 4.67 + .01 * Math.sin(i * 11);
  const ring = (r: number, depth: number, scallop: number): Vector3[] =>
    Array.from({ length: n }, (_, j) => {
      const t = TAU * j / n + .21 * Math.sin(i + 4.86);
      const fold = (.71 * Math.cos(TAU * j / sides) + .29 * Math.sin(t * 3 + i)) * scallop;
      const w = r * (.54 * f.open + .46) * Math.cos(t) * (1 + fold * .103);
      const v = r * Math.sin(t) * (1 + fold * .09);
      const d = depth + .016 * fold;
      return point(w, v * pitch - d * dip, .29 + d * pitch + v * dip, h);
    });
  const lotus = f.open < .7;
  const rows = lotus
    ? [ring(.061, -.06, 0), ring(.084, .018, .38), ring(.058, .069, .76),
      ring(.027, .081, .6), ring(.019, .061, .18), ring(.008, .062, 0)]
    : [ring(.059, -.05, 0), ring(.082, .009, .49), ring(.085, .057, .86),
      ring(.074, .064, .81), ring(.041, .026, .28), ring(f.lobes === 4 ? .021 : .03, .046, 0)];
  const pale = new Color(0xffe7c8), throat = new Color(f.throat), heart = new Color(f.heart);
  b.finish(f.petal, (_, __, c, k) => {
    const band = Math.floor(k / n);
    const row = [0, 1, 2, 2, 3, 4, 4, 5, 0, 5][band] ?? 0;
    if (row === 0 || (lotus && row === 1)) c.lerp(throat, .8);
    if (row === 2 || row === 3) c.lerp(pale, f.open === 1 ? .035 : .074);
    if (row === 4 || row === 5) c.copy(throat).multiplyScalar(row === 4 ? .41 : 1.1);
    c.multiplyScalar(.9 + .13 * Math.cos(TAU * k / sides) + .11 * Math.sin(k * 32 + i));
    const t = TAU * (k % n) / n;
    if (band > 8) {
      c.copy(heart);
      return [(1160 + 89 * Math.cos(t)) / 2048, (1080 + 89 * Math.sin(t)) / 1280];
    }
    if (band < 8) {
      const r = [35, 93, 146, 139, 41, 18][row] ?? 0;
      const cx = f.lobes === 4 ? 1449 : f.lobes === 6 ? 1810 : 1690;
      return [(cx + r * Math.cos(t)) / 2048, ((f.lobes === 5 ? 1119 : 170) + r * Math.sin(t)) / 1280];
    }
    return undefined;
  });
  for (const [first, last] of [[0, 2], [2, 4], [4, 5]] as const)
    b.grid(rows.slice(first, last + 1), { wrapU: true, flattest: true });
  b.polygon((rows[0] ?? []).slice().reverse());
  b.polygon(rows.at(-1) ?? []);

  // One unopened bud narrows to a short stalk at the foot of the flower.
  const stalk = h - .111;
  b.finish(0xc2b36a, (p, _, c, k) => {
    c.multiplyScalar(.76 + .19 * (k % 2) + .1 * Math.sin(i + k));
    if (p.y > stalk + .015) c.lerp(throat, .55);
    return [(866 + 108 * Math.sin(TAU * k / 5)) / 2048, (1150 + (stalk - p.y) * 2080) / 1280];
  });
  const bud = [[-.048, .016], [-.008, .041], [.023, .034], [.045, .009]] as const;
  shell(b, bud.map(([dy, r]) => Array.from({ length: 5 }, (_, j) => {
    const t = j * TAU / 5;
    return point(r * Math.sin(t), dy, .268 + r * Math.cos(t) * .89 + dy * .39, stalk);
  })), false);

  // Two smaller, flared pods per flower form the scalloped ridge.
  for (const side of [-1, 1]) {
    const level = 4.792 + .003 * Math.cos(i + side);
    b.finish(f.pod, (p, _, c) => {
      const u = ((p.x - x) * cos - (p.z - DEPTH) * sin - side * .0395) / .046;
      c.multiplyScalar(.83 + .1 * Math.sin(i + side));
      if (p.y > level) c.lerp(pale, .45);
      return [(866 + u * 103) / 2048, (898 + (level - p.y) * 2400) / 1280];
    });
    const count = Math.abs(x) > 3 ? 4 : 5;
    const tip = b.vertexAt(point(side * .0395, -.038, .297, level), new Vector3(0, -1, 0));
    const top: Vector3[] = [];
    for (let j = 0; j < count; j++) {
      const t = TAU * j / count;
      const vertex = (r: number, dy: number, slope: number): void => {
        const p = point(side * .0395 + r * Math.sin(t), dy, .294 + r * Math.cos(t), level);
        b.vertexAt(p, new Vector3(Math.sin(a + t), slope, Math.cos(a + t)));
        if (dy > 0) top.push(p);
      };
      vertex(.038, -.021, -.74);
      vertex(.046, .027 - .007 * Math.cos(t), .49);
    }
    for (let j = 0; j < count; j++) {
      const l = tip + 1 + 2 * j, r = tip + 1 + 2 * ((j + 1) % count);
      b.triangle(tip, r, l);
      b.quad(l, r, r + 1, l + 1);
    }
    b.polygon(top);
  }
}

export function capitals(stone: Inlay, glass: Inlay): void {
  for (const [index, flower] of blooms.entries()) {
    const x = (index - 1.5) * BAY;
    column(stone, x);
    stems(glass, x);
    const outer = Math.abs(x) > 3;
    for (let i = 0; i < (outer ? 7 : 12); i++) {
      const a = outer ? (x < 0 ? 0 : Math.PI) + .035 + i * (Math.PI - .07) / 6 : TAU * i / 12;
      blossom(glass, x, a, i, flower);
    }
  }
}
