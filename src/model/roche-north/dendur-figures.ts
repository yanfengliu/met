/**
 * The drawing of the Temple of Dendur's sunk relief, as heights: white is the wall's face, darker is deeper. A line is a groove with sloping sides; a body is cut
 * straight down at its outline, is deepest there and rounds up toward its middle, which lies a little under the face. The figures are drawn to the canon the temple's sculptors kept (feet to brow 100 units, facing right, feet on y = 0) after the
 * scenes of DT563 and P4; the signs are a vocabulary of hieroglyphs' shapes, not a transcription of the inscriptions. See docs/research/dendur.md, The scenes.
 */
import type { Sheet } from './dendur-atlas.js';

const paths = new Map<string, Path2D>();
function pathOf(d: string): Path2D {
  let path = paths.get(d);
  if (!path) paths.set(d, path = new Path2D(d));
  return path;
}

/** How wide a line is cut, metres, and how much of the full depth the middle of a body lies under the wall's face. */
const OUTLINE = 0.0155;
const BODY = 0.12;
/** A body's rounding: how far in from its outline it lies how deep, metres on the wall's largest figures (their unit in metres), least on small ones, and share of the depth. */
const ROUNDING = [[0.058, 0.2], [0.042, 0.32], [0.028, 0.48], [0.017, 0.7], [0.0085, 1]] as const;
const LARGEST = 0.0122;
const LEAST = 0.0045;

export type Crown = 'white' | 'double' | 'plumes' | 'horns' | 'disk' | 'cap';

/** Carves into one sheet of the atlas. Positions are metres on the wall; `at` moves to a figure's own units. */
export class Carver {
  /** Metres in one unit of the drawing at hand. */
  private unit = 1;

  constructor(private readonly c: CanvasRenderingContext2D, private readonly sheet: Sheet) {}

  /** Runs `carve` with the sheet's metres as units, within the sheet's own rectangle. */
  open(carve: () => void): void {
    const { c, sheet: s } = this;
    c.save();
    c.beginPath();
    c.rect(s.x, s.y, s.w, s.h);
    c.clip();
    c.translate(s.x - (s.from * s.w) / s.width, s.y + (s.top * s.h) / s.tall);
    c.scale(s.w / s.width, -s.h / s.tall);
    this.unit = 1;
    carve();
    c.restore();
  }

  /** Whether anything `reach` metres to either side of `a` lies on this sheet. */
  holds(a: number, reach: number): boolean {
    const { from, width } = this.sheet;
    return a + reach > from && a - reach < from + width;
  }

  /** Runs `carve` at (`a`, `y`) in units of `unit` metres, facing right, or left if `turn` is −1. What stands off the sheet is left out. */
  at(a: number, y: number, unit: number, turn: 1 | -1, carve: () => void): void {
    const { c } = this;
    if (this.unit === 1 && !this.holds(a, 60 * unit)) return;
    const before = this.unit;
    c.save();
    c.translate(a, y);
    c.scale(unit * turn, unit);
    this.unit = before * unit;
    carve();
    this.unit = before;
    c.restore();
  }

  private ink(depth: number): string {
    const v = String(Math.round(255 * (1 - Math.min(1, depth))));
    return `rgb(${v},${v},${v})`;
  }

  /** Lays the surface back to `depth` inside `path`, or along it if `width` is given, over whatever was cut there. */
  private level(path: Path2D, depth: number, width = 0): void {
    const { c } = this;
    if (width > 0) {
      c.lineWidth = width;
      c.strokeStyle = this.ink(depth);
      c.stroke(path);
    } else {
      c.fillStyle = this.ink(depth);
      c.fill(path);
    }
  }

  /** A groove along `d`, `width` metres wide at the face. */
  cut(d: string, width = OUTLINE * 0.75, depth = 0.7): void {
    this.groove(pathOf(d), width / this.unit, depth);
  }

  /** One stroke: the shader reads the picture softly enough that a groove's sides slope (./relief.ts). */
  private groove(path: Path2D, width: number, depth: number): void {
    const { c } = this;
    c.lineWidth = width;
    c.strokeStyle = this.ink(depth);
    c.stroke(path);
  }

