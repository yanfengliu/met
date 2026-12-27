/**
 * Pictures of the twentieth century for the easel (./easel.ts): broken planes in ochre and grey, tubes in plain colours, photographs in black and white, and
 * drawings for a decorator's clients. Each is made up on its record's subject; none copies the work it stands for, many of which are still in copyright.
 */
import { drift, held, mixed, rgb, times } from './easel.js';
import type { Easel, Mass, Rgb, V2 } from './easel.js';
import { land, sky, tree, LEAVES, walker, house, water } from './scenes.js';
import { room, sitter } from './sitters.js';

/** A plane whose tone falls away from one edge, as the cubists shade theirs, in short level strokes. */
function plane(e: Easel, p: readonly V2[], c: Rgb, turn: number, deep = 0.45, alpha = 0.85): void {
  const [x0, y0] = p[0] ?? [0, 0], s = Math.sin(turn), k = Math.cos(turn);
  e.shape(p, (x, y) => times(c, 1.12 - deep * held(((x - x0) * k + (y - y0) * s) * 3.2) + 0.05 * Math.sin(y * 240)), alpha);
}
const corners = (e: Easel, x: number, y: number, w: number, h: number, turn: number, skew = 0.25): V2[] =>
  ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]): V2 => {
    const u = a * w * (1 + e.near(0, skew)), v = b * h * (1 + e.near(0, skew));
    return [x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn)];
  });

export type Cubist = 'still' | 'figure' | 'land' | 'cards';
export const OCHRES = ['#b39a6c', '#8f8468', '#6d6a5c', '#c9b68a', '#4e4b42', '#a08050'];
export const SLATES = ['#8d948c', '#6f776f', '#b8b49c', '#a39568', '#4a4f4a', '#c6c1a8'];
export function cubist(e: Easel, kind: Cubist, tones: readonly string[], accents: readonly string[] = []): void {
  const c = tones.map(rgb), cx = e.a / 2, bold = accents.map(rgb);
  e.wash(c[0] ?? [0.6, 0.5, 0.4], c[2] ?? [0.4, 0.4, 0.35], 0.1, 1.2);
  const ways = [-1.1, -0.35, 0.25, 0.95, 1.57];
  for (let i = 0; i < 26; i += 1) {
    const out = 1 - i / 30, x = cx + e.near(0, 0.5 * e.a * out), y = 0.5 + e.near(0, 0.46 * out);
    plane(e, corners(e, x, y, 0.05 + 0.13 * e.r(), 0.06 + 0.16 * e.r(), e.of(ways)), e.about(e.of(c), 0.05), e.of(ways), 0.5, 0.7);
  }
  const ink = rgb('#2a2620');
  if (kind === 'land') {
    for (let i = 0; i < 9; i += 1) {
      const x = cx + e.near(0, 0.34 * e.a), y = 0.3 + 0.07 * i, w = 0.09 + 0.05 * e.r(), wall = e.about(rgb('#c9ab72'), 0.06);
      plane(e, [[x - w, y], [x, y + 0.03], [x, y + 0.15], [x - w, y + 0.11]], wall, 1.2);
      plane(e, [[x, y + 0.03], [x + w * 0.8, y - 0.01], [x + w * 0.8, y + 0.1], [x, y + 0.15]], times(wall, 0.72), 0.4);
      plane(e, [[x - w, y], [x - w * 0.3, y - 0.07], [x + w * 0.5, y - 0.06], [x, y + 0.03]], e.about(rgb('#8c7f5b'), 0.05), 0.6);
    }
    for (let i = 0; i < 14; i += 1) plane(e, corners(e, e.a * e.r(), 0.1 + 0.85 * e.r(), 0.05, 0.09, e.of(ways)), e.about(e.of(['#4d6a43', '#6f8551', '#35513a'].map(rgb)), 0.04), 0.9, 0.5, 0.85);
    for (const s of [0.12, 0.85]) e.line([[e.a * s, 1], [e.a * (s + 0.04), 0.5], [e.a * (s - 0.02), 0]], [0.05, 0.03], rgb('#3c3a30'));
    return;
  }
  if (kind === 'figure') {
    // A head of a few blocks over broad shoulders, the arms folded in front.
    const skin = c[3] ?? c[0] ?? ink;
    const part = (x: number, y: number, w: number, h: number, t: number, k: number): void => { plane(e, corners(e, cx + x, y, w, h, t, 0.12), times(skin, k), t + 0.6, 0.55, 0.95); };
    part(0, 0.66, 0.2, 0.27, 0.05, 0.95);
    part(-0.17, 0.5, 0.13, 0.09, 0.5, 1.05);
    part(0.18, 0.51, 0.13, 0.09, -0.5, 0.7);
    part(-0.24, 0.66, 0.06, 0.16, 0.2, 0.95);
    part(0.25, 0.66, 0.06, 0.16, -0.2, 0.62);
    part(-0.09, 0.62, 0.08, 0.07, 0.3, 1.15);
    part(0.09, 0.62, 0.08, 0.07, -0.2, 0.85);
    part(0, 0.42, 0.05, 0.08, 0, 0.75);
    part(-0.05, 0.25, 0.08, 0.13, 0.08, 1.12);
    part(0.06, 0.26, 0.07, 0.12, -0.12, 0.66);
    part(0, 0.13, 0.12, 0.06, 0.1, 0.42);
    part(0.02, 0.27, 0.022, 0.08, 0.16, 1.25);
    part(-0.02, 0.82, 0.22, 0.05, -0.14, 1.05);
    for (const s of [-1, 1]) {
      e.dab(cx + s * 0.055, 0.24, s * 0.1, 0.05, 0.02, ink);
      e.line([[cx + s * 0.09, 0.215], [cx + s * 0.02, 0.2]], 0.012, ink);
    }
    e.dab(cx, 0.345, 0, 0.06, 0.012, ink);
  } else {
    // A table with a bottle, a glass, an instrument and a newspaper, seen from more than one side.
    e.oval(cx, 0.66, 0.36 * e.a + 0.05, 0.25, times(c[1] ?? ink, 0.85), 0.75);
    const glass = (x: number, y: number, r: number): void => {
      plane(e, [[x - r, y], [x + r, y], [x + 0.6 * r, y + 2.4 * r], [x - 0.6 * r, y + 2.4 * r]], mixed(c[3] ?? ink, [0.9, 0.88, 0.8], 0.4), 0.2, 0.5, 0.8);
      e.oval(x, y, r, 0.34 * r, times(c[0] ?? ink, 1.2), 0.8);
      e.line([[x - r, y], [x - 0.6 * r, y + 2.4 * r], [x + 0.6 * r, y + 2.4 * r]], 0.007, ink, 0.8);
    };
    plane(e, [[cx - 0.2, 0.52], [cx - 0.17, 0.2], [cx - 0.1, 0.17], [cx - 0.05, 0.22], [cx - 0.04, 0.72], [cx - 0.21, 0.74]], bold[0] ?? times(c[4] ?? ink, 1.1), 0.1, 0.5);
    e.line([[cx - 0.14, 0.17], [cx - 0.14, 0.08], [cx - 0.09, 0.08], [cx - 0.09, 0.17]], 0.01, ink, 0.8);
    e.oval(cx + 0.09, 0.6, 0.15, 0.11, times(c[5] ?? ink, 1.05), 0.85, 0.5);
    e.oval(cx + 0.04, 0.69, 0.1, 0.085, times(c[5] ?? ink, 0.88), 0.85, 0.5);
    e.oval(cx + 0.09, 0.61, 0.034, 0.034, ink);
    for (let i = 0; i < 4; i += 1) e.line([[cx + 0.0 + 0.012 * i, 0.72], [cx + 0.2 + 0.012 * i, 0.36]], 0.004, i % 2 ? ink : [0.9, 0.86, 0.72], 0.7);
    glass(cx + 0.22 * e.a, 0.42, 0.05);
    glass(cx - 0.3 * e.a, 0.55, 0.045);
    plane(e, corners(e, cx - 0.02, 0.84, 0.16, 0.05, -0.12, 0.1), [0.85, 0.82, 0.73], 0.1, 0.25);
    for (let i = 0; i < 7; i += 1) e.dab(cx - 0.13 + 0.036 * i, 0.835 - 0.0045 * i, i % 2 ? 1.45 : -0.12, 0.03, 0.01, ink, 0.9);
    if (kind === 'cards') for (const [x, y, t, r] of [[-0.02, 0.4, 0.2, 1], [0.05, 0.43, -0.25, 0]] as const) {
      e.shape(corners(e, cx + x, y, 0.05, 0.075, t, 0), [0.93, 0.91, 0.85]);
      e.oval(cx + x, y, 0.017, 0.02, r ? rgb('#b0362c') : ink);
    }
  }
  for (const b of bold.slice(1)) plane(e, corners(e, cx + e.near(0, 0.3 * e.a), 0.2 + 0.6 * e.r(), 0.05, 0.08, e.of(ways)), b, 1, 0.2);
  for (let i = 0; i < 13; i += 1) {
    const x = cx + e.near(0, 0.36 * e.a), y = 0.12 + 0.76 * e.r(), t = e.of(ways), l = 0.08 + 0.16 * e.r();
    e.line([[x, y], [x + Math.cos(t) * l, y + Math.sin(t) * l]], 0.006, ink, 0.75);
  }
  e.dabs(240, e.in(0, 0, e.a, 1), (x, y) => e.about(times(e.seen(x, y), 1.06), 0.07), 0.026, 0.011, 0, 0.6);
}

