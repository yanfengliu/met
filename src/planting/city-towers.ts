/**
 * The towers that stand out in the skylight architects' photograph from the air, from Madison Avenue to the river and beyond it (docs/research/surroundings.md
 * [A2]). Read with its solved camera: each one's stuff and shape, and its walls and top along the rays it is seen on. How far off each stands the photograph
 * does not say; it is the avenue front that gives it a likely height and keeps it out of the streets.
 */
import { CUT, SIDE, SLAB, STYLE, sides } from './city-kit.js';
import type { Look, Rgb } from './city-kit.js';

const { front: F } = SIDE;

export const BUFF: Rgb = [0.4, 0.325, 0.235];
export const TAN: Rgb = [0.36, 0.285, 0.205];
export const PALE: Rgb = [0.46, 0.42, 0.35];
export const WHITE: Rgb = [0.55, 0.535, 0.505];
export const GREY: Rgb = [0.33, 0.32, 0.3];
export const BROWN: Rgb = [0.2, 0.135, 0.1];
export const DARK: Rgb = [0.12, 0.092, 0.075];
export const RED: Rgb = [0.27, 0.14, 0.1];
export const MAROON: Rgb = [0.17, 0.085, 0.078];
const ORANGE: Rgb = [0.34, 0.205, 0.138];
const NAVY: Rgb = [0.05, 0.075, 0.115];
const TEAL: Rgb = [0.11, 0.19, 0.24];
const BLUE: Rgb = [0.085, 0.15, 0.23];
const HAZY: Rgb = [0.13, 0.2, 0.29];

const old = (tint: Rgb): Look => ({ style: STYLE.brick, tint, bay: 3.2, storey: 3.1, wide: 0.36, tall: 0.54, cut: CUT.mixed });
const slab = (tint: Rgb, cut: number, bay: number): Look => ({ style: STYLE.slab, tint, bay, storey: 2.9, wide: cut === SLAB.strips ? 0.5 : cut === SLAB.ribbon ? 0.92 : 0.54, tall: 0.5, cut });
const grid = (tint: Rgb, bay = 3.6): Look => slab(tint, SLAB.picture, bay);
const strips = (tint: Rgb, bay = 3.2): Look => slab(tint, SLAB.strips, bay);
const ribbons = (tint: Rgb): Look => slab(tint, SLAB.ribbon, 4.2);
const porches = (tint: Rgb, bay = 4.4): Look => slab(tint, SLAB.balcony, bay);
const glazed = (tint: Rgb): Look => ({ style: STYLE.glass, tint, bay: 1.6, storey: 3.5, wide: 0.92, tall: 0.78, cut: 0 });
/** A wall without a window. */
const blank = (tint: Rgb): Look => ({ ...old(tint), wide: 0 });

/** One of a tower's parts, on the ground or on the part before it: its south and north walls, its west front, its depth, and the level of its top. */
export type Part = readonly [x0: number, x1: number, z0: number, deep: number, top: number];
export interface Tower {
  readonly look: Look;
  readonly parts: readonly Part[];
  /** What stands on the last part: a box of machines, a hipped roof of this colour, or nothing; and how high such a roof is, if it is a steep one. */
  readonly cap?: Rgb | null;
  readonly peak?: number;
  /** What is on its four walls, if not windows all round. */
  readonly walls?: number;
  /** The level down to which the photograph shows it, if that is more than its upper part. */
  readonly from?: number;
}