  /** Upright grooves from `y0` to `y1` at each of `as`; or level ones at each of `ys`. Rectangles, which cost a tenth of what strokes do. */
  uprights(as: readonly number[], y0: number, y1: number, width: number, depth: number): void {
    this.bars(as.map((a) => [a - width / 2, y0, width, y1 - y0]), depth);
  }

  levels(ys: readonly number[], a0: number, a1: number, width: number, depth: number): void {
    this.bars(ys.map((y) => [a0, y - width / 2, a1 - a0, width]), depth);
  }

  private bars(rects: readonly (readonly [number, number, number, number])[], depth: number): void {
    const { c } = this;
    c.fillStyle = this.ink(depth);
    for (const [x, y, w, h] of rects) c.fillRect(x, y, w, h);
  }

  /** A body in sunk relief, `depth` of the full depth at its outline. Strokes along the outline, clipped to the inside, each nearer to it and deeper. */
  body(d: string, depth = 1): void {
    const { c } = this;
    const path = pathOf(d);
    const small = this.unit < 0.5 ? Math.min(1, this.unit / LARGEST) : 1;
    c.save();
    c.clip(path);
    this.level(path, BODY * depth);
    for (const [inside, share] of ROUNDING) this.groove(path, (2 * Math.max(LEAST, inside * small)) / this.unit, share * depth);
    c.restore();
  }

  /** A rope of a body, `thick` units across, cut round. */
  limb(d: string, thick: number): void {
    const path = pathOf(d);
    this.groove(path, thick + 0.004 / this.unit, 0.95);
    this.level(path, 0.5, thick * 0.66);
    this.level(path, 0.22, thick * 0.34);
  }

  /** An arm from shoulder to elbow to wrist, thinner toward the wrist, with a flat hand reaching on. Units are the figure's. */
  arm([sx, sy]: readonly [number, number], [ex, ey]: readonly [number, number], [wx, wy]: readonly [number, number], reach: number): void {
    const across = (ax: number, ay: number, bx: number, by: number, r: number): readonly [number, number] => {
      const l = Math.hypot(bx - ax, by - ay);
      return [((ay - by) / l) * r, ((bx - ax) / l) * r];
    };
    const [px, py] = across(sx, sy, ex, ey, 2.7);
    const [qx, qy] = across(sx, sy, ex, ey, 2.1);
    const [rx, ry] = across(ex, ey, wx, wy, 2.2);
    const [tx, ty] = across(ex, ey, wx, wy, 1.35);
    const l = Math.hypot(wx - ex, wy - ey);
    const [hx, hy] = [((wx - ex) / l) * reach, ((wy - ey) / l) * reach];
    const f = (...v: readonly number[]): string => v.map((n) => n.toFixed(2)).join(' ');
    // Round the shoulder, down one side, round the elbow, along the forearm, the hand, and back.
    const turn = Math.sign((ex - sx) * (wy - ey) - (ey - sy) * (wx - ex)) || 1;
    const inner = turn > 0 ? 1 : -1;
    const side = (k: number): string => `L${f(ex + qx * k * inner, ey + qy * k * inner)}Q${f(ex, ey)} ${f(ex + rx * k * inner, ey + ry * k * inner)}L${f(wx + tx * k * inner, wy + ty * k * inner)}`;
    const back = `L${f(wx - tx * inner, wy - ty * inner)}L${f(ex - rx * inner, ey - ry * inner)}Q${f(ex - (qx + rx) * 0.75 * inner, ey - (qy + ry) * 0.75 * inner)} ${f(ex - qx * inner, ey - qy * inner)}`;
    this.body(`M${f(sx + px * inner, sy + py * inner)}${side(1)}Q${f(wx + hx * 0.5 + tx * 1.3 * inner, wy + hy * 0.5 + ty * 1.3 * inner)} ${f(wx + hx, wy + hy)}Q${f(wx + hx * 0.4 - tx * 1.3 * inner, wy + hy * 0.4 - ty * 1.3 * inner)} ${f(wx - tx * inner, wy - ty * inner)}${back}L${f(sx - px * inner, sy - py * inner)}Q${f(sx - (ex - sx) * 0.12, sy - (ey - sy) * 0.12)} ${f(sx + px * inner, sy + py * inner)}Z`);
  }