/** Tubes, cones and wheels in plain colours with a white light down each. */
export function tubes(e: Easel, kind: 'figure' | 'smoker' | 'town' | 'tree'): void {
  const [red, blue, yellow, green, white, black] = ['#c5382c', '#2f5a9c', '#e6b53c', '#3f7a4c', '#ece8dc', '#1f1f22'].map(rgb) as [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb];
  const cx = e.a / 2, all = [red, blue, yellow, green, white];
  e.wash(white, rgb('#cfc9b8'), 0.04);
  for (let i = 0; i < 16; i += 1) plane(e, corners(e, e.a * e.r(), e.r(), 0.05 + 0.1 * e.r(), 0.08 + 0.12 * e.r(), e.of([0, 0.6, -0.5, 1.57])), e.of([white, blue, black, green, yellow]), 0.8, 0.3, 0.9);
  const tube = (a: V2, b: V2, r: number, c: Rgb, r2 = r): void => {
    e.line([a, b], [2 * r + 0.018, 2 * r2 + 0.018], black);
    e.model([{ a, b, ra: r, rb: r2, colour: c, shine: 0.8 }]);
    const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ox = (-(b[1] - a[1]) / n) * r * 0.35, oy = ((b[0] - a[0]) / n) * r * 0.35;
    e.line([[a[0] - ox, a[1] - oy], [b[0] - ox, b[1] - oy]], [r * 0.55, r2 * 0.55], white, 0.85);
  };
  const rim = (x: number, y: number, w: number, h: number, c: Rgb, turn = 0): void => {
    e.oval(x, y, w, h, black, 1, turn);
    e.oval(x, y, w - 0.014, h - 0.014, c, 1, turn);
    e.oval(x - 0.18 * w, y - 0.21 * h, w * 0.65, h * 0.47, mixed(c, white, 0.64), 0.88, turn);
  };
  if (kind === 'smoker') {
    // The red pipe points away from the turned head. Three diminishing coils lead back to the hat.
    e.wash(rgb('#9b8766'), rgb('#4f5d6b'), 0.13, 2);
    for (let j = 0; j < 22; j++) {
      const a: V2 = [e.r() * e.a, 0.52 + 0.46 * e.r()];
      const b: V2 = [cx + e.near(0, 0.17), a[1] + e.near(0, 0.15)];
      tube(a, b, 0.038, e.of(all), 0.11);
    }
    rim(cx + 0.08, 0.28, 0.185, 0.27, blue, -0.3);
    tube([cx - 0.06, 0.18], [cx + 0.01, 0.43], 0.14, white, 0.09);
    tube([cx + 0.125, 0.36], [cx + 0.14, 0.29], 0.065, red);
    rim(cx - 0.13, 0.28, 0.04, 0.033, black);
    e.line([[cx - 0.18, 0.24], [cx - 0.065, 0.205]], 0.025, black);
    tube([cx - 0.15, 0.3], [cx - 0.225, 0.38], 0.025, yellow, 0.045);
    e.line([[cx - 0.03, 0.42], [cx - 0.275, 0.51]], 0.05, black);
    e.line([[cx - 0.03, 0.42], [cx - 0.275, 0.51]], 0.033, red);
    tube([cx - 0.275, 0.5], [cx - 0.31, 0.432], 0.044, red, 0.063);
    for (const [x, y, r] of [[0.1, 0.33, 0.053], [0.105, 0.22, 0.085], [0.09, 0.077, 0.106]] as const) rim(x, y, r, r * 0.85, white);
  } else if (kind === 'figure') {
    // The typesetter turns his back. Letter blocks, a divided cap and the shape of his ear frame his red jacket.
    e.wash(black, rgb('#293039'), 0.05);
    e.line([[0.08, 0.399], [0.08, 0.076], [0.278, 0.076]], 0.068, white);
    e.line([[0.08, 0.207], [0.193, 0.207]], 0.051, red);
    e.line([[0.414, 0.06], [e.a - 0.06, 0.06]], 0.058, red);
    e.line([[e.a - 0.18, 0.06], [e.a - 0.18, 0.315]], 0.072, white);
    tube([cx - 0.22, 0.59], [cx - 0.24, 0.88], 0.093, blue, 0.058);
    tube([cx - 0.24, 0.88], [cx - 0.31, 0.4], 0.081, yellow, 0.032);
    tube([cx + 0.18, 0.69], [cx + 0.33, 0.53], 0.12, white, 0.058);
    tube([cx + 0.32, 0.53], [cx + 0.28, 0.2], 0.076, green, 0.05);
    tube([cx, 0.99], [cx, 0.71], 0.19, red, 0.23);
    tube([cx - 0.04, 0.57], [cx + 0.13, 0.57], 0.043, black, 0.072);
    tube([cx + 0.015, 0.56], [cx + 0.015, 0.36], 0.104, yellow, 0.138);
    rim(cx + 0.133, 0.457, 0.068, 0.108, rgb('#90989f'), 0.29);
    rim(cx - 0.012, 0.282, 0.226, 0.145, blue, -0.18);
    e.shape([[cx - 0.017, 0.285], [cx + 0.042, 0.15], [cx + 0.145, 0.181], [cx + 0.19, 0.26]], yellow);
    e.shape([[cx - 0.193, 0.293], [cx - 0.107, 0.192], [cx - 0.02, 0.282], [cx - 0.04, 0.395]], red);
    tube([cx - 0.175, 0.38], [cx + 0.16, 0.31], 0.035, white, 0.026);
  } else if (kind === 'town') {
    // The high wall and the church tower break the rhythm of pitched roofs.
    for (let i = 0; i < 8; i += 1) {
      const x = 0.08 + (e.a - 0.16) * ((i * 0.618) % 1), y = 0.35 + 0.07 * i, w = 0.1;
      e.shape([[x - w, y], [x + w, y], [x + w, y + 0.18], [x - w, y + 0.18]], white);
      e.shape([[x - w - 0.02, y], [x, y - 0.11], [x + w + 0.02, y]], e.of([red, yellow, blue]));
      e.line([[x - w, y], [x + w, y], [x + w, y + 0.18]], 0.008, black);
      e.shape([[x - 0.03, y + 0.06], [x + 0.03, y + 0.06], [x + 0.03, y + 0.18], [x - 0.03, y + 0.18]], black, 0.85);
    }
    tube([0.03, 0.68], [0.68, 0.93], 0.093, blue);
    tube([0.68, 0.93], [e.a, 0.71], 0.098, red);
    for (const x of [0.085, 0.24, e.a - 0.17, e.a - 0.02]) rim(x, e.near(0.58, 0.09), 0.123, 0.122, green);
    e.shape([[cx - 0.09, 0.29], [cx, 0.08], [cx + 0.19, 0.21], [cx + 0.135, 0.65], [cx - 0.11, 0.66]], white);
    e.shape([[cx, 0.27], [cx + 0.19, 0.21], [cx + 0.135, 0.65], [cx - 0.02, 0.66]], times(blue, 0.68));
    e.shape([[cx - 0.14, 0.31], [cx + 0.036, 0.01], [cx + 0.23, 0.23]], red);
    tube([cx - 0.05, 0.37], [cx - 0.06, 0.48], 0.02, black);
    tube([cx + 0.12, 0.52], [cx + 0.24, 0.71], 0.05, yellow, 0.09);
    tube([cx - 0.07, 0.54], [cx - 0.18, 0.71], 0.032, white, 0.06);
  } else {
    for (const [i, colour] of [red, white, blue, red, white, black].entries()) {
      const x = 0.19 + (i % 3) * 0.135, y = i < 3 ? 0.31 : 0.57;
      plane(e, [[x, y], [x + 0.15, y], [x + 0.15, y + 0.3], [x, y + 0.3]], colour, 0.1);
      e.line([[x, y], [x + 0.15, y], [x + 0.15, y + 0.3]], 0.014, black);
      e.line([[x + 0.05, y + 0.06], [x + 0.05, y + 0.13]], 0.045, i === 5 ? yellow : black);
    }
    for (const side of [-1, 1]) {
      const x = cx + side * 0.32;
      tube([x, 0.96], [x - side * 0.06, 0.25], 0.065, black, 0.055);
      for (let j = 0; j < 5; j++) {
        const tuck = j === 3 ? 0.22 : e.near(0.018, 0.08);
        const y = 0.48 - j * 0.1 + (side > 0 ? 0.024 : -0.045);
        rim(x - side * tuck, y, e.near(0.17, 0.032), e.near(0.119, 0.038), e.of([green, blue, white]), e.near(0, 0.34));
      }
    }
  }
  e.dabs(640, e.in(0, 0, e.a, 1), (x, y) => e.about(e.seen(x, y), 0.1), 0.033, 0.01, 0.74, 0.62);
}

