/**
 * What hangs in a frame whose record comes without a picture free to sample: a painting, drawing, print or photograph made up on the easel (./easel.ts) from the
 * record's own words, its title for the subject, its date, maker and medium for the manner. A visitor sees a picture of the right kind, never a blank board; the
 * card beside it says no more than the record does.
 */
import { AMERICAN_PICTURES } from './american.js';
import { AMERICAN_FIGURES } from './american-figures.js';
import { CHANCELS } from './chancels.js';
import { CUBIST_SCENES } from './cubist-scenes.js';
import { CUBIST_TABLES } from './cubist-tables.js';
import { drift, held, mixed, rgb, times } from './easel.js';
import type { Easel, V2 } from './easel.js';
import { cubist, design, ink, OCHRES, photograph, silver, SLATES, tubes } from './modern.js';
import type { Plan, Shot } from './modern.js';
import { fourTrees, greenWave, manneporte, monceau } from './monet.js';
import { PORTRAITS } from './portraits.js';
import { rouen } from './rouen.js';
import { bouquet, bridge, field, flag, hillFort, house, land, LEAVES, lilies, ridge, sail, sky, SKIES, SNOW, tree, walker, water, waterfront, wood } from './scenes.js';
import { chair, room, sitter } from './sitters.js';
import { SMALL_PAINTINGS } from './small-paintings.js';
import { booth, motorcar } from './street-scenes.js';
import { tiffanyDrawing } from './tiffany.js';
import type { Brief } from './read.js';

type Picture = (e: Easel) => void;
const c = rgb;

/** A high meadow. Separate folds of rock and the streak of a path give scale to the four figures. */
function mountain(e: Easel): void {
  sky(e, { top: '#6b8ca8', low: '#eacfa2', much: 0.41, cloud: '#e9e0c9', under: '#98abb4' }, 0.4);
  ridge(e, [0.26, 0.22, 0.16, 0.24, 0.14, 0.19, 0.23, 0.12, 0.2, 0.24, 0.26], 0.56, c('#988893'), c('#c2b5a4'), 0.036);
  ridge(e, [0.39, 0.29, 0.21, 0.12, 0.09, 0.17, 0.27, 0.38, 0.33, 0.23, 0.25, 0.19], 0.61, c('#c39870'), c('#89795a'), 0.046);
  for (const [x, y, w] of [[0.35, 0.105, 0.23], [0.19, 0.233, 0.11], [0.82, 0.232, 0.13]] as const) {
    e.shape([[e.a * x, y], [e.a * (x + w), y + 0.27], [e.a * (x + w * 0.65), y + 0.35], [e.a * (x - 0.01), y + 0.14]], c('#645947'), 0.52);
    for (let j = 0; j < 6; j += 1) {
      const u = e.a * (x - 0.018 * j);
      e.line([[u, y + 0.026 * j], [u - 0.052, y + 0.075 + 0.024 * j], [u - 0.08, y + 0.168 + 0.025 * j]], [0.027, 0.003], c('#e0b582'), 0.52);
    }
  }
  ridge(e, [0.41, 0.38, 0.43, 0.54, 0.47, 0.43, 0.32, 0.27], 0.75, c('#4c593a'), c('#969351'), 0.018);
  ridge(e, [0.36, 0.42, 0.48, 0.58, 0.56, 0.58], 0.7, c('#9b964d'), c('#757534'));
  field(e, 0.57, 1, [c('#797636'), c('#ac994f'), c('#464c25')], { n: 640, way: 0.18 });
  e.line([[0.12, 1], [0.44, 0.86], [0.81, 0.77], [0.88, 0.71], [0.72, 0.64], [0.62, 0.5]], [0.107, 0.014], c('#c3a76b'), 0.78);
  for (let j = 0; j < 17; j += 1) {
    const x = e.a * ((j % 2 ? 0.12 : 0.96) + e.near(0, 0.11)), y = e.near(0.57, 0.063), h = e.near(0.102, 0.067);
    e.shape([[x - 0.24 * h, y], [x, y - h], [x + 0.19 * h, y]], e.about(c('#364332'), 0.08));
    e.line([[x, y - h], [x - 0.22 * h, y]], [0.004, 0.012], c('#879253'), 0.63);
  }
  for (const [x, y, h, k] of [[0.87, 0.7, 0.23, 3], [0.53, 0.79, 0.37, 1], [0.7, 0.9, 0.43, 2], [0.29, 0.94, 0.5, 0]] as const) {
    const u = x * e.a;
    e.oval(u + h * 0.23, y, h * 0.36, h * 0.067, c('#37301d'), 0.65, 0.08, 0.38);
    const gestures = [[[-0.7, -0.6], [0.7, -0.6]], [[-0.6, 2.2], [1.6, 1.3]], [[-1, 1.5], [0.4, 2]], [[-1.1, 2.3], [0.2, 1.1]]] as const;
    sitter(e, { x: u, foot: y, tall: h, look: k % 2 ? 0.8 : -0.8, lean: k === 1 ? 0.62 : -0.3, pose: k === 2 ? 'sit' : 'stand', style: k === 0 ? 'long' : 'short', hair: k === 0 ? '#c9a05a' : '#4a3222', dress: { kind: k === 0 ? 'gown' : 'coat', colour: ['#d6b093', '#584033', '#a25028', '#404866'][k] ?? '#5f4a3a', legs: '#796440' }, hands: gestures[k] });
  }
  e.dabs(140, e.in(0, 0.91, e.a, 1), () => e.about(e.of([c('#d3ae64'), c('#485427')]), 0.05), 0.045, 0.013, -0.68, 0.7);
}

/** Flags hung over an avenue: where each hangs, how large, and its bands. */
const FLAGS: readonly (readonly [x: number, y: number, h: number, bands: string])[] = [
  [0.12, 0.62, 0.55, '#c5302c #f2ece0 #33478a'], [0.86, 0.66, 0.6, '#33478a #f2ece0 #c5302c #f2ece0 #33478a'], [0.3, 0.5, 0.34, '#3f8a4c #e8c04a #33478a'],
  [0.7, 0.52, 0.36, '#c5302c #f2ece0 #c5302c #f2ece0 #c5302c'], [0.44, 0.44, 0.22, '#c5302c #f2ece0 #33478a'], [0.58, 0.46, 0.24, '#3f8a4c #f2ece0 #c5302c'],
];

/** Garlands and herons, for the wisteria dining room. */
const wisteria: Picture = (e) => {
  e.wash(c('#d9c790'), c('#c3b98d'), 0.08, 0.8);
  ridge(e, [0.52, 0.47, 0.5, 0.44, 0.49], 0.62, c('#aeb39a'), c('#c6c19c'));
  water(e, 0.62, 1, c('#b9b893'), { mirror: 0.5, stir: 0.3 });
  for (const x of [0.08, 0.93]) e.line([[e.a * x, 1], [e.a * (x + 0.02), 0.6], [e.a * (x - 0.02), 0.25], [e.a * x, 0]], [0.05, 0.03], c('#6d5f49'));
  for (let i = 0; i < 17 * e.a; i += 1) {
    const x = e.a * e.r(), l = 0.12 + 0.2 * e.r();
    e.dabs(46, () => { const t = e.r(); return [x + e.near(0, 0.03 * (1 - t) + 0.005), t * l]; }, () => e.about(e.of([c('#8a7fae'), c('#a99cc4'), c('#c9bdd8'), c('#7f8f68')]), 0.05), 0.02, 0.013, 1.5, 0.9);
  }
  for (const [x, s] of [[0.3, 1], [0.62, -1]] as const) {
    const px = e.a * x, white = c('#eeeadb');
    e.model([{ a: [px, 0.68], b: [px - s * 0.09, 0.73], ra: 0.045, rb: 0.02, colour: white }]);
    e.line([[px + s * 0.02, 0.66], [px + s * 0.055, 0.6], [px + s * 0.02, 0.54], [px + s * 0.05, 0.5]], [0.024, 0.014], white);
    e.line([[px + s * 0.05, 0.5], [px + s * 0.11, 0.515]], [0.014, 0.004], c('#c58a3c'));
    for (const k of [0, 0.02]) e.line([[px + k, 0.71], [px + k + 0.004, 0.87]], 0.008, c('#5b5a4c'));
  }
};

/** A wood engraver's or needlewoman's mourning scene: an urn under a willow. */
const memorial: Picture = (e) => {
  e.wash(c('#e4d8bd'), c('#d8caa8'), 0.04, 1.6);
  land(e, { sky: 'gold', horizon: 0.58, trees: 'olive', many: 1, houses: 1 });
  const x = e.a * 0.46;
  e.shape([[x - 0.1, 0.86], [x - 0.1, 0.62], [x + 0.1, 0.62], [x + 0.1, 0.86]], (u) => times(c('#efe9da'), u > x + 0.04 ? 0.8 : 1));
  e.model([{ a: [x, 0.52], ra: 0.06, colour: c('#efe9da') }, { a: [x, 0.6], ra: 0.03, colour: c('#efe9da') }]);
  for (let i = 0; i < 3; i += 1) e.dab(x, 0.69 + 0.04 * i, 0, 0.12, 0.01, c('#6e6352'), 0.8);
  e.line([[x - 0.26, 0.9], [x - 0.22, 0.5], [x - 0.1, 0.22]], [0.04, 0.015], c('#6b573c'));
  e.dabs(300, () => { const t = e.r(), k = e.near(0, 0.3); return [x - 0.1 + k, 0.18 + Math.abs(k) * 0.4 + 0.42 * t]; }, () => e.about(e.of([c('#6f8050'), c('#94a06b')]), 0.05), 0.045, 0.008, 1.5, 0.8);
  sitter(e, { x: x + 0.24, foot: 0.93, tall: 0.46, look: -1, style: 'cloth', hair: '#ece6d8', dress: { kind: 'gown', colour: '#f1ecdf' }, eyes: 'down', hands: [[-0.7, 0.9], [-0.2, 1.4]] });
};

const nurse = (e: Easel, wall: string, gown: string, child: string, o: { read?: boolean; sew?: boolean; look?: number; hair?: string } = {}): void => {
  room(e, wall, '#8d7a5c', 0.86);
  if (o.sew === true) { e.lay(0, 0.06, e.a, 0.46, () => 1, (x, y) => mixed(c('#a9c26a'), c('#5f8448'), held(0.5 + drift(x, y, 2)))); for (const k of [0.33, 0.67]) e.line([[e.a * k, 0], [e.a * k, 0.48]], 0.025, c('#e4dfd0')); e.lay(0, 0.46, e.a, 0.5, () => 1, c('#e6dfcd')); }
  chair(e, e.a * 0.44, 1.02, 1.35, '#8f7f56');
  sitter(e, { x: e.a * 0.45, foot: 1.12, tall: 1.5, pose: 'sit', look: o.look ?? 0.7, hair: o.hair ?? '#5a3a22', style: 'bun', eyes: 'down', dress: { kind: 'gown', colour: gown, trim: '#f3eee2' }, hands: [[-0.1, 2.15], [0.75, 2.2]] });
  if (o.sew === true) e.shape([[e.a * 0.42, 0.66], [e.a * 0.62, 0.62], [e.a * 0.66, 0.78], [e.a * 0.46, 0.82]], c('#f3efe6'));
  if (o.read === true) e.shape([[e.a * 0.42, 0.68], [e.a * 0.53, 0.71], [e.a * 0.64, 0.67], [e.a * 0.65, 0.76], [e.a * 0.53, 0.8], [e.a * 0.43, 0.77]], c('#efe8d6'));
  sitter(e, { x: e.a * 0.71, foot: 1.02, tall: 0.78, look: -0.6, child: true, hair: '#b07a3e', style: 'short', dress: { kind: 'smock', colour: child }, hands: [[-0.6, 1.2], [0.4, 1.7]] });
  e.brush(420, 0.05, 0.018, 0.05, 0.55);
};