  /** A patch sunk flat, for a form shown whole in a hollow. */
  sink(d: string, depth: number): void {
    const { c } = this;
    c.fillStyle = this.ink(depth);
    c.fill(pathOf(d));
  }
}

const LEG_FRONT = 'M2 46C5 38 9 33 9.5 29C8.5 22 12 12 13.5 6.5C13.6 4 11.5 2.5 11.8 0L31 0C32.5 1.2 31 2.6 28 2.9C24 3.4 20.5 5.5 19 8.5C17.8 14 18.5 22 16.6 29.5C16.6 35 15 40 13.5 46Z';
const LEG_REAR = 'M-11 46C-11.5 38 -11.5 33 -13 29.5C-18.5 22 -17.5 12 -18.2 6.5C-18.5 4 -21 2.5 -20.5 0L-2 0C-.8 1.2 -2 2.6 -5 2.9C-9 3.4 -11.5 5.5 -12.4 8.5C-12.6 15 -9.5 23 -7 29.5C-4.6 35 -2 40 -.5 46Z';
const APRON = 'M-10 62L8 62.5C12 56 19 47 25 39.5L4 43.6C-2 44.2 -8 44.2 -13.5 43C-13.5 50 -11.5 56 -10 62Z';
const KILT = 'M-10 62L8 62.5C11.5 57 14 50 14.6 43.6L-13.5 43C-13.5 50 -11.5 56 -10 62Z';
const TORSO = 'M-10 62C-9 68 -12 74 -14.5 80C-19 81 -22 84 -20 87.5C-14 89.5 -8 89.2 -5.5 90.5L4 90.5C7 89.2 12 89.3 16.5 87C19 84 16 81.5 12 80C9 74 7.5 68 8 62.5Z';
const DRESS = 'M-9.5 71C-13 61 -13.5 52 -11.5 44C-10.5 30 -10.5 18 -11 6.5L10.5 6.5C10 18 11 30 9.5 44C11 52 9 60 8 71Z';
const FACE_MAN = 'M-6 89.4C-5.8 92 -7 94 -7.5 98C-7 103 -2 105.5 3.5 104.5C7.5 103.5 9.6 101.5 9.8 99.3L12 96.6L10.3 95.6L10.6 94.3L9.7 93.6L9.6 92.4C8.5 90.8 5.5 91.2 4.4 91.4L4.4 89.4Z';
const FACE_FALCON = 'M-6 89.4C-8.5 95 -7.5 103.5 1 104.5C6 104.8 9 102 9.5 99.6C12.8 99.6 14.6 97 13.2 93.8C11.6 96 8.5 95.4 6.5 94L4.6 89.4Z';
const WIG = 'M9.4 101.6C5 106.5 -6 106 -8.6 98C-10.5 92 -10.4 86 -9.6 79.5L-3.4 79.5C-3 86 -2.6 91 -1.2 95.5C.6 98.5 3 100.4 9.4 101.6Z';
const THRONE = 'M-21 0L-21 38L-17 38L-17 29.6L13.5 29.6L13.5 0Z';
const LAP = 'M-13 41C-16 36 -15 30 -10 29.6L14 29.4C17 28.5 18 26 18 22C17.5 15 20 9 20.5 5.5C20 3.5 19 2 19.5 0L38 0C39.5 1.2 38 2.6 35 2.9C30 3.6 27.5 5.5 26.5 8C26 16 28.5 22 28 29C28 34 25.5 37.6 21 38L6 41Z';