/** Takes the colour out, as silver does: `warm` toward brown, `grain` for the paper. */
export function silver(e: Easel, warm = 0.03, hard = 1.25, grain = 0.03): void {
  for (let i = 0; i < e.px.length; i += 3) {
    const l = 0.3 * (e.px[i] ?? 0) + 0.58 * (e.px[i + 1] ?? 0) + 0.12 * (e.px[i + 2] ?? 0), v = held(0.47 + (l - 0.47) * hard + e.near(0, grain), 0.035, 0.95);
    e.px[i] = v + warm;
    e.px[i + 1] = v + warm * 0.3;
    e.px[i + 2] = v - warm * 0.7;
  }
}

export type Shot = 'street' | 'person' | 'singer' | 'room' | 'cloud' | 'crowd' | 'shadow' | 'dancer' | 'flat' | 'wood';
export function photograph(e: Easel, kind: Shot): void {
  const cx = e.a / 2, dark = rgb('#26262a'), pale = rgb('#dcdad4');
  switch (kind) {
    case 'street': {
      e.wash(rgb('#d8d7d2'), rgb('#a9a7a2'), 0.05);
      for (const s of [-1, 1]) for (let i = 0; i < 4; i += 1) {
        // Fronts of shops run back to the street's end.
        const near = 1 - i * 0.24, x0 = cx + s * (0.12 + 0.42 * near) * e.a, x1 = cx + s * (0.12 + 0.42 * (near - 0.24)) * e.a, t = 0.52 - 0.62 * near, u = 0.52 - 0.62 * (near - 0.24);
        e.shape([[x0, t], [x1, u], [x1, 0.62 + 0.3 * (near - 0.24)], [x0, 0.62 + 0.3 * near]], times(pale, 0.35 + 0.45 * e.r()));
        for (let k = 0; k < 3; k += 1) e.shape([[x0 + (x1 - x0) * 0.2, t + (0.5 - t) * (0.2 + 0.25 * k)], [x0 + (x1 - x0) * 0.8, u + (0.5 - u) * (0.22 + 0.25 * k)], [x0 + (x1 - x0) * 0.8, u + (0.5 - u) * (0.36 + 0.25 * k)], [x0 + (x1 - x0) * 0.2, t + (0.5 - t) * (0.36 + 0.25 * k)]], dark, 0.8);
      }
      e.shape([[cx - 0.06, 0.62], [cx + 0.06, 0.62], [e.a, 1], [0, 1]], (_, y) => times(pale, 0.95 - 0.5 * y));
      for (let i = 0; i < 6; i += 1) { const y = 0.68 + 0.05 * i; walker(e, cx + e.near(0, 0.6 * (y - 0.4)), y, 0.9 * (y - 0.48), e.of([dark, times(pale, 0.5), pale]), undefined, i % 2 === 0); }
      break;
    }
    case 'person': case 'singer': {
      room(e, kind === 'singer' ? '#3a3a3c' : '#9a9895', '#55534f', 0.86);
      const at = sitter(e, { x: cx, foot: 1.02, tall: 2.35, pose: 'half', look: e.r() < 0.5 ? -0.7 : 0.6, skin: kind === 'singer' ? '#8a6650' : '#d2a98c', hair: '#1c1718', style: e.r() < 0.5 ? 'bun' : 'short', dress: { kind: 'gown', colour: kind === 'singer' ? '#c9c5bf' : e.of(['#3a3a40', '#c4c0ba', '#77747a']), low: kind === 'singer' }, eyes: kind === 'singer' ? 'down' : 'open', hands: [[-0.2, 1.7], [0.35, 1.85]] });
      if (kind === 'singer') {
        e.line([[at[0] + 0.24, 1], [at[0] + 0.24, at[1] + 0.12]], 0.016, dark);
        e.oval(at[0] + 0.21, at[1] + 0.09, 0.04, 0.06, times(pale, 0.6), 1, 0.6);
      }
      break;
    }
    case 'dancer':
      room(e, '#cfcdc8', '#8f8d88', 0.84);
      sitter(e, { x: cx, foot: 0.96, tall: 0.88, look: 0.5, skin: '#7b5a47', hair: '#1a1616', style: 'bun', dress: { kind: 'gown', colour: '#2e2d33', low: true, sleeves: 'bare' }, hands: [[-1.7, 0.1], [1.6, -0.5]] });
      break;
    case 'room':
      e.wash(rgb('#8a8782'), rgb('#4a4845'), 0.12);
      e.shape([[cx + 0.08, 0.14], [cx + 0.36, 0.1], [cx + 0.36, 0.58], [cx + 0.08, 0.55]], pale);
      e.line([[cx + 0.22, 0.12], [cx + 0.22, 0.565]], 0.014, dark);
      e.line([[cx + 0.08, 0.34], [cx + 0.36, 0.34]], 0.014, dark);
      e.shape([[0, 0.72], [e.a, 0.62], [e.a, 1], [0, 1]], (x, y) => times(rgb('#5b5854'), 0.7 + 0.8 * held(1 - 2.2 * Math.hypot(x - cx - 0.1, y - 0.82))));
      e.shape([[cx - 0.4, 0.55], [cx - 0.08, 0.54], [cx - 0.08, 0.86], [cx - 0.4, 0.92]], dark);
      for (let i = 0; i < 9; i += 1) e.line([[e.a * e.r(), 0], [e.a * e.r(), 0.5 * e.r()]], 0.006, dark, 0.6);
      break;
    case 'cloud': case 'wood':
      sky(e, { top: '#33363c', low: '#8d8f92', cloud: '#f7f6f2', under: '#6c6e73', much: 0.55, size: 0.9 }, kind === 'cloud' ? 1 : 0.66);
      if (kind === 'wood') {
        e.shape([[0, 0.7], [e.a * 0.4, 0.62], [e.a, 0.68], [e.a, 0.76], [0, 0.76]], dark);
        water(e, 0.75, 1, rgb('#55575b'), { n: 160 });
      }
      break;
    case 'crowd':
      e.wash(rgb('#cbcac6'), rgb('#6d6b68'), 0.06);
      for (let i = 0; i < 46; i += 1) { const y = 0.42 + 0.0135 * i; walker(e, e.a * e.r(), y + 0.12, 0.2 + 0.35 * (y - 0.4), e.of([dark, times(pale, 0.55), pale, times(pale, 0.3)]), dark); }
      for (let i = 0; i < 4; i += 1) { const x = e.a * (0.15 + 0.23 * i); e.line([[x, 0.7], [x + 0.02, 0.12]], 0.008, dark); e.shape([[x + 0.02, 0.12], [x + 0.17, 0.15], [x + 0.17, 0.27], [x + 0.02, 0.25]], pale); }
      break;
    case 'shadow':
      e.wash(rgb('#b9b7b1'), rgb('#dedcd5'), 0.08, 2);
      for (let i = 0; i < 9; i += 1) e.line([[0, 0.12 * i], [e.a, 0.12 * i - 0.06]], 0.006, times(pale, 0.7), 0.6);
      e.shape([[cx - 0.2, 1], [cx - 0.12, 0.55], [cx - 0.03, 0.42], [cx + 0.09, 0.44], [cx + 0.16, 0.58], [cx + 0.22, 1]], rgb('#3a3a3e'));
      e.oval(cx + 0.03, 0.33, 0.075, 0.095, rgb('#3a3a3e'));
      break;
    case 'flat':
      e.wash(rgb('#c4c2bc'), rgb('#8b8984'), 0.05);
      for (let j = 0; j < 5; j += 1) for (let i = 0; i < Math.round(6 * e.a); i += 1) {
        const x = (i + 0.2) / 6, y = 0.08 + 0.185 * j;
        e.lay(x, y, x + 0.1, y + 0.11, () => 1, e.r() < 0.2 ? pale : times(dark, 1.4));
        e.lay(x - 0.01, y + 0.115, x + 0.115, y + 0.13, () => 1, times(pale, 0.72));
      }
      e.line([[e.a * 0.8, 0], [e.a * 0.82, 1]], 0.02, dark);
      break;
  }
}

