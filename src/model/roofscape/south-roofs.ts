/**
 * The roofs of McKim, Mead & White's south wings, read on the architects' aerial photograph with its camera solved (docs/research/exterior.md section 7; heights are
 * ±0.7 m): the brown deck of the end pavilion with a sunk ring of slopes round the glass barrel over the Roman court; over the link a warm tan block with
 * gallery 153's skylight in it, an open steel frame over air plant, a deep light well and a terrace behind the avenue's coping. The decks under them, which are the
 * galleries' ceilings, are mmw/roofs.ts. Hidden parts (undersides, the slopes toward the avenue and 80th Street, which are the northern pavilion's twins) are guesses.
 */
import type { BufferGeometry } from 'three';

import { SOUTH_WELL_Y } from '../mmw/dims.js';
import type { V3 } from '../lib/index.js';
import { COVER, type Cover } from './fabric.js';
import { panes } from './sky-glass.js';
import type { Rect, Roof } from './sheets.js';

/** A hair over the decks (mmw/dims.ts LINK_ROOF_Y, END_ROOF_Y); the link's roofs stand on the first, most of them up to `LEVEL`. */
const [LINK, PAVILION, LEVEL] = [16.81, 20.91, 22];
/** The outer faces of the lining of the well over the Roman court (mmw/roofs.ts), which the pavilion's roof closes on. */
const WELL: Rect = [-132.325, -25.775, -106.325, -9.475];

