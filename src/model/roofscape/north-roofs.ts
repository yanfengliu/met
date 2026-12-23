/**
 * What stands on the roofs of McKim, Mead & White's north wings, read on the architects' aerial photograph with its camera solved (docs/research/exterior.md
 * section 7; heights are ±0.7 m): the gabled house over the link's laylight, the glazed ranges round the north pavilion with their tan hips, the air plant over the
 * old auditorium beside the Arms and Armor Court. The decks under them, which are the galleries' ceilings, and the light wells are mmw/roofs.ts.
 */
import type { V2, V3 } from '../lib/index.js';
import { COVER } from './fabric.js';
import type { Roof } from './sheets.js';

/** A hair over the decks (mmw/dims.ts LINK_ROOF_Y, END_ROOF_Y, MORGAN_ROOF_Y). */
const [LINK, PAVILION, MORGAN] = [16.81, 20.91, 14.98];

/** The link's house: a lopsided gable of tan metal between white end walls, dark glass on its north slope. */
function link(roof: Roof): void {
  const [x0, x1, z0, z1, ridge]: [number, number, number, number, V2] = [59, 75.8, -32.8, -10.3, [67.1, 24.2]];
  roof.box(COVER.pale, 49.5, LINK, -37.8, 76, LINK + 0.05, -11.1);
  roof.extrude('z', [[x0, LINK + 0.05], [x1, LINK + 0.05], [x1, 20], ridge, [x0, 18.6]], z0, z1, [COVER.white, COVER.white, COVER.fawn, COVER.fawn, COVER.white], COVER.white);
  // The glass lies on the north slope in a white kerb.
  const at = (x: number, z: number, up: number): V3 => [x, 20 + ((x1 - x) * (ridge[1] - 20)) / (x1 - ridge[0]) + up, z];
  roof.sheet(COVER.curtain, [at(73.7, -10.9, 0.16), at(73.7, -25.5, 0.16), at(67.9, -25.5, 0.16), at(67.9, -10.9, 0.16)], 0.12);
  roof.box(COVER.louvre, 66.5, 20.4, z0 - 0.12, 68.5, 23.2, z0 + 0.1).box(COVER.green, 66.4, LINK + 0.05, -35.5, 70.3, 21, z0 - 0.13);
  for (const [a, b] of [[x1, 20], [x0, 18.6]] as const) roof.rail(COVER.white, [a, b + 0.06, z0], [a, b + 0.06, z1], 0.2, 0.2);
  roof.box(COVER.white, 50.9, LINK + 0.05, -25.9, 58.2, LINK + 0.55, -5.8).box(COVER.pane, 53.2, LINK + 0.55, -21.5, 56.1, LINK + 0.62, -8.1);
}

/** The long glazed ranges along Fifth Avenue and 84th Street: one mitred roof, its lower courses in brown metal, over a white kerb. */
function ranges(roof: Roof): void {
  const [foot, top, x0, x1, inner, z0, z1, court] = [21.5, 25.15, 99.5, 151.5, 140.5, -33.5, 8.5, -2.7];
  const [rx, rz, end] = [146.3, 3.9, -27.4];
  roof.box(COVER.white, x0, PAVILION, court, x1, foot, z1).box(COVER.white, inner, PAVILION, z0, x1, foot, court);
  const [front, back] = [(share: number): V3 => [x1 + (rx - x1) * share, foot + (top - foot) * share, z1 + (rz - z1) * share], (share: number): V3 => [inner + (rx - inner) * share, foot + (top - foot) * share, court + (rz - court) * share]];
  const [ridge, corner, far]: [V3, V3, V3] = [[x0, top, rz], [rx, top, rz], [rx, top, end]];
  const west = ([, y, z]: V3): V3 => [x0, y, z];
  const [f, b] = [0.2, 0.38];
  roof.face(COVER.fawn, [west(front(0)), front(0), front(f), west(front(f))]).face(COVER.range, [west(front(f)), front(f), corner, ridge]);
  roof.face(COVER.fawn, [back(0), west(back(0)), west(back(b)), back(b)]).face(COVER.range, [back(b), west(back(b)), ridge, corner]);
  roof.face(COVER.range, [front(0), [x1, foot, z0], far, corner]).face(COVER.frosted, [[inner, foot, z0], back(0), corner, far]).face(COVER.fawn, [[x1, foot, z0], [inner, foot, z0], far]);
  roof.face(COVER.white, [west(back(0)), west(front(0)), ridge]);
  roof.face(COVER.white, [[x0, foot, court], [x1, foot, court], [x1, foot, z1], [x0, foot, z1]]).face(COVER.white, [[inner, foot, z0], [x1, foot, z0], [x1, foot, court], [inner, foot, court]]);
  roof.rail(COVER.white, [x0, top + 0.08, rz], [rx + 0.1, top + 0.08, rz], 0.22, 0.16).rail(COVER.white, [rx, top + 0.08, rz - 0.12], [rx, top + 0.08, end], 0.22, 0.16);
}

