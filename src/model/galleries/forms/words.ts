/**
 * A figure's description in a line of plain words, as the galleries' table holds it (./table.ts), read into what ./figure.ts builds: how it stands, `r:` and `l:`
 * what each arm does, `r=` and `l=` what the hand holds, `@` the school its face belongs to, `~` its hair, `^` what it wears on it, `_` what it stands on, `*`
 * what shines behind it, `+` its jewels, `skin:` and the like what it is made of, and names of dress. Worker-safe.
 */
import type { Aura, Base } from './bases.js';
import type { Build } from './body.js';
import type { Paint } from './cast.js';
import type { Kind } from './beast.js';
import type { Deck, FigureSpec, Garment, HeadOf, Paints, Role } from './figure.js';
import type { Hair, Worn } from './hair.js';
import type { Look } from './head.js';
import type { Held } from './held.js';
import { painted, paintOf } from './palette.js';
import type { Stuff } from './palette.js';
import type { Arm, Stance } from './pose.js';
import { seatOf } from './pose.js';

type Open<T> = { -readonly [K in keyof T]: T[K] };

const STANCES: ReadonlySet<string> = new Set<Stance>(['stand', 'contra', 'stride', 'dance', 'gaja', 'lotus', 'ease', 'pendant', 'throne', 'kneel', 'squat', 'recline', 'ankles', 'ride', 'arabesque', 'lounge']);
const ARMS: Readonly<Record<string, Arm>> = { fear: 'fear not', give: 'giving', high: 'high hold' };
/** Cloth and paint colours that faded polychromy, glazes and textiles share. */
const DYES = ['#8c3a2e', '#3f5f7d', '#5b7350', '#a9742f', '#6d4a63', '#8f8f86', '#b8894a', '#4c6f72'] as const;
export const dye = (seed: number, step = 0): string => DYES[(seed + step * 3) % DYES.length] ?? '#8c3a2e';

/** What a word made of: a stuff with the record's colour in it, or a colour of its own. */
export function stuffOf(word: string, sample: string | undefined, seed: number): Paint {
  if (word.startsWith('#')) return painted(word);
  if (word.startsWith('!')) return { ...paintOf('glaze', word.slice(1), seed), hex: word.slice(1) };
  return paintOf(word.replaceAll('-', ' ') as Stuff, sample, seed);
}

