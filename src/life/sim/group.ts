/** People who came together: how they walk side by side, take turns to talk, and what each of them turns to next. */
import type { Dice } from './dice.js';
import { begin } from './manners.js';
import { wrap } from './person.js';
import type { Act, Frame, Person } from './person.js';
import type { Seat, Spot } from './plan.js';
import { BEHIND, BESIDE, STEP } from './walkers.js';

/** What a group keeps doing: sitting on the steps, standing about the plaza, going up to the landing and down, passing along the avenue, going into the museum and out again; crossing the hall, looking round it, talking, waiting at the desk, working there, buying a ticket at a machine, sitting on a bench. */
export type Habit = 'sit' | 'plaza' | 'climb' | 'pass' | 'visit' | 'cross' | 'look' | 'talk' | 'desk' | 'staff' | 'ticket' | 'bench';

export interface Party {
  readonly habit: Habit;
  readonly members: readonly Frame[];
}

export interface Group {
  readonly id: number;
  readonly habit: Habit;
  readonly members: readonly Person[];
  state: 'going' | 'there' | 'sitting' | 'line';
  /** Seconds until the group moves on. */
  until: number;
  spot: Spot | undefined;
  seats: readonly Seat[] | undefined;
  /** Which way a passer-by goes. */
  way: number;
  /** Whose turn it is to talk, and for how long. */
  word: number;
  wordFor: number;
}

/** People who came together keep level with each other. */
export function together(g: Group, ticks: number): void {
  if (g.members.length < 2) return;
  let far = 0, slow = Infinity;
  for (const p of g.members) {
    far += p.going ? p.left : 0;
    slow = Math.min(slow, p.speed);
  }
  far /= g.members.length;
  const n = g.members.length;
  g.members.forEach((p, i) => {
    if (!p.going || !Number.isFinite(far)) return;
    p.hurry = (slow / p.speed) * (1 + Math.max(-0.3, Math.min(0.28, (p.left - far) * 0.3)));
    if (p.left < 2) return;
    // Side by side: each has a place across the way.
    let mean = 0;
    const ax = Math.cos(p.way), az = -Math.sin(p.way);
    for (const q of g.members) mean += (q.x * ax + q.z * az) / n;
    const off = Math.max(-0.5, Math.min(0.5, (i - (n - 1) / 2) * 0.72 + mean - (p.x * ax + p.z * az)));
    p.ux += ax * off * 1.4 * STEP;
    p.uz += az * off * 1.4 * STEP;
    // Now and then a word on the way.
    p.who = Math.floor((ticks * STEP + g.id * 3.7 + i * 1.9) / 3.1) % 3 === 0 ? g.members[(i + 1) % n]?.id ?? -1 : -1;
  });
}

/** Choose before anyone draws a new act, to keep the order of the dice. */
export function chooseSpeaker(g: Group, dice: Dice): void {
  if (g.members.length < 2) return;
  g.wordFor -= STEP;
  if (g.wordFor <= 0) {
    g.word = (g.word + 1 + dice.below(g.members.length - 1)) % g.members.length;
    g.wordFor = dice.range(2.5, 9);
  }
}

/** Find the next speaker or, given a speaker, someone to answer. Folded arms hold the listening pose. */
function engaged(members: Group['members'], start: number, speaker?: Person): Person | undefined {
  let quiet: Person | undefined;
  for (let j = 0; j < members.length; j++) {
    const p = members[(start + j) % members.length];
    if (!p || p === speaker || p.act !== 'talk') continue;
    if (speaker || p.arms !== 'folded') return p;
    quiet ??= p;
  }
  return quiet;
}

/** Aim after the acts have changed. Even another stretch of talking starts with a fresh choice of pose. */
export function talk(g: Group): void {
  const { members, word, wordFor } = g, n = members.length;
  if (n < 2) return;
  // Friends stood in a conversation can carry on with each other while one looks away.
  // Keep the timed turn. Someone returning to the conversation can take it back.
  const offset = 1 + Math.floor(wordFor / 1.8) % (n - 1);
  let speaker = members[word], listener = members[(word + offset) % n];
  if (n > 2 && g.state === 'there' && g.spot?.use === 'talk' && members.some((p) => p.act !== 'talk')) {
    const speaking = engaged(members, word), listening = engaged(members, word + offset, speaking);
    if (speaking && listening) {
      speaker = speaking;
      listener = listening;
    }
  }
  for (const p of members) {
    p.talking = p === speaker && p.act === 'talk';
    if (p.act === 'talk') p.who = (p === speaker ? listener : speaker)?.id ?? -1;
  }
}

