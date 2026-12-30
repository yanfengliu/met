/**
 * The museum's visitors one by one, with whom they came. Nobody here is anyone: who came with whom is a choice, after photographs of the hall and the steps (P1 and P2 in docs/research/interior-images.md,
 * 31 in docs/research/exterior-images.md), and what each looks like and wears is drawn by weight from ./wardrobe-of.ts, always the same, so that no two on one floor share face, hair and clothes.
 * Whoever sits, on the steps or on a bench, wears trousers or shorts and no long coat; on the steps they carry nothing on the back or the hip.
 */
import { Dice } from '../sim/dice.js';
import type { Habit, Party } from '../sim/group.js';
import { dress, frameOf } from './dress.js';
import type { BuildName, Colour, Wearing } from './dress.js';
import { FACES } from './faces.js';
import type { Guise } from './guise.js';
import { BAGS, DRESSED, DRESSES, LOWS, OVERS, SHOES, SHORTS, SKIRTS, TOPS } from './wardrobe-of.js';
import type { Choice } from './wardrobe-of.js';

/** Who came together: m a man, w a woman, e and l an old man and an old woman, c a child. */
const OUTSIDE: readonly (readonly [Habit, string])[] = [
  ['sit', 'mw wwm ww el m wmm wc w mw wwm ww mm mwc m wwmm lw mw w wwm mw'],
  ['climb', 'el w mw wcc m mw mwm'],
  ['visit', 'mw w wm m ww mwc el m w mw'],
  ['plaza', 'ww m mw mwc w el wm m'],
  ['pass', 'm mw w mc m w ww m'],
];
const HALL: readonly (readonly [Habit, string])[] = [
  ['staff', 'm w'],
  ['desk', 'w mw e w mm'],
  ['ticket', 'mw w m'],
  ['bench', 'el w mw'],
  ['talk', 'mww mwmw elw mw wwm'],
  ['look', 'm wm mc w ww m wm w el mwc w m mw'],
  ['cross', 'mw le w wc mm m wm'],
];
type Who = 'm' | 'w' | 'e' | 'l' | 'c';

type Skin = Wearing['head'][1];
type Hair = Wearing['head'][3];
const SKINS: readonly (readonly [number, Skin])[] = [[15, 'pale'], [30, 'fair'], [18, 'warm'], [13, 'olive'], [9, 'tan'], [7, 'brown'], [5, 'deep'], [3, 'dark']];
const LIGHT_HAIR: readonly (readonly [number, Hair])[] = [[30, 'brown'], [26, 'dark'], [16, 'chestnut'], [12, 'sand'], [8, 'blond'], [4, 'red'], [4, 'grey']], DARK_HAIR: readonly (readonly [number, Hair])[] = [[60, 'black'], [40, 'dark']];
const CUTS: Readonly<Record<Who, readonly (readonly [number, Wearing['head'][2]])[]>> = {
  m: [[30, 'parted'], [28, 'crew'], [18, 'tousled'], [14, 'pressed'], [10, 'curls']], w: [[24, 'long'], [20, 'bob'], [20, 'ponytail'], [16, 'wavy'], [14, 'bun'], [6, 'pixie']],
  e: [[1, 'ring'], [1.4, 'parted']], l: [[4, 'bob'], [3, 'pixie'], [2, 'bun']], c: [[1, 'mop'], [1, 'plaits']],
};
const BUILDS: Readonly<Record<'man' | 'woman', readonly (readonly [number, BuildName])[]>> = {
  man: [[22, 'slim'], [36, 'medium'], [18, 'sturdy'], [13, 'stout'], [11, 'round']], woman: [[24, 'slim'], [40, 'medium'], [24, 'round'], [6, 'sturdy'], [6, 'stout']],
};
/** Heights of adults: the middle and the spread, metres. */
const TALL: Readonly<Record<Exclude<Who, 'c'>, readonly [number, number]>> = { m: [1.765, 0.075], w: [1.635, 0.068], e: [1.71, 0.055], l: [1.585, 0.05] };