function crown(b: Carver, kind: Crown): void {
  const white = 'M-7.8 99C-11 106 -10.5 114 -7 121C-5.8 124 -6.6 126 -4.6 127.6C-2 128.8 .4 126.6 -.4 124C1 117 8 112 9.9 101.6C5 104 -3 101.4 -7.8 99Z';
  const red = 'M-7.8 98.5L-10.8 103L-13 124L-8.6 124.6C-7.5 114 -4 109.4 8.6 109.6L9.9 101.6C3 104.6 -4 101.4 -7.8 98.5Z';
  switch (kind) {
    case 'white':
      b.body(white);
      break;
    case 'double':
      b.body(white);
      b.body(red);
      b.cut('M-5 111C1 114 3 122 7.5 122C11 121.4 10 117.4 7.4 118.4');
      break;
    case 'plumes':
      // Two tall feathers over ram's horns.
      b.body('M-1 108C-5 116 -6 126 -3.5 134C-1.5 137 1 136 1.4 133C2 125 1.6 116 1 108Z');
      b.body('M1 108C1.6 116 2 125 2.4 133C3 136 5.6 136.6 7 134C9 126 7.4 116 4 108Z');
      b.cut('M-15 110C-9 105.6 -4 108.4 1 107.6C6 108.4 11 105.6 17 110');
      b.cut('M-1.4 112L-1 132M4.4 112L4.8 132');
      break;
    case 'horns':
      b.body('M-3.4 113.5A6 6 0 1 0 8.6 113.5A6 6 0 1 0 -3.4 113.5Z');
      b.cut('M-2 105.6C-10 109 -9.6 119 -6 124M7 105.6C15 109 14.6 119 11 124');
      break;
    case 'disk':
      b.body('M-5.6 111.6A7.4 7.4 0 1 0 9.2 111.6A7.4 7.4 0 1 0 -5.6 111.6Z');
      b.cut('M9 105C12.6 106 11.6 110 14 112');
      break;
    case 'cap':
      b.cut('M-7.4 99.4C-2 102.6 4 103 9.6 101.4');
  }
  // The cobra on the brow.
  if (kind !== 'disk') b.cut('M9.4 101.6C13 102 11 105.6 13.6 107', OUTLINE * 0.6);
}

export interface Pose {
  /** Whose figure: the king in his apron, a god in a kilt or with a falcon's head, a goddess in her long dress. */
  readonly who: 'king' | 'god' | 'falcon' | 'goddess';
  readonly crown: Crown;
  readonly seated?: boolean;
  /** What the hands do: raised with an offering, or one forward with a sceptre and one down with the sign of life. */
  readonly hands: 'offer' | 'sceptre' | 'adore';
}

/** One figure, standing or enthroned, in its own units. */
export function figure(b: Carver, { who, crown: worn, seated = false, hands }: Pose): void {
  const low = seated ? -21.5 : 0;
  const woman = who === 'goddess';
  // The far arm lies behind the body.
  const far = (): void => {
    if (hands === 'sceptre') {
      b.arm([13, 85 + low], [22, 71 + low], [31, 73.6 + low], 4.4);
      b.cut(`M34.4 ${seated ? '0' : '1'}V${String(98 + low)}M31.4 ${String(96 + low)}C32.6 ${String(101 + low)} 36 ${String(101 + low)} 38.6 ${String(97.6 + low)}`);
    } else {
      b.arm([13, 85 + low], [25, 74.6 + low], [36, 86 + low], 5.4);
      b.body(`M37 ${String(92.6 + low)}C37.6 ${String(89 + low)} 45.6 ${String(89 + low)} 46.4 ${String(92.6 + low)}Z`);
      if (hands === 'offer') b.cut(`M41.6 ${String(93 + low)}C38.6 ${String(97 + low)} 40.6 ${String(101 + low)} 42 ${String(103 + low)}C43 ${String(100 + low)} 45 ${String(97 + low)} 41.6 ${String(93 + low)}`);
    }
  };
  far();
  if (seated) {
    b.body(THRONE);
    b.cut('M-18 26H10.4V3H-18M-18 14.5H-4.5V3', OUTLINE * 0.55, 0.5);
    b.body(LAP);
  } else if (woman) {
    b.body('M1.5 7C2 4 -.5 2 0 0L18 0C19 1.2 18 2.6 15 2.9C12 3.4 10.5 5 9.5 7Z');
    b.body('M-10.5 7C-10 4 -12.5 2 -12 0L6 0C7 1.2 6 2.6 3 2.9C0 3.4 -3 5 -4 7Z');
  } else {
    b.body(LEG_FRONT);
    b.body(LEG_REAR);
    b.cut('M-10.5 59C-17.5 45 -17 24 -15.6 7', OUTLINE * 0.7, 0.6);
  }
  b.at(0, low, 1, 1, () => {
    b.body(TORSO);
    if (woman) {
      if (!seated) b.body(DRESS);
    } else if (!seated) {
      b.body(who === 'king' ? APRON : KILT);
      b.cut(who === 'king' ? 'M-10.4 59.6L9 60M6.6 59.6L4 43.6M10 56L9 46M13 52L14 44.6' : 'M-10.4 59.6L9.4 60', OUTLINE * 0.6, 0.55);
    } else b.cut('M-10.2 61C-3 62.8 3 62.8 8.4 61.4', OUTLINE * 0.6, 0.55);
    b.body(who === 'falcon' ? FACE_FALCON : FACE_MAN);
    b.body(WIG);
    b.cut('M-10 88.6C-6 81.6 6 81.6 9.6 88.4M-12.4 87.8C-7 77.6 7.6 77.6 12.4 87.6', OUTLINE * 0.6, 0.5);
    b.cut(who === 'falcon' ? 'M3.6 99.6A1.4 1.4 0 1 0 6.4 99.6A1.4 1.4 0 1 0 3.6 99.6M5 98C5 96 3.6 95 2.6 94.4' : 'M3.4 98.6Q6 100 8.4 98.6Q6 97.4 3.4 98.6M3.2 100.6Q6 101.8 9 100.6', OUTLINE * 0.42, 0.6);
    if (who === 'god' || who === 'falcon') b.cut('M7.6 91.4L10.6 85.4', OUTLINE * 0.7);
    crown(b, worn);
    // The near arm, over the chest.
    if (hands === 'sceptre') {
      if (seated) b.arm([-17, 84.4], [-8, 70.5], [17, 64], 6);
      else {
        b.arm([-17.4, 84.4], [-19, 70], [-16.8, 57], 5);
        b.cut('M-16 45.5C-19.4 48 -18.8 52 -16 52C-13.2 52 -12.6 48 -16 45.5V38M-19.4 44H-12.6', OUTLINE * 0.7);
      }
    } else {
      b.arm([-17, 84.4], [-3.6, 71.6], [22, 86], hands === 'adore' ? 7 : 5.4);
    }
  });
}

