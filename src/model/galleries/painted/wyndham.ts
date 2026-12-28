/** Sargent, The Wyndham Sisters, 1899. An independent study for Gallery 771.
 * See docs/research/painted-works.md for the catalogue and the limits of the reference. */
import { drift, held, mixed, rgb } from './easel.js';
import type { Easel, V2 } from './easel.js';

const pearl = '#fff9e6', ivory = '#f0e5d2', silver = '#aaa7a6', violet = '#726675';
const skin = '#efb68c', pink = '#d98a71', light = '#ffdbac', sienna = '#975442', umber = '#44292a';

/** Place the figures in percentages of the canvas. The broad shapes turn from light into shadow
 * along a chosen axis. Narrow brushfuls laid over them break up the edges and pick out the folds. */
function brushes(e: Easel) {
  const at = ([x, y]: V2): V2 => [e.a * x / 100, y / 100];
  function plane(from: string, to: string, points: readonly V2[], angle = 0.65): void {
    const a = rgb(from), b = rgb(to), u = Math.cos(angle), v = Math.sin(angle), corners = points.map(at);
    const stops = corners.map(([x, y]) => x * u + y * v);
    const start = Math.min(...stops), span = Math.max(...stops) - start || 1;
    e.shape(corners, (x, y) => mixed(a, b, held((x * u + y * v - start) / span + 0.25 * drift(x, y, 3.8))));
  }
  function stroke(ink: string, w: number, end: number, points: readonly V2[], alpha = 1): void {
    e.line(points.map(at), [w / 100, end / 100], rgb(ink), alpha);
  }
  function touch(ink: string, x: number, y: number, rx: number, ry: number, turn = 0, alpha = 1, soft = 0.25): void {
    e.oval(x * e.a / 100, y / 100, rx * e.a / 100, ry / 100, rgb(ink), alpha, turn, soft);
  }
  function flecks(x: number, y: number, rx: number, ry: number, n: number, palette: readonly string[], way: number): void {
    e.dabs(n, e.in(...at([x - rx, y - ry]), ...at([x + rx, y + ry])),
      () => e.about(rgb(e.of(palette)), 0.07), 0.026, 0.011, () => e.near(way, 0.8), 0.74);
  }
  return { plane, stroke, touch, flecks };
}
type Brushes = ReturnType<typeof brushes>;

/** The Watts portrait recedes into the wall above the sitters. Only one edge of its gilding catches the light. */
function drawingRoom(e: Easel, { plane, stroke, touch, flecks }: Brushes): void {
  e.wash(rgb('#171b17'), rgb('#714132'), 0.086, 1.65);
  touch('#828052', 72, 27, 29, 24, -0.34, 0.36, 1.2);
  for (const x of [5, 12, 17, 84, 95]) {
    stroke('#100f13', e.near(3, 1), 5, [[x, -3], [x - 1, 30], [x + 4, 48]], 0.47);
    stroke('#826948', 0.4, 1.5, [[x - 3, 31], [x - 2, 12], [x, 0]], 0.37);
  }
  plane('#16191a', '#393630', [[23, -1], [77, -1], [77, 29], [23, 30]]);
  stroke('#8b6739', 2.4, 1.7, [[21, -2], [21, 30], [78, 29], [78, -3]], 0.84);
  stroke('#c8964e', 0.9, 0.3, [[25, 29], [75, 28], [75, -2]], 0.77);
  stroke('#412b1f', 1.5, 2.2, [[25, -1], [25, 27], [73, 26]], 0.82);
  flecks(49, 29, 25, 0.7, 23, ['#d7a853', '#6a492d'], 0);
  touch('#624a35', 54, 12, 14, 11, 0, 0.58, 1.4);
  touch('#201914', 51, 8, 6, 5.3, -0.2);
  touch('#996845', 54, 9.5, 3.9, 4, 0.3);
  stroke('#d4996d', 1.6, 0.6, [[55, 7], [57, 10], [56, 12]], 0.75);
  plane('#926544', '#513b2d', [[48, 11], [55, 12], [59, 16], [49, 21], [40, 15]]);
  plane('#202321', '#151419', [[26, 26], [34, 16], [39, 14], [49, 19], [58, 15], [65, 19], [70, 26]]);
  stroke('#ac8558', 1.5, 0.6, [[37, 15], [46, 21], [58, 17]], 0.42);
  // A broad back of worn red brocade, rising to the right.
  plane('#af7347', '#321c20', [[-2, 58], [19, 51], [53, 48], [92, 41], [102, 44], [102, 93], [-2, 81]], 1.25);
  stroke('#d59d58', 1.1, 2.1, [[4, 56], [39, 50], [90, 42], [99, 44]]);
  flecks(54, 53, 46, 6, 104, ['#d2a15c', '#652f26', '#935a36'], 0.8);
  flecks(94, 62, 6, 17, 83, ['#a67b49', '#5e4125', '#783029'], -0.7);
  touch('#252020', 27, 90, 47, 13, 0.19, 0.91, 0.75);
  flecks(9, 49, 7, 9, 55, ['#767742', '#32402b', '#242818'], -0.9);
  flecks(7, 46, 5, 4, 24, ['#ecb482', '#783229', '#cf754b'], -0.55);
}

