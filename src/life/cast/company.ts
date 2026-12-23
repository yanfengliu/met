/**
 * The museum's visitors one by one, with whom they came. Late spring in New York: mostly denim, navy, white, grey, beige and black, with clear accents.
 * Nobody here is anyone. How people dress and stand together was looked at in photographs of the hall and the steps (P1 and P2 in docs/research/interior-images.md, 5 in docs/research/exterior-images.md); who wears what is a choice, made so that no two on one floor share face, hair and clothes.
 * Who sits on the steps carries nothing on the back or the hip and wears trousers or shorts.
 */
import { Dice } from '../sim/dice.js';
import type { Habit, Party } from '../sim/group.js';
import { dress, frameOf } from './dress.js';
import type { Wearing } from './dress.js';
import type { Guise } from './guise.js';

type Group = readonly [Habit, ...Wearing[]];

const OUTSIDE: readonly Group[] = [
  ['sit',
    { head: ['even', 'fair', 'parted', 'brown'], tall: 1.8, top: ['shirtM.checks', 'white', 'cobalt'], low: ['chinosM', 'khaki'], shoes: ['sneaker', 'white'] },
    { head: ['soft', 'fair', 'ponytail', 'sand'], tall: 1.67, top: ['teeW.stripes', 'white', 'red'], low: ['jeansW', 'mid'], shoes: ['sneaker', 'white'], held: 'phone' }],
  ['sit',
    { head: ['round', 'warm', 'bob', 'black'], tall: 1.6, top: ['knitW', 'yellow'], low: ['jeansW', 'light'], shoes: ['sneaker', 'white'] },
    { head: ['broad', 'deep', 'crew', 'black'], tall: 1.83, build: 'sturdy', top: ['hoodieM', 'grey'], low: ['jeansM', 'black'], shoes: ['sneaker', 'white'], held: 'phone' },
    { head: ['fine', 'olive', 'wavy', 'chestnut'], tall: 1.7, top: ['underW', 'white'], over: ['jacketW', 'mid'], low: ['wideW', 'black'], shoes: ['sneaker', 'black'] }],
  ['sit', { head: ['elder', 'pale', 'ring', 'silver'], tall: 1.74, build: 'round', top: ['shirtM', 'sky'], low: ['chinosM', 'stone'], shoes: ['loafer', 'brown'], glasses: 'clear', held: 'map' }],
  ['sit',
    { head: ['dame', 'pale', 'pixie', 'silver'], tall: 1.63, top: ['shirtW', 'white'], low: ['wideW', 'navy'], shoes: ['loafer', 'black'] },
    { head: ['dame', 'fair', 'bob', 'grey'], tall: 1.58, build: 'round', top: ['knitW', 'lilac'], low: ['jeansW', 'indigo'], shoes: ['sneaker', 'white'], glasses: 'round' }],
  ['sit',
    { head: ['bearded', 'fair', 'tousled', 'chestnut'], tall: 1.84, top: ['teeM.badge', 'green', 'cream'], low: ['jeansM', 'light'], shoes: ['sneaker', 'white'] },
    { head: ['broad', 'brown', 'curls', 'black'], tall: 1.77, top: ['teeM', 'yellow'], low: ['shortsM', 'navy'], shoes: ['sneaker', 'black'], glasses: 'dark' }],
  ['sit', { head: ['soft', 'brown', 'bun', 'dark'], tall: 1.65, top: ['tuckedW', 'white'], low: ['wideW', 'olive'], shoes: ['sneaker', 'white'], glasses: 'dark', held: 'phone' }],
  ['sit',
    { head: ['soft', 'pale', 'long', 'chestnut'], tall: 1.69, build: 'slim', top: ['knitW.stripes', 'cream', 'navy'], low: ['jeansW', 'mid'], shoes: ['sneaker', 'white'] },
    { head: ['even', 'fair', 'crew', 'blond'], tall: 1.86, top: ['sweatM', 'cobalt'], low: ['chinosM', 'navy'], shoes: ['sneaker', 'white'] },
    { head: ['round', 'warm', 'long', 'black'], tall: 1.62, top: ['shirtW.pinstripes', 'white', 'cobalt'], low: ['jeansW', 'black'], shoes: ['sneaker', 'white'], held: 'phone' }],
  ['sit',
    { head: ['even', 'olive', 'curls', 'dark'], tall: 1.78, build: 'slim', top: ['shirtM', 'white'], low: ['jeansM', 'mid'], shoes: ['sneaker', 'white'] },
    { head: ['fine', 'olive', 'long', 'dark'], tall: 1.68, top: ['teeW', 'pink'], low: ['wideW', 'cream'], shoes: ['sneaker', 'white'], glasses: 'dark' }],
  ['sit', { head: ['bearded', 'tan', 'pressed', 'black'], tall: 1.76, build: 'sturdy', top: ['underM', 'white'], over: ['jacketM', 'olive', 'charcoal'], low: ['jeansM', 'indigo'], shoes: ['boot', 'brown'], hat: ['cap', 'navy'], held: 'phone' }],
  ['sit',
    { head: ['soft', 'fair', 'bob', 'blond'], tall: 1.71, top: ['underW', 'navy'], over: ['jacketW', 'white'], low: ['jeansW', 'light'], shoes: ['sneaker', 'white'] },
    { head: ['broad', 'dark', 'crew', 'black'], tall: 1.85, top: ['shirtM', 'cobalt'], low: ['chinosM', 'stone'], shoes: ['sneaker', 'white'] }],
  ['climb',
    { head: ['senior', 'pale', 'parted', 'white'], tall: 1.77, top: ['shirtM.checks', 'white', 'red'], low: ['chinosM', 'khaki'], shoes: ['derby', 'brown'], hangs: 'camera' },
    { head: ['dame', 'pale', 'bob', 'white'], tall: 1.64, top: ['underW', 'white'], over: ['trenchW', 'khaki'], low: ['jeansW', 'black'], shoes: ['loafer', 'black'] }],
  ['climb', { head: ['fine', 'fair', 'long', 'brown'], tall: 1.72, build: 'slim', top: ['dressW.flowers', 'red', 'cream'], shoes: ['sneaker', 'white'], bag: ['tote', 'cream'], glasses: 'dark' }],
  ['climb',
    { head: ['even', 'warm', 'parted', 'black'], tall: 1.74, top: ['sweatM.badge', 'grey', 'navy'], low: ['jeansM', 'indigo'], shoes: ['sneaker', 'white'], bag: ['backpack', 'navy'], glasses: 'clear' },
    { head: ['round', 'warm', 'ponytail', 'black'], tall: 1.61, top: ['tuckedW.stripes', 'white', 'navy'], low: ['skirtW', 'green'], shoes: ['sneaker', 'white'], held: 'phone' }],
  ['climb', { head: ['broad', 'dark', 'curls', 'black'], tall: 1.8, top: ['teeM', 'red'], low: ['jeansM', 'black'], shoes: ['sneaker', 'white'], bag: ['backpack', 'charcoal'] }],
  ['climb',
    { head: ['soft', 'tan', 'bun', 'black'], tall: 1.66, build: 'round', top: ['teeW.stripes', 'white', 'cobalt'], low: ['jeansW', 'mid'], shoes: ['sneaker', 'white'], bag: ['tote', 'cream'] },
    { head: ['child', 'tan', 'plaits', 'black'], tall: 1.22, top: ['teeM', 'yellow'], low: ['jeansM', 'light'], shoes: ['sneaker', 'pink'] },
    { head: ['child', 'tan', 'mop', 'black'], tall: 1.34, top: ['teeM.stripes', 'white', 'green'], low: ['shortsM', 'navy'], shoes: ['sneaker', 'white'] }],
  ['plaza',
    { head: ['fine', 'brown', 'long', 'black'], tall: 1.69, top: ['underW', 'yellow'], over: ['jacketW', 'light'], low: ['jeansW', 'white'], shoes: ['sneaker', 'white'], held: 'phone' },
    { head: ['round', 'brown', 'wavy', 'dark'], tall: 1.63, top: ['dressW', 'cobalt'], shoes: ['sneaker', 'white'], bag: ['across', 'tan'] }],
  ['plaza', { head: ['bearded', 'fair', 'parted', 'brown'], tall: 1.82, top: ['underM.stripes', 'white', 'navy'], over: ['jacketM', 'navy', 'black'], low: ['chinosM', 'stone'], shoes: ['derby', 'brown'], hangs: 'camera' }],
  ['plaza',
    { head: ['even', 'fair', 'tousled', 'blond'], tall: 1.88, build: 'slim', top: ['teeM.stripes', 'white', 'navy'], low: ['shortsM', 'navy'], shoes: ['sneaker', 'white'], held: 'phone' },
    { head: ['soft', 'fair', 'ponytail', 'blond'], tall: 1.73, top: ['tuckedW', 'pink'], low: ['skirtW', 'navy'], shoes: ['sneaker', 'white'], glasses: 'dark', bag: ['across', 'black'] }],
  ['plaza',
    { head: ['broad', 'fair', 'crew', 'brown'], tall: 1.79, build: 'stout', top: ['shirtM', 'sky'], low: ['jeansM', 'mid'], shoes: ['sneaker', 'grey'], bag: ['backpack', 'red'] },
    { head: ['soft', 'fair', 'wavy', 'brown'], tall: 1.68, top: ['tuckedW', 'white'], low: ['wideW', 'rust'], shoes: ['sneaker', 'white'] },
    { head: ['child', 'fair', 'mop', 'sand'], tall: 1.18, top: ['teeM', 'red'], low: ['shortsM', 'khaki'], shoes: ['sneaker', 'cobalt'] }],
  ['plaza',
    { head: ['even', 'deep', 'crew', 'black'], tall: 1.81, top: ['sweatM', 'green'], low: ['chinosM', 'khaki'], shoes: ['sneaker', 'white'], held: 'cup' },
    { head: ['soft', 'deep', 'bun', 'black'], tall: 1.7, top: ['underW', 'white'], over: ['trenchW', 'beige'], low: ['jeansW', 'black'], shoes: ['boot', 'black'] }],
  ['plaza', { head: ['round', 'pale', 'bob', 'sand'], tall: 1.6, build: 'round', top: ['knitW', 'pink'], low: ['jeansW', 'indigo'], shoes: ['sneaker', 'white'], hat: ['bucket', 'cream'], held: 'map' }],
  ['plaza',
    { head: ['senior', 'tan', 'parted', 'grey'], tall: 1.73, build: 'round', top: ['shirtM', 'pink'], low: ['chinosM', 'navy'], shoes: ['loafer', 'brown'], glasses: 'clear' },
    { head: ['dame', 'tan', 'bob', 'dark'], tall: 1.59, top: ['tuckedW', 'cobalt'], low: ['pleatedW', 'cream'], shoes: ['loafer', 'tan'], hat: ['sun', 'beige'] }],
  ['pass', { head: ['even', 'olive', 'parted', 'dark'], tall: 1.83, top: ['shirtM', 'white'], low: ['chinosM', 'charcoal'], shoes: ['derby', 'black'], held: 'phone' }],
  ['pass',
    { head: ['fine', 'pale', 'bob', 'dark'], tall: 1.71, top: ['underW', 'black'], over: ['trenchW', 'olive'], low: ['jeansW', 'indigo'], shoes: ['boot', 'brown'] },
    { head: ['soft', 'dark', 'pixie', 'black'], tall: 1.74, top: ['knitW', 'red'], low: ['wideW', 'black'], shoes: ['sneaker', 'white'], bag: ['tote', 'black'] }],
  ['pass', { head: ['round', 'tan', 'ponytail', 'dark'], tall: 1.65, top: ['teeW', 'white'], low: ['jeansW', 'black'], shoes: ['sneaker', 'black'], bag: ['backpack', 'teal'] }],
  ['pass',
    { head: ['bearded', 'pale', 'tousled', 'red'], tall: 1.79, top: ['teeM', 'cobalt'], low: ['shortsM', 'khaki'], shoes: ['sneaker', 'white'] },
    { head: ['child', 'pale', 'plaits', 'red'], tall: 1.15, top: ['teeM.stripes', 'white', 'pink'], low: ['jeansM', 'mid'], shoes: ['sneaker', 'red'] }],
  ['pass', { head: ['broad', 'brown', 'pressed', 'black'], tall: 1.87, build: 'sturdy', top: ['hoodieM', 'red'], low: ['jeansM', 'indigo'], shoes: ['sneaker', 'white'], hat: ['cap', 'black'] }],
  ['pass', { head: ['dame', 'fair', 'pixie', 'grey'], tall: 1.66, build: 'slim', top: ['shirtW', 'cobalt'], low: ['wideW', 'cream'], shoes: ['sneaker', 'white'], bag: ['tote', 'navy'], glasses: 'round' }],
];