/** The end pavilion: a flat brown deck, slopes from it down to the parapets and, inside, down to the court's well, and a white wall toward the park. One solid. */
function pavilion(roof: Roof): void {
  const [foot, top] = [LEVEL, 25.3];
  const [x0, z0, x1, z1] = [-150.3, -37.6, -89.65, 8.55];
  const [ne, nw, sw, s, se]: [V3, V3, V3, V3, V3] = [[-95.8, top, 3.7], [-95.8, top, z0], [-141, top, z0], [-145.6, top, -31], [-145.6, top, 3.7]];
  const up: V3 = [0, 1, 0];

  // North, over the link: a band of brown metal at the foot, dull old glass over it, metal again past the glass's end.
  const split = 0.43;
  const north = (t: number, z: number): V3 => [x1 + (ne[0] - x1) * t, foot + (top - foot) * t, Math.min(z, z1 + (ne[2] - z1) * t)];
  roof.toward(COVER.russet, up, [north(0, z0), north(0, 99), north(split, 99), north(split, z0)]);
  roof.toward(COVER.russet, up, [north(split, z0), north(split, -28), north(1, -28), nw]);
  roof.toward(COVER.dusk, up, [north(split, -28), north(split, 99), ne, north(1, -28)]);
  // East, toward the avenue, as the northern pavilion's; south and its cut corner.
  const east = (t: number, end: 0 | 1): V3 => [end === 0 ? x0 + (se[0] - x0) * t : x1 + (ne[0] - x1) * t, foot + (top - foot) * t, z1 + (se[2] - z1) * t];
  roof.toward(COVER.fawn, up, [east(0, 0), east(0, 1), east(0.2, 1), east(0.2, 0)]).toward(COVER.range, up, [east(0.2, 0), east(0.2, 1), ne, se]);
  roof.toward(COVER.range, up, [[x0, foot, z0], [x0, foot, z1], se, s]).toward(COVER.nave, up, [[x0, foot, z0], s, sw]);
  // The wall toward the park, and what stands on the galleries' deck behind the parapets.
  roof.toward(COVER.stucco, [0, 0, -1], [[x0, PAVILION, z0], [x1, PAVILION, z0], [x1, foot, z0], nw, sw, [x0, foot, z0]]);
  roof.toward(COVER.white, [1, 0, 0], [[x1, PAVILION, z0], [x1, PAVILION, z1], [x1, foot, z1], [x1, foot, z0]]);
  roof.toward(COVER.white, [0, 0, 1], [[x0, PAVILION, z1], [x1, PAVILION, z1], [x1, foot, z1], [x0, foot, z1]]);
  roof.toward(COVER.white, [-1, 0, 0], [[x0, PAVILION, z0], [x0, PAVILION, z1], [x0, foot, z1], [x0, foot, z0]]);

  // The deck round the ring, the ring's slopes down to the well's rim, and the solid's own faces round the well and under it.
  const [rx0, rz0, rx1, rz1] = [-137, -29.6, -103.6, -5];
  const [wx0, wz0, wx1, wz1] = WELL;
  const [a, b, c, d]: [V3, V3, V3, V3] = [[rx1, top, rz1], [rx1, top, rz0], [rx0, top, rz0], [rx0, top, rz1]];
  const [e, f, g, h]: [V3, V3, V3, V3] = [[wx1, SOUTH_WELL_Y, wz1], [wx1, SOUTH_WELL_Y, wz0], [wx0, SOUTH_WELL_Y, wz0], [wx0, SOUTH_WELL_Y, wz1]];
  for (const face of [[ne, nw, b, a], [nw, sw, c, b], [sw, s, c], [s, se, d, c], [se, ne, a, d]]) roof.toward(COVER.umber, up, face);
  for (const face of [[a, b, f, e], [b, c, g, f], [c, d, h, g], [d, a, e, h]]) roof.toward(COVER.umber, up, face);
  const low = ([x, , z]: V3): V3 => [x, PAVILION, z];
  roof.toward(COVER.steel, [-1, 0, 0], [e, f, low(f), low(e)]).toward(COVER.steel, [1, 0, 0], [g, h, low(h), low(g)]);
  roof.toward(COVER.steel, [0, 0, 1], [f, g, low(g), low(f)]).toward(COVER.steel, [0, 0, -1], [h, e, low(e), low(h)]);
  const [p, q, r, t]: [V3, V3, V3, V3] = [[x1, PAVILION, z1], [x1, PAVILION, z0], [x0, PAVILION, z0], [x0, PAVILION, z1]];
  for (const face of [[p, q, low(f), low(e)], [q, r, low(g), low(f)], [r, t, low(h), low(g)], [t, p, low(e), low(h)]]) roof.toward(COVER.steel, [0, -1, 0], face);

  // A strip of dull glass on each of the ring's slopes, a hand over it.
  const strip = (x: readonly [number, number], z: readonly [number, number], height: (x: number, z: number) => number): void => {
    const corner = (i: 0 | 1, k: 0 | 1): V3 => [x[i], height(x[i], z[k]) + 0.09, z[k]];
    roof.sheet(COVER.dull, [corner(0, 1), corner(1, 1), corner(1, 0), corner(0, 0)], 0.09);
  };
  const slope = (from: number, to: number) => (v: number): number => top + ((v - from) / (to - from)) * (SOUTH_WELL_Y - top);
  const [toWest, toEast, toSouth, toNorth] = [slope(rz0, wz0), slope(rz1, wz1), slope(rx0, wx0), slope(rx1, wx1)];
  strip([-132.5, -108.7], [-6.9, -5.6], (_, z) => toEast(z));
  strip([-132.5, -108.7], [-29.1, -28], (_, z) => toWest(z));
  strip([-136.5, -135.4], [-24, -10], (x) => toSouth(x));
  strip([-105.2, -104.1], [-24, -10.5], (x) => toNorth(x));

  // High in the well's wall toward the avenue a row of windows with lit rooms behind them.
  for (let k = 0; k < 8; k += 1) roof.box(COVER.ochre, -128.5 + 2.1 * k, 21.1, -9.94, -126.8 + 2.1 * k, 22.2, -9.9);

  // On the wall: a grille, a sunk panel, two blue windows and two small ones. On the deck: a hatch, and the strip lights under the avenue's ridge.
  const on = (cover: Cover, from: number, to: number, y0: number, y1: number): Roof => roof.box(cover, from, y0, z0 - 0.06, to, y1, z0);
  on(COVER.louvre, -116.1, -112.9, 22.4, 24.4);
  on(COVER.milkGable, -120.5, -117, 22.3, 24.5);
  on(COVER.blue, -130.9, -125, 22.4, 23.9);
  on(COVER.blue, -137, -135.1, 22.8, 24);
  on(COVER.pane, -132.9, -131.9, 23.7, 24.3);
  on(COVER.pane, -138.8, -137.6, 23.7, 24.3);
  roof.box(COVER.white, -115.4, top, -34.6, -112.2, top + 0.3, -32.9).box(COVER.dark, -96.1, top, z0, -95.8, top + 0.14, 3.7);
  // The strip beside the link: a brown walk with a white gutter at the slope's foot.
  roof.box(COVER.stucco, x1, PAVILION, z0, -88.05, foot, -3.2, COVER.brown).box(COVER.white, x1, foot, z0, x1 + 0.3, foot + 0.16, -3.2);
}