/** The works a visitor may know, each on its own subject: which way it lies, what fills it, its light. */
const KNOWN: Readonly<Record<number, Picture>> = {
  ...AMERICAN_PICTURES,
  ...AMERICAN_FIGURES,
  ...CHANCELS,
  707486: motorcar,
  ...CUBIST_SCENES,
  ...CUBIST_TABLES,
  ...PORTRAITS,
  437105: greenWave, 437108: monceau, 437119: manneporte, 437121: fourTrees, 437124: rouen,
  // Monet
  437133: (e) => {
    sky(e, SKIES.bright, 0.27);
    water(e, 0.26, 0.56, c('#4f9a9c'), { mirror: 0.25, stir: 1 });
    for (let i = 0; i < 17; i += 1) sail(e, e.a * e.r(), 0.265 + 0.05 * e.r(), 0.035 + 0.05 * e.r(), e.about(e.of([c('#e8ddc8'), c('#8a6a55'), c('#5a5560')])), c('#3d3a3e'));
    e.lay(0, 0.56, e.a, 1, () => 1, (x, y) => times(c('#dccbb0'), 1.02 - 0.12 * drift(x, y, 2)));
    e.line([[0, 0.565], [e.a, 0.555]], 0.02, c('#a5967c'));
    for (let i = 0; i < 26; i += 1) e.line([[e.a * i / 26, 0.5], [e.a * i / 26, 0.57]], 0.006, c('#8d7f68'));
    for (const [x0, x1, y0, y1] of [[0, 0.3, 0.58, 0.8], [0.72, 1, 0.56, 0.78], [0.5, 0.86, 0.86, 1]] as const) {
      e.dabs(330, e.in(e.a * x0, y0, e.a * x1, y1), () => e.about(e.of([c('#3f7a3c'), c('#5f9a48'), c('#2f5f34')])), 0.03, 0.014, -1.2);
      e.dabs(150, e.in(e.a * x0, y0, e.a * x1, y1), () => e.about(e.of([c('#d8392b'), c('#e8623a'), c('#f0ead8'), c('#e9b83f')]), 0.04), 0.016, 0.014, 0, 1);
    }
    flag(e, e.a * 0.31, 0.72, 0.68, [c('#e7c13f'), c('#cf3c2d'), c('#e7c13f')], -1, 0.24, true);
    flag(e, e.a * 0.79, 0.68, 0.66, [c('#2f4a86'), c('#efe9da'), c('#cc3a2f')], 1, 0.24);
    walker(e, e.a * 0.52, 0.72, 0.19, c('#f1ece2'), c('#e9d9a8'), true);
    walker(e, e.a * 0.575, 0.71, 0.21, c('#2d2f38'), c('#1d1d22'));
    e.oval(e.a * 0.49, 0.545, 0.065, 0.03, c('#f3eee3'));
    for (const x of [0.2, 0.63]) { e.line([[e.a * x, 0.94], [e.a * x + 0.02, 0.8]], 0.04, c('#6d5535')); walker(e, e.a * x, 0.94, 0.2, x < 0.5 ? c('#3a3a42') : c('#eee8dc'), c('#dcc27e'), x > 0.5); }
  },
  437131: (e) => {
    e.wash(c('#7f9a55'), c('#b8803e'), 0.12, 1.3);
    wood(e, 0.55, 0.4, [c('#5f7f3f'), c('#86a050'), c('#a9b659')]);
    e.dabs(500, e.in(0, 0, e.a, 0.55), () => e.about(e.of([c('#4d6d35'), c('#93ab55'), c('#c9cf7a'), c('#dfe3c4')]), 0.05), 0.035, 0.016, 0.6);
    field(e, 0.56, 1, [c('#c98a45'), c('#a8602e'), c('#d9a860'), c('#7d5a35')], { n: 700 });
    e.line([[e.a * 0.44, 0.83], [e.a * 0.46, 0.5], [e.a * 0.42, 0]], [0.17, 0.12], c('#4e4234'));
    e.line([[e.a * 0.475, 0.8], [e.a * 0.49, 0.4], [e.a * 0.46, 0]], [0.03, 0.03], c('#8d8060'), 0.8);
    for (const [x, y, u, v] of [[0.45, 0.38, 0.12, 0.2], [0.47, 0.3, 0.82, 0.12], [0.46, 0.46, 0.75, 0.36], [0.44, 0.2, 0.2, 0.02]] as const) e.line([[e.a * x, y], [e.a * (x + u) / 2, (y + v) / 2 - 0.05], [e.a * u, v]], [0.055, 0.015], c('#54483a'));
    for (const x of [0.1, 0.68, 0.88]) e.line([[e.a * x, 0.6], [e.a * x, 0]], [0.03, 0.02], c('#6a5e48'));
  },
  437135: (e) => {
    wood(e, 0.42, 0.44, [c('#4f6f3e'), c('#6f8f4c'), c('#8aa45a')]);
    e.dabs(420, e.in(0, 0, e.a, 0.38), () => e.about(e.of([c('#3f5c37'), c('#7f9d50'), c('#a7bb67'), c('#c6d3cf')]), 0.05), 0.035, 0.015, 0.2);
    water(e, 0.39, 1, c('#6f8d92'), { mirror: 0.5, stir: 1.2, sparkle: c('#dfe6df') });
    e.dabs(260, e.in(0, 0.55, e.a, 1), () => e.about(e.of([c('#2f4438'), c('#c9d3cd'), c('#8d9a7a'), c('#4e6a72')]), 0.05), 0.075, 0.016, 0);
    e.oval(e.a * 0.42, 0.45, 0.13, 0.025, c('#c9b78c'));
    e.line([[e.a * 0.42, 0.44], [e.a * 0.42, 0.18]], 0.012, c('#5b4b35'));
    for (let i = 0; i < 7; i += 1) walker(e, e.a * 0.42 + e.near(0, 0.1), 0.45, 0.12, e.of([c('#e9e2d6'), c('#3a4260'), c('#b85a48'), c('#2f2f36')]), undefined, i % 2 === 0);
    e.shape([[e.a * 0.68, 0.45], [e.a * 0.68, 0.27], [e.a, 0.22], [e.a, 0.5]], c('#a48f68'));
    e.shape([[e.a * 0.66, 0.28], [e.a * 0.76, 0.17], [e.a, 0.13], [e.a, 0.24]], c('#8f9d98'));
    for (let i = 0; i < 4; i += 1) e.lay(e.a * (0.71 + 0.075 * i), 0.3, e.a * (0.745 + 0.075 * i), 0.42, () => 1, c('#4a4436'));
    e.line([[e.a * 0.5, 0.455], [e.a * 0.7, 0.47]], 0.014, c('#7d6a48'));
    for (const [x, y, l] of [[0.18, 0.88, 0.5], [0.34, 0.8, 0.42], [0.08, 0.75, 0.32]] as const) { e.shape([[e.a * x - l / 2, y - 0.03], [e.a * x + l / 2, y - 0.045], [e.a * x + l * 0.38, y + 0.03], [e.a * x - l * 0.4, y + 0.035]], c('#4f3d2e')); e.line([[e.a * x - l / 2, y - 0.03], [e.a * x + l / 2, y - 0.045]], 0.012, c('#a88657')); }
  },
  437111: (e) => { river(e, 'bright', 0.42); town(e, 0.42, 0.52); e.dabs(260, e.in(0, 0.46, e.a, 1), (x, y) => e.about(e.seen(x, y), 0.12), 0.08, 0.02, 0); },
  437106: (e) => {
    sky(e, SKIES.fair, 0.4);
    wood(e, 0.42, 0.07, [c('#7d92a0'), c('#93a37f')]);
    field(e, 0.4, 1, [c('#a9ba62'), c('#8aa553'), c('#c6cf83'), c('#7a9150')]);
    for (const [x, y, h] of [[0.16, 0.66, 0.5], [0.38, 0.58, 0.34], [0.62, 0.62, 0.42], [0.85, 0.7, 0.58]] as const) tree(e, e.a * x, y, h, h * 0.78, LEAVES.blossom, { n: 190 });
    walker(e, e.a * 0.5, 0.66, 0.11, c('#6a7da8'), c('#efe6d0'), true);
  },
  437107: (e) => {
    sky(e, SKIES.fair, 0.53);
    field(e, 0.52, 1, [c('#a4bd5a'), c('#7fa048'), c('#c3d077'), c('#5f7f3d')], { n: 700 });
    house(e, e.a * 0.36, 0.5, 0.26, 0.2, c('#dcb8a2'), c('#8d95a5'), 4, 0.4);
    for (const [x, y, h] of [[0.12, 0.6, 0.62], [0.3, 0.54, 0.36], [0.78, 0.56, 0.5], [0.95, 0.62, 0.66]] as const) tree(e, e.a * x, y, h, h * 0.7, x > 0.7 ? LEAVES.spring : LEAVES.summer, { n: 210 });
    e.dabs(130, e.in(e.a * 0.4, 0.6, e.a * 0.8, 0.7), () => e.about(e.of([c('#d8574a'), c('#e9a5a0'), c('#f0e6d4')])), 0.018, 0.014, 0);
  },
  437138: (e) => { river(e, 'dawn', 0.4); flowersTall(e, 0.52, ['#e9e2c9', '#d9b64a', '#c9a3b8', '#efe9dc']); },
  437110: (e) => {
    sky(e, SKIES.fair, 0.3);
    ridge(e, [0.27, 0.22, 0.25, 0.2, 0.24], 0.42, c('#8fa0b0'), c('#a9b58e'));
    town(e, 0.42, 0.5);
    field(e, 0.42, 1, [c('#9fb35c'), c('#c0c878'), c('#7d9a4d'), c('#d6c98a')], { n: 700 });
    e.shape([[e.a * 0.42, 1], [e.a * 0.5, 0.6], [e.a * 0.47, 0.44], [e.a * 0.5, 0.44], [e.a * 0.56, 0.6], [e.a * 0.66, 1]], c('#d8c7a4'), 0.8);
    e.dabs(240, e.in(0, 0.55, e.a, 1), () => e.about(e.of([c('#d2483a'), c('#eae2cc'), c('#e2b94b')])), 0.016, 0.014, 0, 0.9);
  },
  437137: (e) => { lilies(e, ['#6d8cae', '#43808a', '#a29ac5'], ['#71914a', '#9fb46e', '#538065', '#577977', '#77918a'], ['#f5ceed', '#ef9eb0', '#fcf9de', '#f2bc5b'], 12); },
  438008: (e) => { lilies(e, ['#5d7fae', '#477a72', '#8f8fc4'], ['#58845a', '#87a25c', '#6a9a86'], ['#f5e9d8', '#e58f8f', '#f2d06a', '#d9a5c4'], 10); },
  437125: (e) => {
    e.wash(c('#c5cde0'), c('#e6dfe2'), 0.05, 0.7, 0, 0.52);
    e.shape([[0, 0], [e.a * 0.42, 0], [e.a * 0.5, 0.14], [e.a * 0.4, 0.3], [e.a * 0.3, 0.44], [0, 0.52]], c('#7f93a8'), 0.85);
    e.shape([[e.a, 0.24], [e.a * 0.78, 0.33], [e.a * 0.64, 0.47], [e.a, 0.52]], c('#97a8bd'), 0.8);
    e.dabs(420, e.in(0, 0, e.a, 0.5), (x, y) => e.about(e.seen(x, y), 0.05), 0.05, 0.022, 0.5, 0.7);
    water(e, 0.505, 1, c('#b9c4da'), { mirror: 0.85, stir: 0.5, sparkle: c('#efeaf0') });
    e.brush(500, 0.05, 0.02, 0.025, 0.55);
  },
  437122: (e) => {
    e.wash(c('#e6cfa8'), c('#d9c2c0'), 0.05, 0.8, 0, 0.36);
    ridge(e, [0.31, 0.29, 0.31, 0.28, 0.3], 0.42, c('#8d93b8'), c('#a5a6c4'));
    field(e, 0.38, 1, [c('#e6e2ea'), c('#cfd2e6'), c('#f2e7d8'), c('#b9bfdc')], { n: 600 });
    for (const [x, y, w, h] of [[0.37, 0.74, 0.25, 0.44], [0.8, 0.54, 0.1, 0.17]] as const) {
      e.shape([[e.a * x, y], [e.a * x + w * 1.1, y - 0.01], [e.a * x + w * 2.6, y + 0.12 * h / 0.44], [e.a * x + w * 0.4, y + 0.1 * h / 0.44]], c('#8c95c6'), 0.75);
      e.shape([[e.a * x - w, y], [e.a * x - w * 1.02, y - h * 0.52], [e.a * x, y - h], [e.a * x + w * 1.02, y - h * 0.52], [e.a * x + w, y]], (u) => mixed(c('#d7924e'), c('#5f4a63'), held(0.35 + (u - e.a * x) / w * 0.6)));
      e.shape([[e.a * x - w * 1.08, y - h * 0.5], [e.a * x, y - h * 1.03], [e.a * x + w * 0.2, y - h * 0.9], [e.a * x - w * 0.1, y - h * 0.62]], c('#efe6e2'), 0.85);
      e.dabs(130, e.in(e.a * x - w, y - h * 0.6, e.a * x + w, y), (u, v) => e.about(e.seen(u, v), 0.1), 0.05, 0.014, 1.4);
    }
  },
  437115: (e) => { bouquet(e, ['#c9b9c2', '#a9a5bd'], '#b48a86', '#4f6f8f', ['#efe6d8', '#d98a9a', '#d9a23f', '#b04a4a', '#c9a4c8'], { size: 0.05, many: 40, spread: 0.36 }); },
  437112: (e) => { bouquet(e, ['#a9b4c4', '#8f9fb8'], '#c04a3a', '#8fa3a5', ['#eab52f', '#f0c94a', '#dc9a26'], { size: 0.075, many: 19, spread: 0.34, leaf: '#6f8f45' }); },
  437127: (e) => {
    e.wash(c('#7fa35c'), c('#5d8a5a'), 0.12, 1);
    for (let i = 0; i < 11; i += 1) { const x = e.a * e.r(); e.dabs(60, () => [x + e.near(0, 0.09), 0.42 * e.r()], () => e.about(e.of([c('#4d7a42'), c('#a4c06b'), c('#d3d98f'), c('#7f9fa0')]), 0.05), 0.07, 0.016, 1.45); }
    e.lay(0, 0.42, e.a, 1, () => 1, (x, y) => mixed(c('#6f9a78'), c('#4f7d6a'), held((y - 0.42) * 1.7 + 0.5 * drift(x, y, 2))));
    e.dabs(260, e.in(0, 0.42, e.a, 1), () => e.about(e.of([c('#8fb07a'), c('#3f6a58'), c('#b7a9c4')]), 0.05), 0.06, 0.016, 1.5, 0.7);
    for (let i = 0; i < 13; i += 1) { const y = 0.48 + 0.042 * i; for (let k = 0; k < 13; k += 1) e.oval(e.a * e.r(), y + e.near(0, 0.012), 0.03 + 0.03 * y, 0.008 + 0.006 * y, e.about(e.of([c('#a9c284'), c('#86a86a'), c('#c9d3a0')])), 0.9); for (let k = 0; k < 7; k += 1) e.dab(e.a * e.r(), y, 0, 0.024, 0.014, e.about(e.of([c('#f3eee4'), c('#eab9b5'), c('#efd48a')])), 1); }
    for (const [d, r, col] of [[0, 0.03, '#5c8f86'], [-0.085, 0.022, '#7fae9c'], [-0.045, 0.014, '#6a9c90']] as const) e.line(Array.from({ length: 13 }, (_, i): V2 => [e.a * i / 12, 0.41 + d - 0.13 * Math.sin((Math.PI * i) / 12)]), r, c(col));
    for (let i = 1; i < 12; i += 1) { const y = 0.41 - 0.13 * Math.sin((Math.PI * i) / 12); e.line([[e.a * i / 12, y], [e.a * i / 12, y - 0.085]], 0.012, c('#6fa092')); }
  },
  437123: (e) => {
    e.wash(c('#e4dcd4'), c('#ded3cc'), 0.03, 0.8, 0, 0.36);
    ridge(e, [0.26, 0.22, 0.24, 0.2, 0.23], 0.38, c('#b7bccb'), c('#cbc9cf'));
    wood(e, 0.4, 0.07, [c('#a5a9a6'), c('#b9b0a8')]);
    water(e, 0.39, 1, c('#b9c6d2'), { mirror: 0.6, stir: 0.6 });
    e.dabs(230, () => { const t = e.r(); return [e.a * e.r(), 0.44 + 0.55 * t]; }, () => e.about(c('#f1ebe4'), 0.05), 0.12, 0.022, 0, 0.95);
    for (const x of [0.12, 0.2, 0.86]) e.line([[e.a * x, 0.42], [e.a * x, 0.05]], [0.016, 0.004], c('#8d8a8f'));
  },
  438823: (e) => {
    sky(e, SKIES.dusk, 0.62);
    water(e, 0.6, 1, c('#4f86a0'), { mirror: 0.3, stir: 1.2 });
    e.shape([[0, 0], [e.a * 0.98, 0], [e.a, 0.2], [e.a * 0.92, 0.72], [e.a * 0.74, 0.74], [e.a * 0.7, 0.42], [e.a * 0.52, 0.22], [e.a * 0.36, 0.3], [e.a * 0.27, 0.5], [e.a * 0.22, 0.86], [0, 0.95]], (x, y) => mixed(mixed(c('#cdb49a'), c('#7d7f9c'), held(0.5 + 0.9 * drift(x, y * 2, 1.2))), c('#c98a62'), held(1.2 * (x / e.a - 0.62))));
    e.dabs(420, () => { const x = e.a * e.r(), y = 0.9 * e.r(); return e.seen(x, y)[2] < e.seen(x, y)[0] + 0.12 ? [x, y] : null; }, (x, y) => e.about(e.seen(x, y), 0.08), 0.06, 0.018, 0.15, 0.8);
    e.dabs(110, e.in(e.a * 0.2, 0.68, e.a, 0.98), () => c('#eef0ea'), 0.07, 0.012, 0, 0.8);
  },
  438003: (e) => {
    field(e, 0, 1, [c('#6d8a4e'), c('#8fa95c'), c('#b9b98a'), c('#c9b69a')]);
    e.dabs(190, e.in(e.a * 0.55, 0.02, e.a, 0.4), () => e.about(e.of([c('#c93f35'), c('#e4705a'), c('#3f6a3c')])), 0.024, 0.018, 0);
    e.lay(0, 0.52, e.a, 0.56, () => 1, c('#54685a'));
    for (let i = 0; i < 3; i += 1) e.line([[0, 0.5 + 0.09 * i], [e.a * 0.9, 0.47 + 0.09 * i]], 0.02, c('#5f7a6a'));
    walker(e, e.a * 0.76, 0.42, 0.3, c('#d9d3c4'), undefined, true);
    sitter(e, { x: e.a * 0.66, foot: 0.9, tall: 0.94, look: -0.6, style: 'short', beard: true, dress: { kind: 'coat', colour: '#3c3d48' }, hands: [[-0.8, 1.9], [0.6, 2.4]] });
    sitter(e, { x: e.a * 0.4, foot: 1.02, tall: 1.1, pose: 'sit', look: 0.4, style: 'bun', hair: '#3d2b22', dress: { kind: 'gown', colour: '#a9a8b4', trim: '#3a3842', sleeves: 'plain' } });
    e.brush(420, 0.045, 0.017, 0.05, 0.6);
  },
  438004: (e) => {
    sky(e, SKIES.bright, 0.48);
    wood(e, 0.5, 0.06, [c('#7f9a92'), c('#5f7d62')]);
    for (const x of [0.3, 0.36, 0.44, 0.7]) tree(e, e.a * x, 0.51, 0.18, 0.06, LEAVES.deep, { slim: 1, n: 40 });
    field(e, 0.49, 1, [c('#8aa45c'), c('#a7b86d'), c('#6f8f52')]);
    e.dabs(520, () => { const t = e.r(); return [e.a * e.r(), 0.52 + 0.47 * t]; }, () => e.about(e.of([c('#d9402f'), c('#e9694a'), c('#c93a34')]), 0.05), 0.022, 0.014, 0, 0.95);
    for (const [x, y] of [[0.24, 0.64], [0.29, 0.66], [0.6, 0.6]] as const) walker(e, e.a * x, y, 0.09, c('#e9e2d6'), c('#d9c48f'), true);
  },
  438007: (e) => {
    e.wash(c('#c9a985'), c('#b98f7d'), 0.1, 1);
    e.shape([[e.a * 0.36, 1], [e.a * 0.44, 0.5], [e.a * 0.38, 0.1], [e.a * 0.55, 0], [e.a * 0.62, 0.5], [e.a * 0.7, 1]], c('#d9b79c'));
    for (const [x0, x1] of [[0, 0.42], [0.62, 1]] as const) {
      e.dabs(300, e.in(e.a * x0, 0, e.a * x1, 1), () => e.about(e.of([c('#3f7a52'), c('#6a9a5a'), c('#2f5a4a')]), 0.05), 0.15, 0.02, -1.4);
      e.dabs(260, e.in(e.a * x0, 0, e.a * x1, 1), () => e.about(e.of([c('#6a5aa8'), c('#8f86c8'), c('#b9aede'), c('#4a4a92')]), 0.05), 0.045, 0.026, 0.3);
    }
  },
  // Other painters of the nineteenth century
  749639: (e) => {
    e.wash(c('#2a1512'), c('#6d2414'), 0.12, 1.1);
    e.dabs(300, e.in(0, 0.55, e.a, 1), () => e.about(e.of([c('#c4491f'), c('#e08a2e'), c('#7d1f14')]), 0.05), 0.09, 0.02, -1.3, 0.6);
    for (const [x, t] of [[0.17, 0.95], [0.4, 0.86], [0.62, 0.9], [0.86, 0.84]] as const) sitter(e, { x: e.a * x, foot: 1.03, tall: t, look: x < 0.5 ? 0.7 : -0.7, style: 'long', hair: '#1c1210', skin: x > 0.8 ? '#a35a3c' : '#c98a5e', dress: { kind: 'none', colour: '#000000' }, hands: x < 0.3 ? [[-0.5, -0.5], [0.5, -0.6]] : [[-0.9, 2.2], [0.8, 1.2]] }, { from: [-0.2, 0.7, 0.6], shade: [0.2, 0.1, 0.1], warm: [1.25, 0.85, 0.55] });
    e.line(Array.from({ length: 14 }, (_, i): V2 => [e.a * (0.28 + 0.035 * i), 0.62 + 0.16 * Math.sin(i * 0.9)]), [0.07, 0.03], c('#4a5a32'));
  },
  435653: (e) => {
    sky(e, SKIES.grey, 0.63);
    e.shape([[0, 0.7], [0, 0.12], [e.a * 0.36, 0.2], [e.a * 0.36, 0.68]], c('#c9bda2'));
    e.shape([[0, 0.14], [0, 0.02], [e.a * 0.19, 0.05], [e.a * 0.38, 0.21]], c('#b7aa90'));
    for (let i = 0; i < 5; i += 1) e.line([[e.a * (0.03 + 0.075 * i), 0.7], [e.a * (0.03 + 0.075 * i), 0.18 + 0.015 * i]], 0.036, c('#ded3ba'));
    for (let i = 0; i < 5; i += 1) e.shape([[e.a * (0.46 + 0.11 * i), 0.6], [e.a * (0.46 + 0.11 * i), 0.2 - 0.02 * i], [e.a * (0.57 + 0.11 * i), 0.18 - 0.02 * i], [e.a * (0.57 + 0.11 * i), 0.62]], times(c('#c3b69c'), 0.85 + 0.25 * e.r()));
    e.dabs(110, e.in(e.a * 0.46, 0.22, e.a, 0.56), () => c('#6d675c'), 0.02, 0.012, 1.57);
    e.lay(0, 0.62, e.a, 1, () => 1, (x, y) => times(c('#b9ae98'), 1.05 - 0.3 * (y - 0.62)));
    for (let i = 0; i < 34; i += 1) { const y = 0.66 + 0.0085 * i; walker(e, e.a * e.r(), y, 0.13 + 0.42 * (y - 0.64), e.of([c('#26262e'), c('#3b3f58'), c('#6d5a4c'), c('#8b3f3c'), c('#1f1f24')]), c('#18181c'), i % 3 === 0); }
  },
  439357: waterfront,
  439383: bridge,
  439371: hillFort,
  440363: (e) => { land(e, { sky: 'south', horizon: 0.6, trees: 'cypress', many: 4, people: 2, ground: ['#b9a980', '#cbbb92'] }); for (const x of [0.36, 0.6]) e.lay(e.a * x, 0.4, e.a * x + 0.07, 0.72, () => 1, c('#dccfb0')); e.lay(e.a * 0.33, 0.35, e.a * 0.69, 0.41, () => 1, c('#d2c3a2')); },
  437160: (e) => { room(e, '#a9b3b0', '#a5907c', 0.86); chair(e, e.a * 0.5, 1.05, 1.5, '#9c9a92'); sitter(e, { x: e.a * 0.5, foot: 1.14, tall: 1.5, pose: 'sit', look: 0.3, style: 'bun', hair: '#4a3526', dress: { kind: 'gown', colour: '#e4e0e2', trim: '#b9b4c4' }, hands: [[-0.4, 2.3], [0.7, 2.1]] }); e.brush(520, 0.07, 0.02, 0.06, 0.6); },
  815112: (e) => { room(e, '#8ba39a', '#a08a62', 0.8); sitter(e, { x: e.a * 0.5, foot: 0.97, tall: 0.72, child: true, look: 0.2, style: 'long', hair: '#a8743c', dress: { kind: 'smock', colour: '#e9e6ea', trim: '#8a9ac0' }, hands: [[-0.2, 1.7], [0.3, 1.75]] }); e.dabs(1900, e.in(0, 0, e.a, 1), (x, y) => e.about(e.seen(x, y), 0.1), 0.012, 0.012, 0, 0.85); },
  436076: (e) => { land(e, { sky: 'grey', horizon: 0.3, trees: 'olive', many: 2, houses: 2, ground: ['#a7a07a', '#8d8a62'] }); for (let i = 0; i < 9; i += 1) sitter(e, { x: e.a * (0.12 + 0.76 * ((i * 0.37) % 1)), foot: 0.62 + 0.045 * i, tall: 0.42 + 0.045 * i, look: i % 2 ? 0.6 : -0.5, style: i % 3 === 2 ? 'short' : 'cap', eyes: 'down', dress: i % 3 === 2 ? { kind: 'coat', colour: '#23262f', legs: '#d9d2c0' } : { kind: 'gown', colour: i % 2 ? '#2a2b33' : '#3f3a3c', trim: '#ece6d8' }, hands: [[-0.2, 1.5], [0.3, 1.55]] }); },
  436943: (e) => { room(e, '#5a4a3a', '#4b3b2c', 0.9); sitter(e, { x: e.a * 0.5, foot: 0.97, tall: 0.8, child: true, look: 0.4, style: 'short', hair: '#2a1c14', skin: '#d29a74', dress: { kind: 'coat', colour: '#8d3a34', trim: '#d8b35c', legs: '#c9b490' }, hands: [[-0.8, 1.9], [0.5, 1.5]] }); },
  436886: (e) => {
    e.wash(c('#6f7f4c'), c('#7d7455'), 0.1, 1);
    e.dabs(330, e.in(0, 0, e.a, 0.5), () => e.about(e.of([c('#4f6638'), c('#8ea05a'), c('#c3c98a')])), 0.04, 0.016, 0.4);
    e.shape([[e.a * 0.42, 0.45], [e.a * 0.56, 0.45], [e.a * 1.05, 1], [e.a * -0.05, 1]], (_, y) => times(c('#b7a583'), 1.15 - 0.35 * y));
    for (let i = 0; i < 6; i += 1) e.line([[e.a * 0.49, 0.45], [e.a * (0.1 + 0.16 * i), 1]], [0.004, 0.012], c('#d9cdac'), 0.8);
    for (const [x, y, h] of [[0.47, 0.55, 0.13], [0.36, 0.72, 0.3], [0.64, 0.86, 0.46]] as const) sitter(e, { x: e.a * x, foot: y, tall: h, look: -0.4, style: 'cap', dress: { kind: 'coat', colour: '#3e4a5c', legs: '#5a5145' } });
  },
  439358: (e) => { land(e, { sky: 'grey', horizon: 0.55, trees: 'deep', many: 1, people: 5, ground: ['#7f7a46', '#a08f58', '#5f6238'], water: '#8f9a9c' }); },
  // Sargent, Beaux and Cassatt
  12477: (e) => {
    room(e, '#3f3a34', '#4c3d30', 0.84);
    e.lay(e.a * 0.1, 0.04, e.a * 0.36, 0.34, () => 1, c('#2d3336'));
    e.lay(e.a * 0.13, 0.07, e.a * 0.33, 0.31, () => 1, (x, y) => mixed(c('#8d7f68'), c('#4a5458'), held(4 * Math.abs(x - e.a * 0.23) + y)));
    e.oval(e.a * 0.5, 0.78, 0.36, 0.12, c('#cfc6b4'), 1, 0, 0.3);
    for (const [x, foot, tall, look, pose] of [[0.6, 0.74, 0.86, -0.4, 'sit'], [0.27, 0.98, 1.0, 0.5, 'sit'], [0.77, 1.0, 0.98, -0.5, 'sit']] as const) sitter(e, { x: e.a * x, foot, tall, look, pose, style: 'bun', hair: '#4b3424', dress: { kind: 'gown', colour: '#f0ebe2', trim: '#fffaf0', low: true, sleeves: 'full' }, hands: [[-0.5, 2.3], [0.7, 2.5]] });
    for (let i = 0; i < 26; i += 1) e.dab(e.a * 0.8 + e.near(0, 0.09), 0.1 + e.near(0, 0.07), e.near(0, 1), 0.04, 0.025, e.about(c('#e9e2d6')), 0.9);
  },
  12121: (e) => { room(e, '#b6a68e', '#a08c70', 0.86); sitter(e, { x: e.a * 0.5, foot: 0.98, tall: 0.86, look: 0.35, style: 'bun', hair: '#2d1f18', dress: { kind: 'gown', colour: '#1c1a1e', trim: '#d9d2c6', low: true, sleeves: 'bare' }, hands: [[-0.75, 1.9], [0.75, 0.75]] }); e.oval(e.a * 0.5 + 0.115, 0.27, 0.017, 0.015, c('#f6f0e4')); },
  10128: (e) => { room(e, '#6d5f4c', '#6a5136', 0.86, '#5b3a30'); sitter(e, { x: e.a * 0.63, foot: 0.97, tall: 0.88, look: -0.3, style: 'short', beard: true, hair: '#8d8478', dress: { kind: 'coat', colour: '#23222a', trim: '#efeadd' } }); sitter(e, { x: e.a * 0.36, foot: 1.0, tall: 0.92, pose: 'sit', look: 0.35, style: 'bun', hair: '#7c6a58', dress: { kind: 'gown', colour: '#c8bcc9', trim: '#efe6da' } }); },
  16255: (e) => { room(e, '#c7b58b', '#a98d6a', 0.84); e.shape([[e.a * 0.08, 0.98], [e.a * 0.1, 0.42], [e.a * 0.9, 0.38], [e.a * 0.96, 0.95]], (x, y) => times(c('#dcc8a0'), 1.05 - 0.25 * y + 0.06 * Math.sin(x * 30))); sitter(e, { x: e.a * 0.48, foot: 1.0, tall: 1.02, pose: 'sit', look: 0.3, style: 'bun', hair: '#3b271c', dress: { kind: 'gown', colour: '#b03a5a', trim: '#e6c9a0' }, hands: [[-1.2, 2.2], [0.8, 2.4]] }); },
  12140: (e) => { room(e, '#5f584e', '#4d443a', 0.88); sitter(e, { x: e.a * 0.66, foot: 0.95, tall: 0.84, look: -0.2, style: 'short', beard: true, hair: '#2c201a', dress: { kind: 'coat', colour: '#a9a294', trim: '#efeae0', legs: '#a59e90' }, hands: [[-0.5, 1.35], [0.5, 1.35]] }, { from: [-0.5, -0.5, 0.6], shade: [0.2, 0.18, 0.18], warm: [0.72, 0.68, 0.62] }); sitter(e, { x: e.a * 0.4, foot: 0.985, tall: 0.86, look: 0.15, style: 'bun', hair: '#5a3a24', dress: { kind: 'gown', colour: '#ece7de', trim: '#f7f2e8', jacket: '#2a3347', sleeves: 'full' }, hands: [[-0.85, 2.0], [1.0, 2.6]] }); e.oval(e.a * 0.4 + 0.12, 0.53, 0.085, 0.05, c('#dcc28c'), 1, 0.5); e.oval(e.a * 0.4 + 0.12, 0.525, 0.045, 0.026, c('#23252e'), 1, 0.5); },
  10127: (e) => { room(e, '#c9b48e', '#c4a06e', 0.72); e.shape([[e.a * 0.62, 0], [e.a, 0], [e.a, 0.94], [e.a * 0.58, 0.94]], (x) => times(c('#d9dbe2'), 0.9 + 0.12 * Math.sin(x * 30))); e.shape([[e.a * 0.7, 0], [e.a * 0.94, 0], [e.a * 0.92, 0.84], [e.a * 0.68, 0.84]], c('#efeee9')); e.line([[e.a * 0.66, 0.1], [e.a * 0.56, 0.36], [e.a * 0.5, 0.47]], [0.09, 0.045], c('#c9ccd8')); sitter(e, { x: e.a * 0.4, foot: 0.93, tall: 0.6, child: true, look: -0.2, style: 'long', hair: '#3d2a1e', dress: { kind: 'smock', colour: '#f3efe8', trim: '#e9b8b0' }, hands: [[-0.7, 1.7], [0.85, 0.7]] }); },
  10425: (e) => { nurse(e, '#7f9a5c', '#a9a2c0', '#efe9dc', { sew: true, look: 0.3 }); },
  10400: (e) => { nurse(e, '#b7a386', '#c9a05c', '#e6b89c', { look: 0.8 }); },
  13533: (e) => { nurse(e, '#8fa06a', '#8a93b8', '#d9b5a4', { read: true }); },
  // American painters
  20893: (e) => { room(e, '#6d6a62', '#5c4b3a', 0.82, '#6a2f2a'); e.lay(e.a * 0.06, 0, e.a * 0.26, 0.8, () => 1, (x) => times(c('#a59c88'), 0.7 + 0.5 * Math.sin((x / e.a - 0.06) * 15.7))); sitter(e, { x: e.a * 0.5, foot: 0.96, tall: 0.84, look: 0.3, style: 'wig', hair: '#d9cfc0', dress: { kind: 'coat', colour: '#7d6a4a', trim: '#f0eadb', legs: '#8a7655' }, hands: [[-1.25, 2.6], [0.9, 2.5]] }); e.shape([[e.a * 0.62, 0.56], [e.a * 0.98, 0.58], [e.a * 0.98, 0.94], [e.a * 0.64, 0.92]], c('#5b2f28')); e.shape([[e.a * 0.66, 0.53], [e.a * 0.86, 0.54], [e.a * 0.88, 0.58], [e.a * 0.66, 0.575]], c('#ece4cf')); },
  12807: (e) => { sky(e, SKIES.south, 0.6); for (const [x, w, h] of [[0, 0.5, 0.42], [0.62, 0.45, 0.34], [0.36, 0.3, 0.2]] as const) { e.shape([[e.a * x, 0.62], [e.a * x, 0.62 - h], [e.a * x + w, 0.62 - h], [e.a * x + w, 0.62]], times(c('#dfcaa4'), 0.8 + 0.25 * e.r())); e.oval(e.a * x + w * 0.5, 0.62 - h * 0.28, 0.045, 0.09, c('#6d4f38')); } field(e, 0.6, 1, [c('#cba87a'), c('#dfc296'), c('#a9845a')]); for (let i = 0; i < 11; i += 1) sitter(e, { x: e.a * (0.08 + 0.085 * i), foot: 0.86 + 0.05 * Math.sin(i * 2), tall: i === 6 ? 0.42 : 0.33, pose: i === 6 ? 'stand' : 'sit', style: 'cloth', hair: e.of(['#ece4d2', '#b85a3c', '#4f6a7c']), skin: '#9a6a48', dress: { kind: 'smock', colour: e.of(['#e9e0cc', '#c9a56a', '#8a4a38', '#5f7a84']) } }); },
  11521: (e) => { land(e, { sky: 'gold', horizon: 0.42, trees: 'cypress', many: 5, ground: ['#b9a25c', '#8f8a4c', '#5f6a3c'], people: 2 }); },
  19345: (e) => { sky(e, SKIES.grey, 0.34); ridge(e, [0.3, 0.24, 0.28, 0.22, 0.27], 0.45, c('#7f8d6a'), c('#98a078')); for (let j = 0; j < 5; j += 1) for (let i = 0; i < 9; i += 1) house(e, e.a * (i / 9) + e.near(0, 0.02), 0.45 + 0.12 * j, 0.1 + 0.02 * j, 0.08 + 0.02 * j, e.about(e.of([c('#a4543f'), c('#c9b494'), c('#8d6a55'), c('#d9d2c0')])), e.about(e.of([c('#5a5550'), c('#7d4a3c')])), 3); for (const x of [0.2, 0.7]) { e.line([[e.a * x, 0.44], [e.a * x, 0.2]], 0.025, c('#6d4a40')); e.dabs(24, e.in(e.a * x, 0.05, e.a * x + 0.2, 0.2), () => c('#bdb8b0'), 0.06, 0.03, -0.3, 0.6); } },
  904842: folk,
  633738: (e) => { land(e, { sky: 'storm', horizon: 0.62, trees: 'deep', many: 4, ground: ['#5a5236', '#7a6a42', '#3c3a28'], people: 2, hills: '#4a4f58' }); e.line([[e.a * 0.62, 0.02], [e.a * 0.58, 0.2], [e.a * 0.64, 0.3], [e.a * 0.6, 0.5]], [0.012, 0.005], c('#f3ead0')); },
  685337: (e) => { sky(e, SKIES.gold, 0.55); water(e, 0.53, 0.8, c('#7f8f92')); ridge(e, [0.86, 0.8, 0.74, 0.7, 0.62], 1, c('#6f6f44'), c('#8a7f50')); sail(e, e.a * 0.3, 0.6, 0.16, c('#e6dcc4'), c('#4a3d30')); sail(e, e.a * 0.52, 0.56, 0.08, c('#d9ceb4'), c('#4a3d30')); },
  10978: drawer,
  11600: (e) => { sky(e, SKIES.fair, 0.5); ridge(e, [0.42, 0.24, 0.34, 0.12, 0.26, 0.17, 0.36, 0.3, 0.44], 0.62, c('#8f8fb0'), c('#b7a9a4'), 0.05); e.dabs(130, () => { const x = e.a * e.r(); return [x, 0.2 + 0.22 * e.r()]; }, () => c('#efeaf0'), 0.07, 0.012, 0.9, 0.6); wood(e, 0.64, 0.07, [c('#3f5a48'), c('#5a7050')]); water(e, 0.65, 0.84, c('#8f9ab4'), { mirror: 0.7 }); field(e, 0.83, 1, [c('#a08a4c'), c('#6f7a42'), c('#c4a45c')], { n: 200 }); for (const x of [0.06, 0.13, 0.9]) tree(e, e.a * x, 0.94, 0.36, 0.12, LEAVES.cypress, { slim: 1, n: 90 }); },
  10555: (e) => { room(e, '#5c3f2a', '#6d4a30', 0.8); for (const [x, look] of [[0.32, 0.8], [0.68, -0.8]] as const) sitter(e, { x: e.a * x, foot: 0.96, tall: 1.1, pose: 'sit', look, style: 'long', hair: '#17110f', skin: '#a8643f', dress: { kind: 'none', colour: '#000000' }, hands: x < 0.5 ? [[0.2, 1.6], [1.2, 1.4]] : [[-1.2, 1.5], [-0.3, 2.3]] }, { from: [0.1, 0.4, 0.8], shade: [0.25, 0.17, 0.14], warm: [1.25, 1, 0.74] }); e.line([[e.a * 0.42, 0.5], [e.a * 0.62, 0.42]], 0.014, c('#d9c49a')); e.oval(e.a * 0.5, 0.95, 0.12, 0.05, c('#f0a03c'), 0.9, 0, 1); },
  11028: (e) => { sky(e, SKIES.bright, 0.7); for (const s of [0, 1]) for (let i = 0; i < 4; i += 1) { const x0 = s ? e.a * (1 - 0.1 * i) : e.a * 0.1 * i, x1 = s ? e.a * (0.9 - 0.1 * i) : e.a * (0.1 + 0.1 * i); e.shape([[x0, 0.02 + 0.09 * i], [x1, 0.07 + 0.09 * i], [x1, 0.88 - 0.05 * i], [x0, 0.92 - 0.05 * i]], times(c(s ? '#9fa8bd' : '#d9cbb0'), 0.85 + 0.2 * e.r())); } e.shape([[e.a * 0.4, 0.72], [e.a * 0.6, 0.72], [e.a, 1], [0, 1]], c('#b9b4bc')); FLAGS.forEach(([x, y, h, bands]) => { flag(e, e.a * x, y + 0.12, h, bands.split(' ').map((k) => c(k)), x < 0.5 ? 1 : -1, 0.5); }); for (let i = 0; i < 26; i += 1) { const y = 0.76 + 0.009 * i; walker(e, e.a * (0.2 + 0.6 * e.r()), y, 0.08 + 0.25 * (y - 0.74), e.of([c('#3a3f5a'), c('#6d5a52'), c('#c9bfae')])); } },
  16947: (e) => { e.wash(c('#4a6f86'), c('#2f4a5c'), 0.12, 1); for (const [x, w, h] of [[0.02, 0.3, 0.55], [0.7, 0.35, 0.6]] as const) e.shape([[e.a * x, 0.8], [e.a * x, 0.8 - h], [e.a * x + w, 0.78 - h], [e.a * x + w, 0.8]], c('#7f9aa0'), 0.7); e.oval(e.a * 0.68, 0.45, 0.13, 0.17, c('#e9d9a0'), 0.5, 0, 1); e.model([{ a: [e.a * 0.42, 0.7], b: [e.a * 0.6, 0.69], ra: 0.075, colour: c('#8f9a96') }, { a: [e.a * 0.61, 0.66], b: [e.a * 0.68, 0.57], ra: 0.04, colour: c('#8f9a96') }]); for (const k of [0.41, 0.45, 0.57, 0.61]) e.line([[e.a * k, 0.73], [e.a * k, 0.9]], 0.022, c('#6a7a7c')); sitter(e, { x: e.a * 0.5, foot: 0.76, tall: 0.62, pose: 'sit', look: 0.6, style: 'cloth', hair: '#c9d6d9', eyes: 'down', dress: { kind: 'smock', colour: '#a9c0c4' }, hands: [[0.1, 1.5], [0.6, 1.6]] }); walker(e, e.a * 0.78, 0.9, 0.42, c('#5f6f6c'), c('#8a9490')); e.oval(e.a * 0.81, 0.6, 0.02, 0.03, c('#f8e6a4')); e.brush(500, 0.06, 0.022, 0.05, 0.6); },
  11558: (e) => { land(e, { sky: 'fair', horizon: 0.38, trees: 'autumn', many: 3, houses: 6, ground: ['#a9b06a', '#c4b878', '#8f8a50'], hills: '#6d86a8' }); },
  19272: (e) => { room(e, '#c9c4b4', '#b4a78c', 0.86); sitter(e, { x: e.a * 0.5, foot: 1.03, tall: 1.75, pose: 'half', look: -0.6, style: 'bun', hair: '#8a5a34', dress: { kind: 'gown', colour: '#e3dfd4', trim: '#f4f0e6' }, eyes: 'down' }); e.dabs(90, e.in(0, 0, e.a, 0.4), () => e.about(e.of([c('#8a9a6a'), c('#b9bf92'), c('#a78ab0')])), 0.035, 0.018, 0.7, 0.7); },
  19261: (e) => { e.wash(c('#c3c4c6'), c('#d9d5cc'), 0.04, 0.8, 0, 0.32); wood(e, 0.36, 0.14, [c('#6d6a68'), c('#8a8480')]); field(e, 0.32, 1, SNOW.map(c)); for (const [x, y, h] of [[0.2, 0.62, 0.66], [0.72, 0.5, 0.5], [0.9, 0.7, 0.72]] as const) tree(e, e.a * x, y, h, 0.3, LEAVES.deep, { bare: true }); for (let i = 0; i < 16; i += 1) { const y = 0.45 + 0.03 * i; walker(e, e.a * (0.15 + 0.75 * e.r()), y, 0.06 + 0.17 * (y - 0.35), e.of([c('#8f3330'), c('#2c2c38'), c('#4a5a7c'), c('#c08a3c'), c('#5a4238')]), undefined, i % 2 === 0); } e.shape([[e.a * 0.4, 0.78], [e.a * 0.52, 0.76], [e.a * 0.53, 0.79], [e.a * 0.41, 0.81]], c('#a3352c')); },
  489472: wisteria, 489473: wisteria, 489475: wisteria, 489474: wisteria,
  // The twentieth century
  769369: (e) => { e.wash(c('#4f86a8'), c('#c9b87c'), 0.04, 0.6); e.lay(0, 0.72, e.a, 1, () => 1, c('#8d9a94')); sitter(e, { x: e.a * 0.5, foot: 0.98, tall: 0.86, look: 0, style: 'short', hair: '#17120f', skin: '#7a4c34', dress: { kind: 'coat', colour: '#c4a468', trim: '#b87a3c', legs: '#bfa066' }, hands: [[-1.05, 3.0], [1.05, 3.0]] }); e.oval(e.a * 0.5, 0.265, 0.13, 0.035, c('#b07a34')); e.line([[e.a * 0.5 - 0.13, 0.5], [e.a * 0.5 + 0.13, 0.5]], 0.028, c('#4a3626')); },
  480657: (e) => { e.wash(c('#6f8fb0'), c('#dcd3c4'), 0.05, 0.7, 0, 0.4); water(e, 0.38, 0.6, c('#33567a'), { mirror: 0.2 }); ridge(e, [0.46, 0.5, 0.6, 0.66, 0.62], 1, c('#e6e6ea'), c('#cdd3e2'), 0.03); ridge(e, [0.3, 0.36, 0.42, 0.52, 0.6, 0.66], 0.6, c('#4a4a50'), c('#8d95a5'), 0.04); for (const [x, y] of [[0.5, 0.72], [0.64, 0.76], [0.78, 0.7]] as const) house(e, e.a * x, y, 0.12, 0.08, c('#b9a48c'), c('#eceaea'), 2); e.dabs(120, e.in(0, 0.7, e.a, 1), () => e.about(c('#b9c4dc'), 0.04), 0.12, 0.02, 0.2, 0.6); },
  629108: (e) => { e.wash(c('#7d3a3c'), c('#b58a52'), 0.03, 0.5); for (let i = 0; i < 12; i += 1) for (const s of [0, 1]) e.oval(s ? e.a - 0.05 : 0.05, i / 12 + 0.04, 0.04, 0.035, c(i % 2 ? '#e0c078' : '#4f6a72')); for (const x of [0.33, 0.67]) sitter(e, { x: e.a * x, foot: 0.95, tall: 0.84, look: 0, style: 'long', hair: x < 0.5 ? '#c99a4c' : '#3a2620', skin: '#ecc3a2', dress: { kind: 'none', colour: '#000000' }, hands: x < 0.5 ? [[-1, 0.1], [0.8, 2.6]] : [[-0.8, 2.6], [1, 0.1]] }); },
  487727: (e) => { land(e, { sky: 'south', horizon: 0.36, trees: 'olive', many: 1, houses: 2, ground: ['#c9a064', '#8f7a3f', '#6f7a3c'] }); e.dabs(260, e.in(0, 0.5, e.a, 1), () => c('#f3eee0'), 0.016, 0.014, 0, 0.95); for (const [x, y, t] of [[0.25, 0.86, 0.5], [0.55, 0.76, 0.36], [0.8, 0.95, 0.62]] as const) sitter(e, { x: e.a * x, foot: y, tall: t, lean: 0.9, look: 1, style: 'straw', skin: '#5f3b28', dress: { kind: 'coat', colour: e.of(['#4f6a8c', '#a4523c', '#d9cfb8']), legs: '#4a5a74' }, hands: [[0.6, 2.9], [1.3, 2.8]] }); },
  488615: (e) => { e.wash(c('#b9c4c4'), c('#c9bfa6'), 0.02, 0.6); e.shape([[0, 0.2], [e.a, 0.08], [e.a, 0.34], [0, 0.42]], c('#5d6a70')); e.shape([[0, 0.2], [e.a, 0.08], [e.a, 0.13], [0, 0.25]], c('#8d9a9c')); for (const x of [0.12, 0.5, 0.84]) e.shape([[e.a * x, 0.36], [e.a * (x + 0.09), 0.34], [e.a * (x + 0.09), 0.9], [e.a * x, 0.94]], (u) => times(c('#a9886a'), u > e.a * (x + 0.05) ? 0.7 : 1)); e.shape([[0, 0.94], [e.a, 0.78], [e.a, 1], [0, 1]], c('#6f6a62')); e.shape([[e.a * 0.24, 0.82], [e.a * 0.24, 0.5], [e.a * 0.46, 0.46], [e.a * 0.46, 0.8]], c('#b4553f')); },
  489360: (e) => { e.wash(c('#6f8fb4'), c('#8fa9c4'), 0.02, 0.5, 0, 0.81); e.lay(0, 0.8, e.a, 1, () => 1, c('#4a5a3c')); e.lay(e.a * 0.04, 0.45, e.a * 0.96, 0.82, () => 1, (x) => times(c('#eceae4'), 0.97 + 0.03 * Math.sin(x * 60))); e.shape([[e.a * 0.02, 0.46], [e.a * 0.08, 0.14], [e.a * 0.92, 0.14], [e.a * 0.98, 0.46]], c('#3c4048')); for (const x of [0.3, 0.62]) e.lay(e.a * x, 0.5, e.a * (x + 0.07), 0.82, () => 1, c('#17181c')); },
  482605: (e) => { e.wash(c('#8d9aa0'), c('#6f7a80'), 0.03); sitter(e, { x: e.a * 0.5, foot: 1.02, tall: 2.6, pose: 'half', look: 0.1, style: 'short', hair: '#1d1815', skin: '#6d4530', dress: { kind: 'coat', colour: '#4a4a52', trim: '#e9e2d2' } }); },
  487767: (e) => { sky(e, SKIES.storm, 0.4); ridge(e, [0.3, 0.18, 0.26, 0.14, 0.28, 0.2], 0.5, c('#4f5f8c'), c('#7d6f8c'), 0.04); field(e, 0.46, 1, [c('#c9a24c'), c('#8f8a3f'), c('#b8733c'), c('#6a7a44')], { n: 400 }); for (let i = 0; i < 9; i += 1) tree(e, e.a * e.r(), 0.62 + 0.3 * e.r(), 0.17, 0.12, LEAVES.autumn, { n: 50 }); for (let i = 0; i < 5; i += 1) house(e, e.a * (0.35 + 0.08 * i), 0.6 + 0.02 * (i % 2), 0.08, 0.05, c('#c79a6c'), c('#b5865a'), 1, 0.05); },
  489558: (e) => { room(e, '#3f4a4a', '#3a3230', 1); sitter(e, { x: e.a * 0.5, foot: 1.03, tall: 1.9, pose: 'half', look: 0.3, style: 'bun', hair: '#6a3f22', dress: { kind: 'gown', colour: '#3f6a5a', trim: '#e9dfca' } }); },
  490627: (e) => { tubes(e, 'tree'); }, 500488: (e) => { tubes(e, 'town'); }, 490565: (e) => { tubes(e, 'smoker'); }, 500432: (e) => { tubes(e, 'figure'); },
  490563: (e) => { cubist(e, 'cards', SLATES, ['#3f7a5c', '#c23a30', '#3a5a9a', '#e4b84a']); },
  // Asian painting of the twentieth century
  919562: (e) => { ink(e, 'splash'); }, 919552: (e) => { ink(e, 'splash'); }, 919554: (e) => { ink(e, 'mountain'); }, 919555: (e) => { ink(e, 'forest'); }, 919556: (e) => { ink(e, 'tree'); }, 919560: (e) => { ink(e, 'sitter'); },
  // The Lehman Wing's: Marquet's harbour and sergeant, Van Dongen's Maria, Signac's beach, and Balthus's four.
  459158: (e) => { sky(e, SKIES.bright, 0.34); ridge(e, [0.3, 0.22, 0.26, 0.19, 0.28], 0.36, c('#8d9ab4'), c('#b9b2a8')); water(e, 0.35, 0.78, c('#8fb6c0'), { mirror: 0.3 }); for (let i = 0; i < 6; i += 1) sail(e, e.a * (0.12 + 0.15 * i), 0.42 + 0.05 * (i % 3), 0.09 + 0.05 * e.r(), c('#efe6d2'), c('#3f3a40')); e.shape([[0, 0.78], [e.a, 0.7], [e.a, 1], [0, 1]], c('#e2cfa2')); for (let i = 0; i < 9; i += 1) walker(e, e.a * e.r(), 0.82 + 0.13 * e.r(), 0.1, e.of([c('#3a4054'), c('#f0e8d8'), c('#a85240')])); },
  459159: (e) => { e.wash(c('#c9b48a'), c('#b79f78'), 0.08, 1.4); sitter(e, { x: e.a * 0.5, foot: 1.02, tall: 1.5, pose: 'half', look: 0.5, hair: '#2a211c', style: 'short', beard: false, dress: { kind: 'coat', colour: '#3a4f86', trim: '#c9493a' } }); e.shape([[e.a * 0.4, 0.13], [e.a * 0.42, 0.02], [e.a * 0.6, 0.02], [e.a * 0.62, 0.13]], c('#b9372d')); },
  461689: (e) => { e.wash(c('#7f95a8'), c('#a9b2b0'), 0.08, 1.4); sitter(e, { x: e.a * 0.5, foot: 1.02, tall: 1.75, pose: 'half', look: -0.4, style: 'bun', hair: '#1d1a1e', skin: '#ecc9ae', dress: { kind: 'gown', colour: '#c8443c', low: true } }); e.oval(e.a * 0.5, 0.17, 0.27, 0.075, c('#26232b'), 1, -0.1); e.dabs(40, e.in(e.a * 0.36, 0.06, e.a * 0.62, 0.16), () => c('#d9593f'), 0.06, 0.025, 0.5); },
  459118: (e) => { sky(e, SKIES.bright, 0.3); ridge(e, [0.24, 0.17, 0.2, 0.26], 0.34, c('#a99ac4'), c('#d9b8a4')); water(e, 0.32, 0.66, c('#5f9fc4'), { stir: 0.6 }); town(e, 0.4, 0.62); e.shape([[0, 0.72], [e.a * 0.55, 0.56], [e.a, 0.5], [e.a, 1], [0, 1]], c('#ecd3a2')); for (let i = 0; i < 4; i += 1) sail(e, e.a * (0.16 + 0.12 * i), 0.5 + 0.03 * i, 0.12, c('#f0e2cc'), c('#a8553f')); e.dabs(1500, e.in(0, 0, e.a, 1), (x, y) => e.about(e.seen(x, y), 0.14), 0.016, 0.014, 0); },
  459182: (e) => { room(e, '#a99a7c', '#7f6a50', 0.86); e.shape([[e.a * 0.3, 0.86], [e.a * 0.3, 0.42], [e.a * 0.92, 0.42], [e.a * 0.92, 0.86]], (x, y) => times(c('#cfc6b4'), y < 0.47 ? 1.08 : 0.9)); e.shape([[e.a * 0.42, 0.86], [e.a * 0.42, 0.53], [e.a * 0.8, 0.53], [e.a * 0.8, 0.86]], c('#3a322c')); e.shape([[e.a * 0.36, 0.4], [e.a * 0.36, 0], [e.a * 0.86, 0], [e.a * 0.86, 0.4]], (x) => times(c('#c2a25c'), x > e.a * 0.82 || x < e.a * 0.4 ? 1 : 0.1)); e.shape([[e.a * 0.4, 0.37], [e.a * 0.4, 0], [e.a * 0.82, 0], [e.a * 0.82, 0.37]], c('#8f9a90')); sitter(e, { x: e.a * 0.36, foot: 0.97, tall: 0.86, look: 0.9, style: 'long', hair: '#7a4a2c', skin: '#d9b08a', dress: { kind: 'smock', colour: '#d9c6a4', sleeves: 'bare' }, hands: [[-0.5, -0.4], [0.6, -0.5]] }); },
  482598: mountain,
  489977: (e) => { seatedGirl(e, '#8d9a8a'); }, 484717: (e) => { seatedGirl(e, '#7d6a52'); },
  ...SMALL_PAINTINGS,
  452949: (e) => { e.wash(c('#e6d9b8'), c('#d9c79c'), 0.03); land(e, { sky: 'gold', horizon: 0.35, trees: 'deep', many: 1, ground: ['#b9c48a', '#8fa46a'] }); for (const [x, y, k] of [[0.28, 0.62, 1], [0.72, 0.6, -1], [0.3, 0.92, 1], [0.7, 0.93, -1]] as const) sitter(e, { x: e.a * x, foot: y, tall: 0.44, pose: 'sit', look: 0.8 * k, style: 'cloth', hair: '#ece6d4', beard: true, dress: { kind: 'smock', colour: e.of(['#4f7a8c', '#b8623c', '#7a8a4c', '#8a5a7a']) } }); e.line([[0.02, 0.015], [e.a - 0.02, 0.015], [e.a - 0.02, 0.985], [0.02, 0.985], [0.02, 0.015]], 0.022, c('#c69a3c')); },
  313650: bark, 13744: memorial, 13759: (e) => { land(e, { sky: 'fair', horizon: 0.45, trees: 'summer', many: 4, houses: 1, people: 2, ground: ['#b9ad62', '#8f9a50'] }); for (let i = 0; i < 9; i += 1) { const x = e.a * (0.2 + 0.6 * e.r()), y = 0.72 + 0.2 * e.r(); e.oval(x, y, 0.035, 0.022, c('#f0ead9')); e.oval(x + 0.035, y - 0.012, 0.012, 0.012, c('#5a4a3a')); } e.brush(900, 0.03, 0.007, 0.05, 0.7); },
  904964: (e) => { e.wash(c('#e6dfcf'), c('#ddd5c2'), 0.02); e.shape([[e.a * 0.08, 0.86], [e.a * 0.14, 0.46], [e.a * 0.34, 0.3], [e.a * 0.62, 0.36], [e.a * 0.86, 0.62], [e.a * 0.93, 0.88]], c('#1c1a19')); e.oval(e.a * 0.24, 0.42, 0.13, 0.15, c('#e2dac8'), 1, 0.5); e.oval(e.a * 0.53, 0.5, 0.1, 0.09, c('#ded5c2')); for (let i = 0; i < 90; i += 1) e.dab(e.a * (0.12 + 0.76 * e.r()), 0.42 + 0.42 * e.r(), e.near(-0.4, 0.5), 0.08, 0.008, c('#e2dac8'), 0.8); e.line([[e.a * 0.2, 0.41], [e.a * 0.27, 0.44]], 0.014, c('#1c1a19')); },
};