/** The pavilion's south side and its deck: a tan hip with a cross gable, and the small houses, boxes and hatches between it and the Astor Court. */
function pavilion(roof: Roof): void {
  roof.box(COVER.white, 88.9, PAVILION, -33.5, 99.4, 21.5, 8.5).tent({ slope: COVER.fawn }, [88.9, -33.5, 99.4, 8.5], 21.5, [94.6, -28, 94.6, 3], 25);
  roof.tent({ slope: COVER.fawn, end: COVER.white }, [97.4, -21.2, 102.4, -13.8], 22.02, [97.4, -17.5, 102.4, -17.5], 24.3);
  roof.box(COVER.white, 99.55, PAVILION, -31, 109.5, 22, -2.8, COVER.pale).box(COVER.steel, 103, 22, -26.6, 107, 23.1, -17.8, COVER.louvre).box(COVER.steel, 103, 22, -13.5, 105.2, 23, -9.8, COVER.blue);
  roof.tent({ slope: COVER.bottle }, [102.5, -7.3, 106.8, -3.1], 22, [103.6, -5.2, 105.7, -5.2], 22.9).box(COVER.dark, 107.6, 22, -6.5, 108.9, 22.5, -5.2).box(COVER.dark, 107.7, 22, -24.4, 108.9, 22.5, -23);
  roof.box(COVER.white, 134.2, PAVILION, -24.7, 140.3, 22.5, -3.6).box(COVER.buff, 110, PAVILION, -9.6, 134, 21.2, -2.8);
  roof.box(COVER.stucco, 118.8, PAVILION, -29.5, 127, 23, -25.6, COVER.clay).box(COVER.white, 112.2, PAVILION, -29.8, 115.4, 22.1, -27).box(COVER.white, 129.4, PAVILION, -30.2, 132.6, 22.3, -27.4);
  roof.box(COVER.white, 115.5, PAVILION + 0.4, -28.7, 118.7, PAVILION + 0.8, -28.2).box(COVER.white, 127.1, PAVILION + 0.4, -29.1, 129.3, PAVILION + 0.8, -28.6);
  roof.box(COVER.pale, 110, PAVILION, -35.4, 140.3, 21.04, -33.6);
}

/** The flat white roof between pavilion and temple, and the dark shaft beside it. */
function whiteRoof(roof: Roof): void {
  roof.extrude('y', [[89.8, -41.35], [98.9, -41.35], [98.9, -54], [94.6, -54], [90.2, -43.6]], 15.02, 21, COVER.stucco, COVER.white);
  roof.extrude('y', [[96.4, -54.05], [98.9, -54.05], [98.9, -63.5], [96.9, -62]], 15.02, 21, [COVER.stucco, COVER.stucco, COVER.stucco, COVER.stucco], COVER.white);
  roof.box(COVER.white, 89.8, PAVILION, -41.3, 98.9, 21.05, -33.7).box(COVER.white, 98.9, 21.02, -63.4, 99.12, 21.55, -33.7);
  roof.box(COVER.dark, 99.2, 15, -65, 102.1, 15.3, -58.3);
}

/** The old auditorium's roof: six air handlers in a row on their dark frame, four cooling fans, low houses, and a crate-like box by the armour court's windows. */
function plant(roof: Roof): void {
  roof.box(COVER.buff, 49.6, MORGAN, -70.6, 95, MORGAN + 0.1, -42).box(COVER.dark, 54.8, MORGAN + 0.1, -51.6, 80.2, MORGAN + 0.55, -42.3);
  for (let k = 0; k < 6; k += 1) {
    const x = 55.6 + 4.05 * k;
    const [y, top, z0, z1] = [MORGAN + 0.55, 18.5, -50.5, -42.6];
    // Each with a hood that slopes to the park, its louvres under it.
    roof.extrude('x', [[z0, y], [z1, y], [z1, top], [z0 + 2.2, top], [z0, top - 0.95]], x, x + 3.75, [COVER.plant, COVER.louvre, COVER.steel, COVER.steel, COVER.louvre], COVER.plant);
    roof.box(COVER.white, x + 0.2, MORGAN + 0.55, -51.5, x + 3.5, MORGAN + 0.75, -50.6);
  }
  for (const x of [81.9, 84.9]) for (const z of [-55.6, -51.9]) roof.fan(x, MORGAN + 0.1, z, 3.6, 1.35);
  roof.box(COVER.stucco, 94.1, MORGAN, -53.9, 94.55, 17.5, -47, COVER.pale).box(COVER.stucco, 88.7, MORGAN + 0.1, -58.5, 92.5, 17.5, -49.4, COVER.pale).box(COVER.stucco, 92.5, MORGAN + 0.1, -58.5, 94, 17.5, -54.1, COVER.pale);
  roof.extrude('y', [[89.3, -41.4], [82.7, -41.4], [82.6, -42.5], [84.1, -47.4], [88.1, -48.4]], MORGAN + 0.1, 17, COVER.stucco, COVER.pale);
  // By the armour court: the ledge under its windows, the piers between them, and a crate-like box.
  roof.box(COVER.stone, 55, MORGAN, -95.2, 101.6, 17, -87.4, COVER.pale).box(COVER.brick, 70.3, 17, -91.2, 78.9, 21.1, -88.2, COVER.clay);
  for (const x of [61.45, 70.4, 79.35, 88.3]) roof.box(COVER.stone, x - 1.1, 17, -87.8, x + 1.1, 23.6, -87.4);
}

export function northRoofs(roof: Roof): void {
  link(roof);
  ranges(roof);
  pavilion(roof);
  whiteRoof(roof);
  plant(roof);
}