/** Signs in a box 10 wide and 10 high; the second number is how much of the height each takes. */
const SIGNS: readonly (readonly [string, number])[] = [
  ['M.6 4.6L2 6.4L3.4 4.6L4.8 6.4L6.2 4.6L7.6 6.4L9.4 4.6', 0.5],
  ['M1 5C3 8 7 8 9 5C7 3.4 3 3.4 1 5ZM4 5A1.2 1.2 0 1 0 6.4 5A1.2 1.2 0 1 0 4 5', 0.62],
  ['M2.4 1L2.4 7C2.4 9.4 4.6 9.4 4.6 7V1M6.4 1V7C6.4 9.4 8.6 9.4 8.6 7V1', 1],
  ['M1 3C2 8 4 8.6 5 9.4C6 9 6.4 8 6 7L9.4 3.4C7 3 4 2.4 1 3ZM4 2.8L4 .6M6 2.8L6 .6', 1],
  ['M1 4C1 7.6 9 7.6 9 4Z', 0.46],
  ['M.8 6.8H9.2C8.6 3 1.4 3 .8 6.8Z', 0.5],
  ['M5 .8V6M2 5.6H8M5 6C2.4 7.6 3 9.6 5 9.6C7 9.6 7.6 7.6 5 6', 1],
  ['M2 5A3 3 0 1 0 8 5A3 3 0 1 0 2 5', 0.66],
  ['M1 3.6C4 3.2 6 4 8 5.6L9.2 7.6M8 5.6L9.4 5.2M1 3.6L.6 5', 0.6],
  ['M1.4 1.2V8.6H8.6V1.2M3.6 1.2V6.4H6.4', 0.95],
  ['M1 5C3 3.4 7 3.4 9 5C7 6.6 3 6.6 1 5Z', 0.42],
  ['M3 1C1.6 4 3 6 5.4 6C5 8 6 9.4 7.4 9.2M3 1H8.4M5.4 6C7.4 5 7.8 3 7.4 1', 1],
  ['M1 2H9M1 4H9', 0.5],
  ['M5 1V9.4M3 2.6H7M3 4.2H7M3 5.8H7', 1],
];

