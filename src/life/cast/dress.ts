/**
 * From a short description of someone (./company.ts) to what the drawing and the simulation need: names of parts, colours, build, and what the arms can do with what they carry.
 * It keeps the rules of dressing: what hangs over what, whose legs are bare, how far a sleeve leaves the arm bare and which bag goes over which garment.
 */
import type { Dice } from '../sim/dice.js';
import type { Frame } from '../sim/person.js';
import type { Stance } from '../rig/stance-names.js';
import type { Build } from '../rig/skin.js';
import type { Slot } from '../draw/slots.js';
import type { HairName } from '../hair/styles.js';
import type { BagName } from '../wear/bags.js';
import type { GlassesName, HatName } from '../wear/hats.js';
import type { HeldName } from '../wear/held.js';
import type { BottomName, SkirtName, TopName } from '../wear/wardrobe.js';
import { FACES } from './faces.js';
import type { FaceName } from './faces.js';
import { heightOf, legOf, shoeOf } from './guise.js';
import type { Dye, Guise, HAIRS, IRISES, SKINS, Stuff } from './guise.js';
import type { ShoeName } from '../wear/shoes.js';

/**
 * Reflectances of washed cotton, wool and leather, after clothes measured against the floor and the white shirts beside them in photographs of the museum (P1, docs/research/interior-images.md;
 * 31, docs/research/exterior-images.md): worn cloth is dusty, so a black sends back 0.8 to 1.5 parts in a hundred, a white 60 to 65, and the clear colours are duller than dyes on a chart.
 */
export const COLOURS = {
  white: '#d4d0c6', cream: '#c6bba3', beige: '#978869', khaki: '#857559', stone: '#938a77', brown: '#603d2d', tan: '#805533', rust: '#944126', coral: '#a2675a', red: '#a63937', burgundy: '#69283d', pink: '#bd808e',
  yellow: '#cc9635', olive: '#465336', green: '#345944', mint: '#8ea396', teal: '#1c6066', sky: '#79a1c0', cobalt: '#304570', navy: '#162537', lilac: '#807994', grey: '#75797f', charcoal: '#34363a', black: '#19191b',
} as const;
export type Colour = keyof typeof COLOURS;
/** Denim: the cloth, and what shows where it is worn and stitched. */
const DENIMS = { indigo: ['#202a3a', '#586c85'], mid: ['#405372', '#8195ab'], light: ['#63819f', '#9cb2c8'], black: ['#1c1c1f', '#4a4c50'], white: ['#cbc7bc', '#dedbd2'] } as const;
export type Denim = keyof typeof DENIMS;

type Printed<T extends string> = T | `${T}.${string}`;
type Bottom = BottomName | SkirtName;

export interface Wearing {
  /** Face, skin, hair style and hair colour. */
  readonly head: readonly [FaceName, keyof typeof SKINS, HairName, keyof typeof HAIRS];
  readonly iris?: keyof typeof IRISES;
  /** Height without shoes, metres, and build. */
  readonly tall: number;
  readonly build?: BuildName;
  /** Garment and its two colours; a second one goes over the first. */
  readonly top: readonly [Printed<TopName>, Colour, Colour?];
  readonly over?: readonly [Printed<TopName>, Colour | Denim, Colour?];
  readonly low?: readonly [Bottom, Colour | Denim];
  readonly shoes: readonly [ShoeName, Colour];
  readonly bag?: readonly [Exclude<BagName, 'belt' | 'lanyard' | 'camera'>, Colour];
  /** On the chest. */
  readonly hangs?: 'camera' | 'lanyard';
  readonly hat?: readonly [HatName, Colour];
  readonly glasses?: GlassesName;
  readonly held?: HeldName;
  /** The colour of the coat over an arm. */
  readonly coat?: Colour;
}

const BUILDS = {
  slim: { wide: 0.95, deep: 0.93, limb: 0.92, shoulders: 0.98 }, medium: { wide: 1, deep: 1, limb: 1, shoulders: 1 }, sturdy: { wide: 1.05, deep: 1.06, limb: 1.06, shoulders: 1.05 },
  stout: { wide: 1.13, deep: 1.24, limb: 1.1, shoulders: 1.04 }, round: { wide: 1.08, deep: 1.13, limb: 1.08, shoulders: 1 }, child: { wide: 0.98, deep: 1.02, limb: 0.96, shoulders: 0.95 },
} as const;
export type BuildName = keyof typeof BUILDS;

