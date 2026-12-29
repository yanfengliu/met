/** The lower register of 23.3.468. The cuts between bearers suggest groups of signs.
 * See the Met's detail of the baskets and the arrangement of the west wall in fig. 27 (1998). */
import type { Incisions } from './incisions.js';

type Point = readonly [number, number];

function carving(p: Incisions, x: number, y: number, strength: number) {
  const move = (v: readonly Point[]): Point[] => v.map(([u, h]) => [x + u, y + h]);
  const line = (v: readonly Point[], width = 4, depth = .78): void => { p.line(move(v), width, strength * depth); };
  const form = (v: readonly [Point, ...Point[]], rise = .17): void => {
    p.shape(move(v), -rise * strength);
    line([...v, v[0]]);
  };
  const bead = (u: number, h: number, r: number): void => {
    p.oval(x + u, y + h, r, r, strength * .72);
    p.oval(x + u - .6, y + h - .7, r * .64, r * .64, -strength * .14);
  };
  return { line, form, bead };
}

/** Short groups separated by spaces where the stone is worn or the work unfinished. */
function column(p: Incisions, x: number, y: number, signs: string, strength = .8): void {
  for (const sign of signs) {
    const { line, form, bead } = carving(p, x, y, strength);
    switch (sign) {
      case 'b': // A perched bird.
        form([[-14, 15], [-5, 9], [2, 8], [5, 0], [10, 1], [15, 6], [8, 5], [5, 16], [-4, 18]]);
        line([[1, 16], [-2, 21], [6, 21]], 3);
        break;
      case 'r':
        line([[-15, 7], [-9, 2], [-4, 7], [1, 2], [6, 7], [11, 2], [15, 7]], 3.5);
        line([[-15, 14], [15, 14]], 5);
        break;
      case 'o':
        bead(-7, 8, 6.8);
        bead(8, 8, 6);
        break;
      case 'j':
        form([[-11, 0], [-3, 0], [-2, 18], [-10, 19]]);
        line([[6, 1], [12, 15], [6, 15], [6, 1]], 3);
        break;
      case 's':
        line([[-13, 17], [-11, 4], [8, 3], [14, 7], [-4, 10], [-8, 16], [11, 16]]);
        break;
      case 'v':
        form([[-13, 2], [13, 2], [6, 9], [-7, 9]]);
        line([[-9, 16], [11, 16]], 3);
        break;
    }
    y += sign === 'b' ? 25 : sign === 'j' ? 23 : 20;
  }
}

type Load = 'grain' | 'fruit' | 'jars' | 'covered' | 'bowl';

/** The baskets rest on pads above the wigs. */
function basket(p: Incisions, x: number, kind: Load, strength: number): void {
  const { line, form, bead } = carving(p, x, 544, strength);
  const wide = kind === 'grain' || kind === 'fruit' || kind === 'covered';
  const r = wide ? 39 : 22;
  if (wide) {
    form([[-r, -31], [-27, -12], [-10, -3], [13, -3], [31, -13], [r, -31]]);
    line([[-30, -22], [-9, -9], [10, -9], [32, -23]], 3, .5);
  } else form([[-r, -31], [-9, 0], [10, 0], [r, -31]]);
  line([[-r - 1, -32], [r + 1, -32]], 4, .95);
  if (kind === 'bowl') return;
  if (kind === 'jars') {
    for (const u of [-16, 0, 16]) {
      form([[u - 5, -32], [u - 7, -49], [u - 3, -55], [u - 5, -61], [u + 4, -61], [u + 3, -54], [u + 7, -46], [u + 5, -32]]);
    }
    line([[-24, -64], [23, -64]]);
  } else if (kind === 'fruit') {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) bead(14 * j - 28 + (i % 2) * 3, -39 - i * 12, 6.7);
    form([[-35, -69], [-26, -74], [20, -76], [31, -70], [24, -68]]);
  } else {
    for (const u of [-24, -6, 14, 27]) bead(u, u === -6 ? -39 : -44, u === 27 ? 6 : 9);
    if (kind === 'grain') {
      form([[-37, -43], [-30, -60], [-9, -69], [16, -71], [37, -60], [21, -56], [-10, -55]]);
      for (let i = -23; i <= 18; i += 9) line([[i - 5, -56], [i + 6, -67]], 3, .6);
    } else {
      form([[-41, -47], [-34, -65], [-13, -72], [19, -70], [38, -62], [44, -51], [37, -48], [25, -58], [-20, -60]]);
      line([[-29, -55], [-25, -42], [7, -38], [23, -43], [28, -55]], 3);
    }
  }
}