/** Coats that are carried. */
const COATS: readonly (readonly [number, Colour])[] = [[34, 'black'], [20, 'navy'], [14, 'charcoal'], [14, 'khaki'], [10, 'olive'], [8, 'grey']];
const PALE: readonly string[] = ['white', 'cream', 'beige', 'sky', 'stone', 'pink', 'yellow'];

function draw<T>(list: readonly (readonly [number, T])[], dice: Dice): T {
  let sum = list.reduce((a, [w]) => a + w, 0) * dice.next();
  const last = list[list.length - 1];
  if (last === undefined) throw new Error('Nothing to draw from');
  return (list.find(([w]) => (sum -= w) < 0) ?? last)[1];
}
/** A garment with its colours. */
function pick<T extends string, C extends string>(list: readonly Choice<T, C>[], dice: Dice): readonly [T, C, Colour?] {
  const [garment, colours] = draw(list.map(([w, g, c]) => [w, [g, c] as const] as const), dice), c = dice.pick(colours);
  return typeof c === 'string' ? [garment, c] : [garment, c[0], c[1]];
}

/** Under a hat hair lies close; what stands off the head would come through its cloth. */
function covered([face, skin, cut, tone]: Wearing['head']): Wearing['head'] {
  // A closed brim covers the tie at the back of the head. Let long hair fall loose.
  const loose = cut === 'ponytail' ? 'long' : cut === 'pixie' || cut === 'bun' ? 'bob' : cut;
  return [face, skin, face === 'round' || face === 'dame' ? loose : cut === 'crew' ? cut : 'pressed', tone];
}