/** A girl in school dress on a chair, looking away, a table with a jar beside her. */
function seatedGirl(e: Easel, wall: string): void {
  room(e, wall, '#7a5f44', 0.78);
  e.shape([[e.a * 0.66, 0.62], [e.a, 0.6], [e.a, 0.7], [e.a * 0.66, 0.72]], c('#b48a54'));
  e.line([[e.a * 0.7, 0.72], [e.a * 0.7, 1]], 0.03, c('#6d4c30'));
  e.oval(e.a * 0.84, 0.54, 0.055, 0.075, c('#c9b48a'));
  chair(e, e.a * 0.44, 0.94, 0.92, '#5f4636');
  sitter(e, { x: e.a * 0.44, foot: 0.95, tall: 0.96, pose: 'sit', look: 0.9, eyes: 'down', style: 'short', hair: '#4a2f20', child: true, dress: { kind: 'smock', colour: '#8f3f38', trim: '#e9e2d2' } });
}
function river(e: Easel, light: keyof typeof SKIES, h: number): void {
  sky(e, SKIES[light], h);
  ridge(e, [h - 0.12, h - 0.18, h - 0.13, h - 0.2, h - 0.1], h + 0.02, c('#8f9fae'), c('#a4b08c'));
  wood(e, h + 0.02, 0.08, [c('#5f7f55'), c('#86a060'), c('#7a93a0')]);
  water(e, h + 0.02, 1, c('#7fa6c4'), { mirror: 0.65, stir: 1 });
}
/** A village under its church tower, by the line it stands on. */
function town(e: Easel, y: number, x: number): void {
  for (let i = 0; i < 13; i += 1) house(e, e.a * x + (i - 6) * 0.055 + e.near(0, 0.015), y + 0.012 + 0.02 * e.r(), 0.06, 0.045, e.about(c('#e2d3b8'), 0.05), e.about(e.of([c('#b0664a'), c('#8d8a94')]), 0.05), 1);
  const t = e.a * x + 0.02;
  e.shape([[t, y], [t, y - 0.19], [t + 0.055, y - 0.19], [t + 0.055, y]], (u) => times(c('#d9c6a4'), u > t + 0.032 ? 0.78 : 1.04));
  e.shape([[t - 0.006, y - 0.19], [t + 0.027, y - 0.235], [t + 0.061, y - 0.19]], c('#7f8494'));
}
function flowersTall(e: Easel, y: number, blooms: readonly string[]): void {
  e.dabs(420, () => { const t = e.r(); return [e.a * e.r(), y + (1 - y) * t]; }, () => e.about(e.of([c('#5f7f45'), c('#86a058'), c('#3f6240')]), 0.05), 0.12, 0.014, -1.4);
  e.dabs(330, () => [e.a * e.r(), y + (0.9 - y) * e.r()], () => e.about(rgb(e.of(blooms)), 0.05), 0.026, 0.02, 0, 0.95);
}
function coast(e: Easel, light: keyof typeof SKIES): void {
  sky(e, SKIES[light], 0.56);
  ridge(e, [0.5, 0.47, 0.42, 0.45, 0.5], 0.58, c('#8f9ab0'), c('#a9a9b0'));
  water(e, 0.56, 1, c('#6f9aa8'));
  e.shape([[0, 1], [0, 0.86], [e.a * 0.4, 0.92], [e.a * 0.55, 1]], c('#a48a62'));
}
/** Hills with farms and small people, as a painter without schooling sets them. */
function folk(e: Easel): void {
  sky(e, { top: '#a9c4dc', low: '#e2e4da' }, 0.26);
  ridge(e, [0.2, 0.14, 0.19, 0.12, 0.18], 0.4, c('#8aa3b8'), c('#a9bda4'));
  ridge(e, [0.36, 0.3, 0.38, 0.32], 0.6, c('#9fb77a'), c('#b9c48a'));
  field(e, 0.52, 1, [c('#a9c06a'), c('#8fae58'), c('#c9d08a')], { n: 260 });
  for (let i = 0; i < 26; i += 1) tree(e, e.a * e.r(), 0.38 + 0.5 * e.r(), 0.12, 0.09, i % 3 ? LEAVES.summer : LEAVES.autumn, { n: 26 });
  for (const [x, y, w, wall, roof] of [[0.12, 0.6, 0.17, '#f0ece0', '#6a6a72'], [0.58, 0.5, 0.13, '#b8493c', '#5a5550'], [0.72, 0.74, 0.21, '#f3efe4', '#8a4a3c'], [0.36, 0.44, 0.1, '#ead9a8', '#6a6a72']] as const) house(e, e.a * x, y, w, w * 0.62, c(wall), c(roof), 4);
  e.line([[0, 0.92], [e.a * 0.4, 0.8], [e.a * 0.62, 0.66], [e.a, 0.6]], [0.05, 0.02], c('#d9c9a4'));
  for (let i = 0; i < 13; i += 1) walker(e, e.a * e.r(), 0.62 + 0.34 * e.r(), 0.07, e.of([c('#c23f35'), c('#33507f'), c('#f2ede0'), c('#3a3436')]), undefined, i % 2 === 0);
}
/** A drawer's front with letters, tickets and a pipe hung on it, for the eye to take as real. */
function drawer(e: Easel): void {
  e.ground((x, y) => times(c('#8a5a34'), 0.92 + 0.12 * Math.sin(y * 60 + 3 * drift(x, y, 1)) + 0.12 * drift(x * 0.3, y * 4, 2)));
  e.line([[0.03, 0.05], [e.a - 0.03, 0.05], [e.a - 0.03, 0.95], [0.03, 0.95], [0.03, 0.05]], 0.016, c('#5a381f'));
  for (let i = 0; i < 15; i += 1) {
    const x = 0.15 + (e.a - 0.3) * ((i * 0.618) % 1), y = 0.2 + 0.6 * e.r(), w = 0.06 + 0.06 * e.r(), h = 0.05 + 0.08 * e.r(), t = e.near(0, 0.35), k = Math.cos(t), s = Math.sin(t);
    const at = (u: number, v: number): V2 => [x + u * w * k - v * h * s, y + u * w * s + v * h * k];
    e.shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u = 0, v = 0]): V2 => { const p = at(u, v); return [p[0] + 0.008, p[1] + 0.01]; }), c('#4a2e1a'), 0.6);
    const paper = c(e.of(['#ece2c8', '#d9c79a', '#c9d2cc', '#e6cdb8', '#b8c4a0']));
    e.shape([at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], paper);
    for (let j = 0; j < 4; j += 1) e.line([at(-0.8, -0.6 + 0.4 * j), at(0.3 + 0.5 * e.r(), -0.6 + 0.4 * j)], 0.007, times(paper, 0.5), 0.8);
    if (i % 4 === 0) e.oval(...at(0.4, 0), h * 0.5, h * 0.6, c('#6a4a3a'), 0.8);
  }
  e.line([[e.a * 0.8, 0.3], [e.a * 0.84, 0.55]], 0.02, c('#3a2418'));
  e.oval(e.a * 0.845, 0.6, 0.032, 0.045, c('#5a3a24'));
}
/** Earth colours on bark: creatures of the sea in fine cross-hatching. */
function bark(e: Easel): void {
  const black = c('#2b1d17'), white = c('#e9dcc2'), red = c('#a4502e'), yellow = c('#cf9a45');
  e.wash(c('#5b3524'), c('#4a2a1d'), 0.1, 1.6);
  for (const [x, y, w] of [[0.27, 0.35, 0.17], [0.72, 0.62, 0.19], [0.66, 0.22, 0.1], [0.24, 0.8, 0.1]] as const) {
    const px = e.a * x;
    e.oval(px, y, w + 0.014, w * 0.72 + 0.014, white);
    e.oval(px, y, w, w * 0.72, (u, v) => (Math.sin((u + v) * 260) * Math.sin((u - v) * 260) > 0 ? (Math.sin(u * 40) > 0 ? red : yellow) : white));
    e.oval(px, y, w * 0.45, w * 0.3, black);
    e.oval(px + w * 1.1, y - 0.01, w * 0.22, w * 0.18, white);
    for (const s of [-1, 1]) for (const k of [-0.6, 0.6]) e.line([[px + k * w, y + s * w * 0.6], [px + k * w * 1.4, y + s * w * 1.05]], [0.035, 0.014], white);
  }
  for (let i = 0; i < 60; i += 1) e.oval(e.a * e.r(), e.r(), 0.007, 0.007, white, 0.9);
}