/** Madeline leans over one arm of the sofa. A loose sleeve and a warm train hang down to the left. */
function adeane({ plane, stroke, touch, flecks }: Brushes): void {
  plane('#f9eecf', '#827066', [[19, 54], [31, 52], [43, 58], [42, 69], [28, 84], [7, 93], [-1, 91],
    [6, 83], [10, 74], [9, 66]], 0.4);
  stroke('#75615c', 3.6, 0.6, [[24, 60], [14, 67], [12, 80]], 0.82);
  stroke(ivory, 3.7, 0.8, [[19, 62], [11, 65], [9, 76]]);
  stroke('#eed3ab', 5, 1.1, [[27, 60], [22, 68], [6, 86]]);
  stroke(pearl, 2.8, 0.6, [[17, 71], [14, 79], [4, 87]]);
  stroke('#62515b', 0.9, 3.2, [[31, 59], [24, 68], [19, 77]], 0.72);
  stroke(ivory, 1.4, 4.3, [[33, 61], [27, 71], [19, 78]]);
  flecks(12, 84, 10, 4, 42, ['#bc9465', ivory, '#8d714c'], -0.56);

  // Her far arm rests along the crest. The near forearm crosses her waist toward the raised wrist.
  stroke('#a77151', 4.9, 2, [[41, 42], [50, 47], [60, 47]]);
  stroke(skin, 2.9, 1.4, [[41, 41], [50, 46], [61, 46]]);
  plane('#f3e5c8', '#716260', [[21, 42], [27, 39], [35, 41], [42, 39], [45, 44], [43, 49], [38, 52],
    [36, 58], [26, 60], [20, 55], [17, 49]]);
  plane(light, sienna, [[30, 35], [37, 36], [38, 39], [43, 41], [38, 48], [33, 44], [24, 40], [29, 39]]);
  stroke(light, 1.7, 0.5, [[26, 40], [32, 41], [37, 44]]);
  stroke('#6c483d', 1.3, 0.5, [[30, 37], [34, 39], [37, 39]], 0.74);
  stroke(pearl, 3.3, 0.7, [[23, 41], [29, 43], [36, 48], [42, 42]]);
  stroke('#6b574f', 1, 3, [[25, 46], [31, 51], [37, 51]], 0.84);
  touch('#f5dcb8', 22, 46, 5.6, 5.6, -0.6);
  stroke(pearl, 2.6, 0.4, [[23, 42], [19, 45], [18, 50]]);
  stroke('#a3644b', 4.4, 2.6, [[23, 48], [26, 56], [39, 58.2]]);
  stroke(skin, 3.3, 1.7, [[22, 47.6], [25, 55], [39, 57.6]]);
  stroke(light, 0.7, 1.3, [[23, 53], [26, 55], [33, 56.4]]);
  stroke('#492d27', 1.2, 0.5, [[32, 55.4], [31, 58.4]]);
  flecks(21, 45, 3.3, 3.5, 19, [ivory, pearl, '#d7ae77'], 0.35);
}

