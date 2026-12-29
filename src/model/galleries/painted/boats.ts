/** Boats on the west wall of Nespekashuty's tomb. The Met's DT555 shows the prow,
 * altar and priest. Figure 27 of the 1998 Museum Journal article gives the order
 * of the groups. The small gestures and the depth of cut are estimates. */
import type { Incisions } from './incisions.js';

type Point = readonly [number, number];

function relief(p: Incisions, outline: readonly Point[], depth = 0.76): void {
  const first = outline[0];
  if (!first) return;
  p.shape(outline, -0.19);
  p.line([...outline, first], 3.5, depth);
}

function profile(p: Incisions, x: number, y: number, facing: number, wig = false): void {
  const at = (u: number, v: number): Point => [x + u * facing, y + v];
  relief(p, [at(-7, 8), at(-10, -2), at(-6, -10), at(3, -11), at(9, -6), at(9, -3), at(13, 2), at(9, 3), at(9, 8), at(3, 9), at(2, 13)]);
  p.oval(x + 5 * facing, y - 3, 3.2, 1.7, 0.96);
  if (wig) {
    p.shape([at(-14, 14), at(-12, -6), at(-5, -12), at(5, -11), at(10, -6), at(-2, -5), at(-5, 17)], 0.51);
    p.line([at(-11, 12), at(-8, -5), at(-3, -9), at(4, -9)], 2, -0.53);
  }
}

/** The two men above the tall rail. Their torsos face out and their faces turn left. */
function crew(p: Incisions, x: number, y: number, lean: number): void {
  profile(p, x, y, -1);
  const a = x + lean;
  relief(p, [[x - 8, y + 12], [x + 17, y + 9], [a + 13, 305], [a + 11, 326], [a - 9, 326], [a - 6, 307]]);
  p.line([[x - 7, y + 14], [a - 11, 307], [a - 14, 326]], 4.3);
  p.line([[x + 16, y + 10], [a + 18, 298], [a + 10, 310], [a - 4, 314]], 4.4);
  p.line([[a - 7, 310], [a + 10, 319]], 3.1, 0.62);
}

/** A priest in a spotted skin beside an offering table. */
function altar(p: Incisions): void {
  profile(p, 449, 311, 1, true);
  relief(p, [[436, 321], [454, 323], [459, 356], [443, 362]]);
  p.line([[439, 328], [451, 331], [477, 313]], 5.5);
  p.line([[453, 325], [472, 315], [482, 315]], 2.7);
  p.line([[445, 361], [444, 387], [454, 387]]);
  p.line([[456, 358], [471, 385], [479, 385]]);
  for (let i = 0; i < 4; i++) p.oval(445 + (i % 2) * 7, 335 + i * 6, 2.5, 2.8, 0.88);
  relief(p, [[473, 342], [506, 340], [497, 350], [480, 351]]);
  p.line([[476, 352], [508, 351], [510, 355], [471, 357]]);
  p.line([[483, 358], [478, 374], [504, 374], [499, 357]], 3);
  for (let row = 0; row < 3; row++) {
    for (let j = 0; j < 3 - row; j++) p.oval(482 + 7 * j + 3.5 * row, 336 - 6 * row, 3.1, 3, 0.84);
  }
}

function tow(p: Incisions): void {
  // The curving prow rises in front of the high rail. A blossom fans out from the timber.
  relief(p, [[392, 418], [433, 407], [478, 390], [518, 371], [539, 355], [547, 339], [545, 327],
    [536, 319], [519, 318], [504, 330], [499, 310], [501, 294], [515, 276], [517, 294], [528, 301],
    [552, 312], [568, 327], [568, 346], [553, 366], [526, 386], [487, 403], [446, 417]], 0.96);
  p.line([[514, 280], [508, 298], [508, 315], [520, 310], [544, 312]], 2.8, 0.66);
  p.line([[513, 294], [535, 307], [519, 307], [510, 303]], 3, 0.75);
  p.line([[556, 317], [566, 300], [562, 296], [551, 313], [560, 328], [561, 343], [574, 390], [568, 392], [555, 353]], 3);
  p.line([[431, 389], [551, 385], [620, 385]], 3, 0.6);
  crew(p, 589, 275, 11);
  crew(p, 632, 273, -6);
  p.line([[574, 329], [662, 325], [658, 384]], 4);
  for (let i = 0; i < 6; i++) {
    const x = 589 + 11 * i;
    p.line([[x, 329], [x - 1, 356 + 4.6 * i]], 3, 0.77);
  }
  // A second hull overlaps the first. Narrow paddles and the tow line cross the broad planks.
  relief(p, [[570, 344], [617, 362], [674, 385], [730, 403], [774, 409], [774, 435], [731, 427], [664, 400], [611, 374]], 0.84);
  p.line([[595, 355], [670, 390], [726, 411], [758, 418]], 2.4, 0.53);
  profile(p, 671, 306, 1);
  p.line([[663, 317], [655, 351], [647, 376], [668, 383], [674, 352], [685, 320]]);
  p.line([[665, 324], [682, 332], [699, 318], [683, 312]], 4.7);
  p.line([[656, 270], [651, 302], [631, 379], [614, 427]], 4);
  p.line([[615, 431], [634, 383], [649, 349]], 2.4, 0.72);
  p.line([[678, 382], [694, 353], [695, 335]], 4);
}