/** A column of signs from `top` down to `foot`, `wide` metres wide between two fine rules. */
export function text(b: Carver, a: number, top: number, foot: number, seed: number, wide = 0.062, ruled = true): void {
  if (!b.holds(a, wide)) return;
  if (ruled) b.uprights([a - wide * 0.62, a + wide * 0.62], foot, top, 0.005, 0.5);
  let y = top - 0.008;
  for (let k = 0; y > foot + 0.02; k++) {
    const [d, high] = SIGNS[(seed * 5 + k * 3 + ((k * k) >> 2)) % SIGNS.length] ?? ['', 1];
    const tall = high * wide;
    if (y - tall < foot - 0.004) break;
    b.at(a - wide / 2, y - wide * (0.5 + high / 2), wide / 10, 1, () => { b.cut(d, 0.0075, 0.8); });
    y -= tall + 0.007;
  }
}

/** A king's name in its ring, `wide` by `tall` metres, its foot's bar at `y`; two feathers and a disk over it if `topped`. */
export function cartouche(b: Carver, a: number, y: number, seed: number, wide = 0.085, tall = 0.3, topped = false): void {
  if (!b.holds(a, wide)) return;
  const [h, r] = [wide / 2, wide * 0.42];
  const [l, right, up] = [String(a - h), String(a + h), String(y + tall)];
  b.cut(`M${l} ${String(y + r)}V${String(y + tall - r)}C${l} ${up} ${right} ${up} ${right} ${String(y + tall - r)}V${String(y + r)}C${right} ${String(y + 0.006)} ${l} ${String(y + 0.006)} ${l} ${String(y + r)}ZM${l} ${String(y - 0.004)}H${right}`, 0.0095, 0.9);
  text(b, a, y + tall - 0.02, y + 0.014, seed, wide * 0.7, false);
  if (topped) {
    b.cut(`M${String(a - 0.012)} ${String(y + tall + 0.03)}a.012 .012 0 1 0 .024 0a.012 .012 0 1 0 -.024 0M${String(a - h)} ${String(y + tall + 0.012)}Q${String(a)} ${String(y + tall + 0.02)} ${String(a + h)} ${String(y + tall + 0.012)}`, 0.007, 0.8);
  }
}

/** A row of lotus flowers and buds on their stems, from `a0` to `a1`, feet on `y`. */
export function lotus(b: Carver, a0: number, a1: number, y: number, tall: number, pitch = 0.098): void {
  const count = Math.max(1, Math.round((a1 - a0) / pitch));
  for (let k = 0; k < count; k++) {
    b.at(a0 + ((a1 - a0) * (k + 0.5)) / count, y, tall / 10, 1, () => {
      b.cut('M0 0V6.6M-3 9.8C-2.4 7.4 -1.2 6.4 0 6.4C1.2 6.4 2.4 7.4 3 9.8ZM-3.3 9.8H3.3M0 9.6V7M-1.6 9.6L-.6 7M1.6 9.6L.6 7', 0.0075, 0.8);
      b.cut('M3.3 0V4C2.4 5 2.5 6.4 3.3 7.2C4.1 6.4 4.2 5 3.3 4', 0.007, 0.75);
      b.cut('M0 9.8C1 12 2.4 11.4 3.3 9.8', 0.005, 0.4);
    });
  }
}

/** Upright reeds, a groove every `pitch` metres. */
export function reeds(b: Carver, a0: number, a1: number, y0: number, y1: number, pitch = 0.03): void {
  if (!b.holds((a0 + a1) / 2, (a1 - a0) / 2)) return;
  const count = Math.max(1, Math.round((a1 - a0) / pitch));
  b.uprights(Array.from({ length: count + 1 }, (_, k) => a0 + ((a1 - a0) * k) / count), y0, y1, 0.0115, 0.75);
}

/** Level rules from `a0` to `a1`. */
export function rules(b: Carver, a0: number, a1: number, heights: readonly number[], width = 0.009): void {
  b.levels(heights, a0, a1, width, 0.6);
}