/** Pamela sits low in the middle. Cool silk opens out from the dark sash, sweeping across the warm train. */
function tennant({ plane, stroke, touch, flecks }: Brushes): void {
  plane('#f4f0de', '#80778a', [[47, 67], [62, 69], [66, 80], [58, 96], [52, 102], [3, 102], [8, 95],
    [21, 83], [23, 77], [29, 73], [34, 72]], 0.77);
  stroke(violet, 3.5, 0.5, [[44, 72], [32, 77], [25, 77]], 0.84);
  stroke('#ebeced', 5, 1.1, [[46, 69], [33, 74], [28, 75], [21, 80]]);
  stroke(pearl, 2.8, 0.7, [[31, 75], [24, 80], [21, 87], [11, 94]]);
  stroke('#87838a', 3.4, 0.9, [[46, 75], [36, 79], [26, 89], [17, 94]]);
  stroke('#dededc', 4.8, 1.6, [[44, 72], [36, 81], [31, 84], [16, 100]]);
  stroke(pearl, 2.4, 0.4, [[51, 73], [39, 82], [32, 86], [26, 94]]);
  stroke(violet, 1.3, 4.6, [[51, 73], [45, 83], [38, 89], [32, 100]], 0.65);
  stroke('#e5e3dc', 1.3, 4.4, [[55, 73], [46, 86], [37, 99]]);
  flecks(30, 87, 12, 6, 40, [pearl, '#bebcbd', '#e0ddd1'], -0.82);

  plane('#eee9da', '#685969', [[40, 59], [49, 56], [57, 56], [64, 58], [63, 68], [57, 73], [45, 70], [41, 65]]);
  plane(light, '#b87054', [[48, 54], [54, 54], [56, 56], [63, 58], [54, 62], [49, 62], [43, 59], [47, 57]]);
  stroke('#a26152', 1.4, 0.4, [[48, 56], [51, 57], [55, 56]]);
  stroke(light, 1.4, 0.5, [[46, 58], [49, 59], [53, 59]]);
  stroke('#fffceb', 3, 0.8, [[41, 60], [48, 63], [53, 63], [61, 59]]);
  stroke(silver, 2.1, 0.6, [[41, 63], [48, 66], [56, 65]]);
  stroke(ivory, 1.7, 0.6, [[42, 65], [47, 68], [55, 67]]);
  stroke('#382731', 2.4, 1.2, [[42, 69], [50, 71], [60, 69]]);
  touch('#622e37', 44, 69, 3, 2.5, -0.3);
  flecks(44, 69, 1.8, 1.5, 9, ['#8b3539', '#ec9f73', umber], -0.7);

  // White glove and cuff on the long arm coming back over her lap.
  stroke(sienna, 4.8, 2.4, [[60, 59], [56, 67], [52, 72], [38, 75]]);
  stroke(skin, 3.5, 2, [[60, 59], [55, 67], [51, 71.4], [37, 74]]);
  stroke(ivory, 3.9, 1, [[54, 69], [51, 71.5], [40, 74], [34, 76]]);
  stroke(pearl, 1.1, 0.5, [[52, 70], [48, 72], [39, 73.3]]);
  stroke('#bc7a57', 0.8, 0.4, [[41, 72.3], [42, 75.6]]);
  // The opposite elbow rests on the sofa. Leave the dark triangle below the hand.
  plane('#725144', '#542d29', [[38, 56], [44, 54], [47, 57], [42, 63], [37, 61]]);
  stroke(sienna, 3.6, 2.9, [[43, 60], [36, 62], [41.5, 55]]);
  stroke(skin, 3.1, 1.9, [[43, 59], [35.7, 61.5], [40.7, 55.3], [43.7, 52.4]]);
  stroke(light, 1.4, 0.7, [[35.3, 61.1], [39.4, 56], [42, 53]]);
  stroke('#895034', 0.9, 0.6, [[39.5, 55.1], [42, 56.3]]);
  flecks(47, 63, 4.3, 1.7, 17, [silver, ivory, pearl], -0.18);
}