const HALL: readonly Group[] = [
  ['staff', { head: ['broad', 'deep', 'curls', 'black'], tall: 1.82, top: ['sweatM', 'navy'], low: ['chinosM', 'charcoal'], shoes: ['derby', 'black'], hangs: 'lanyard' }],
  ['staff', { head: ['fine', 'warm', 'bob', 'black'], tall: 1.66, top: ['knitW', 'navy'], low: ['jeansW', 'black'], shoes: ['loafer', 'black'], hangs: 'lanyard', glasses: 'round' }],
  ['desk', { head: ['soft', 'olive', 'wavy', 'dark'], tall: 1.67, top: ['underW', 'pink'], over: ['jacketW', 'white'], low: ['wideW', 'olive'], shoes: ['sneaker', 'white'], held: 'map' }],
  ['desk',
    { head: ['even', 'warm', 'parted', 'black'], tall: 1.75, top: ['shirtM.checks', 'white', 'navy'], low: ['jeansM', 'black'], shoes: ['sneaker', 'white'], bag: ['backpack', 'charcoal'] },
    { head: ['round', 'warm', 'long', 'black'], tall: 1.62, top: ['teeW', 'yellow'], low: ['jeansW', 'mid'], shoes: ['sneaker', 'white'] }],
  ['desk', { head: ['elder', 'tan', 'ring', 'grey'], tall: 1.72, build: 'stout', top: ['sweatM', 'burgundy'], low: ['chinosM', 'stone'], shoes: ['loafer', 'brown'], glasses: 'clear' }],
  ['desk', { head: ['round', 'deep', 'pixie', 'black'], tall: 1.7, top: ['dressW', 'green'], shoes: ['sneaker', 'white'], bag: ['across', 'brown'] }],
  ['talk',
    { head: ['bearded', 'olive', 'curls', 'black'], tall: 1.8, top: ['underM', 'white'], over: ['jacketM', 'charcoal', 'black'], low: ['jeansM', 'indigo'], shoes: ['boot', 'black'] },
    { head: ['fine', 'fair', 'bob', 'chestnut'], tall: 1.7, top: ['knitW.stripes', 'cream', 'navy'], low: ['jeansW', 'white'], shoes: ['sneaker', 'white'], bag: ['tote', 'cream'] },
    { head: ['soft', 'pale', 'pixie', 'blond'], tall: 1.64, top: ['shirtW', 'sky'], low: ['wideW', 'navy'], shoes: ['loafer', 'brown'] }],
  ['talk',
    { head: ['even', 'fair', 'tousled', 'sand'], tall: 1.84, build: 'slim', top: ['hoodieM', 'mint'], low: ['jeansM', 'mid'], shoes: ['sneaker', 'white'] },
    { head: ['round', 'warm', 'ponytail', 'black'], tall: 1.59, top: ['teeW.stripes', 'white', 'green'], low: ['jeansW', 'black'], shoes: ['sneaker', 'white'] },
    { head: ['broad', 'tan', 'parted', 'black'], tall: 1.76, top: ['teeM', 'white'], low: ['chinosM', 'olive'], shoes: ['sneaker', 'black'], bag: ['backpack', 'navy'] },
    { head: ['soft', 'fair', 'long', 'blond'], tall: 1.72, top: ['underW', 'white'], over: ['jacketW', 'indigo'], low: ['skirtW', 'red'], shoes: ['sneaker', 'white'], held: 'phone' }],
  ['talk',
    { head: ['senior', 'fair', 'parted', 'silver'], tall: 1.8, top: ['underM', 'navy'], over: ['jacketM', 'beige', 'brown'], low: ['chinosM', 'navy'], shoes: ['derby', 'brown'] },
    { head: ['dame', 'fair', 'bob', 'white'], tall: 1.62, top: ['underW', 'white'], over: ['trenchW', 'navy'], low: ['jeansW', 'indigo'], shoes: ['loafer', 'black'] },
    { head: ['dame', 'warm', 'bun', 'grey'], tall: 1.57, build: 'round', top: ['knitW', 'teal'], low: ['wideW', 'black'], shoes: ['loafer', 'black'], glasses: 'round' }],
  ['look', { head: ['even', 'brown', 'curls', 'black'], tall: 1.79, build: 'slim', top: ['teeM.badge', 'black', 'cream'], low: ['jeansM', 'light'], shoes: ['sneaker', 'white'], hangs: 'camera' }],
  ['look',
    { head: ['fine', 'pale', 'wavy', 'red'], tall: 1.68, top: ['dressW.flowers', 'navy', 'cream'], shoes: ['sneaker', 'white'], bag: ['across', 'tan'] },
    { head: ['bearded', 'fair', 'parted', 'dark'], tall: 1.81, build: 'sturdy', top: ['shirtM', 'rust'], low: ['jeansM', 'black'], shoes: ['boot', 'brown'], held: 'phone' }],
  ['look',
    { head: ['broad', 'warm', 'crew', 'black'], tall: 1.74, top: ['sweatM', 'sky'], low: ['jeansM', 'indigo'], shoes: ['sneaker', 'white'] },
    { head: ['child', 'warm', 'plaits', 'black'], tall: 1.2, top: ['teeM.stripes', 'white', 'red'], low: ['jeansM', 'light'], shoes: ['sneaker', 'white'] }],
  ['look', { head: ['fine', 'tan', 'bun', 'chestnut'], tall: 1.69, top: ['tuckedW', 'red'], low: ['wideW', 'cream'], shoes: ['sneaker', 'white'], held: 'phone' }],
  ['look',
    { head: ['round', 'olive', 'long', 'brown'], tall: 1.65, top: ['shirtW.pinstripes', 'white', 'navy'], low: ['jeansW', 'light'], shoes: ['sneaker', 'white'], held: 'map' },
    { head: ['soft', 'deep', 'ponytail', 'black'], tall: 1.71, top: ['tuckedW', 'yellow'], low: ['pleatedW', 'navy'], shoes: ['loafer', 'black'] }],
  ['cross',
    { head: ['even', 'pale', 'crew', 'brown'], tall: 1.85, top: ['shirtM', 'white'], low: ['chinosM', 'navy'], shoes: ['sneaker', 'white'] },
    { head: ['fine', 'pale', 'long', 'blond'], tall: 1.74, build: 'slim', top: ['teeW', 'black'], low: ['wideW', 'cream'], shoes: ['sneaker', 'white'], held: 'phone' }],
  ['cross', { head: ['broad', 'dark', 'crew', 'black'], tall: 1.84, top: ['underM', 'white'], over: ['jacketM', 'cobalt', 'black'], low: ['chinosM', 'stone'], shoes: ['sneaker', 'white'] }],
  ['cross',
    { head: ['dame', 'brown', 'bun', 'silver'], tall: 1.58, build: 'round', top: ['tuckedW', 'coral'], low: ['wideW', 'brown'], shoes: ['loafer', 'tan'] },
    { head: ['elder', 'brown', 'ring', 'white'], tall: 1.7, top: ['shirtM', 'cream'], low: ['chinosM', 'brown'], shoes: ['derby', 'brown'], glasses: 'clear' }],
  ['cross', { head: ['soft', 'fair', 'ponytail', 'chestnut'], tall: 1.69, top: ['underW', 'white'], over: ['jacketW', 'black'], low: ['jeansW', 'mid'], shoes: ['sneaker', 'red'], held: 'phone' }],
  ['cross',
    { head: ['round', 'dark', 'bun', 'black'], tall: 1.68, top: ['knitW', 'pink'], low: ['jeansW', 'mid'], shoes: ['sneaker', 'white'], bag: ['backpack', 'black'] },
    { head: ['child', 'dark', 'mop', 'black'], tall: 1.26, top: ['teeM', 'cobalt'], low: ['shortsM', 'khaki'], shoes: ['sneaker', 'white'] }],
];

export interface Member {
  readonly wearing: Wearing;
  readonly guise: Guise;
  readonly habit: Habit;
}

/** Everyone in the order the crowd numbers them, and the groups they came in. The same people every day: a seed only changes where they go. */
export function company(): { readonly members: readonly Member[]; readonly parties: readonly Party[] } {
  const members: Member[] = [], dice = new Dice(1870);
  const parties = [...OUTSIDE, ...HALL].map(([habit, ...list]): Party => ({
    habit, members: list.map((wearing) => {
      const guise = dress(wearing, dice), face = wearing.head[0], old = face === 'elder' || face === 'dame' || face === 'senior';
      members.push({ wearing, guise, habit });
      // People hurry along the avenue and stroll in the hall.
      return frameOf(wearing, guise, dice.range(1.12, 1.34) * (old ? 0.84 : 1) * (habit === 'pass' ? 1.08 : ['cross', 'look', 'talk', 'desk'].includes(habit) ? 0.92 : 1));
    }),
  }));
  return { members, parties };
}
