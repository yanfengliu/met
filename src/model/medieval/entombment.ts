/**
 * The Entombment from the chapel of the castle of Biron, in the Medieval Treasury (docs/research/interior-images.md #185): Christ laid out on a painted
 * tomb, five who mourn behind it, one at His head and one at His feet, four angels over them, under a moulded arch in a carved stone frame on a dark plinth.
 * Its sizes are read on that picture against the people in it, taken as life size. The place on the wall is the picture's: past the pier that ends the
 * joinery with the stained glass.
 */
import { Matrix4 } from '../collection/armour/vec.js';
import type { P2, P3, Pen, Tone } from './pen.js';
import { arched, band, CORNICE, reveal, rim, strip, wallAt } from './fabric.js';
import { stuff } from './tones.js';
import { boss, mound, person, put, round } from './work-parts.js';

/** The wall it stands against (./treasury.ts), and its middle along it. */
const [X, WALL] = [26.2, -105.396] as const;
const PLINTH = 0.62;
const [HALF, TOP] = [1.52, 3.72] as const;
const [OLD_STONE, GREY_STONE, ROOM, SKY] = [stuff('#97705a', 0.8, 'carved'), stuff('#84766a', 0.85, 'carved'), stuff('#aaa8a1', 0.9, 'plaster'), stuff('#8ba6a8', 0.9, 'plaster')] as const;
const PALE = stuff('#c8b28a', 0.62, 'carved');

/** The plinth, the frame, the arch and the tomb: what the walk meets. */
export function tomb(pen: Pen): void {
  pen.at(wallAt(X, WALL, 'east'));
  pen.use(stuff('#4b4641', 0.7, 'plaster'));
  strip(pen, -2, 0, 2, PLINTH - 0.09, 0, 1.2);
  strip(pen, -2.04, PLINTH - 0.09, 2.04, PLINTH, 0, 1.25);
  pen.use(SKY).board(arched(0, 1.36, PLINTH, 2.02, 1.12, 10).reverse(), 0.05, 0.05, 'f');
  // Three mouldings step out from the back of the recess to the wall round it.
  const ways = [[1.28, 1.05, 0.05], [1.37, 1.15, 0.36], [1.47, 1.26, 0.43]].map(([half = 0, rise = 0, z = 0]) => ({ way: arched(0, half, PLINTH, 2.02, rise, 12), z }));
  pen.use(GREY_STONE);
  ways.forEach(({ way, z }, k) => {
    const next = ways[k + 1];
    if (!next) return;
    reveal(pen, way, z, next.z);
    band(pen, way, next.way, next.z);
  });
  const outer = ways[2]?.way ?? [];
  rim(pen, outer, 0.34, 0.43);
  pen.use(ROOM).board([[-HALF, PLINTH], ...outer, [HALF, PLINTH], [HALF, TOP], [-HALF, TOP]], 0.34, 0.34, 'f');
  // The carved frame: two pilasters with a stem of leaves up each, and a deep lintel under a cornice.
  pen.use(OLD_STONE);
  for (const s of [-1, 1]) {
    pen.box(s > 0 ? HALF : -HALF - 0.3, PLINTH, 0, s > 0 ? HALF + 0.3 : -HALF, TOP, 0.5, 'z');
    for (let k = 0; k < 9; k += 1) boss(pen, s * (HALF + 0.15), PLINTH + 0.24 + 0.33 * k, 0.5, k % 2 === 0 ? 0.1 : 0.05, 0.14, 0.035, 6);
  }
  pen.box(-HALF - 0.34, TOP, 0, HALF + 0.34, TOP + 0.4, 0.53, 'z');
  for (let k = 0; k < 11; k += 1) boss(pen, (k - 5) * 0.32, TOP + 0.2, 0.53, 0.14, k % 2 === 0 ? 0.1 : 0.06, 0.03, 6);
  pen.run([[-HALF - 0.34, 0], [-HALF - 0.34, 0.53], [HALF + 0.34, 0.53], [HALF + 0.34, 0]], TOP + 0.6, CORNICE);
  // The tomb: worn painted panels between plain edges, and a step.
  pen.use(PALE);
  strip(pen, -1.14, PLINTH, 1.14, PLINTH + 0.07, 0.3, 1.02);
  strip(pen, -1.06, PLINTH + 0.07, 1.06, 1.2, 0.3, 0.94);
  for (const [x0, x1, colour] of [[-0.98, -0.05, '#96906f'], [0.05, 0.98, '#8d8768']] as const) { pen.use(stuff(colour, 0.8, 'carved')); pen.face([[x0, 0.76, 0.943], [x1, 0.76, 0.943], [x1, 1.12, 0.943], [x0, 1.12, 0.943]]); }
  pen.at(null);
}

