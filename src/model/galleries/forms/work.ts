/**
 * One work of the numbered galleries for the eye within a few steps, from its line in the table (./table.ts): figures, heads, idols, masks, animals, vessels,
 * furniture and every other thing the galleries show, alone or several together. Each builder makes its own natural shape; `work` stretches the whole to the
 * work's measures. The same line always gives the same bytes. Worker-safe.
 */
import type { FormShape } from '../../../build/forms.js';
import { I3, rotY } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import { beast } from './beast.js';
import type { BeastSpec, Kind, Poise, Stood } from './beast.js';
import { plinth, rock } from './bases.js';
import { Cast } from './cast.js';
import type { Paint } from './cast.js';
import { crown } from './crown.js';
import type { CrownSpec } from './crown.js';
import { figure } from './figure.js';
import type { HeadOf, Paints } from './figure.js';
import type { Hair, Worn } from './hair.js';
import type { Look } from './head.js';
import { idol, mask } from './idol.js';
import type { Coif, IdolSpec, MaskSpec, Plan } from './idol.js';
import { PLAIN_DARK } from './palette.js';
import { readFigure, stuffOf, tokens } from './words.js';

export interface Size { readonly w: number; readonly h: number; readonly d: number }
export interface Told { readonly size: Size; readonly sample?: string; readonly seed: number; /** Under 1 for a crowd: see `Cast`. */ readonly fine?: number; /** What a part inside another is made of when its line does not say. */ readonly of?: Paint; /** Degrees the whole is turned about its upright: an animal shows its side. */ readonly turn?: number; /** A small model of a large thing is built this many times its size, then shrunk. */ readonly grow?: number }

/** A line's words after the first: `key:value` pairs, `name1.5` numbers and plain flags. */
export class Words {
  readonly flags = new Set<string>();
  readonly list: readonly string[];
  private readonly pairs = new Map<string, string>();
  constructor(line: string) {
    this.list = tokens(line);
    for (const w of this.list) { const at = w.indexOf(':'); if (at > 0) this.pairs.set(w.slice(0, at), w.slice(at + 1)); else this.flags.add(w); }
  }
  has(flag: string): boolean { return this.flags.has(flag); }
  of(key: string): string | undefined { return this.pairs.get(key); }
  number(key: string, other: number): number { const v = this.pairs.get(key); return v === undefined ? other : Number(v); }
  /** The first of `among` that is said, else `other`. */
  one<T extends string>(among: readonly T[], other: T): T { return among.find((v) => this.flags.has(v)) ?? other; }
}

export type Maker = (cast: Cast, words: Words, told: Told) => void;

const PLANS: readonly Plan[] = ['heart', 'oval', 'arrow', 'block', 'tiki', 'plate', 'maya', 'cyclades', 'clay', 'slit', 'fern'], COIFS: readonly Coif[] = ['crest', 'tresses', 'bun', 'cap', 'crown', 'horns', 'ringlets', 'plume', 'turban', 'antelope', 'bird', 'mass', 'planks', 'roll', 'flaps', 'fan', 'none'];
/** The paints a line names for a head or a thing: what it is made of, and its parts' own. */
export function paintsOf(words: Words, { sample, seed, of }: Told, main = 'wood'): Paints {
  const role = (key: string): Paint | undefined => { const v = words.of(key); return v === undefined ? undefined : stuffOf(v, v === (words.of('skin') ?? main) ? sample : undefined, seed); };
  const said = words.of('skin'), paints: Record<string, Paint> = { skin: said === undefined && of ? of : stuffOf(said ?? main, sample, seed) };
  for (const key of ['cloth', 'cloak', 'hair', 'gilt', 'base', 'lips', 'white', 'dark']) { const p = role(key); if (p) paints[key] = p; }
  return paints as unknown as Paints;
}