/** Someone dressed for `habit`. */
function someone(who: Who, habit: Habit, dice: Dice): Wearing {
  const sits = habit === 'sit', out = sits || ['plaza', 'climb', 'visit', 'pass'].includes(habit), woman = who === 'w' || who === 'l', kind = woman ? 'woman' : 'man', old = who === 'e' || who === 'l';
  const hair = draw(CUTS[who], dice), skin = draw(SKINS, dice), pale = skin === 'pale' || skin === 'fair' || (skin === 'olive' && dice.chance(0.4));
  // Curls belong to the darker heads here, as the only style of short ones.
  const cut = who === 'm' && (skin === 'deep' || skin === 'dark') ? dice.pick(['curls', 'crew'] as const) : hair, tone = old ? dice.pick(['silver', 'grey', 'white', 'grey'] as const) : draw(pale ? LIGHT_HAIR : DARK_HAIR, dice);
  const face = who === 'c' ? 'child' : who === 'l' ? 'dame' : who === 'e' ? (cut === 'ring' ? 'elder' : 'senior') : woman ? dice.pick(['soft', 'fine', 'round'] as const) : dice.pick(['even', 'bearded', 'broad'] as const);
  const [middle, spread] = who === 'c' ? [1.26, 0.08] : TALL[who], bell = dice.next() + dice.next() + dice.next() - 1.5, tall = Math.round(100 * Math.min(1.95, Math.max(who === 'c' ? 1.12 : 1.5, middle + 2 * spread * bell))) / 100;
  const head = [face, skin, cut, tone] as const, build = who === 'c' ? {} : { build: draw(BUILDS[kind], dice) };
  if (who === 'c') {
    const low = dice.chance(0.35) ? pick([SHORTS], dice) : pick([[1, 'jeansM', ['indigo', 'mid', 'light']]], dice);
    return { head, tall, top: pick([[3, 'teeM', ['red', 'yellow', 'navy', 'white', 'teal', 'grey']], [3, 'teeM.stripes', [['white', 'navy'], ['white', 'red'], ['grey', 'navy']]], [2, 'hoodieM', ['navy', 'red', 'grey', 'green']]], dice), low: [low[0], low[1]], shoes: ['sneaker', dice.pick(['white', 'navy', 'red', 'grey', 'black'] as const)] };
  }
  const extra: { -readonly [K in 'glasses' | 'hat' | 'held' | 'coat' | 'bag' | 'hangs']?: NonNullable<Wearing[K]> } = {};
  if (dice.chance(old ? 0.55 : 0.17)) extra.glasses = woman ? dice.pick(['round', 'clear'] as const) : 'clear';
  else if (out && dice.chance(0.17)) extra.glasses = 'dark';
  if (habit === 'staff') return { head, tall, ...build, top: [woman ? 'knitW' : 'sweatM', 'navy'], low: woman ? ['jeansW', 'black'] : ['chinosM', 'charcoal'], shoes: woman ? ['loafer', 'black'] : ['derby', 'black'], hangs: 'lanyard' };
  if (!sits && dice.chance(woman ? 0.5 : 0.36)) extra.bag = pick(BAGS[kind], dice).slice(0, 2) as unknown as NonNullable<Wearing['bag']>;
  if (!out && habit !== 'bench' && (extra.bag === undefined || extra.bag[0] === 'backpack') && dice.chance(0.2)) Object.assign(extra, { held: 'coat', coat: draw(COATS, dice) });
  else if (extra.bag === undefined || extra.bag[0] === 'across') {
    const held = dice.next();
    if (held < 0.34) extra.held = 'phone';
    else if (held < (habit === 'look' || habit === 'desk' ? 0.5 : 0.4)) extra.held = 'map';
    else if (held < 0.47 && out && !sits && !woman) extra.held = 'cup';
    else if (held < 0.55 && !sits && !woman && extra.bag === undefined) extra.hangs = 'camera';
  }
  if (face === 'bearded' || face === 'broad' ? dice.chance(0.2) : face === 'round' ? dice.chance(out ? 0.12 : 0) : face === 'dame' ? dice.chance(out ? 0.3 : 0) : false) extra.hat = [face === 'round' ? 'bucket' : face === 'dame' ? 'sun' : 'cap', dice.pick(face === 'dame' || face === 'round' ? (['beige', 'cream', 'navy'] as const) : (['black', 'navy', 'olive', 'charcoal'] as const))];
  const skirt = woman && !sits && dice.chance(0.16), shorts = !woman && out && dice.chance(0.13), shoes = pick(shorts ? SHOES.man.slice(0, 2) : SHOES[kind], dice), worn = { head: extra.hat === undefined ? head : covered(head), tall, ...build, shoes: [shoes[0], shoes[1]] as const, ...extra };
  if (woman && !sits && dice.chance(DRESSED)) return { ...worn, top: pick(DRESSES, dice) };
  const low = pick(skirt ? SKIRTS : shorts ? [SHORTS] : LOWS[kind], dice), { often, list, under } = OVERS[kind];
  const over = !shorts && dice.chance(often), another = (): Wearing['top'] => pick(over ? under : TOPS[kind], dice), first = another();
  // In the hall fewer wear something pale on top than in the sun.
  const top = skirt && !over ? pick<Wearing['top'][0], Wearing['top'][1]>([[1, 'tuckedW', ['white', 'black', 'navy', 'cream', 'rust']], [1, 'tuckedW.stripes', [['white', 'navy']]]], dice) : !out && !over && PALE.includes(first[1]) && dice.chance(0.55) ? another() : first;
  const coat = over ? pick(list, dice) : undefined;
  // A long coat is cut for trousers: a skirt would come through it.
  return { ...worn, top, ...(coat === undefined ? {} : { over: coat }), low: coat?.[0] === 'trenchW' && skirt ? ['wideW', 'black'] : [low[0], low[1]] };
}

/** The same person for a seat: a skirt, a dress or a long coat would have to lie down on the lap and the tread, and the cloth here only swings. No dice are thrown for it, so nobody else changes. */
function seated(w: Wearing): Wearing {
  if (w.over?.[0] === 'trenchW') return { ...w, over: ['jacketW', w.over[1]] };
  if (w.low === undefined) return { ...w, top: ['knitW', w.top[1]], low: ['wideW', 'black'] };
  return SKIRTS.some(([, skirt]) => skirt === w.low?.[0]) ? { ...w, low: ['wideW', w.low[1] === 'black' ? 'navy' : 'black'] } : w;
}