/** Words in a title that settle its subject, the first that fits. */
const WORDS: readonly (readonly [RegExp, Picture])[] = [
  [/water ?lil/i, (e) => { lilies(e, ['#7f8fc0', '#5f7f8f', '#a89ac4'], ['#5f8a5a', '#8aa86a'], ['#f2d9dd', '#e79aa6', '#f7f0df']); }],
  [/flower|bouquet|roses|chrysanthemum|sunflower|irises/i, (e) => { bouquet(e, ['#a9a294', '#8d8a80'], '#a58d6a', '#6f8494', ['#e6b8b0', '#efe6d2', '#d9a23f', '#b04a4a']); }],
  [/sea|coast|harbou?r|beach|ship|boat|bay\b|marine/i, (e) => { coast(e, 'fair'); sail(e, e.a * 0.4, 0.66, 0.2, c('#e8dfca'), c('#4a3d30')); sail(e, e.a * 0.7, 0.6, 0.1, c('#d9ceb4'), c('#4a3d30')); }],
  [/snow|winter/i, (e) => { land(e, { sky: 'winter', ground: SNOW, snow: true, many: 4, houses: 2, people: 2 }); }],
  [/storm/i, (e) => { land(e, { sky: 'storm', trees: 'deep', many: 3 }); }],
  [/landscape|view|valley|river|mountain|hill|forest|wood|field|garden|park|spring|autumn|summer|trees?\b|cypress|country|heath/i, (e) => { land(e, { trees: e.of(['summer', 'olive', 'spring'] as const), many: 3, houses: e.r() < 0.5 ? 3 : 0, people: 2, ...(e.r() < 0.4 ? { water: '#7f9ab0' } : {}) }); }],
  [/street|avenue|church|city|square|paris|station/i, (e) => { land(e, { sky: 'grey', houses: 13, people: 9, many: 1, ground: ['#c4b89c', '#a99f88'] }); }],
  [/still life|bottle|fruit|glass|guitar|violin|table|fan\b|chess|cards/i, (e) => { cubist(e, 'still', e.r() < 0.5 ? OCHRES : SLATES, ['#6d6a4c', '#a45a3c']); }],
  [/mother|child|nurse|baby/i, (e) => { nurse(e, '#a9a184', '#9a93b0', '#efe4d2'); }],
  [/nude|reclining|bather/i, (e) => { room(e, '#8d7f6c', '#a08a6a', 0.7); sitter(e, { x: e.a * 0.5, foot: 0.97, tall: 0.9, look: 0.5, style: 'bun', dress: { kind: 'none', colour: '#000000' } }); }],
  [/mrs|miss|lady|woman|girl|madame|dress|daughter|louise/i, (e) => { room(e, '#7f7565', '#6d5a44', 0.9); sitter(e, { x: e.a * 0.5, foot: 1.03, tall: 1.6, pose: 'half', look: e.near(0, 0.7), style: 'bun', dress: { kind: 'gown', colour: e.of(['#e4dccc', '#7a4a52', '#4f6a7c', '#a48ab0', '#33323a']), low: e.r() < 0.5 } }); }],
];