/** A head's line read into what ./crown.ts builds. */
export function headOf(w: Words, told: Told): CrownSpec {
  const at = (mark: string): string | undefined => w.list.find((v) => v.startsWith(mark))?.slice(1), nod = w.number('nod', 0), look = w.number('look', 0), worn = at('^'), beard = w.of('beard');
  const head: HeadOf = {
    look: (at('@') ?? 'plain') as Look, hair: (at('~') ?? 'short') as Hair, ...(worn === undefined ? {} : { worn: worn as Worn }), ...(beard === undefined ? {} : { beard: Number(beard) }), curl: w.has('curly'), long: w.has('long'),
    ...(w.has('low') ? { eyes: 'low' as const } : w.has('shut') ? { eyes: 'shut' as const } : {}), ...(w.of('age') === undefined ? {} : { age: w.number('age', 0) }), ...(w.of('worn') === undefined ? {} : { broken: w.number('worn', 0) }), ...(nod !== 0 || look !== 0 ? { tilt: [nod, look, 0] as V3 } : {}),
  };
  return { head, female: w.has('woman'), child: w.has('youngster'), on: (w.of('on') ?? 'pin') as CrownSpec['on'], ...(w.of('high') === undefined ? {} : { high: w.number('high', 0.2) }), seed: told.seed };
}

const MAKERS: Record<string, Maker> = {
  idol: (cast, w, told) => {
    const s: IdolSpec = {
      plan: w.one(PLANS, 'oval'), coif: w.one(COIFS, 'none'), legs: w.one(['bent', 'straight', 'seated', 'cross', 'kneel', 'squat'] as const, w.has('legless') || w.has('bust') ? 'none' : 'bent'), arms: w.has('bust') ? 'none' : (w.of('arms') ?? 'belly') as IdolSpec['arms'], bust: w.has('bust'), female: w.has('woman'),
      head: w.number('head', 0.27), girth: w.number('girth', 1), scars: w.has('scars'), beard: w.has('beard'), child: w.has('child'), base: (w.of('stands') ?? 'none') as NonNullable<IdolSpec['base']>, seed: told.seed,
    };
    cast.use(paintsOf(w, told).skin);
    idol(cast, s, 1);
  },
  mask: (cast, w, told) => {
    const s: MaskSpec = { plan: w.one(PLANS, 'oval'), coif: w.one(COIFS, 'none'), beard: (w.of('beard') ?? 'none') as NonNullable<MaskSpec['beard']>, stripes: w.has('stripes'), stand: !w.has('wall'), seed: told.seed };
    cast.use(paintsOf(w, told).skin);
    mask(cast, s, 1);
  },
  head: (cast, w, told) => {
    const s = headOf(w, told), paints = paintsOf(w, told, 'marble');
    cast.use(paints.skin);
    crown(cast, s, paints.base || s.on === 'herm' ? paints : { ...paints, base: PLAIN_DARK }, told.size.h);
  },
  beast: (cast, w, told) => { seatOn(cast, w, told); },
  slab: (cast, w, told) => { cast.as(paintsOf(w, told, 'marble').skin, () => { plinth(cast, w.number('w', 0.6), w.number('h', 0.06), w.number('d', 0.4), !w.has('moulded')); }); },
  rock: (cast, w, told) => { cast.as(paintsOf(w, told, 'marble').skin, () => { rock(cast, w.number('w', 0.6), w.number('h', 0.4), w.number('d', 0.4), told.seed); }); },
};

function seatOn(cast: Cast, w: Words, told: Told): Stood {
  const kinds: readonly Kind[] = ['horse', 'lion', 'lioness', 'cat', 'dog', 'bull', 'buffalo', 'boar', 'deer', 'goat', 'ram', 'elephant', 'hippo', 'monkey', 'baboon', 'jackal', 'leopard', 'camel', 'mule', 'fantastic'], poises: readonly Poise[] = ['stand', 'walk', 'trot', 'rear', 'sit', 'lie', 'graze', 'drink'], p = paintsOf(w, told, 'bronze');
  const s: BeastSpec = { kind: w.one(kinds, 'horse'), poise: w.one(poises, 'stand'), look: w.number('look', 0), saddle: w.has('saddle'), mouth: w.has('mouth'), headless: w.has('headless'), bare: w.has('bare'), marsh: w.has('marsh'), seed: told.seed };
  cast.use(p.skin);
  return beast(cast, s, Math.max(0.7, Math.min(1, 0.6 + told.size.h)) * cast.fine, { ...(p.hair ? { mane: p.hair } : {}), ...(p.dark ? { dark: p.dark } : {}), ...(p.white ? { horn: p.white } : {}), ...(p.cloth ? { cloth: p.cloth } : {}) });
}