/** A stack of lotus cups on a post, as on the door jambs. */
export function cups(b: Carver, a: number, y0: number, y1: number, wide: number): void {
  const count = Math.round((y1 - y0) / (wide * 1.05));
  for (let k = 0; k < count; k++) {
    b.at(a, y0 + ((y1 - y0) * k) / count, wide / 10, 1, () => {
      b.body('M-1.6 0C-2 3 -4.4 5 -4.6 9H4.6C4.4 5 2 3 1.6 0Z', 0.8);
      b.cut('M-4.6 7.4H4.6M0 7.4V2M-2.4 7.4L-1 2.4M2.4 7.4L1 2.4', 0.005, 0.5);
    });
  }
}

/** A serpent that winds up from `y0` and rears its head at `y1`, `wide` metres across. */
export function serpent(b: Carver, a: number, y0: number, y1: number, wide: number, turn: 1 | -1): void {
  b.at(a, y0, (y1 - y0) / 100, turn, () => {
    const w = (wide * 50) / (y1 - y0);
    const x = (k: number): string => (k * w).toFixed(2);
    b.limb(`M${x(0.3)} 1C${x(1.2)} 8 ${x(1)} 14 ${x(-0.6)} 21S${x(-1)} 33 ${x(0.6)} 41S${x(1)} 53 ${x(-0.6)} 61S${x(-0.6)} 74 ${x(0.5)} 78C${x(1.3)} 84 ${x(-0.7)} 84 ${x(-0.3)} 90C${x(-0.1)} 95 ${x(0.9)} 97 ${x(1.1)} 99`, w * 0.36);
  });
}

/** Offerings between king and god: a tall jar, or a stand with flames, `tall` metres high. */
export function vessel(b: Carver, a: number, y: number, tall: number, stand: boolean): void {
  b.at(a, y, tall / 10, 1, () => {
    if (stand) {
      b.body('M-1.5 0L-.4 1.6L-.35 6L-1.6 7.8H1.6L.35 6L.4 1.6L1.5 0Z');
      b.cut('M-1 8C-1.4 9.4 .4 10 -.2 11.6M.2 8C0 9.6 1.4 10 .8 12M1.2 8C1 9 2 9.8 1.8 10.6', 0.009, 0.7);
    } else {
      b.body('M-.7 0C-.9 2 -1.3 3 -1.25 4C-1.2 5.2 -.6 6 -.5 7.4L-.7 8.2H.7L.5 7.4C.6 6 1.2 5.2 1.25 4C1.3 3 .9 2 .7 0Z');
      b.cut('M-.9 8.4C-1.1 9.6 -.5 10 0 10C.5 10 1.1 9.6 .9 8.4Z', 0.008, 0.7);
    }
  });
}

type Spot = readonly [x: number, y: number];
/** The point `t` of the way along the bow from `from` to `to` that leans toward `by`. */
const bow = (from: Spot, by: Spot, to: Spot, t: number): Spot => {
  const at = (k: 0 | 1): number => (1 - t) ** 2 * from[k] + 2 * t * (1 - t) * by[k] + t ** 2 * to[k];
  return [at(0), at(1)];
};

/** One tier of a wing's feathers, in shares of the wing's length and height: the lines its roots and its fanned tips lie on, how many fan out with points, how many
 * more turn down to the foot with round ends, and how far those of the foot lean at the wing's end and by the disk. */
interface Tier {
  readonly root: (t: number) => Spot;
  readonly tip: (t: number) => Spot;
  readonly fan: number;
  readonly turning: number;
  readonly lean: readonly [end: number, disk: number];
}
const SCALES = { rows: 5, tall: 0.105, wide: 0.0336 } as const;
const FIRST: Tier = {
  root: (t) => bow([0.457, 0.345], [0.455, 0.05], [0.4, -0.147], t), tip: (t) => bow([0.712, 0.345], [0.7, -0.12], [0.56, -0.385], t), fan: 7, turning: 3, lean: [0.075, 0.035],
};
const SECOND: Tier = { root: FIRST.tip, tip: (t) => bow([0.97, 0.3], [1.07, -0.2], [0.845, -0.605], t), fan: 8, turning: 5, lean: [0.13, 0.045] };

/**
 * The sun's disk between two spread wings, `half` metres to a wing's tip and `tall` high, as the temple's architrave carries it (DT563): under a bar along its head each
 * wing has five rows of scales, and round them two tiers of feathers, pointed where they fan out at its end and round along its foot. Two serpents rise beside the disk,
 * which is `disk` metres in radius; neither is cut if it is 0.
 */