/** Sights that can be looked at without throwing the head back: at most 41 degrees up. Someone under a dome looks at the next one. */
export function easy(p: Person, sees: Spot['see']): Spot['see'] {
  const low = sees.filter(([x, y, z]) => y - p.eye < 0.87 * Math.hypot(x - p.x, z - p.z));
  return low.length > 0 ? low : sees;
}

/** How often a grown-up who turns to something new beside a child goes down on one knee to it. */
const KNEELS = 0.6;
/** The child of the group that `p` could speak to on one knee: it stands close by, nobody else kneels to it, and nobody of the group is where the foot goes that stays behind. */
export function childBy(g: Group, p: Person): Person | undefined {
  if (p.height < SMALL || g.members.some((q) => q.settled)) return undefined;
  return g.members.find((child) => {
    const x = child.x - p.x, z = child.z - p.z, far = Math.hypot(x, z);
    return child.height < SMALL && !child.going && Math.abs(far - 0.85) < 0.25 && !g.members.some((q) => q !== p && q !== child && Math.hypot(q.x - p.x + (x / far) * BEHIND, q.z - p.z + (z / far) * BEHIND) < BESIDE);
  });
}
/** Shorter than this is a child, metres. */
const SMALL = 1.4;

export function nextAct(g: Group, p: Person, first: boolean, sights: Spot['see'], dice: Dice): void {
  const use = g.spot?.use, group = g.members.length > 1, sat = p.sit > 0;
  let act: Act;
  if (g.habit === 'staff') act = 'serve';
  else if (use === 'portrait') act = g.members[0] === p ? 'photo' : 'pose';
  else if (use === 'talk' && group) act = dice.chance(0.86) ? 'talk' : 'phone';
  else if (use === 'ticket') act = g.members[0] === p ? (dice.chance(0.75) ? 'touch' : 'look') : dice.chance(0.6) ? 'look' : 'talk';
  else if (use === 'counter') act = g.members[0] === p ? (dice.chance(0.7) ? 'talk' : 'look') : 'look';
  else if (sat) act = group ? dice.pick(['talk', 'talk', 'look', 'rest', 'phone'] as const) : dice.pick(['look', 'rest', 'phone', 'phone', 'map'] as const);
  else if (use === 'map') act = g.members[0] === p ? (p.can('map') ? 'map' : 'phone') : group ? 'talk' : 'look';
  else act = dice.pick(p.can('photo') ? (['look', 'look', 'photo', group ? 'talk' : 'phone', 'look'] as const) : (['look', 'rest', group ? 'talk' : 'look'] as const));
  if (act === 'phone' && !p.can('phone')) act = 'look';
  if (act === 'map' && !p.can('map')) act = 'rest';
  if ((act === 'photo' && !p.can('photo')) || (act === 'touch' && !p.can('touch'))) act = 'look';
  begin(p, act, dice, g.members);
  p.talking = false;
  p.who = -1;
  const child = !first && p.can('kneel') && !sat && use !== 'ticket' && use !== 'counter' ? childBy(g, p) : undefined;
  if (child !== undefined && dice.chance(KNEELS)) {
    begin(p, 'kneel', dice);
    p.see = undefined;
    p.who = child.id;
    p.face = Math.atan2(child.x - p.x, child.z - p.z);
    begin(child, 'look', dice, g.members);
    child.see = undefined;
    child.who = p.id;
    child.until = p.until + 2;
    return;
  }
  const sees = easy(p, g.spot?.see ?? sights);
  p.see = act === 'look' || act === 'photo' || act === 'touch' || (act === 'talk' && !group) ? dice.pick(sees) : undefined;
  // At a machine or a counter one faces what one deals with.
  if (use === 'ticket' || use === 'counter') return;
  if (act === 'pose' || (act === 'photo' && use === 'portrait')) p.who = g.members[g.members[0] === p ? 1 : 0]?.id ?? -1;
  else if (act === 'photo' && p.see !== undefined && !first && !sat) p.face = Math.atan2(p.see[0] - p.x, p.see[2] - p.z);
  // Whoever looks far to the side turns that way with the whole body.
  if (act === 'look' && !sat && !group && p.see !== undefined) {
    const to = Math.atan2(p.see[0] - p.x, p.see[2] - p.z), off = wrap(to - p.face);
    if (Math.abs(off) > 0.8) p.face = wrap(to - Math.sign(off) * 0.45);
  }
}