/** What a line of parts builds inside another maker, such as the figure on a plaque. */
export const inner = (cast: Cast, line: string, told: Told): void => { part(cast, line, { ...told, of: cast.paint }, false, null); };

/** Adds builders of things; each family's file calls it once. */
export function teach(makers: Readonly<Record<string, Maker>>): void { Object.assign(MAKERS, makers); }

/** A king's head on a lion's neck: a head is drawn in millimetres, an animal in metres, and a sphinx's head is large for its body. Its scale, how far over the neck's end and how far before it. */
const SPHINX = [0.00142, 0.13, 0.03] as const;

/** Builds one part: its first word names its builder; a line that starts with a stance is a figure's. */
function part(cast: Cast, line: string, told: Told, alone: boolean, mount: Stood | null): Stood | null {
  const first = line.slice(0, line.includes(' ') ? line.indexOf(' ') : line.length), rest = line.slice(first.length + 1);
  if (first === 'beast') return seatOn(cast, new Words(rest), told);
  const make = MAKERS[first];
  if (first === 'head' && mount && rest.includes('on:beast')) { cast.put([mount.crown[0], mount.crown[1] + SPHINX[1], mount.crown[2] + SPHINX[2]], I3, SPHINX[0], () => { crown(cast, headOf(new Words(rest.replace('on:beast', 'on:none')), told), paintsOf(new Words(rest), told, 'marble'), 0.2); }); return null; }
  if (make) { make(cast, new Words(rest), told); return null; }
  const read = readFigure(line, told.sample, told.seed), { spec } = read, paints = told.of && !line.includes('skin:') ? { ...read.paints, skin: told.of } : read.paints;
  cast.use(paints.skin);
  // Alone, its base and what shines behind it take up the work's own measures.
  const { w, h, d } = alone ? told.size : { w: 0.62, h: 1.75, d: 0.5 }, build = (): void => { figure(cast, spec, paints, w, h, d); };
  if (mount && spec.stance === 'ride') cast.put([mount.back[0], mount.back[1] - 0.4, mount.back[2]], I3, 0.62, build);
  else build();
  return null;
}

/** The whole work in its own natural measures. Parts are parted by ` || `; `@@x,y,z,turn,scale,flat` at a part's end says where it goes; `flat` presses it into relief. */
export function assemble(line: string, told: Told): Cast {
  const cast = new Cast(PLAIN_DARK, told.fine), parts = line.split(' || '), { turn: round = 0, size: { w, h, d }, grow = 1 } = told, across = Math.abs(round) === 90;
  // What a turned work says of its own width is its depth in the room.
  const own: Told = across || grow !== 1 ? { ...told, size: { w: grow * (across ? d : w), h: grow * h, d: grow * (across ? w : d) } } : told;
  let mount: Stood | null = null;
  cast.put([0, 0, 0], rotY(round), 1, () => {
    parts.forEach((p, i) => {
      const at = p.indexOf('@@'), words = at < 0 ? p : p.slice(0, at).trimEnd(), [x = 0, y = 0, z = 0, turn = 0, scale = 1, flat = 1] = at < 0 ? [] : p.slice(at + 2).split(',').map(Number);
      cast.put([x, y, z], rotY(turn), [scale, scale, scale * flat], () => { mount = part(cast, words, { ...own, seed: told.seed + 101 * i }, parts.length === 1, mount) ?? mount; });
    });
  });
  return cast;
}

/** The work at its own size, as the detail layer draws it. */
export function work(line: string, told: Told): FormShape {
  return assemble(line, told).shape(told.size.w, told.size.h, told.size.d, told.seed);
}

/** The measures the work comes out at before it is fitted, metres: the table's generator settles its size from them. */
export function natural(line: string, told: Told): Size {
  const { min, max } = assemble(line, told).bounds();
  return { w: max[0] - min[0], h: max[1] - min[1], d: max[2] - min[2] };
}