const cloth = (colour: string): Tone => stuff(colour, 0.62, 'draped');
const SKIN = stuff('#d2b88c', 0.55, 'plaster');

/** Christ on His back, His head to the left: bare but for a cloth, one leg a little drawn up, His hands crossed on it. */
function laidOut(pen: Pen, h: number): void {
  const flesh = stuff('#bf9f6e', 0.55, 'carved');
  const trunk = [[0.5, 0.088, 0.06], [0.6, 0.08, 0.056], [0.7, 0.104, 0.074], [0.79, 0.116, 0.064], [0.86, 0.036, 0.04]] as const;
  const wrap = [[0.36, 0.1, 0.05], [0.44, 0.106, 0.078], [0.53, 0.09, 0.066]] as const;
  const shell = (rows: readonly (readonly [number, number, number])[]): void => { pen.skin(6, rows.length - 1, (i, j) => { const [y, rx, rz] = rows[j] ?? [0, 0, 0]; const a = (Math.PI * i) / 6; return [rx * h * Math.cos(a), y * h, rz * h * Math.sin(a)]; }, true); };
  pen.use(flesh);
  shell(trunk);
  for (const s of [-1, 1]) {
    pen.tube([[s * 0.05 * h, 0.44 * h, 0.03 * h], [s * 0.046 * h, 0.26 * h, (s > 0 ? 0.075 : 0.05) * h], [s * 0.034 * h, 0.05 * h, 0.03 * h], [s * 0.036 * h, 0.025 * h, 0.1 * h]], [0.05 * h, 0.036 * h, 0.022 * h, 0.014 * h], 4);
    pen.tube([[s * 0.108 * h, 0.78 * h, 0.015 * h], [s * 0.142 * h, 0.62 * h, 0.012 * h], [s * -0.012 * h, 0.49 * h, 0.088 * h]], [0.028 * h, 0.025 * h, 0.015 * h], 3);
  }
  const skull = (r: number, y0: number, dz: number, from: number, rows: number): void => { pen.skin(5, rows, (i, j) => { const [a, b] = [(Math.PI * i) / 5, from + ((Math.PI / 2 - from) * j) / rows]; return [r * h * Math.cos(b) * Math.cos(a), y0 * h + 1.25 * r * h * Math.sin(b), dz * h + 1.1 * r * h * Math.cos(b) * Math.sin(a)]; }, true); };
  skull(0.055, 0.92, 0.02, -1.2, 3);
  pen.use(stuff('#6f5534', 0.7, 'carved'));
  skull(0.066, 0.94, 0.002, -0.2, 2);
  boss(pen, 0, 0.872 * h, 0.05 * h, 0.03 * h, 0.035 * h, 0.03 * h, 5);
  pen.use(stuff('#d9c9a4', 0.7, 'pleated'));
  shell(wrap);
}

/** An angel in relief: a small bust with wings raised behind it and its robe swept up under it. */
function angel(pen: Pen): void {
  pen.use(stuff('#a5834c', 0.55, 'carved'));
  for (const s of [-1, 1]) {
    const wing: P2[] = [[s * 0.03, -0.02], [s * 0.17, 0.0], [s * 0.29, 0.12], [s * 0.3, 0.25], [s * 0.16, 0.22], [s * 0.05, 0.1]];
    mound(pen, s > 0 ? wing : wing.reverse(), [s * 0.16, 0.12], 0, 0.04);
  }
  pen.use(stuff('#d3bf92', 0.62, 'pleated'));
  mound(pen, [[-0.09, -0.04], [-0.17, -0.14], [-0.12, -0.27], [0.02, -0.31], [0.17, -0.26], [0.13, -0.13], [0.1, -0.04]], [0, -0.16], 0, 0.13);
  mound(pen, round(0, 0.02, 0.095, 0.115, 7, 0.4), [0, 0.03], 0.02, 0.13);
  pen.use(stuff('#7d6140', 0.7, 'carved'));
  boss(pen, 0, 0.185, 0.06, 0.072, 0.078, 0.05, 7);
  pen.use(SKIN);
  boss(pen, 0, 0.17, 0.085, 0.046, 0.056, 0.055, 6);
}