type Hand = 'pails' | 'reed' | 'staff' | 'vessel';
function bearer(p: Incisions, x: number, kind: Load, hand: Hand, strength: number, kilt = false): void {
  const { line, form, bead } = carving(p, x, 550, strength);
  // Exposed legs and two feet in profile. The second foot is partly lost on the long gowns.
  const hem = kilt ? 93 : 123;
  line([[-11, hem], [-16, 146], [-12, 151], [5, 151], [-9, 144], [-3, hem]], 3.6);
  line([[7, hem], [18, 149], [41, 149], [25, 143], [16, hem]], 4);
  form([[-16, 18], [-3, 14], [6, 16], [14, 25], [10, 47], [14, 58], [20, hem], [-19, hem], [-11, 57], [-14, 38]]);
  line([[-13, 40], [11, kilt ? 48 : 40]], 4);
  if (kilt) line([[10, 48], [-6, 82], [14, 61]], 3);
  else line([[-7, 20], [-4, 39], [4, 39], [7, 19]], 3, .56);
  // The fringe falls behind the ear. A small dark mass survives on a few short wigs.
  form([[-14, 2], [-8, -6], [5, -6], [10, -3], [15, 5], [12, 6], [11, 12], [4, 12], [4, 16], [-9, 14]]);
  const edge = kilt ? 13 : 36;
  p.shape([[x - 15, 563], [x - 11, 546], [x + 3, 543], [x + 10, 550], [x - 2, 552], [x - 4, 559], [x - 8, 550 + edge], [x - 21, 551 + edge]], strength * (kilt ? .53 : .21));
  line([[-21, edge], [-15, 5], [-9, -4], [0, -6], [10, 0], [-2, 1], [-8, edge]], 3.4);
  p.oval(x + 6, 554, 3, 1.7, strength);
  const reach = kind === 'grain' || kind === 'fruit' || kind === 'covered' ? 39 : 23;
  form([[11, 22], [reach + 6, 1], [reach + 2, -30], [reach - 1, -37], [reach + 7, -30], [reach + 15, 5], [13, 33]]);
  basket(p, x, kind, strength);
  if (hand === 'pails' || hand === 'vessel') {
    form([[-18, 21], [-23, 30], [-22, 74], [-27, 87], [-19, 89], [-14, 75], [-12, 29]]);
    line([[-22, 83], [-32, 97], [-16, 97], [-21, 86]], 3);
    if (hand === 'pails') form([[-34, 97], [-14, 97], [-17, 110], [-31, 113]]);
    else {
      form([[-28, 97], [-19, 97], [-20, 101], [-16, 115], [-24, 124], [-32, 113], [-27, 101]]);
      line([[-30, 108], [-18, 108]], 3);
    }
  } else {
    form([[-19, 21], [-26, 33], [-31, 56], [-19, 54], [12, 34], [8, 29], [-20, 42], [-13, 27]]);
    if (hand === 'reed') {
      line([[-25, 121], [12, 22], [24, 18]], 5);
      line([[-20, 120], [16, 22], [26, 19]], 2.5, .45);
    } else {
      line([[-27, -3], [44, 81]], 5);
      for (let i = 0; i < 3; i++) line([[-24, 1], [-41 + 8 * i, -18]], 3.8);
    }
    bead(10, 32, 4);
  }
}

export function offerings(p: Incisions): void {
  // The first man's load has worn away. A hand and the free end of the skirt remain.
  p.line([[81, 679], [73, 616], [87, 572], [125, 544]], 4, .47);
  p.line([[94, 511], [112, 512], [128, 541]], 4, .52);
  column(p, 154, 473, 'bvs oorsjr', .91);
  bearer(p, 204, 'jars', 'pails', .51);
  column(p, 266, 471, 'vo jbssjb', .89);
  bearer(p, 321, 'grain', 'reed', .93);
  column(p, 389, 485, 'vrsb j s', .58);
  bearer(p, 445, 'fruit', 'pails', .82);
  column(p, 500, 520, 'jsbrjo', .81);
  // A detached headdress, then an incomplete skirt.
  p.line([[540, 486], [562, 464], [583, 472], [596, 492], [582, 503], [534, 505]], 4, .62);
  p.line([[537, 615], [540, 671], [595, 670], [588, 614]], 4, .58);
  column(p, 632, 491, 'jrsjjssrv');
  p.line([[643, 495], [655, 472], [664, 495], [675, 471], [687, 495], [699, 473], [724, 495]], 4, .61);
  p.line([[661, 539], [719, 655]], 5, .83);
  p.line([[653, 599], [665, 562], [688, 581], [658, 608], [676, 640], [712, 642]], 4, .64);
  p.line([[678, 641], [672, 697], [700, 701]], 4, .54);
  bearer(p, 816, 'grain', 'pails', .72);
  column(p, 925, 494, 'sv  b', .46);
  bearer(p, 1008, 'covered', 'reed', .56);
  // A small animal in the gap between two carriers.
  const calf = carving(p, 853, 629, .72);
  calf.form([[0, 23], [5, 9], [64, 5], [79, -7], [98, -5], [113, 10], [96, 13], [78, 30], [52, 37], [9, 34]]);
  calf.line([[79, -6], [86, 1], [81, 8]], 3);
  calf.line([[95, -5], [90, -16], [102, -13]], 3.5);
  p.oval(950, 632, 2.5, 2, .78);
  for (const u of [12, 33, 62, 74]) calf.line([[u, 32], [u + 6, 50], [u + 17, 68]], 3.4, .6);
  column(p, 1082, 520, 'bjrr b', .65);
  bearer(p, 1148, 'fruit', 'staff', .92);
  column(p, 1211, 477, 'bjsvbssrj', .89);
  p.line([[1237, 670], [1248, 615], [1245, 581], [1270, 571], [1289, 681]], 4, .66);
  p.line([[1242, 587], [1239, 632], [1232, 643], [1261, 648]], 5, .71);
  column(p, 1328, 584, 'ssjj', .62);
  bearer(p, 1394, 'bowl', 'vessel', .91, true);
  column(p, 1460, 477, 'jbbsjjbr', .8);
  bearer(p, 1511, 'grain', 'reed', .57);
  column(p, 1574, 475, 'bbbbr j', .96);
  bearer(p, 1618, 'jars', 'vessel', .77);
  column(p, 1681, 509, 'jvbssrj', .71);
  basket(p, 1750, 'jars', .69);
  p.line([[1763, 544], [1765, 523], [1783, 524], [1785, 558]], 4, .55);
  column(p, 1836, 474, 'br', .72);
  // Traces of the red underdrawing at the feet and beneath the loads.
  p.red([[113, 702], [314, 701], [424, 703]], 3.5, .31);
  p.red([[1067, 702], [1171, 701], [1212, 703]], 3.5, .24);
  p.red([[388, 545], [474, 544], [517, 545]], 3, .16);
}