function mourner(p: Incisions, x: number, y: number, raised: boolean): void {
  profile(p, x, y, -1, true);
  relief(p, [[x - 10, y + 12], [x + 10, y + 10], [x + 15, y + 51], [x + 9, y + 57], [x - 12, y + 53], [x - 25, y + 38], [x - 7, y + 40]]);
  if (raised) {
    p.line([[x + 2, y + 36], [x - 24, y + 19], [x - 18, y - 8], [x - 8, y - 12]], 5);
    p.line([[x - 4, y + 18], [x - 30, y + 28], [x - 29, y + 9]], 3);
  } else {
    p.line([[x + 7, y + 17], [x - 12, y + 32], [x - 30, y + 30], [x - 38, y + 8]], 4);
    p.line([[x - 7, y + 14], [x - 22, y + 24], [x - 23, y + 13]], 3);
  }
}

function left(p: Incisions): void {
  p.line([[286, 305], [331, 302], [340, 310], [300, 313]]);
  for (let j = 0; j < 4; j++) {
    const y = 320 + 12 * j;
    p.line([[301 + j * 5, y], [337, y]], 3, 0.75);
    p.oval(332 - (j % 2) * 10, y + 5, 4, 3, 0.88);
  }
  p.line([[343, 333], [346, 377], [375, 369], [396, 358]], 4.6);
  p.line([[356, 335], [356, 371], [365, 367], [364, 342]], 3);
  mourner(p, 398, 333, true);
  p.line([[325, 390], [360, 378], [379, 376], [416, 427]], 3.5);
  for (const x of [477, 509, 538, 568]) {
    p.line([[x, 244], [x + 1, 273]], 3);
    p.oval(x + 12, 252, 9, 3, 0.65);
    p.line([[x + 5, 268], [x + 12, 260], [x + 19, 267], [x + 6, 268]], 2.6, 0.92);
  }
}

function fragments(p: Incisions): void {
  // Isolated parts of the boats farther along the same band.
  p.line([[1041, 364], [1104, 391], [1143, 404], [1180, 407]], 4.3);
  p.line([[1044, 385], [1126, 422], [1154, 433]], 3.7);
  p.line([[1096, 287], [1067, 335], [1046, 406]], 4);
  p.line([[1064, 373], [1082, 321], [1093, 311]], 3, 0.75);
  profile(p, 1112, 292, 1);
  p.line([[1100, 301], [1093, 336], [1094, 386], [1103, 390], [1109, 352], [1122, 356], [1133, 397]], 4);
  p.line([[1095, 330], [1118, 334], [1127, 358], [1105, 354]], 3);
  p.line([[1102, 305], [1133, 317], [1158, 299]], 4);
  mourner(p, 1164, 345, false);
  mourner(p, 1217, 294, false);
  p.line([[1246, 351], [1277, 313], [1289, 300], [1298, 305]], 4);
  p.red([[1272, 299], [1294, 287], [1308, 289]], 3, 0.5);
  mourner(p, 1357, 316, true);
  p.line([[1377, 345], [1430, 341], [1433, 375], [1383, 399]], 4);
  for (let i = 0; i < 5; i++) p.line([[1381 + 10 * i, 350], [1381 + 10 * i, 386 - 3 * i]], 3.5);
  p.line([[1480, 427], [1515, 375], [1550, 349], [1566, 320]], 4.5);
  p.line([[1494, 439], [1517, 392], [1602, 426]], 4.2);
  p.line([[1558, 359], [1563, 378], [1605, 395], [1618, 377]], 3, 0.72);
  profile(p, 1623, 284, -1, true);
  p.line([[1645, 293], [1657, 266], [1685, 270], [1702, 282]], 4.5, 0.68);
  profile(p, 1716, 279, -1);
  p.line([[1727, 301], [1746, 332], [1763, 369], [1776, 419]], 4);
  mourner(p, 1762, 355, true);
  mourner(p, 1837, 278, true);
  p.line([[1806, 343], [1851, 354], [1881, 352]], 4.2, 0.82);
  p.line([[1676, 420], [1746, 421], [1794, 415], [1814, 412]], 4);
}

export function boats(p: Incisions): void {
  left(p);
  altar(p);
  tow(p);
  mourner(p, 716, 354, false);
  mourner(p, 763, 364, false);
  fragments(p);
}