/** Lady Elcho in profile. The upright neck, hanging arm and gold-lit overskirt close the group on the right. */
function elcho({ plane, stroke, touch, flecks }: Brushes): void {
  plane('#fff1d4', '#8d7467', [[66, 65], [82, 62], [88, 69], [85, 75], [75, 82], [68, 93], [66, 102],
    [36, 102], [43, 97], [51, 87], [51, 78], [56, 73]], 0.22);
  stroke('#8a6c62', 1.1, 4.2, [[78, 69], [62, 77], [57, 85], [54, 94]]);
  stroke(ivory, 2.1, 5.2, [[70, 69], [55, 77], [52, 84], [47, 94]]);
  stroke(pearl, 3.2, 0.6, [[66, 73], [55, 78], [52, 86], [44, 96]]);
  stroke('#dabd8e', 3.6, 1.1, [[76, 73], [63, 79], [59, 90], [51, 99]]);
  stroke('#f5dfb8', 1.1, 3.4, [[79, 74], [67, 80], [62, 93], [56, 100]]);
  stroke('#8b5e39', 1.3, 0.8, [[80, 77], [68, 86], [65, 96]]);
  flecks(60, 86, 6, 9, 43, [ivory, '#97754f', '#e7c683'], -1.06);

  plane('#eed9bf', '#8a6652', [[66, 52], [78, 50], [84, 51], [87, 56], [81, 65], [83, 67], [76, 71],
    [67, 69], [65, 64], [62, 59]], 0.32);
  plane(light, sienna, [[70, 46], [77, 45], [78, 49], [84, 52], [79, 55], [70, 57], [65, 55], [69, 51]]);
  stroke('#864033', 1.3, 0.4, [[70, 48], [73, 49], [76, 47]]);
  stroke(light, 2.1, 0.6, [[68, 53], [71, 51], [72, 49]]);
  stroke('#6a3b32', 1, 0.55, [[69, 51], [74, 52], [78, 49]], 0.9);
  stroke('#f5dfb9', 0.9, 0.45, [[68, 51.7], [74, 52.8], [77, 51]], 0.89);
  stroke(pearl, 2.6, 0.7, [[65, 55], [68, 58], [78, 56], [83, 52]]);
  stroke('#735547', 0.9, 2.2, [[64, 59], [68, 62], [78, 60]]);
  stroke('#f9e6bd', 3.1, 0.6, [[65, 60], [67, 63], [73, 65]]);
  stroke('#834e36', 1.3, 3.1, [[67, 65], [73, 67], [81, 64]]);
  touch('#f9c99d', 81, 53, 4.2, 2.7, 0.21);
  stroke('#b07552', 4.5, 2.9, [[82, 54], [78, 64], [74, 71]]);
  stroke(skin, 3.3, 2.3, [[81, 54], [77, 64], [73, 70]]);
  stroke(light, 1.3, 0.5, [[80, 54], [77, 60], [74, 65]]);
  stroke('#8e6747', 3.4, 1.9, [[74, 69], [71, 72], [57, 75]]);
  stroke(ivory, 3.7, 1.7, [[76, 65], [72, 70.5], [61, 73], [54, 76]]);
  stroke(pearl, 1.4, 0.65, [[75, 65], [71, 70], [62, 72]]);
  stroke('#a6743a', 0.9, 0.55, [[61, 71.6], [62, 74]]);
  flecks(81, 55, 4, 1.6, 14, [ivory, '#dab684', pearl], -0.3);
  flecks(67, 59, 2, 1.4, 10, [pearl, '#cc9352', '#6c4631'], -1.3);
}

/** At this size a lid takes about one row of the easel. Keep the shadow soft, with just a dark accent
 * at one end. Save the strongest red for the lips and the lightest paint for forehead and cheek. */