type Dress = (seated: boolean, stance: Stance) => readonly Garment[];
/** The cloth about the legs of one who stands, sits cross-legged, at ease or on a throne. */
const lower = (stance: Stance, folds: Garment['folds'], deep: number, hem: number, more: Partial<Garment> = {}): readonly Garment[] => {
  const f = folds ?? 'swag';
  if (seatOf(stance) > 0) return [{ g: 'knees', folds: f, deep, hem, ...more }];
  if (stance === 'lotus') return [{ g: 'lap', folds: f, deep, ...more }];
  if (stance === 'ease' || stance === 'squat' || stance === 'lounge' || stance === 'recline' || stance === 'ride') return [{ g: 'wound', deep, ...more }];
  return [{ g: 'skirt', folds: f, deep, hem, cling: 1.3, taut: 0.15, ...more }];
};
const DRESS: Readonly<Record<string, Dress>> = {
  nude: () => [],
  monk: (seated, st) => [{ g: 'robe', folds: 'string', deep: 0.012, cling: 0.12, hem: 0.16 }, ...(seated ? lower(st, 'swag', 0.01, 0.12, { grow: 0.024 }) : [])],
  wei: (seated, st) => [{ g: 'robe', folds: 'string', deep: 0.016, cling: 0.08, hem: seated ? 0.14 : 0.27, flare: 0.05 }, ...(seated ? lower(st, 'swag', 0.01, 0.12) : [{ g: 'skirt', hem: 0.13, top: 0.5, folds: 'pleat', deep: 0.012, flare: 0.3, cling: 0.2 }] as const)],
  arhat: (seated, st) => [{ g: 'one shoulder', folds: 'toga', deep: 0.016, hem: 0.12, grow: 0.024 }, ...(seated ? lower(st, 'swag', 0.013, 0.12, { grow: 0.047, as: 'cloak' }) : [])],
  shawl: (seated, st) => [{ g: 'robe', folds: 'swag', deep: 0.02, cling: 0.3, hem: 0.12, grow: 0.026 }, ...(seated ? lower(st, 'swag', 0.014, 0.12, { grow: 0.04 }) : [])],
  wetrobe: (seated, st) => [{ g: 'robe', folds: 'none', deep: 0, cling: 0.6, hem: 0.13 }, ...(seated ? lower(st, 'none', 0, 0.12, { grow: 0.022 }) : [])],
  mon: (seated, st) => [{ g: 'one shoulder', folds: seated ? 'none' : 'swag', deep: seated ? 0 : 0.012, hem: 0.12, ...(seated ? { grow: 0.022 } : {}) }, ...(seated ? lower(st, 'calm', 0.006, 0.12, { grow: 0.032 }) : [])],
  monfold: (seated, st) => [{ g: 'one shoulder', folds: 'toga', deep: 0.014, hem: 0.12, grow: 0.024 }, ...(seated ? lower(st, 'swag', 0.012, 0.12, { grow: 0.038 }) : [])],
  dhoti: (_, st) => lower(st, 'swag', 0.008, 0.14),
  prince: (_, st) => [...lower(st, 'swag', 0.01, 0.1, { grow: 0.022 }), { g: 'cloak', folds: 'swag', deep: 0.014, open: 36, hem: 0.94, grow: 0.02, as: 'cloak' }],
  sari: (_, st) => lower(st, 'swag', 0.007, 0.12, { cling: 1.6, taut: 0.1 }),
  trunks: (_, st) => (st === 'stand' || st === 'contra' || st === 'dance' || st === 'stride' ? [{ g: 'skirt', hem: 0.72, folds: 'calm', deep: 0.006, cling: 3, taut: 0 }] : lower(st, 'calm', 0.005, 0.4)),
  sampot: (_, st) => (st === 'stand' || st === 'contra' ? [{ g: 'skirt', hem: 0.6, folds: 'pleat', deep: 0.004, cling: 2, taut: 0.3 }] : lower(st, 'pleat', 0.004, 0.4)),
  kilt: (_, st) => (seatOf(st) > 0 || st === 'kneel' ? [{ g: 'knees', hem: 0.5, folds: 'pleat', deep: 0.004 }] : st === 'lotus' ? lower(st, 'pleat', 0.004, 0.3) : [{ g: 'skirt', hem: 0.56, folds: 'pleat', deep: 0.004, cling: 0.5, taut: 0.7 }]),
  longkilt: (_, st) => lower(st, 'pleat', 0.004, 0.2, { cling: 0.5, taut: 0.7 }),
  sheath: (seated, st) => [{ g: 'robe', folds: 'none', deep: 0, cling: st === 'stride' ? 0.35 : 1.6, taut: st === 'stride' ? 0.95 : 0.4, hem: 0.1, low: true }, ...(seated ? lower(st, 'none', 0, 0.1) : [])],
  mummy: () => [{ g: 'tunic', folds: 'none', deep: 0, cling: 0.05, taut: 1, hem: 0.03, grow: 0.02 }],
  cube: () => [{ g: 'robe', folds: 'none', deep: 0, cling: 0.02, taut: 1, grow: 0.03 }],
  chiton: (seated, st) => [{ g: 'robe', folds: 'pleat', deep: 0.012, cling: 0.35, taut: 0.4, hem: 0.03 }, ...(seated ? lower(st, 'pleat', 0.012, 0.05) : [])],
  himation: (seated, st) => [{ g: 'robe', folds: 'pleat', deep: 0.012, cling: 0.35, taut: 0.4, hem: 0.03 }, { g: 'one shoulder', folds: 'toga', deep: 0.024, hem: 0.34, grow: 0.02 }, ...(seated ? lower(st, 'swag', 0.02, 0.05) : [])],
  mantle: (seated, st) => [{ g: 'one shoulder', folds: 'toga', deep: 0.024, hem: 0.2, grow: 0.014 }, ...(seated ? lower(st, 'swag', 0.02, 0.14) : [])],
  drape: (_, st) => lower(st, 'toga', 0.022, 0.06, { grow: 0.018 }),
  tunic: (seated, st) => [{ g: 'tunic', folds: 'calm', deep: 0.014, cling: 0.4, taut: 0.4, hem: seated ? 0.3 : 0.52 }, { g: 'sleeves', to: 0.45 }, ...(seated ? lower(st, 'calm', 0.01, 0.4) : [])],
  doublet: (seated, st) => [{ g: 'hose' }, { g: 'tunic', folds: 'calm', deep: 0.012, cling: 0.7, taut: 0.4, hem: seated ? 0.3 : 0.68 }, { g: 'sleeves', grow: 0.016, deep: 0.01 }, ...(seated ? lower(st, 'calm', 0.01, 0.4) : [])],
  cuirass: () => [{ g: 'tunic', folds: 'pleat', deep: 0.012, cling: 0.4, taut: 0.4, hem: 0.5 }, { g: 'tunic', folds: 'none', deep: 0, cling: 3, taut: 0.8, hem: 0.76, grow: 0.026, as: 'gilt' }, { g: 'sleeves', to: 0.32, folds: 'pleat', deep: 0.01, grow: 0.02 }],
  plate: () => [{ g: 'hose' }, { g: 'tunic', folds: 'none', deep: 0, cling: 0.9, taut: 0.9, hem: 0.72, grow: 0.03, flare: 0.12 }, { g: 'sleeves', deep: 0.004, grow: 0.016 }],
  chainmail: () => [{ g: 'hose' }, { g: 'tunic', folds: 'string', deep: 0.004, cling: 0.5, taut: 0.5, hem: 0.5, grow: 0.022 }, { g: 'sleeves', deep: 0.004, grow: 0.018 }],
  gusoku: () => [{ g: 'hose' }, { g: 'tunic', folds: 'string', deep: 0.012, cling: 0.1, taut: 0.9, hem: 0.52, grow: 0.034, flare: 0.3 }, { g: 'sleeves', deep: 0.012, grow: 0.034, to: 0.6 }],
  gown: (seated, st) => [{ g: 'robe', folds: 'gothic', deep: 0.024, cling: 0.2, hem: 0.03 }, { g: 'sleeves' }, ...(seated ? lower(st, 'gothic', 0.024, 0.04) : [])],
  cloaked: (seated, st) => [{ g: 'robe', folds: 'gothic', deep: 0.022, cling: 0.2, hem: 0.03, only: 75 }, { g: 'cloak', folds: 'gothic', deep: 0.028, open: 50, as: 'cloak' }, { g: 'sleeves' }, ...(seated ? lower(st, 'gothic', 0.024, 0.04, { as: 'cloak' }) : [])],
  apostle: (seated, st) => [{ g: 'robe', folds: 'gothic', deep: 0.022, hem: 0.04 }, { g: 'one shoulder', folds: 'toga', deep: 0.03, hem: 0.26, grow: 0.03, as: 'cloak' }, { g: 'sleeves' }, ...(seated ? lower(st, 'swag', 0.024, 0.05) : [])],
  habit: (seated, st) => [{ g: 'robe', folds: 'calm', deep: 0.018, cling: 0.15, hem: 0.03 }, { g: 'sleeves', loose: 0.05, grow: 0.018 }, ...(seated ? lower(st, 'calm', 0.016, 0.05) : [])],
  dress: () => [{ g: 'tunic', folds: 'calm', deep: 0.02, cling: 0.2, taut: 0.5, hem: 0.03, flare: 0.3 }, { g: 'sleeves', to: 0.72, loose: 0.03 }],
  kimono: (seated, st) => [{ g: 'robe', folds: 'calm', deep: 0.014, cling: 0.12, taut: 0.7, hem: 0.03, grow: 0.022 }, { g: 'sleeves', loose: 0.12, grow: 0.02, to: 0.9 }, ...(seated ? lower(st, 'calm', 0.012, 0.05) : [])],
  coat: () => [{ g: 'hose' }, { g: 'coat', folds: 'calm', deep: 0.014 }, { g: 'sleeves', grow: 0.012 }],
  suit: (seated, st) => [{ g: 'hose' }, { g: 'coat', folds: 'calm', deep: 0.012, hem: 0.44 }, { g: 'sleeves', grow: 0.013 }, ...(seated ? [] : []), ...(st === 'throne' ? [] : [])],
  cape: () => [{ g: 'cloak', folds: 'toga', deep: 0.03, open: 44, as: 'cloak' }],
  chlamys: () => [{ g: 'fall', to: 1, hem: 0.72, as: 'cloak' }],
  tutu: () => [{ g: 'tunic', folds: 'none', deep: 0, cling: 3, taut: 0.2, hem: 0.84, top: 1, grow: 0.024, as: 'cloak' }, { g: 'skirt', hem: 0.56, folds: 'pleat', deep: 0.022, cling: 0, taut: 0.6, flare: 0.82 }],
  toga: (seated, st) => [{ g: 'robe', folds: 'calm', deep: 0.012, hem: 0.12 }, { g: 'one shoulder', folds: 'toga', deep: 0.03, hem: 0.12, grow: 0.03 }, ...(seated ? lower(st, 'swag', 0.022, 0.08) : [])],
};
const DECK: Readonly<Record<string, readonly Deck[]>> = { deity: ['necklace', 'armlets', 'girdle'], bodhisattva: ['necklace', 'armlets', 'scarf', 'sash'] };