const PAPER = '#cdbf9f', LINE = rgb('#6d6250');
export type Plan = 'chancel' | 'window' | 'wall' | 'dome' | 'lamps' | 'rug' | 'shade' | 'tablet' | 'thing' | 'front' | 'grove';
/** A drawing in watercolour for a client, on toned paper: the wall, window or lamp it proposes, in line and pale washes. */
export function design(e: Easel, kind: Plan): void {
  const paper = rgb(PAPER), cx = e.a / 2, gold = rgb('#c79a46'), blue = rgb('#4f7f9a'), green = rgb('#6c8a5a'), rose = rgb('#b6705f'), cream = rgb('#efe5cc'), jewels = [gold, blue, green, rose, rgb('#8a6a9a'), rgb('#dcc27a')];
  e.wash(paper, times(paper, 0.95), 0.05, 1.6);
  const m = 0.1, x0 = m, x1 = e.a - m, y0 = m, y1 = 1 - m;
  const frame = (a: number, b: number, c: number, d: number, k = 0.006): void => { e.line([[a, b], [c, b], [c, d], [a, d], [a, b]], k, LINE, 0.85); };
  const glass = (a: number, b: number, c: number, d: number, inside: (x: number, y: number) => boolean = () => true): void => {
    // A leaded picture: hills, water, flowering branches, in small panes.
    e.lay(a, b, c, d, (x, y) => (inside(x, y) ? 1 : 0), (x, y) => { const t = (y - b) / (d - b); return t < 0.45 ? mixed(rgb('#86a9c0'), rgb('#ecd29a'), t / 0.45) : t < 0.6 ? mixed(rgb('#6a7fa8'), blue, (t - 0.45) / 0.15) : mixed(green, rgb('#3f5f42'), (t - 0.6) / 0.4); });
    for (let i = 0; i < 240; i += 1) { const x = a + (c - a) * e.r(), y = b + (d - b) * e.r(), t = (y - b) / (d - b); if (inside(x, y)) e.dab(x, y, e.near(0, 1.5), 0.024, 0.014, e.about(t < 0.35 ? e.of([rgb('#8a7ab0'), rgb('#c9a5c0'), green]) : t > 0.65 ? e.of([green, rose, gold, rgb('#d9c4d6')]) : e.seen(x, y), 0.08), 0.8); }
  };
  switch (kind) {
    case 'chancel': case 'wall': case 'front': {
      const sacred = kind === 'chancel';
      e.lay(x0, y0, x1, y1, () => 1, (x, y) => mixed(cream, times(cream, 0.84), held(Math.abs(x - cx) / e.a + 0.4 * y)));
      e.shape([[x0, y1 - 0.12], [x1, y1 - 0.12], [x1, y1], [x0, y1]], times(paper, 0.74));
      const w = (sacred ? 0.24 : 0.17) * Math.min(1.2, e.a), top = sacred ? 0.24 : 0.34, arch: V2[] = [[cx - w, y1 - 0.12]];
      for (let i = 0; i <= 12; i += 1) arch.push([cx - w * Math.cos((Math.PI * i) / 12), top + 0.17 - 0.17 * Math.sin((Math.PI * i) / 12)]);
      arch.push([cx + w, y1 - 0.12]);
      e.shape(arch, sacred ? (x, y) => mixed(rgb('#3f6f92'), gold, held(1.3 - 2.6 * Math.hypot(x - cx, y - 0.4))) : (x, y) => mixed(rgb('#8c9c88'), cream, 0.3 + y * 0.3));
      e.line(arch, 0.018, gold);
      if (sacred) {
        for (let i = 0; i < 9; i += 1) { const t = Math.PI * (0.12 + 0.095 * i); e.line([[cx, 0.44], [cx - Math.cos(t) * 0.17, 0.44 - Math.sin(t) * 0.17]], 0.006, rgb('#f3dc96'), 0.8); }
        e.line([[cx, 0.33], [cx, 0.55]], 0.014, cream);
        e.line([[cx - 0.055, 0.4], [cx + 0.055, 0.4]], 0.014, cream);
        e.shape([[cx - 0.12, 0.63], [cx + 0.12, 0.63], [cx + 0.12, y1 - 0.12], [cx - 0.12, y1 - 0.12]], cream);
        for (let i = 0; i < 4; i += 1) e.line([[cx - 0.2 - 0.03 * i, y1 - 0.12 + 0.028 * i], [cx + 0.2 + 0.03 * i, y1 - 0.12 + 0.028 * i]], 0.006, LINE);
      } else {
        e.shape([[cx - 0.1, 0.62], [cx + 0.1, 0.62], [cx + 0.1, y1 - 0.12], [cx - 0.1, y1 - 0.12]], rgb('#7c5a3c'));
        e.lay(cx - 0.07, 0.42, cx + 0.07, 0.58, () => 1, rgb('#9ab0ac'));
      }
      for (const s of [-1, 1]) for (let i = 0; i < 2; i += 1) {
        const x = cx + s * (w + 0.09 + 0.15 * i);
        if (x < x0 + 0.05 || x > x1 - 0.05) continue;
        if (sacred) glass(x - 0.045, 0.32, x + 0.045, 0.66, (u, v) => v > 0.36 || Math.hypot(u - x, v - 0.36) < 0.045); else e.lay(x - 0.055, 0.3, x + 0.055, 0.66, () => 1, i === 0 ? rgb('#a7b49a') : rgb('#c9ab84'));
        frame(x - 0.055, 0.3, x + 0.055, 0.67);
      }
      for (let i = 0; i < 60; i += 1) e.dab(x0 + (x1 - x0) * (i / 60), y0 + 0.045, 0.8 * (i % 2 ? 1 : -1), 0.026, 0.012, e.of(jewels), 0.85);
      e.line([[x0, y0 + 0.08], [x1, y0 + 0.08]], 0.007, gold);
      e.line([[x0, y1 - 0.12], [x1, y1 - 0.12]], 0.006, LINE);
      frame(x0, y0, x1, y1);
      break;
    }
    case 'window': {
      const w = Math.min(0.32 * e.a, 0.3), b = y0 + 0.02, r = w * 0.9, inside = (x: number, y: number): boolean => y > b + r || Math.hypot((x - cx) / w, (y - b - r) / r) < 1;
      e.shape([[cx - w - 0.05, y0 - 0.03], [cx + w + 0.05, y0 - 0.03], [cx + w + 0.05, y1 + 0.02], [cx - w - 0.05, y1 + 0.02]], cream);
      glass(cx - w, b, cx + w, y1 - 0.02, inside);
      for (const s of [-0.33, 0.33]) e.line([[cx + s * w, b + r * 0.1], [cx + s * w, y1 - 0.02]], 0.012, rgb('#4b4334'));
      for (const y of [0.36, 0.6]) e.line([[cx - w, y], [cx + w, y]], 0.008, rgb('#4b4334'));
      for (let i = 0; i < 70; i += 1) { const y = b + r + (y1 - b - r - 0.04) * (i / 70); for (const s of [-1, 1]) e.dab(cx + s * (w - 0.012), y, 1.57, 0.014, 0.016, e.of(jewels)); }
      break;
    }
    case 'dome': {
      const r = Math.min(e.a, 1) * 0.38;
      e.oval(cx, 0.5, r + 0.03, r + 0.03, cream);
      for (let q = 5; q > 0; q -= 1) {
        const c = jewels[q % jewels.length] ?? gold, n = 8 + 4 * q;
        e.oval(cx, 0.5, (r * q) / 5, (r * q) / 5, mixed(c, cream, 0.35));
        for (let i = 0; i < n; i += 1) { const t = (i / n) * 6.283; e.dab(cx + Math.cos(t) * r * (q - 0.5) / 5, 0.5 + Math.sin(t) * r * (q - 0.5) / 5, t, r * 0.13, r * 0.07, e.of(jewels), 0.9); }
      }
      for (let i = 0; i < 16; i += 1) { const t = (i / 16) * 6.283; e.line([[cx, 0.5], [cx + Math.cos(t) * r, 0.5 + Math.sin(t) * r]], 0.005, LINE, 0.7); }
      break;
    }
    case 'lamps':
      for (const [x, s] of [[cx, 1.25], [cx - 0.28 * e.a, 0.8], [cx + 0.28 * e.a, 0.8]] as const) {
        e.line([[x, y0], [x, 0.42]], 0.006, LINE);
        e.shape([[x - 0.03 * s, 0.42], [x + 0.03 * s, 0.42], [x + 0.11 * s, 0.42 + 0.12 * s], [x - 0.11 * s, 0.42 + 0.12 * s]], (u) => mixed(gold, green, held(Math.abs(u - x) * 8)));
        for (let i = 0; i < 9; i += 1) e.line([[x - 0.1 * s + 0.025 * s * i, 0.42 + 0.12 * s], [x - 0.1 * s + 0.025 * s * i, 0.42 + 0.17 * s]], 0.005, gold);
        e.oval(x, 0.42 + 0.1 * s, 0.06 * s, 0.03 * s, rgb('#f8e7ae'), 0.8, 0, 0.6);
      }
      for (let i = 0; i < 5; i += 1) e.dab(cx - 0.12 + 0.06 * i, y1 - 0.02, 0, 0.045, 0.007, LINE, 0.7);
      break;
    case 'rug': {
      e.lay(x0, y0, x1, y1, () => 1, rgb('#7d5a4a'));
      e.lay(x0 + 0.05, y0 + 0.05, x1 - 0.05, y1 - 0.05, () => 1, rgb('#4e6a6a'));
      e.lay(x0 + 0.1, y0 + 0.1, x1 - 0.1, y1 - 0.1, () => 1, rgb('#a98a5c'));
      for (let i = 0; i < 90; i += 1) { const t = i / 90; for (const y of [y0 + 0.025, y1 - 0.025]) e.dab(x0 + (x1 - x0) * t, y, i % 2 ? 0.8 : -0.8, 0.022, 0.009, gold); }
      for (let i = 0; i < 5; i += 1) for (let j = 0; j < 3; j += 1) e.oval(x0 + 0.16 + ((x1 - x0 - 0.32) * i) / 4, y0 + 0.2 + (0.4 * j) / 2, 0.032, 0.032, e.of(jewels), 0.9);
      break;
    }
    case 'shade': {
      const cy = 0.98, r1 = Math.min(0.86, 0.5 * e.a), r0 = r1 * 0.34;
      e.lay(0, 0, e.a, 1, (x, y) => { const d = Math.hypot(x - cx, y - cy); return d > r0 && d < r1 ? 1 : 0; }, (x, y) => mixed(rgb('#d8b45c'), rgb('#6f9a8a'), held((Math.hypot(x - cx, y - cy) - r0) / (r1 - r0) + 0.3 * drift(x, y, 3))));
      for (let i = 0; i < 9; i += 1) {
        const t = Math.PI * (1.06 + 0.11 * i), x = cx + Math.cos(t) * r1 * 0.78, y = cy + Math.sin(t) * r1 * 0.78;
        e.line([[cx + Math.cos(t) * r0, cy + Math.sin(t) * r0], [cx + Math.cos(t) * r1, cy + Math.sin(t) * r1]], 0.005, LINE);
        for (const s of [-1, 1]) for (const k of [0.5, 1]) e.dab(x + Math.cos(t + s * 1.5) * 0.045, y + Math.sin(t + s * 1.5) * 0.045 * k, t + s * (1.2 + 0.4 * k), 0.085, 0.022, rgb('#c7dcd6'));
        e.line([[x, y], [x - Math.cos(t) * 0.09, y - Math.sin(t) * 0.09]], [0.022, 0.01], rgb('#7a3f58'));
        e.oval(x + Math.cos(t) * 0.01, y + Math.sin(t) * 0.01, 0.014, 0.014, rgb('#c0482e'));
      }
      break;
    }
    case 'tablet':
      e.lay(x0 + 0.05, y0 + 0.08, x1 - 0.05, y1 - 0.08, () => 1, (x, y) => times(rgb('#8a6a3e'), 0.9 + 0.5 * held(1 - 1.4 * Math.hypot(x - cx * 0.7, y - 0.3))));
      frame(x0 + 0.075, y0 + 0.105, x1 - 0.075, y1 - 0.105, 0.012);
      for (let i = 0; i < 6; i += 1) e.lay(cx - 0.3 * e.a * (0.6 + 0.4 * ((i * 0.6) % 1)), 0.3 + 0.075 * i, cx + 0.3 * e.a * (0.6 + 0.4 * ((i * 0.6) % 1)), 0.325 + 0.075 * i, (x) => (Math.sin(x * 190 + i * 7) > -0.35 ? 1 : 0), rgb('#e2c98a'));
      break;
    case 'thing':
      e.oval(cx, 0.79, 0.3, 0.035, times(paper, 0.72), 0.8, 0, 0.6);
      e.model([{ a: [cx, 0.62], ra: 0.17, colour: rgb('#7a5c86'), shine: 0.5, folds: [8, 0.04, 0.6] }, { a: [cx, 0.76], ra: 0.075, colour: gold, shine: 0.5 }]);
      e.oval(cx, 0.475, 0.115, 0.026, times(rgb('#7a5c86'), 0.4));
      for (let i = 0; i < 16; i += 1) e.dab(cx + e.near(0, 0.12), 0.6 + e.near(0, 0.1), e.near(0, 1.5), 0.035, 0.018, e.of([green, rose, gold]), 0.85);
      for (const s of [-1, 1]) { frame(cx + s * 0.36 * e.a - 0.05, 0.6, cx + s * 0.36 * e.a + 0.05, 0.78); e.lay(cx + s * 0.36 * e.a - 0.045, 0.605, cx + s * 0.36 * e.a + 0.045, 0.775, () => 1, gold, 0.6); }
      break;
    case 'grove':
      land(e, { sky: 'fair', horizon: 0.55, trees: 'cypress', many: 4, ground: ['#93a16a', '#758a53'] });
      house(e, cx - 0.12, 0.72, 0.24, 0.17, rgb('#e6dfce'), rgb('#cfc6b2'), 0, 0.3);
      for (let i = 0; i < 4; i += 1) e.line([[cx - 0.09 + 0.06 * i, 0.72], [cx - 0.09 + 0.06 * i, 0.56]], 0.016, rgb('#f6f1e4'));
      frame(0.015, 0.02, e.a - 0.015, 0.98, 0.02);
      break;
  }
  e.brush(200, 0.04, 0.014, 0.03, 0.4);
}