function heads({ plane, stroke, touch, flecks }: Brushes): void {
  // Chestnut hair drawn back. Madeline looks out past her sisters to the right.
  touch('#321c19', 31.6, 32.5, 7.4, 5.2, -0.28);
  touch('#49291e', 29, 29.8, 4.7, 3.1, -0.33);
  plane('#ffd9a1', '#b86d4d', [[29, 32], [33, 29.5], [37, 30], [39, 32.5], [38.5, 36], [36, 38.7],
    [33.8, 38.5], [30.7, 36.5]], 2.45);
  touch(light, 35.5, 32, 2.9, 1.2, 0.05, 0.8);
  touch('#ea765c', 33.3, 35, 2, 1.1, -0.23, 0.65, 0.8);
  stroke('#683520', 2.8, 0.3, [[29, 34], [30, 31.4], [34, 29.7], [38.6, 30.4]]);
  stroke('#b87639', 1.2, 0.4, [[27, 30.1], [32, 28.6], [35, 29.5]], 0.77);
  flecks(30, 29.2, 4.4, 1.4, 11, ['#7a4528', '#44221c', '#aa6630'], -0.6);
  stroke('#854530', 1.1, 0.6, [[32, 33.4], [34, 33.1], [35.4, 33.4]], 0.72);
  touch(umber, 34, 33.6, 1.25, 0.42, 0.08);
  touch(umber, 37.8, 33.7, 1, 0.48, -0.1);
  stroke(light, 0.7, 1, [[36, 33.2], [36.9, 35.1]]);
  touch(sienna, 36.4, 35.4, 0.87, 0.35);
  touch('#a03632', 36, 36.6, 1.56, 0.48, -0.1);
  touch(light, 35.6, 37.5, 1.25, 0.42);
  touch(pearl, 30.5, 35.7, 0.58, 0.72);

  // Pamela tilts her head into her hand. A curl draws a diagonal across the high forehead.
  touch('#291b1b', 50.2, 50.4, 7.5, 5.6, -0.29);
  touch('#38221f', 54, 47.6, 4.5, 3.6, -0.43);
  plane(light, '#9f563f', [[44.6, 50], [49, 47.7], [54.5, 49], [55.2, 52], [54, 54.9],
    [50.5, 56.9], [47.9, 56.3], [45.5, 53.8]], 0.45);
  touch('#ffdbb1', 49.1, 50.2, 3.5, 1.65, -0.17);
  stroke('#46231b', 2.8, 0.5, [[44.4, 51.5], [46, 49.2], [51, 47], [54, 48]]);
  stroke('#8a5030', 1.2, 0.4, [[44.1, 48.8], [49, 46.4], [52, 46.1]], 0.8);
  stroke('#42271c', 1.3, 0.4, [[54, 48], [52, 49.6], [50, 49.7]]);
  touch(pink, 46.9, 53.4, 1.45, 1.3, 0, 0.8);
  touch(pink, 52.4, 53, 2, 1.3, -0.3, 0.87);
  touch('#8e4b3e', 47.4, 52.1, 1.8, 0.82, -0.25, 0.59);
  touch('#8e4b3e', 51.8, 51.5, 1.9, 0.82, -0.05, 0.76);
  touch(umber, 47.4, 52.2, 1.2, 0.46, -0.15);
  touch(umber, 51.6, 51.7, 1.35, 0.48, -0.18);
  stroke(light, 0.9, 0.6, [[49, 51.8], [49.5, 53.6]]);
  touch('#954833', 49.6, 53.8, 0.73, 0.41);
  touch('#912e2d', 50.2, 55, 1.75, 0.47, -0.15);
  touch(skin, 50.6, 56, 1.12, 0.5);
  stroke(skin, 1.4, 0.65, [[42.3, 54.4], [44.3, 52.1], [44.9, 50.1]]);
  touch(light, 43.6, 52.3, 0.8, 1, 0.22);

  // A clean edge from brow to chin against the dark wall. The far eye disappears in profile.
  touch('#221918', 75, 41.7, 6.6, 5.7, 0.43);
  touch('#38221c', 80, 40, 4.3, 3.5, 0.2);
  plane(light, sienna, [[69.4, 40.4], [73.7, 38.9], [77.4, 41], [77, 45], [74, 47.2], [70.4, 48],
    [69, 46], [69, 44.9], [67.2, 44.3], [69, 42.9]], 0.18);
  stroke('#3c2419', 3, 0.4, [[78, 44.2], [75, 40.4], [72, 39.6], [69.4, 40.4]]);
  stroke('#845131', 1.3, 0.3, [[70, 38.8], [75, 37.6], [79, 38.6]], 0.78);
  flecks(77, 39, 3.6, 1.8, 14, ['#55331f', '#281a1c', '#784321'], 0.2);
  touch('#e67f62', 72.3, 44.3, 1.9, 1.27, -0.32, 0.74);
  touch(light, 70.9, 41.3, 1.9, 0.98, -0.13);
  touch('#77422f', 71.5, 42.4, 2, 0.75, -0.16, 0.79);
  touch(umber, 70.9, 42.8, 1.27, 0.45, -0.25);
  stroke(light, 0.65, 1, [[69.6, 43], [68.2, 44.3]]);
  touch('#92312a', 69.9, 45.8, 1.4, 0.43, 0.01);
  touch(light, 70.5, 47, 1.1, 0.55);
  touch(pink, 76.4, 44.5, 1.1, 1.45, 0.4);
  touch(pearl, 76, 46, 0.66, 0.87);
}

/** A loose spray of cream flowers breaks the lower edge of the sofa. */
function flowers({ plane, stroke, touch, flecks }: Brushes): void {
  plane('#927040', '#32161a', [[73, 81], [89, 73], [102, 79], [102, 102], [63, 102]]);
  stroke('#b07734', 1.4, 0.5, [[61, 101], [74, 84], [92, 77]]);
  for (const [x, y, turn] of [[69, 91, -0.8], [78, 81, 0.28], [89, 87, -0.55], [96, 74, 0.57]] as const) {
    touch('#39432a', x, y, 8, 5, turn, 0.92, 0.8);
    flecks(x, y, 7, 5, 34, ['#596234', '#988a41', '#323720'], turn);
    touch('#d4a876', x, y, 5.2, 2.6, turn, 0.85);
    flecks(x - 1, y - 1, 4.5, 2.6, 25, [ivory, '#d18257', '#e2b766', pearl], turn);
  }
}

export function wyndham(e: Easel): void {
  const b = brushes(e);
  drawingRoom(e, b);
  adeane(b);
  tennant(b);
  elcho(b);
  flowers(b);
  e.brush(1760, 0.035, 0.011, 0.068, 0.59);
  heads(b);
}
