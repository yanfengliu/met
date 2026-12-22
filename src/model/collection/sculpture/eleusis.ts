/** Ten Roman fragments set in a cast of the Great Eleusinian Relief, 14.130.9.
 * See docs/research/eleusis.md for the layout, cut depths and photographs.
 */
import { centre } from './eleusis-centre.js';
import { demeter } from './eleusis-demeter.js';
import { slab } from './eleusis-mesh.js';
import { persephone } from './eleusis-persephone.js';
import { Relief } from './eleusis-tools.js';
import type { Built } from './out.js';
import { clamp, hash, mix, smooth } from './vec.js';

type Profile = readonly [x: number, top: number, ridge: number, bottom: number, height: number];

/** The projections are broken planes, with a long bevel above each ledge and a short undercut.
 * Trace all three edges independently across the slab. In particular the cap loses its face
 * altogether on the left, then leaps up into the irregular piece above Demeter.
 */
function ledge(r: Relief, profile: readonly Profile[], foot = false): void {
  const { z, stride } = r;
  let n = 1;
  for (let i = 0; i <= r.w; i++) {
    const x = r.x(i);
    while (n < profile.length && x > (profile[n]?.[0] ?? 0)) n++;
    const a = profile[n - 1], b = profile[n];
    if (!a || !b || x < a[0]) continue;
    const t = (x - a[0]) / (b[0] - a[0]);
    const top = mix(a[1], b[1], t);
    const ridge = mix(a[2], b[2], t) + .6 * (hash(i, 1) - .5);
    const bottom = mix(a[3], b[3], t);
    const height = mix(a[4], b[4], t);
    const lo = Math.max(0, Math.floor((top - 1.5) / r.dy));
    const hi = Math.min(r.h, Math.ceil((bottom - 1.5) / r.dy));
    for (let j = lo; j <= hi; j++) {
      const k = j * stride + i;
      const y = r.y(j);
      const crumbled = foot ? y > 615 : (x > 125 && x < 200) || y < 33;
      const rough = (crumbled ? 3.5 : .9) * (hash(i, j) - .5);
      const cut = .85 * rough + 2 * (hash(i >> 1, j >> 1, 42) - .5);
      const lip = y < ridge ? .77 + .23 * ((y - top) / Math.max(.1, ridge - top)) : 1 - (y - ridge) / Math.max(.1, bottom - ridge);
      const bevel = Math.min(1, (y - top + .4 * rough) / (foot ? 3.5 : 2), (bottom - y + rough) / 1.5);
      z[k] = Math.max(z[k] ?? 0, height * Math.min(bevel, lip) + cut);
    }
  }
}

function ground(r: Relief): void {
  const { z, stain, stride } = r;
  const margin = Math.ceil(16 / r.dx);
  for (let j = 0; j <= r.h; j++) {
    const y = r.y(j);
    for (let i = 0; i <= r.w; i++) {
      if (y > 16 && y < 607 && i === margin) i = r.w - margin;
      const x = r.x(i);
      const k = j * stride + i;
      const rim = Math.min(x - 2.5, 426.5 - x, y - 1.5, 621.5 - y);
      const narrow = Math.min(x - 4.4, 424.5 - x, y - 3.6, 619.3 - y);
      const border = smooth(0, .9, rim) * (1 - smooth(0, 1.3, narrow));
      stain[k] = .24 * border + .15 * (1 - smooth(0, 14, rim));
      z[k] = 1.7 * border - 2.4 * (1 - smooth(0, 1.3, rim));
    }
  }

  ledge(r, [
    [17,42,44,45,1], [20,36,43,46,9], [34,27,40,45,12], [42,24,39,46,11], [49,26,44,46,4],
    [52,23,44,46,8], [59,21,43,46,24], [69,18,41,46,33], [78,16,40,46,33], [86,11,39,46,36],
    [91,8,38,46,35], [105,6,36,46,38], [119,5,36,46,39], [125,6,34,45,29], [127,6,28,41,22],
    [131,6,19,30,17], [135,8,10,16,7],
  ]);
  ledge(r, [
    [128,30,42,44,2], [142,28,44,45,7], [153,25,42,44,19], [170,25,39,45,24],
    [181,25,40,46,22], [194,25,43,47,19], [214,26,43,47,23], [235,25,42,47,25],
    [263,24,42,47,26], [280,26,44,47,20], [307,24,43,47,22], [320,25,40,47,26],
    [341,25,42,47,26], [369,25,41,47,27], [377,24,36,47,24], [394,25,36,47,28],
    [406,24,41,47,28], [410,26,44,47,22], [412,28,42,46,7],
  ]);
  r.line(8, 1.1, [19,45, 122,45, 126,44], 0, true);
  r.line(9, 1.3, [160,45, 222,46, 290,46, 380,46, 410,46], 0, true);
  r.line(-3.9, 1.1, [191,46, 224,46, 273,46, 323,46, 379,46, 403,46], .2, false, .2);
  r.line(-3, 1.6, [53,44, 75,42, 90,40, 119,38], .25, false, .15);
  r.line(-4.3, 1.8, [117,35, 123,21, 125,16, 130,8], .2, false, .18);
  r.line(-2.4, 1.5, [363,39, 378,36, 389,36, 397,35], .22, false, .1);

  // Stone ledge below the sandals, including a short missing piece and the sag in the lip.
  ledge(r, [
    [12,602,605,614,6], [15,598,615,619,33], [22,598,616,619,37], [49,600,616,620,38],
    [75,600,614,620,38], [79,601,612,618,27], [90,600,610,617,24], [105,601,613,620,31],
    [111,601,613,619,36], [130,602,617,620,37], [140,602,615,619,33], [173,603,617,620,38],
    [206,603,615,621,39], [222,604,614,620,36], [238,603,616,621,32], [247,603,615,620,38],
    [298,600,615,620,38], [323,599,613,618,37], [337,599,610,615,30], [347,600,613,616,32],
    [360,600,616,618,36], [383,599,615,618,38], [414,598,616,619,38], [418,598,608,615,14],
  ], true);
  r.line(-2.8, 1.45, [24,602, 48,603, 98,604, 137,606, 246,607, 289,604, 410,602], .2, false, .06);
  r.line(-3.6, 1.5, [82,608, 92,606, 102,607], .18, false, .17);
  r.line(-3.1, 1.8, [284,617, 302,616, 319,615, 331,613], .29, false, .08);
}