/** Splashed and brushed ink on paper or gold, in the manner of the old Chinese masters taken up again. */
export function ink(e: Easel, kind: 'splash' | 'forest' | 'tree' | 'sitter' | 'mountain'): void {
  const paper = rgb(kind === 'splash' ? '#d9c692' : '#d8cfb8'), black = rgb('#24262a'), blue = rgb('#2f6f8a'), jade = rgb('#4e9a7a');
  e.wash(paper, times(paper, 0.96), 0.05, 1.5);
  const wash = (x: number, y: number, r: number, c: Rgb, a: number): void => { const o = e.r() * 9; e.lay(x - r * 2, y - r, x + r * 2, y + r, (u, v) => held(1.5 * (1 - Math.hypot((u - x) / (1.7 * r), (v - y) / r) + 0.9 * drift(u + o, v + o, 1.6))), (u, v) => mixed(c, times(c, 0.55), held(0.5 + drift(u - o, v, 2.5))), a); };
  if (kind === 'sitter') {
    sitter(e, { x: e.a / 2, foot: 0.93, tall: 0.98, pose: 'sit', look: 0.5, hair: '#2a2724', beard: true, skin: '#d9ad86', dress: { kind: 'smock', colour: '#6f7f86', trim: '#ece6d6' }, hands: [[-0.35, 2.2], [0.5, 2.4]] });
    for (let i = 0; i < 7; i += 1) e.dab(e.a * 0.9, 0.08 + 0.045 * i, 1.57, 0.03, 0.014, black);
    return;
  }
  if (kind === 'tree') {
    e.line([[e.a * 0.52, 1.02], [e.a * 0.42, 0.72], [e.a * 0.56, 0.44], [e.a * 0.46, 0.12]], [0.2, 0.05], rgb('#4d4a40'));
    for (let i = 0; i < 26; i += 1) { const y = 0.9 - 0.75 * e.r(), s = e.r() < 0.5 ? -1 : 1; e.line([[e.a * 0.48, y], [e.a * (0.48 + s * 0.2), y - 0.08], [e.a * (0.48 + s * (0.3 + 0.18 * e.r())), y - 0.02 - 0.12 * e.r()]], [0.03, 0.006], black, 0.85); }
    e.dabs(260, () => [e.a * e.r(), 0.03 + 0.6 * e.r()], () => e.about(e.of([jade, times(jade, 0.6), black]), 0.05), 0.03, 0.012, -0.5, 0.75);
    return;
  }
  for (let i = 0; i < 5; i += 1) wash(e.a * (0.15 + 0.7 * e.r()), 0.35 + 0.3 * e.r(), 0.2 + 0.14 * e.r(), e.of([black, blue, jade]), 0.8);
  if (kind === 'splash') wash(e.a * 0.42, 0.46, 0.22, blue, 0.9);
  if (kind === 'mountain') { e.shape([[0, 0.7], [e.a * 0.25, 0.32], [e.a * 0.42, 0.5], [e.a * 0.62, 0.16], [e.a * 0.8, 0.44], [e.a, 0.36], [e.a, 0.8], [0, 0.8]], (x, y) => mixed(rgb('#e8e3d6'), blue, held(1.5 * y + 0.8 * drift(x, y, 2.4) - 0.2)), 0.9); }
  if (kind === 'forest') {
    for (let i = 0; i < 13; i += 1) tree(e, e.a * e.r(), 0.86 + 0.1 * e.r(), 0.62, 0.3, LEAVES.autumn, { trunk: black, n: 60 });
    for (const x of [0.42, 0.55]) { const c = rgb('#a0713e'), y = 0.86; e.model([{ a: [e.a * x, y], b: [e.a * x + 0.09, y - 0.012], ra: 0.036, colour: c }, { a: [e.a * x + 0.09, y - 0.02], b: [e.a * x + 0.13, y - 0.1], ra: 0.018, rb: 0.016, colour: c }]); for (const k of [0, 0.03, 0.075, 0.1]) e.line([[e.a * x + k, y + 0.02], [e.a * x + k, y + 0.1]], 0.009, times(c, 0.7)); }
  } else for (let i = 0; i < 5; i += 1) { const x = e.a * (0.2 + 0.05 * i); e.line([[x, 0.86], [x + 0.01, 0.7]], 0.008, black); e.dabs(9, e.in(x - 0.05, 0.66, x + 0.05, 0.76), () => black, 0.03, 0.01, 0.1); }
  for (let i = 0; i < 6; i += 1) e.dab(e.a * 0.95, 0.07 + 0.05 * i, 1.57, 0.035, 0.012, black, 0.9);
}

export type { Mass };