/** Metres of arm covered below the shoulder. */
const SLEEVES: Readonly<Record<TopName, number>> = {
  teeM: 0.16, shirtM: 0.31, sweatM: 0.54, hoodieM: 0.54, jacketM: 0.54, underM: 0.11, teeW: 0.115, tuckedW: 0.11, knitW: 0.495, shirtW: 0.29, jacketW: 0.495, underW: 0.11, trenchW: 0.495, dressW: 0.11,
};
/** Hair that falls over a collar or a thick knit is laid over it. */
const LOOSE: Readonly<Partial<Record<TopName, readonly HairName[]>>> = { jacketW: ['bob', 'long', 'wavy', 'ponytail'], trenchW: ['bob', 'long', 'wavy', 'ponytail'], shirtW: ['long', 'wavy', 'ponytail'], knitW: ['long', 'wavy', 'ponytail'] };
const TUCKED: readonly string[] = ['tuckedW', 'underW'];
const KNITTED: readonly string[] = ['sweatM', 'hoodieM', 'knitW'];
const SKIRTED: readonly string[] = ['skirtW', 'pleatedW'];

/** How far trousers lie over the bone of a level thigh, at the hip and at the knee of someone as tall as the figure: measured on the settled cloth of seated people. */
function thighsOf(w: Wearing): readonly [number, number] {
  const { size, limb } = build(w), low = w.low?.[0] ?? '', [hip, knee] = low === 'wideW' ? [0.082, 0.11] : low === 'shortsM' ? [0.085, 0.105] : [0.1, 0.067];
  return [hip * size * limb, knee * size * limb];
}

const dye = (first: string, rough: number, second: string, stuff: Stuff): Dye => [first, rough, second, stuff];

/** The same dye after somebody's own years of sun and washing: up to a tenth paler or darker, and a little warmer or cooler, both its colours alike. */
function worn([first, rough, second, stuff]: Dye, dice: Dice): Dye {
  const pale = dice.range(0.9, 1.1), warm = dice.range(-0.03, 0.03);
  const fade = (hex: string): string => `#${[1, 3, 5].map((at, c) => Math.round(Math.min(228, parseInt(hex.slice(at, at + 2), 16) * pale * (1 + warm * (1 - c)))).toString(16).padStart(2, '0')).join('')}`;
  return [fade(first), rough, fade(second), stuff];
}

function build(w: Wearing): Build {
  const child = w.head[0] === 'child', figure = FACES[w.head[0]].figure === 'man' ? 1.76 : 1.64, size = w.tall / figure;
  // Heads grow far less than bodies do; a child of 1.2 m has one nearly as big as its parents'.
  return { ...BUILDS[child ? 'child' : w.build ?? 'medium'], size, head: child ? size ** -0.58 : size ** -0.6, legs: child ? 0.97 : 1 + (size - 1) * 0.25 };
}

/** A few plain tees have bound edges. Keep the black tee solid with trousers, and edge the green dress only at its waist. */
function trimColour(w: Wearing): Colour {
  const [top, cloth] = w.top;
  if (top === 'tuckedW' && cloth === 'black' && w.low !== undefined && SKIRTED.includes(w.low[0])) return 'stone';
  if (top === 'teeM' && cloth === 'sky') return 'navy';
  if (top === 'teeW' && cloth === 'pink') return 'burgundy';
  if (top === 'dressW' && cloth === 'green') return 'mint';
  return cloth;
}