export function winged(b: Carver, a: number, y: number, half: number, tall: number, disk: number): void {
  const near = Math.max((disk * 1.5) / half, 0.02);
  const line = 0.0075 * Math.min(1, half / 0.75);
  const step = Math.max(0.0295, 0.018 / half);
  const at = ([x, h]: Spot): string => `${(x * half).toFixed(4)} ${(h * tall).toFixed(4)}`;
  const feathers = ({ root, tip, fan, turning, lean }: Tier): string => {
    const [end, foot] = tip(1);
    const [, head] = root(1);
    const lines: (readonly [Spot, Spot])[] = Array.from({ length: fan + turning + 1 }, (_, k) => [root(k / (fan + turning)), k <= fan ? tip(k / fan) : [end - step * (k - fan), foot]]);
    const last = end - step * turning;
    for (let x = last - step; x > near; x -= step) {
      const t = Math.max(0, (x - 0.15) / (last - 0.15));
      lines.push([[Math.max(near, x - lean[1] - (lean[0] - lean[1]) * t), head], [x, foot]]);
    }
    let d = '';
    lines.forEach(([r, t], k) => {
      d += `M${at(r)}L${at(t)}`;
      const next = lines[k + 1]?.[1];
      if (!next) return;
      // How far a feather's end stands out from the line between its corners, and whether it is a point.
      const [mx, my] = [(t[0] + next[0]) / 2, (t[1] + next[1]) / 2];
      const [ox, oy] = [mx - r[0], (my - r[1]) * (tall / half)];
      const out = (k < fan ? 0.034 : 0.02) / Math.hypot(ox, oy);
      const apex: Spot = [mx + ox * out, my + oy * out * (half / tall)];
      d += k < fan ? `L${at(apex)}L${at(next)}` : `Q${at(apex)} ${at(next)}`;
    });
    return d;
  };
  for (const turn of [1, -1] as const) {
    b.at(a, y, 1, turn, () => {
      b.cut(feathers(FIRST), line, 0.7);
      b.cut(feathers(SECOND), line, 0.75);
      b.cut(`M${at([0.457, 0.36])}L${at([0.712, 0.36])}Q${at([0.9, 0.36])} ${at([0.97, 0.3])}`, line, 0.6);
      // The bar along the wing's head, and the scales.
      b.cut(`M${at([0.02, 0.44])}L${at([0.42, 0.44])}Q${at([0.468, 0.44])} ${at([0.462, 0.27])}M${at([near, 0.362])}L${at([0.42, 0.362])}`, line, 0.75);
      let rows = '';
      const { rows: count, tall: up, wide } = SCALES;
      for (let j = 0; j < count; j++) for (let x = near + (j % 2) * wide * 0.5; x < 0.43 - 0.03 * (j / 4) ** 2 - wide * 0.6; x += wide) {
        const h = 0.36 - up * j;
        rows += `M${at([x, h])}Q${at([x, h - up])} ${at([x + wide / 2, h - up])}Q${at([x + wide, h - up])} ${at([x + wide, h])}`;
      }
      b.cut(rows, line * 0.75, 0.62);
      if (disk === 0) return;
      const sun = (x: number, h: number): string => `${(disk * x).toFixed(4)} ${(disk * h).toFixed(4)}`;
      if (tall > 0.22) b.cut([0, 0.24, 0.48, 0.74, 1].map((x) => `M${sun(x, -1.08)}L${sun(x * 1.3 + 0.06, -1.6)}`).join(''), line, 0.65);
      b.limb(`M${sun(0.5, -1.02)}C${sun(0.95, -1.27)} ${sun(1.48, -1.2)} ${sun(1.42, -0.6)}L${sun(1.3, 0)}C${sun(1.26, 0.3)} ${sun(1.3, 0.45)} ${sun(1.6, 0.4)}`, disk * 0.27);
    });
  }
  if (disk > 0) b.body(`M${String(a - disk)} ${String(y)}A${String(disk)} ${String(disk)} 0 1 0 ${String(a + disk)} ${String(y)}A${String(disk)} ${String(disk)} 0 1 0 ${String(a - disk)} ${String(y)}Z`);
}