/** Drawings of the Tiffany studios, by what they design. */
const PLANS: readonly (readonly [RegExp, Plan])[] = [
  [/lampshade|shade\b/i, 'shade'], [/dome|ceiling|rose window/i, 'dome'], [/fixture/i, 'lamps'], [/rug/i, 'rug'], [/tablet|\bsign\b/i, 'tablet'], [/window|ark doors/i, 'window'], [/mausoleum/i, 'grove'],
  [/bowl|desk set|table/i, 'thing'], [/entrance|elevation|front|gallery|theat|garden room|parlor|proscenium/i, 'wall'], [/chapel|chancel|church|altar|decoration|synagogue|temple/i, 'chancel'],
];
const SHOTS: readonly (readonly [RegExp, Shot])[] = [
  [/holiday|recording/i, 'singer'], [/shadow/i, 'shadow'], [/dancer/i, 'dancer'], [/cloud|equivalent/i, 'cloud'], [/protest|parade|carnival/i, 'crowd'], [/apartment/i, 'room'], [/sidewalk|jobs|story/i, 'street'], [/woman|portrait|self/i, 'person'],
];

/** The picture for a record. */
export function picture(e: Easel, r: Brief): void {
  // Three drawings include photographic prints in their collages.
  if (tiffanyDrawing(e, r.id)) return;
  if (/photograph/i.test(r.name) || /gelatin|carbon print|platinum|albumen/i.test(r.medium)) {
    const shot = SHOTS.find(([word]) => word.test(r.title))?.[1] ?? e.of(['street', 'person', 'flat', 'crowd', 'room'] as const);
    if (r.id === 284672) booth(e);
    else photograph(e, /apartment/i.test(r.title) && r.id % 2 === 0 ? 'flat' : shot);
    silver(e, /carbon|albumen/i.test(r.medium) ? 0.05 : 0.008);
    return;
  }
  const known = KNOWN[r.id];
  if (known) {
    known(e);
    if (/oil|tempera|acrylic/i.test(r.medium)) e.brush(380, 0.034, 0.013, 0.03, 0.45);
    return;
  }
  if (/picasso|braque|gris\b/i.test(r.maker)) {
    const figure = /nude|woman|head|smoker|figure/i.test(r.title);
    cubist(e, figure ? 'figure' : /trees|castle|terrace|landscape/i.test(r.title) ? 'land' : 'still', r.id % 2 ? OCHRES : SLATES, r.id % 3 ? [] : ['#6d6a4c']);
    return;
  }
  if (/^design|^drawing|^watercolor/i.test(r.name) && /tiffany/i.test(r.maker) && !/reading/i.test(r.title)) {
    design(e, PLANS.find(([word]) => word.test(r.title))?.[1] ?? 'wall');
    return;
  }
  const said = WORDS.find(([word]) => word.test(r.title))?.[1];
  if (/pastel|chalk|graphite/i.test(r.medium)) {
    e.wash(c('#c9b592'), c('#bda784'), 0.05, 2);
    sitter(e, { x: e.a * 0.5, foot: 1.02, tall: 1.9, pose: 'half', look: e.near(0, 0.8), style: 'bun', hair: e.of(['#5a3a22', '#3b2a20', '#8a5a30']), dress: { kind: 'gown', colour: e.of(['#c4a9a0', '#8a93a8', '#d9d0bc']), low: true }, eyes: /asleep|reading/i.test(r.title) ? 'down' : 'open' });
    e.brush(700, 0.05, 0.008, 0.06, 0.5);
    return;
  }
  if (said) {
    said(e);
    return;
  }
  room(e, '#7f7565', '#6d5a44', 0.92);
  sitter(e, { x: e.a * 0.5, foot: 1.03, tall: 1.7, pose: 'half', look: e.near(0, 0.6), style: 'short', dress: { kind: 'coat', colour: e.of(['#2c2b32', '#4a3a30', '#3a4a44']) } });
}