/** Whoever wears a coat does not carry another. No dice are thrown for this either. */
function oneCoat(w: Wearing): Wearing {
  const { held, coat, ...rest } = w;
  return held === 'coat' && coat !== undefined && w.over !== undefined ? rest : w;
}

/** What one sees first: face, hair, each piece of clothing with its colour, and a hat. */
const looks = (w: Wearing): readonly string[] => [w.head[0], `${w.head[2]} ${w.head[3]}`, (w.over ?? w.top).join(' '), w.low?.join(' ') ?? '', w.hat?.join(' ') ?? ''];
/** Whether two would pass for doubles: the same clothes, or all but one of the first four. */
const alike = (a: readonly string[], b: readonly string[]): boolean => (a[2] === b[2] && a[3] === b[3]) || [0, 1, 2, 3].filter((k) => a[k] === b[k]).length > 2;
/** Colours that look the same from across a street, by the name of the one they pass for. */
const SAME: Readonly<Partial<Record<string, string>>> = { khaki: 'beige', stone: 'beige', cream: 'beige', yellow: 'beige', charcoal: 'black', cobalt: 'navy' };
const shade = (top: string): string => SAME[top.split(' ')[1] ?? ''] ?? top.split(' ')[1] ?? '';
/** Whether there are enough like this one on their floor: a double, somebody of their own party in a top of the same shade, one of the last six people in it (two for black), or three others in the very same. */
const enough = (a: readonly string[], seen: readonly (readonly string[])[], party: number): boolean => {
  const [, , top = ''] = a, own = shade(top), like = (last: number): number => (last === 0 ? 0 : seen.slice(-last).filter((b) => shade(b[2] ?? '') === own).length);
  return seen.some((b) => alike(a, b)) || like(party) > 0 || like(6) > (own === 'black' ? 1 : 0) || seen.filter((b) => top === b[2]).length > 2;
};

export interface Member {
  readonly wearing: Wearing;
  readonly guise: Guise;
  readonly habit: Habit;
}

/** People in a group are seen side by side. Separate their profiles even
 * when the camera cannot see their different clothes. */
function beside(w: Wearing, own: readonly Member[], queue: readonly Member[]): Wearing {
  if (w.hat !== undefined) return w;
  const [face, skin, cut, tone] = w.head;
  // In bright light the profiles of two silver heads can run together.
  if (face === 'dame' && w.glasses === undefined && own.some(({ wearing: b, habit }) =>
    (habit === 'sit' || habit === 'bench') && b.head[0] === 'elder' && b.glasses === undefined
  )) return { ...w, glasses: 'round' };
  if (FACES[face].face.age > 0.5 || face === 'child') return w;
  const woman = FACES[face].figure === 'woman', short = woman ? 'pixie' : 'crew';
  const styles = own.map(({ wearing }) => wearing.head);
  // Give uncovered faces of the same shape a different jaw and hairline.
  if (w.glasses === undefined && styles.some(([f]) => f === face)) {
    const other = woman ? (face === 'round' ? 'fine' : 'round') : (face === 'broad' ? 'even' : 'broad');
    return { ...w, head: [other, skin, short, tone] };
  }
  // At the desk two people with the same tote also hold their arm alike.
  if (w.bag?.[0] === 'tote' && queue.some(({ wearing: b }) => b.bag?.[0] === 'tote' && tone === b.head[3])) {
    return { ...w, head: [face, skin, short, tone] };
  }
  if (!styles.some(([, , style]) => style === cut)) return w;
  const style = woman ? cut === 'bun' && w.bag?.[0] !== 'backpack' ? 'long' : 'pixie' : cut === 'crew' ? 'tousled' : 'crew';
  return { ...w, head: [face, skin, style, tone] };
}