/** Everything about someone's looks. `dice` settles how they carry themselves, `wear` how worn their clothes are. */
export function dress(w: Wearing, dice: Dice, wear?: Dice, ticket = false): Guise {
  const [face, skin, hair, tone] = w.head, { figure } = FACES[face], dyes: Partial<Record<Slot, Dye>> = {};
  const [top, first, second = trimColour(w)] = w.top, cut = top.split('.')[0] as TopName, outer = (w.over?.[0].split('.')[0] ?? cut) as TopName, parts = [`head.${face}`, `hair.${hair}${LOOSE[outer]?.includes(hair) === true ? `.${outer}` : ''}`], old = face === 'elder' || face === 'dame' || face === 'senior';
  parts.push(outer === 'trenchW' ? 'top.underW.neck' : `top.${top}`);
  dyes.top = dye(COLOURS[first], KNITTED.includes(cut) ? 0.95 : 0.9, COLOURS[second], KNITTED.includes(cut) ? 'knit' : 'cloth');
  if (w.over !== undefined) {
    const [over, colour, buttons = 'brown'] = w.over;
    parts.push(`top.${over}`);
    dyes.outer = colour in DENIMS && outer === 'jacketW' ? dye(DENIMS[colour as Denim][0], 0.88, '#b7a478', 'denim') : dye(COLOURS[colour as Colour], 0.82, COLOURS[buttons], 'cloth');
    if (outer === 'trenchW') parts.push('bag.belt.trenchW');
  }
  // Under a skirt or a dress socks end inside the shoe.
  const legs = w.low === undefined || SKIRTED.includes(w.low[0]) ? '.skin.0.3' : w.low[0] === 'shortsM' ? '.bare.0.3' : '';
  if (w.low !== undefined) {
    const [low, colour] = w.low;
    parts.push(`bottom.${low}${SKIRTED.includes(low) || (TUCKED.includes(cut) && outer !== 'trenchW') ? '' : '.low'}`);
    if (low.startsWith('jeans')) {
      const [cloth, worn] = DENIMS[colour as Denim];
      dyes.bottom = dye(cloth, 0.88, worn, 'denim');
    } else {
      // Brown cotton trousers use a darker umber than the chestnut of jackets and leather.
      const c = colour === 'brown' ? '#43352a' : colour in COLOURS ? COLOURS[colour as Colour] : DENIMS[colour as Denim][0];
      dyes.bottom = dye(c, 0.9, c, 'cloth');
    }
  }
  const [shoe, leather] = w.shoes, sneaker = shoe === 'sneaker';
  parts.push(`shoes.${shoe}.${figure}${legs}`);
  // Soles that have walked the avenue are grey; every other pair of dark trainers has dark ones.
  dyes.shoe = dye(COLOURS[leather], sneaker ? 0.6 : 0.42, !sneaker ? '#1f1916' : leather === 'white' || dice.chance(0.5) ? '#b9b5aa' : '#26262a', 'leather');
  dyes.sock = leather === 'white' ? dye('#bdbab2', 0.95, '#bdbab2', 'knit') : dye('#232427', 0.95, '#232427', 'knit');
  // A hand that often holds a strap or a cup stays half closed.
  const grip = w.held === 'phone' ? 'phone' : w.held === 'map' ? 'flat' : w.bag?.[0] === 'tote' ? 'canvas' : w.held === 'cup' ? 'cup' : w.bag?.[0] === 'backpack' ? 'round' : 'relaxed';
  const reach = w.held === 'phone' ? 'tapLeft' : 'tap';
  parts.push(`arms.${figure}.${ticket ? reach : grip}.${String(SLEEVES[outer])}`);
  if (w.bag !== undefined) {
    const [bag, colour] = w.bag;
    parts.push(`bag.${bag}.${outer}`);
    if (bag === 'across') dyes.bag = dye(COLOURS[colour], 0.5, '#b0924f', 'leather');
    else {
      const ink = colour === 'navy' || colour === 'black' ? COLOURS.cream : COLOURS.navy;
      // Leather edging on dark packs and a dark zip on paler cloth.
      const trim = colour === 'navy' || colour === 'olive' ? COLOURS.tan : colour === 'black' ? COLOURS.charcoal : '#15171b';
      dyes.bag = dye(COLOURS[colour], 0.88, bag === 'tote' ? ink : trim, 'cloth');
    }
  }
  if (w.hangs !== undefined) {
    parts.push(`bag.${w.hangs}.${outer}`);
    dyes.prop = w.hangs === 'camera' ? dye('#17181b', 0.4, '#0b0c0f', 'hard') : dye('#1f3a78', 0.8, '#e9e7e0', 'cloth');
  }
  if (w.held !== undefined) {
    parts.push(`held.${w.held}.${figure}`);
    dyes.prop = w.held === 'phone' ? dye('#1b1c20', 0.35, '#0a0b0d', 'hard') : w.held === 'map' ? dye('#e4e0d6', 0.7, '#a8262b', 'hard') : w.held === 'coat' ? dye(COLOURS[w.coat ?? 'black'], 0.92, '#2b2a2c', 'cloth') : dye('#ece8df', 0.6, '#3a2a20', 'hard');
  }
  if (w.hat !== undefined) {
    parts.push(`hat.${w.hat[0]}.${face}`);
    dyes.hat = dye(COLOURS[w.hat[1]], 0.88, w.hat[0] === 'sun' ? '#23262d' : COLOURS[w.hat[1]], w.hat[0] === 'sun' ? 'knit' : 'cloth');
  }
  if (w.glasses !== undefined) {
    parts.push(`glasses.${w.glasses}.${face}`);
    dyes.glass = w.glasses === 'round' ? dye('#8a6a3a', 0.35, '#0c0d0e', 'hard') : dye(w.glasses === 'dark' ? '#191512' : '#1c1a19', 0.32, '#0c0d0e', 'hard');
  }
  if (wear !== undefined) for (const slot of ['top', 'outer', 'bottom', 'shoe', 'bag', 'hat'] as const) if (dyes[slot] !== undefined) dyes[slot] = worn(dyes[slot], wear);
  const sleeve = outer === 'trenchW' ? 'trench' : outer === 'jacketM' || outer === 'jacketW' ? 'coat'
    : KNITTED.includes(outer) ? 'knit' : outer === 'shirtM' || outer === 'shirtW' ? 'shirt' : 'short';
  const dark = ['tan', 'brown', 'deep', 'dark'].includes(skin) || tone === 'black' || tone === 'dark' || (skin !== 'pale' && skin !== 'fair'), woman = figure === 'woman', wide = w.build === 'stout' || w.build === 'round';
  return {
    face, skin, hair: tone, iris: w.iris ?? (dark ? 'dark' : tone === 'blond' || tone === 'white' ? 'blue' : tone === 'silver' ? 'hazel' : tone === 'red' ? 'green' : 'brown'), build: { ...build(w), sleeve }, shoe, parts, dyes,
    manner: {
      swing: dice.range(0.8, 1.2) * (old ? 0.75 : 1), sway: (woman ? dice.range(1.1, 1.5) : dice.range(0.75, 1.05)) * (face === 'child' ? 0.8 : 1), stoop: old ? dice.range(5, 12) : dice.range(-1, 7),
      arms: 7 + (outer === 'trenchW' || outer.startsWith('jacket') ? 2.5 : 0) + (wide ? 3.5 : 0) + dice.range(-0.5, 1.5), toeOut: dice.range(5, 10),
      lap: thighsOf(w),
      ...(!ticket && grip === 'flat' && { map: true }),
      roundGrip: !ticket && (grip === 'round' || grip === 'cup'),
      ...(ticket && { ticket: w.held === 'phone' ? 'left' : 'right' }),
    },
  };
}