export interface Read { readonly spec: FigureSpec; readonly paints: Paints }

/** Splits a line at blanks. */
export const tokens = (words: string): readonly string[] => words.split(' ').filter((w) => w !== '');

/** Reads a figure's line. `sample` is the colour the work's own picture gives; `seed` tells it from its neighbours. */
export function readFigure(words: string, sample: string | undefined, seed: number): Read {
  const s: Open<Partial<FigureSpec>> = {}, head: Open<Partial<HeadOf>> = {}, build: Open<Build> = {}, arms: Arm[] = [], hold: (Held | null)[] = [], deck: Deck[] = [], dresses: string[] = [], made: Partial<Record<Role, string>> = {};
  let stance: Stance = 'stand', none = false, poly = false;
  const num = (w: string, key: string): number => Number(w.slice(key.length));
  for (const w of tokens(words)) {
    const mark = w[0] ?? '', rest = w.slice(1), word = rest.replaceAll('-', ' ');
    if (STANCES.has(w)) stance = w as Stance;
    else if (mark === '@') head.look = rest as Look;
    else if (mark === '~') head.hair = rest as Hair;
    else if (mark === '^') head.worn = rest as Worn;
    else if (mark === '_') s.base = word as Base;
    else if (mark === '*') s.aura = word as Aura;
    else if (mark === '+') deck.push(...(DECK[rest] ?? [rest as Deck]));
    else if (/^[rl]\d?[:=]/.test(w)) {
      const pair = /^\w(\d)/.exec(w), i = (w.startsWith('r') ? 0 : 1) + 2 * (pair ? Number(pair[1]) - 1 : 0), what = w.slice(w.search(/[:=]/) + 1);
      if (w.includes(':')) arms[i] = ARMS[what] ?? (what as Arm); else hold[i] = what as Held;
    } else if (/^(skin|cloth|cloak|hair|gilt|base|lips|white|dark):/.test(w)) made[w.slice(0, w.indexOf(':')) as Role] = w.slice(w.indexOf(':') + 1);
    else if (DRESS[w]) dresses.push(w);
    else if (w === 'woman') { build.female = true; build.muscle = 0.1; } else if (w === 'child') { build.child = true; build.girth = 1.12; build.muscle = 0; head.size = head.size ?? 1.35; } else if (w === 'youth') build.muscle = 0.45;
    else if (w === 'strong') { build.muscle = 1; build.girth = 1.12; } else if (w === 'stout') { build.belly = 1; build.girth = 1.18; } else if (w === 'thin') { build.girth = 0.78; build.muscle = 0.2; } else if (w === 'soft') build.muscle = 0.1; else if (w === 'full') build.full = 1.6;
    else if (w === 'low' || w === 'shut') head.eyes = w; else if (w === 'long') head.long = true; else if (w === 'curly') head.curl = true;
    else if (w === 'headless') none = true; else if (w === 'bust') s.bust = true; else if (w === 'shod') s.shod = true; else if (w === 'poly') poly = true;
    else if (w.startsWith('sway')) s.sway = num(w, 'sway'); else if (w.startsWith('lean')) s.lean = num(w, 'lean'); else if (w.startsWith('turn')) s.turn = num(w, 'turn'); else if (w.startsWith('wide')) s.wide = num(w, 'wide');
    else if (w.startsWith('cut')) s.cut = num(w, 'cut'); else if (w.startsWith('high')) s.high = num(w, 'high'); else if (w.startsWith('beard')) head.beard = num(w, 'beard'); else if (w.startsWith('age')) head.age = num(w, 'age');
    else if (w.startsWith('worn')) head.broken = num(w, 'worn'); else if (w.startsWith('size')) head.size = num(w, 'size'); else if (w.startsWith('beast:')) head.beast = w.slice(6) as Kind; else if (w.startsWith('nod')) head.tilt = [num(w, 'nod'), head.tilt?.[1] ?? 0, 0]; else if (w.startsWith('look')) head.tilt = [head.tilt?.[0] ?? 0, num(w, 'look'), 0];
    else throw new Error(`No figure word "${w}" in "${words}"`);
  }
  const seated = stance === 'lotus' || stance === 'ease' || stance === 'squat' || stance === 'lounge' || stance === 'recline' || seatOf(stance) > 0, wear = dresses.flatMap((d) => DRESS[d]?.(seated, stance) ?? []);
  const filled = Array.from({ length: Math.max(2, arms.length) }, (_, i): Arm => arms[i] ?? 'down'), skin = made.skin ?? 'wood', main = stuffOf(skin, poly ? undefined : sample, seed);
  const paints: Partial<Record<Role, Paint>> & { skin: Paint } = { skin: main };
  if (poly) Object.assign(paints, { skin: painted('#d8ab88', '#9a7250', 0.55), lips: painted('#a8483c'), white: painted('#e8dfce'), dark: painted('#2c2320'), hair: painted('#4a3020', '#2a1a12'), cloth: painted(dye(seed)), cloak: painted(dye(seed, 1)), gilt: paintOf('gilt'), base: stuffOf('wood', sample, seed) });
  for (const [role, word] of Object.entries(made) as [Role, string][]) if (role !== 'skin' || !poly || word.startsWith('#')) paints[role] = stuffOf(word, role === 'skin' || word === skin ? sample : undefined, seed);
  const spec: FigureSpec = {
    ...s, stance, arms: filled, build, wear, seed, base: s.base ?? (s.bust === true ? 'drum' : 'none'), ...(deck.length > 0 ? { deck } : {}), ...(hold.length > 0 ? { hold: Array.from({ length: filled.length }, (_, i) => hold[i] ?? null) } : {}),
    head: none ? null : { ...head, look: head.look ?? 'plain', hair: head.hair ?? 'short' },
  };
  return { spec, paints };
}