/** Vary the breadth and length of a skull independently of stature. Table 8 of the NIOSH head survey
 * (docs/research/people.md) puts each spread near four percent. Part comes from the portrait and
 * height already. Keep the full hat, ears, hair and glasses with the face at every distance. */
function portrait(g: Guise, faces: Dice): Guise {
  if (g.face === 'child') return g;
  const woman = FACES[g.face].figure === 'woman';
  const breadth = faces.next() + faces.next() - 1;
  const length = 0.21 * breadth + faces.next() + faces.next() - 1;
  const skull = [(woman ? 1.027 : 0.991) + 0.075 * breadth, (woman ? 1.016 : 1.005) + 0.08 * length] as const;
  return { ...g, build: { ...g.build, skull } };
}

/** Everyone in the order the crowd numbers them, and the groups they came in. The same people every day: a seed only changes where they go. */
export function company(): { readonly members: readonly Member[]; readonly parties: readonly Party[] } {
  const members: Member[] = [], parties: Party[] = [], dice = new Dice(1870), wear = new Dice(1880), faces = new Dice(1938);
  for (const floor of [OUTSIDE, HALL]) {
    const seen: (readonly string[])[] = [], heads = new Set<string>();
    for (const [habit, list] of floor)
      for (const party of list.split(' '))
        parties.push({ habit, members: Array.from(party, (who, k) => {
          let wearing = someone(who as Who, habit, dice);
          for (let i = 0; i < 60 && habit !== 'staff' && enough(looks(wearing), seen, k); i++) wearing = someone(who as Who, habit, dice);
          wearing = oneCoat(habit === 'sit' || habit === 'bench' ? seated(wearing) : wearing);
          // The same hat over the same top makes a double too, for from behind one sees little else.
          const { hat } = wearing, [, , top, , own] = looks(wearing);
          if (hat !== undefined && seen.some((b) => b[2] === top && b[4] === own)) wearing = { ...wearing, hat: [hat[0], hat[1] === 'black' ? 'navy' : 'black'] };
          // In the shade even different colours of hair can look alike above the same face. Vary the outline while there is a spare cut.
          const [face, skin, cut, tone] = wearing.head, key = (style: string): string => `${face} ${skin} ${style}`;
          if (hat === undefined && heads.has(key(cut)) && (who === 'm' || who === 'w')) {
            for (const [, style] of CUTS[who]) {
              if (heads.has(key(style))) continue;
              const change: Wearing = { ...wearing, head: [face, skin, style, tone] }, look = looks(change);
              if (seen.some((b) => alike(look, b))) continue;
              wearing = change;
              break;
            }
          }
          // Keep long ends clear of both padded straps and the loop at the nape.
          // Tie them up unless a brim needs a shorter cut underneath.
          const chosen = wearing.head[2];
          if (wearing.bag?.[0] === 'backpack' && (chosen === 'wavy' || chosen === 'long' || chosen === 'ponytail')) {
            wearing = { ...wearing, head: [face, skin, hat === undefined ? 'bun' : 'bob', tone] };
          }
          if (hat === undefined) heads.add(key(wearing.head[2]));
          seen.push(looks(wearing));
          // Keep the original draw in the history. A change of style here must not recast the floor.
          if (k > 0 || habit === 'desk') wearing = beside(wearing, members.slice(members.length - k), habit === 'desk' ? members.slice(-2) : []);
          const guise = portrait(dress(wearing, dice, wear, habit === 'ticket' && k === 0), faces), old = FACES[wearing.head[0]].face.age > 0.5;
          members.push({ wearing, guise, habit });
          // People hurry along the avenue and stroll in the hall.
          return frameOf(wearing, guise, dice.range(1.1, 1.36) * (old ? 0.84 : 1) * (habit === 'pass' ? 1.08 : ['cross', 'look', 'talk', 'desk', 'ticket'].includes(habit) ? 0.92 : 1));
        }) });
  }
  return { members, parties };
}