export const TOWERS: readonly Tower[] = [
  // Between Fifth and Madison Avenue: the orange tower of balconies at 85th Street, the pale house behind 1010, the tan one that looks over 1009, a blank red
  // house beyond Madison at 82nd, and past 79th Street a tan block and an ornate one.
  { look: porches(ORANGE, 4.7), parts: [[191.8, 233, 135, 42.7, 72.6], [194.5, 232.4, 135.2, 38, 98], [199, 228, 139, 30, 104]] },
  { look: grid([0.43, 0.425, 0.4], 5), parts: [[10, 23.4, 96, 20, 53], [13, 22.4, 100, 14, 57.5]] },
  { look: grid(TAN, 6), parts: [[-39.9, -14.9, 81.4, 14, 71.8]] },
  { look: blank([0.26, 0.105, 0.085]), parts: [[-52.6, -32.4, 214, 26, 31]], cap: null },
  { look: { ...old([0.42, 0.3, 0.205]), wide: 0.24 }, parts: [[-371.5, -345, 108, 35, 53.5], [-366, -353, 114, 12, 57.4]], cap: [0.15, 0.27, 0.25], walls: sides(F, F, F, SIDE.blind), from: 20 },
  { look: { ...old(BUFF), style: STYLE.stone, bay: 2.9 }, parts: [[-473.4, -437.4, 100, 26, 33], [-470, -441, 103, 20, 37]] },
  // East 83rd to 86th Street, from Madison Avenue out.
  { look: old(BUFF), parts: [[193.2, 203.6, 232, 20, 71.6]] },
  { look: porches(TAN, 5.2), parts: [[265.1, 299.1, 616.7, 24, 97.7], [270.6, 284.5, 620.7, 12, 104.3]] },
  { look: strips(NAVY, 3), parts: [[297.2, 312.8, 834.7, 22, 113.2], [297.4, 304.8, 838.7, 14, 120.3]] },
  { look: strips(GREY, 2.8), parts: [[285.3, 296.4, 888, 30, 89.3]] },
  { look: ribbons([0.45, 0.46, 0.47]), parts: [[276.6, 295.9, 836.7, 20, 64.9]] },
  { look: grid(TAN, 3.4), parts: [[224.7, 233, 671.7, 38, 109.6], [226.7, 231.4, 676, 19, 115.8]] },
  { look: strips(NAVY, 3), parts: [[198.4, 207.5, 675, 24, 98.9]] },
  { look: strips(BUFF, 3.6), parts: [[179.2, 198.2, 675, 24, 96.4], [188.7, 198, 680, 14, 110.8], [190, 197.8, 684, 8, 122.3]] },
  { look: blank([0.27, 0.095, 0.085]), parts: [[170.5, 179, 675, 24, 65.5]] },
  { look: strips([0.42, 0.41, 0.39], 3.2), parts: [[170.6, 187, 834.7, 22, 94.8], [185.7, 195.4, 838, 14, 104.2]] },
  { look: ribbons([0.33, 0.225, 0.185]), parts: [[170.7, 180.5, 1056.7, 28, 81.7]] },
  { look: old(RED), parts: [[178.2, 185.3, 1117, 10, 94]] },
  { look: old(RED), parts: [[220.6, 231.9, 513.3, 24, 70.2]] },
  // 83rd to 84th: a stepped white house on Madison Avenue, and a brown tower on its base far off.
  { look: grid(WHITE, 3.8), parts: [[124.4, 149, 202.2, 27, 45.4], [126.8, 147.4, 202.4, 24, 52.3], [132.6, 143, 207.2, 14, 63.1]] },
  { look: strips([0.43, 0.38, 0.29], 3.7), parts: [[95.9, 136.7, 888, 26, 81.3]], cap: null },
  { look: { ...grid([0.37, 0.24, 0.16], 3.4), wide: 0.62, tall: 0.6 }, parts: [[113, 133.4, 891, 20, 132], [118, 127, 895, 9, 139]] },
  { look: old(WHITE), parts: [[124, 148.2, 612, 22, 50], [126, 142, 615, 16, 59.5]] },
  { look: old(MAROON), parts: [[142, 151.6, 836.7, 20, 80.5]] },
  // 82nd to 83rd: the pale tower with an arched crown at Third Avenue, a red one before it, and what looks out beside them.
  { look: { ...old([0.5, 0.45, 0.385]), style: STYLE.stone, bay: 4.3, wide: 0.62, tall: 0.6, cut: CUT.paired }, parts: [[24, 71, 672, 30, 62], [30.3, 64.2, 674, 25, 122], [33.5, 61, 676.5, 20, 137], [37, 57.5, 679, 15, 148.5]], cap: null },
  { look: strips(PALE, 3.4), parts: [[50.3, 70.9, 1056.7, 24, 104.4]] },
  { look: grid(BROWN, 3.4), parts: [[10.4, 20, 1056.7, 20, 116.5]] },
  { look: glazed(NAVY), parts: [[35, 45, 1345.6, 16, 115.6]] },
  { look: old(RED), parts: [[10.2, 24.5, 616.7, 22, 79], [13.8, 21.3, 620, 12, 84.8]] },
  // 81st to 82nd: twin tan towers, a dark red house and a grey twin slab behind.
  { look: porches(TAN, 4), parts: [[-37.9, -13.4, 674, 24, 74.7], [-31, -20, 678, 11, 81]] },
  { look: porches(TAN, 4), parts: [[-67.6, -39.3, 674, 24, 81.3], [-60, -47, 678, 11, 88]] },
  { look: old(MAROON), parts: [[-33.1, -17.4, 834.7, 22, 76.9]] },
  { look: ribbons(GREY), parts: [[-43.8, -8.6, 1117, 24, 90.8], [-31, -19, 1120, 12, 95]] },
  // 80th to 81st.
  { look: grid(TAN, 3.7), parts: [[-135.1, -91, 1060, 24, 82], [-125, -99, 1063, 18, 89.6], [-119, -106, 1066, 11, 96]] },
  { look: grid(GREY, 3), parts: [[-140.7, -105.5, 832.7, 24, 117.8], [-134.4, -122.5, 837.7, 12, 123.1]] },
  { look: ribbons([0.3, 0.155, 0.11]), parts: [[-140.7, -110.7, 616.7, 24, 53.3], [-135.7, -113.7, 622.7, 17, 66.1], [-132.7, -116.7, 624.7, 13, 77.1]] },
  // 79th to 80th: the slanted crown at Madison Avenue, and the tan slab at Park.
  { look: grid(GREY, 4), parts: [[-216.6, -201, 832.7, 24, 92]] },
  { look: old(BUFF), parts: [[-212.6, -182.9, 616.7, 24, 57.1], [-209.6, -186.6, 622.7, 16, 63.7]] },
  { look: grid([0.42, 0.355, 0.26], 3.6), parts: [[-221.4, -208.5, 281.1, 43, 82.9], [-218.4, -211.5, 289.1, 14, 88.7]] },
  { look: grid(PALE, 3.5), parts: [[-147.8, -126.3, 202.2, 27, 50.1], [-143.4, -127.1, 204.7, 20, 75.9]], cap: null },
  // 78th to 79th: a brown shaft with a red box on it, a tan tower beside a white house, a low dark twin at the river.
  { look: grid(BROWN, 4.4), parts: [[-291.2, -281.4, 1056.7, 28, 128.1]], cap: null },
  { look: blank(RED), parts: [[-288.1, -281.6, 1058, 16, 137.1]], cap: null },
  { look: strips(TAN, 3.4), parts: [[-295.2, -278.8, 836.7, 20, 91.2]] },
  { look: grid(WHITE, 3.4), parts: [[-309.4, -297.1, 836.7, 20, 69.1]] },
  { look: glazed(NAVY), parts: [[-312.6, -290.6, 1345.6, 24, 80.6]] },
  // 77th to 78th: a white slab with rows of separate windows at Madison Avenue; the red house under pale green gables at Third; white columns far off.
  { look: { ...grid(WHITE, 3), wide: 0.6, tall: 0.46 }, parts: [[-394.2, -352.6, 202.2, 26, 41], [-390.1, -356.1, 205.2, 20, 44.8]], from: 6 },
  { look: strips([0.45, 0.4, 0.32], 3.4), parts: [[-357.2, -338.6, 674, 20, 94.8], [-352.6, -343.3, 678, 10, 105.3]] },
  { look: old([0.22, 0.12, 0.095]), parts: [[-372.7, -354.2, 612.7, 27, 91.5]], cap: [0.2, 0.31, 0.3], peak: 6 },
  { look: strips(WHITE, 4.4), parts: [[-372.9, -341.7, 1056.7, 28, 92.5]] },
  { look: glazed([0.055, 0.05, 0.09]), parts: [[-365.8, -344.9, 1190, 20, 74.1]] },
  { look: grid(PALE), parts: [[-363.2, -349.2, 1420, 20, 87.7]] },
  // 76th to 77th.
  { look: strips([0.4, 0.375, 0.335], 3), parts: [[-458.9, -441.9, 607.7, 32, 98.2]] },
  { look: grid([0.26, 0.15, 0.115], 3.4), parts: [[-451.4, -433.7, 671.7, 20, 78.8], [-448.2, -441.5, 675, 10, 86.9]] },
  { look: strips([0.42, 0.46, 0.5], 4), parts: [[-431.4, -417.9, 888, 18, 92.5], [-431, -419.9, 890, 12, 101]], cap: [0.3, 0.1, 0.08] },
  { look: blank([0.105, 0.065, 0.062]), parts: [[-467.8, -445.1, 367, 28, 54.1]] },
  // 75th to 76th.
  { look: grid([0.36, 0.36, 0.365], 3), parts: [[-542.9, -515.3, 1117, 30, 125.2]] },
  { look: old(PALE), parts: [[-534.2, -505.9, 1056.7, 28, 111.4]] },
  { look: grid([0.2, 0.13, 0.11], 3.6), parts: [[-506.3, -494.4, 836, 20, 108.1], [-503, -496.6, 839, 8, 115.3]] },
  { look: glazed([0.045, 0.085, 0.135]), parts: [[-553, -532.7, 1030, 26, 138.4], [-548.3, -533, 1035, 12, 143.1]] },
  { look: strips([0.33, 0.385, 0.42], 3), parts: [[-556.4, -503, 513.3, 27, 30.8]], cap: [0.32, 0.42, 0.47], peak: 1.4 },
  // 74th to 75th.
  { look: glazed([0.07, 0.09, 0.115]), parts: [[-633, -609.5, 1040, 24, 112.4], [-630, -609.6, 1043, 17, 117.3]] },
  { look: grid([0.24, 0.17, 0.125], 3.8), parts: [[-614, -576, 716.7, 26, 76], [-606.8, -590.4, 717, 25, 93.2], [-602.7, -595.1, 721, 13, 98]] },
  { look: grid(WHITE, 3.4), parts: [[-636.6, -620, 674, 22, 101], [-633, -621.5, 677, 15, 108.8]] },
  { look: strips([0.24, 0.21, 0.18], 3.4), parts: [[-621.6, -596.4, 367, 28, 47.3]] },
  { look: old([0.36, 0.31, 0.24]), parts: [[-601, -587, 296, 15, 31]], cap: [0.13, 0.3, 0.26], peak: 18 },
  // 73rd to 74th.
  { look: grid([0.25, 0.135, 0.11], 3.4), parts: [[-691.8, -677.7, 1117, 29, 126.6], [-687.7, -677.8, 1117.2, 26, 143.4], [-684.4, -678.2, 1120, 14, 148.5]] },
  { look: ribbons([0.1, 0.16, 0.23]), parts: [[-686.7, -670.2, 888, 29, 84.3]] },
  // 72nd to 73rd: a tower that steps in to its top, a brown one, a dark one.
  { look: grid([0.17, 0.16, 0.16], 3.8), parts: [[-792.1, -775, 1056.7, 28, 105.2], [-788.6, -775.7, 1062, 22, 122.1], [-787, -777.3, 1066, 15, 133]] },
  { look: grid([0.22, 0.145, 0.11], 3.4), parts: [[-761.2, -747.8, 888, 22, 97.2]] },
  { look: grid(DARK, 4), parts: [[-793.6, -777.6, 890, 24, 118.6]] },
  { look: porches([0.3, 0.205, 0.15], 4), parts: [[-784, -763, 671.7, 22, 82]] },
  // 71st to 72nd: the dark slab over Third Avenue and what crowds behind it.
  { look: grid([0.115, 0.09, 0.085], 4), parts: [[-878, -848.2, 671.7, 34, 100.2], [-874, -862, 676, 20, 111]], cap: null },
  { look: strips([0.3, 0.27, 0.24], 3.2), parts: [[-876.9, -853.8, 612.7, 27, 97.1]] },
  { look: grid(GREY, 3.2), parts: [[-857.2, -845.4, 890, 26, 113.3], [-850.9, -845.5, 893, 12, 125.1]] },
  { look: glazed(TEAL), parts: [[-870.4, -825.8, 836.7, 20, 123]], cap: null },
  { look: grid([0.46, 0.4, 0.3], 3.6), parts: [[-865.8, -843.4, 1117, 21, 99.9]] },
  { look: strips(WHITE, 3), parts: [[-878, -866, 1117, 16, 113.8]] },
  // 70th to 71st: white stripes with trees on the roof.
  { look: ribbons([0.3, 0.34, 0.38]), parts: [[-957.2, -934.2, 1056.7, 28, 91.4]] },
  { look: grid([0.17, 0.125, 0.1], 3.4), parts: [[-948.4, -935, 888, 27, 82.1]] },
  { look: strips([0.54, 0.53, 0.5], 4.2), parts: [[-916, -897.8, 671.7, 18, 104.7], [-915.6, -906, 673, 9, 112]], cap: null },
  // 69th to 70th: a white tower, a red one under a green glass roof.
  { look: grid(TAN, 3.6), parts: [[-1005.8, -982.2, 1346, 20, 132.8]] },
  { look: grid([0.28, 0.19, 0.17], 3.4), parts: [[-1014.5, -993.6, 890, 17, 71.8]] },
  { look: strips(WHITE, 3), parts: [[-1026.7, -1008.8, 671.7, 17, 100.1]] },
  { look: blank(WHITE), parts: [[-1008.8, -1003.9, 674, 15, 113.2]], cap: null },
  { look: old([0.24, 0.1, 0.08]), parts: [[-1015.6, -1000.4, 612.7, 27, 97.9]], cap: [0.18, 0.33, 0.28] },
  // 68th to 69th Street and on into the 50s: Trump Palace, Manhattan House, the towers of the 60s, and the slender one by the bridge.
  { look: porches([0.3, 0.27, 0.23]), parts: [[-1112, -1097.5, 671.7, 34, 130.4], [-1108, -1097.6, 672, 28, 158.4], [-1106, -1097.7, 673, 24, 184], [-1104, -1098, 675, 17, 195.3]], cap: null },
  { look: grid([0.07, 0.08, 0.1], 3.6), parts: [[-1157.2, -1139.8, 513.3, 22, 91.6]] },
  { look: grid(WHITE, 3.4), parts: [[-1185, -1160.1, 578, 20, 105.2]] },
  { look: strips([0.38, 0.37, 0.35], 3), parts: [[-1236.9, -1227.2, 840.7, 16, 90.9]] },
  { look: glazed([0.12, 0.16, 0.2]), parts: [[-1270, -1253.2, 1117, 20, 112.2]] },
  { look: glazed(NAVY), parts: [[-1263.9, -1243.4, 1056.7, 26, 115.5]] },
  { look: grid([0.22, 0.11, 0.1], 3.4), parts: [[-1280, -1266, 618, 22, 116]] },
  { look: grid([0.47, 0.46, 0.44], 4.4), parts: [[-1319, -1298.3, 671.7, 74, 85.7], [-1315, -1302, 690, 30, 91]] },
  { look: strips(NAVY, 3), parts: [[-1343.4, -1331.4, 671.7, 20, 106.9]] },
  { look: grid([0.36, 0.23, 0.21], 3.4), parts: [[-1347.4, -1319.8, 590, 24, 120.4], [-1343, -1335.1, 593, 9, 133.2]] },
  { look: grid([0.09, 0.09, 0.1], 3.4), parts: [[-1316, -1306, 618, 22, 98.6]] },
  { look: porches([0.27, 0.235, 0.2]), parts: [[-1434.3, -1405.3, 671.7, 24, 171.2], [-1423.1, -1414.8, 674, 12, 179.7]] },
  { look: strips([0.42, 0.36, 0.28], 3), parts: [[-1402.7, -1388, 836.7, 20, 126.4]] },
  { look: glazed(NAVY), parts: [[-1435.4, -1425, 888, 20, 122.4]] },
  { look: glazed(NAVY), parts: [[-1390, -1379, 888, 14, 127.1]] },
  { look: strips([0.25, 0.26, 0.28], 3), parts: [[-1514.9, -1497, 888, 41, 145], [-1507.7, -1497.2, 890, 27, 151.9]] },
  { look: glazed(TEAL), parts: [[-1519.5, -1501, 1056.7, 28, 128.6]] },
  { look: glazed(NAVY), parts: [[-1601, -1590, 935, 17, 129]] },
  { look: glazed(BLUE), parts: [[-1724, -1706.1, 1117, 22, 130.5]] },
  { look: strips([0.36, 0.39, 0.42], 5.5), parts: [[-1973, -1951, 1186, 28, 262]], cap: null },
  // At the photograph's right edge, by the river in Midtown.
  ...([[-2626, -2589, 1560, 30, 177.5], [-2392, -2365, 1345, 24, 153.1], [-2171.3, -2140.6, 1117, 24, 174.1], [-2575, -2539, 1345, 24, 149], [-2553.5, -2531.6, 1560, 20, 130.6], [-2665, -2642.4, 1560, 20, 123.7]] as const)
    .map((part): Tower => ({ look: glazed(BLUE), parts: [part], cap: null })),
  // Over the river, by the bridge: the glass towers of Long Island City.
  ...([[-1521, -1470, 206], [-1748, -1694, 172], [-1795, -1762, 180], [-1866, -1815, 214], [-1945, -1907, 170], [-2030, -1999, 160], [-2188, -2157, 161], [-2228, -2150, 224], [-2318, -2264, 226], [-2619, -2562, 152], [-1575, -1547, 148]] as const)
    .map(([x0, x1, top]): Tower => ({ look: glazed(HAZY), parts: [[x0, x1, 3000 + 0.09 * (x1 + 2200), 34, top]], cap: null })),
];