/** Gallery 153's skylight: the opening in the tan block, its plan at the block's top. */
const LIGHT_153: Rect = [-82, -20, -54.7, -15];

/** The tan block over gallery 153, with the skylight's opening through it down to the diffuser, and the low glass ridge along the avenue. */
function block(roof: Roof): void {
  const [x0, z0, x1, z1] = [-88.05, -32.5, -49.45, -9.8];
  const [lx0, lz0, lx1, lz1] = LIGHT_153;
  const top = LEVEL + 0.05;
  for (const [a, b, c, d] of [[x0, z0, x1, lz0], [x0, lz1, x1, z1], [x0, lz0, lx0, lz1], [lx1, lz0, x1, lz1]] as const) roof.box(COVER.stucco, a, LINK, b, c, top, d, COVER.clayDeck);
  // The skylight's kerb.
  for (const [a, b, c, d] of [[lx0 - 0.25, lz0 - 0.25, lx1 + 0.25, lz0], [lx0 - 0.25, lz1, lx1 + 0.25, lz1 + 0.25], [lx0 - 0.25, lz0, lx0, lz1], [lx1, lz0, lx1 + 0.25, lz1]] as const) roof.box(COVER.dark, a, top, b, c, top + 0.14, d);
  roof.box(COVER.dark, x0 + 0.3, top, -22.8, -85.3, top + 0.35, -19.8).box(COVER.white, x0 + 0.2, top, -12.4, -86.6, top + 1, -10.6).box(COVER.white, -51.2, top, -18.6, -50, top + 0.9, -17.2);
  roof.tent({ slope: COVER.range, end: COVER.white }, [-87.4, -9.7, -50.1, -3.5], 16.31, [-87.4, -6.6, -50.1, -6.6], 17.35);
}

/** Between the tan block and the well: a brown deck, two dark voids, the lift house and the terrace behind the avenue's coping. */
function middle(roof: Roof): void {
  roof.box(COVER.stucco, -88.05, LINK, -37.6, -81, LEVEL, -32.55, COVER.umber).box(COVER.steel, -84.8, LEVEL, -35.3, -83.4, LEVEL + 0.8, -34);
  roof.box(COVER.dark, -80.95, LINK, -38.75, -62.45, LINK + 0.1, -32.55);
  // The lift house: white to the park, grey-lilac to the north under a brown roof.
  roof.extrude('y', [[-62.4, -38.75], [-54.5, -38.75], [-54.5, -33], [-62.4, -33]], 17.42, 24.6, [COVER.white, COVER.wing, COVER.stucco, COVER.stucco], COVER.umber);
  roof.box(COVER.steel, -62.4, LINK, -38.35, -54.5, 17.42, -33).box(COVER.white, -62.4, 24.6, -38.75, -54.5, 24.85, -38.45, COVER.white);
  // The terrace: a brown deck behind its parapet, along the well and past it at both ends.
  roof.box(COVER.stucco, -52.2, LINK, -38.35, -49.45, LEVEL, -32.55, COVER.umber).box(COVER.stucco, -51.45, LINK, -60.95, -49.45, 17.42, -38.4);
  roof.box(COVER.stucco, -53.4, 17.42, -60.6, -49.45, LEVEL, -38.8, COVER.umber).box(COVER.stucco, -54.35, 17.42, -64.1, -49.45, LEVEL, -60.6, COVER.umber);
  roof.box(COVER.stucco, -53.4, LEVEL, -60.6, -53, LEVEL + 1.2, -38.8, COVER.steel);
}

/** The light well's own walls over the deck, and the walled pit at its park end. The well's lining (mmw/roofs.ts) reaches 17.4. */
function well(roof: Roof): void {
  roof.box(COVER.steel, -61.6, LINK, -64.1, -49.45, 17.42, -61.05);
  roof.tray(COVER.stucco, COVER.umber, [-61.6, -64.1, -54.4, -60.6], 17.42, 20.6, 23.3, 0.35);
  roof.box(COVER.stucco, -60.4, 17.42, -60.55, -60, LEVEL + 0.3, -38.8);
  for (const [z0, z1] of [[-50.8, -48.7], [-54.2, -51.6]] as const) roof.box(COVER.louvreGreen, -60, 18, z0, -59.94, 21.1, z1);
}