/** Those who stand and lie there. */
export function mourners(pen: Pen): void {
  pen.at(wallAt(X, WALL, 'east'));
  const shroud = stuff('#d2c4a2', 0.7, 'pleated');
  pen.use(shroud).box(-1.12, 1.2, 0.34, 1.12, 1.235, 0.97, 'yz');
  // The cloth hangs in a curve before the tomb, and is gathered at both ends in the hands that hold it.
  pen.skin(8, 1, (i, j): P3 => { const u = -1 + i / 4; return [1.1 * u, j === 0 ? 1.235 - 0.17 * (1 - u * u) : 1.235, 0.975 - 0.012 * j]; });
  for (const s of [-1, 1]) { const end: P2[] = [[s * 1.04, 1.25], [s * 1.0, 1.02], [s * 1.07, 0.84], [s * 1.15, 1.0], [s * 1.17, 1.24]]; mound(pen, s < 0 ? end : end.reverse(), [s * 1.08, 1.1], 0.95, 0.09); }
  pen.with(new Matrix4().set(0, -1, 0, 0.92, 0, 0, 1, 1.25, -1, 0, 0, 0.66, 0, 0, 0, 1), () => { laidOut(pen, 1.74); });
  // Saint John with curling hair, three veiled women, and the Magdalene, who stands taller at the right.
  const brown = stuff('#86683f', 0.7, 'carved');
  ([[-0.76, 1.56, 0.35, '#c4a878'], [-0.34, 1.6, 0.3, '#d6c49c'], [0.0, 1.66, 0, '#dccdaa'], [0.36, 1.62, -0.5, '#d2bf94'], [0.78, 1.8, -0.45, '#b99c6a']] as const).forEach(([x, h, turn, colour], k) => {
    person(pen, put(x, PLINTH, 0.24, turn), { h, robe: cloth(colour), flesh: SKIN, hair: brown, half: true, wide: 1.12, veil: k > 0 && k < 4 });
  });
  // Joseph of Arimathea at His head and Nicodemus at His feet, bearded and hatted, their coats to the knee over a robe.
  for (const [x, h, turn, robe, coat, hat] of [[-1.23, 1.5, 0.75, '#8d7b5c', '#a58c60', '#7f6a48'], [1.27, 1.62, -0.8, '#877354', '#9a7f55', '#6f5c44']] as const) {
    pen.with(put(x, PLINTH, 0.84, turn), () => {
      person(pen, put(0, 0, 0), { h, robe: cloth(robe), flesh: SKIN, hair: brown, wide: 0.98 });
      pen.use(cloth(coat)).lathe([[0.16 * h, 0.27 * h], [0.128 * h, 0.55 * h]], 9, 60);
      pen.use(stuff(hat, 0.7, 'carved')).lathe([[0.066 * h, 0.958 * h], [0.073 * h, 0.988 * h], [0.058 * h, 1.02 * h], [0, 1.03 * h]], 8, 70);
      pen.use(brown);
      boss(pen, 0, 0.865 * h, 0.045 * h, 0.04 * h, 0.05 * h, 0.05 * h, 6);
    });
  }
  for (const [x, y, lean] of [[-0.82, 2.46, 0.2], [-0.29, 2.7, 0.05], [0.3, 2.7, -0.08], [1.0, 2.36, -0.25]] as const) pen.with(new Matrix4().makeTranslation(x, y, 0.09).multiply(new Matrix4().makeRotationZ(lean)), () => { angel(pen); });
  pen.at(null);
}