/**
 * Trace the joins seen on DT203390, distinguishing the islands with Richter fig. 3.
 * Edges between contiguous pieces have two lips. The fracture through the forearm
 * continues along the pleats behind it and the one through the field crosses the staff.
 */
function joins(r: Relief): void {
  r.piece(1, [31,138, 34,104, 43,62, 51,38, 65,24, 85,17, 97,9, 111,5, 131,6,
    135,9, 125,44, 124,65, 121,78, 104,96, 96,100, 91,119, 82,133, 60,140, 41,143]);
  r.piece(2, [26,167, 31,142, 44,138, 61,143, 70,163, 61,179, 56,209, 44,223, 38,235, 28,237, 19,231, 20,191]);
  r.piece(3, [110,310, 125,310, 138,306, 147,312, 148,319, 144,324, 152,334, 154,341, 143,369, 132,362, 126,361, 116,347]);
  r.piece(4, [219,141, 236,135, 243,129, 255,132, 266,136, 270,135, 275,144, 273,155, 261,157, 247,156, 241,161, 229,160, 219,162]);
  r.piece(5, [289,94, 295,83, 311,83, 314,87, 318,103, 310,111, 301,115, 296,111, 290,104]);
  r.piece(6, [159,298, 159,267, 168,238, 176,231, 188,231, 199,228, 225,232, 238,235,
    255,239, 268,250, 277,254, 290,256, 286,274, 289,317, 285,341, 287,361,
    269,369, 261,369, 252,373, 233,382, 224,376, 213,383, 198,379, 184,371, 164,352, 156,337]);
  r.piece(7, [164,352, 184,371, 198,379, 213,383, 225,385, 234,383, 237,392, 206,403, 194,400, 193,405, 173,410, 168,413, 160,414]);
  r.piece(8, [277,254, 277,225, 282,187, 286,187, 296,178, 305,176, 316,155, 322,157, 332,152, 333,146, 340,144, 347,139,
    369,134, 374,136, 377,125, 394,124, 393,134, 404,138, 411,157, 420,164, 418,251, 410,244, 400,244,
    386,249, 367,258, 349,258, 334,263, 319,258, 300,255, 290,256]);
  r.piece(9, [290,256, 300,255, 319,258, 334,263, 349,258, 367,258, 386,249, 400,244,
    410,244, 418,251, 416,298, 396,302, 379,311, 367,320, 350,324, 337,331, 332,333, 323,339,
    319,344, 316,345, 309,351, 288,360, 285,341, 289,317, 286,274]);
  r.piece(10, [337,331, 350,324, 367,320, 379,311, 396,302, 416,298, 415,391,
    407,392, 401,389, 394,390, 387,383, 377,383, 371,375, 359,372, 354,366, 340,358, 334,352]);
}

export function eleusisField(near: boolean, tile?: number): Relief {
  const field = new Relief(near, tile);
  ground(field);
  demeter(field);
  persephone(field);
  centre(field);
  joins(field);
  if (tile !== undefined) return field;
  // Preserve an 85 mm back and 40 mm of relief, including the broken edges of the plinth.
  for (let k = 0; k < field.z.length; k++) {
    const depth = field.z[k] ?? 0;
    field.z[k] = clamp(depth + (hash(k, 9) - .5) * (near ? .28 : .21), -4, 40);
  }
  return field;
}

export function eleusis(near: boolean): Built {
  return slab(eleusisField(near));
}