/** The air plant behind the well: chillers, handlers and four fans on a dark deck, under an open frame of steel. */
function plant(roof: Roof): void {
  const deck = 21.95;
  roof.box(COVER.stucco, -87.25, LINK, -60.55, -60.45, deck, -38.8, COVER.shadow).box(COVER.stucco, -87.25, LINK, -64.1, -61.65, deck, -60.55, COVER.shadow);
  const unit = (x0: number, z0: number, x1: number, z1: number, height: number, side: Cover, top: Cover): Roof => roof.box(side, x0, deck, z0, x1, deck + height, z1, top);
  // Along the park side: two grey handlers and two dark boxes.
  unit(-87.2, -62.5, -83, -59.8, 2.3, COVER.steel, COVER.milkGable);
  unit(-81.2, -62.5, -75.5, -59.8, 2.3, COVER.steel, COVER.milkGable);
  unit(-82.6, -62.9, -82.1, -59.6, 2.5, COVER.white, COVER.white);
  unit(-70, -63.6, -66.1, -61.5, 1.7, COVER.dark, COVER.shadow);
  unit(-65.9, -63.6, -63, -61.5, 1.7, COVER.dark, COVER.shadow);
  // Three handlers with pale ends toward the park, a white duct over their far ends.
  for (const [x0, x1] of [[-74.1, -71.3], [-69.3, -66.5], [-64.8, -62.3]] as const) {
    unit(x0, -57.6, x1, -53, 2.9, COVER.louvre, COVER.steel);
    unit(x0 + 0.1, -59, x1 - 0.1, -57.65, 2.5, COVER.frame, COVER.white);
  }
  unit(-76, -52.4, -61, -51.7, 2.6, COVER.white, COVER.white);
  // A row of six coolers, cream and brown by turns, and the pipes behind them.
  for (const [k, x0] of [-87.2, -83.4, -79.3, -74, -69.3, -64.5].entries()) unit(x0, -47.3, x0 + 2.6, -43.5, 2.5, k < 3 ? COVER.steel : COVER.frame, k < 3 ? COVER.milkGable : COVER.clay);
  for (const z of [-41, -40.55]) roof.box(COVER.steel, -86, deck + 1, z, -62.5, deck + 1.25, z + 0.25);
  // The fans' own frame, over their four drums.
  for (const x of [-86.1, -81.5]) for (const z of [-56.1, -51.2]) roof.fan(x, deck, z, 2.6, 1.85);

  // The frame: girders from north to south, three beams across them, posts, and a ribbed screen under the farthest.
  const [low, high] = [26.15, 26.8];
  const beams = [-88, -79.6, -70.8, -61.7] as const;
  for (const [z, wide] of [[-37.3, 0.35], [-42.6, 0.35], [-48, 0.35], [-49.6, 0.18]] as const) roof.box(COVER.girder, -88.05, low, z - wide, -61.4, high, z + wide);
  for (const x of beams) for (const [a, b] of [[-42.25, -37.65], [-47.65, -42.95]] as const) roof.box(COVER.girder, x - 0.05, low + 0.1, a, x + 0.3, high - 0.05, b);
  for (const x of beams) for (const z of [-42.6, -48]) roof.box(COVER.steel, x + 0.05, deck, z - 0.13, x + 0.31, low, z + 0.13);
  beams.slice(0, 3).forEach((x, k) => {
    const next = beams[k + 1] ?? x;
    roof.rail(COVER.girder, [x + 0.4, low + 0.3, -42.2], [next - 0.15, low + 0.3, -37.7], 0.14, 0.14).rail(COVER.girder, [x + 0.4, low + 0.12, -37.7], [next - 0.15, low + 0.12, -42.2], 0.14, 0.14);
  });
  roof.box(COVER.curtain, -88.05, 23.2, -37.42, -61.5, low, -37.2);
}

export function southRoofs(roof: Roof): void {
  pavilion(roof);
  block(roof);
  middle(roof);
  well(roof);
  plant(roof);
}

/** The glass over gallery 153, in the tan block's kerb. */
export function light153(): BufferGeometry {
  const [x0, z0, x1, z1] = LIGHT_153;
  const y = LEVEL + 0.17;
  return panes([{ bay: 'dull', corners: [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]] }]);
}