const POCKETS: readonly Stance[] = ['pockets', 'pocket'], SEATED: readonly Stance[] = ['lap', 'clasped', 'elbows', 'leanBack'];
/** What the arms can do with what is carried. Whoever has something in the hand keeps it there: nothing comes and goes. */
function ways(w: Wearing): readonly Stance[] {
  // Nobody lifts a hem that hangs over a pocket.
  const over = w.over?.[0].split('.')[0], clear = TUCKED.includes(w.top[0].split('.')[0] ?? '') && (over === undefined || over === 'jacketW');
  const pockets = clear && w.low !== undefined && !SKIRTED.includes(w.low[0]) ? POCKETS : [], one = pockets.length > 0 ? (['pocket'] as const) : [];
  // And nobody leans on a hand that holds something.
  if (w.held === 'phone') return ['touch', 'phone', 'phoneTwo', 'photo', 'call', 'hip', ...one, ...SEATED.filter((s) => s !== 'leanBack')];
  if (w.held === 'map') return ['map', 'hip', ...one, ...SEATED.filter((s) => s !== 'leanBack')];
  if (w.held === 'cup') return ['cup', 'hip', ...one];
  if (w.held === 'coat') return ['coat', 'touch'];
  if (w.bag?.[0] === 'tote') return ['strap', ...one];
  // A child is spoken to on one knee, by those whose clothes and years allow it.
  const kneel = w.low !== undefined && !SKIRTED.includes(w.low[0]) && over !== 'trenchW' && !['child', 'elder', 'dame', 'senior'].includes(w.head[0]) ? (['kneel'] as const) : [];
  if (w.bag?.[0] === 'backpack') return ['strap', 'hip', 'touch', ...pockets, ...kneel, ...SEATED];
  // Nothing lies between the arms and the chest.
  return ['hip', 'behind', 'front', 'chin', 'point', 'touch', ...(w.hangs === undefined && w.bag === undefined ? (['folded'] as const) : []), ...pockets, ...kneel, ...SEATED];
}

/** What the simulation needs to know of someone dressed like this; `speed` is what they walk at when nothing hinders them. */
export function frameOf(w: Wearing, g: Guise, speed: number): Frame {
  const holds = w.held === 'cup' || w.held === 'coat' ? w.held : w.bag?.[0] === 'tote' ? 'strap' : undefined;
  return { height: heightOf(g), leg: legOf(g), shoe: shoeOf(g), radius: w.head[0] === 'child' ? 0.2 : w.build === 'stout' ? 0.25 : 0.23, speed, stride: 1, ways: ways(w), ...(holds === undefined ? {} : { holds }) };
}
