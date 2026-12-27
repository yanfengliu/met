/**
 * What the visitors have in their cupboards: garments and their colours, each with a weight. The weights follow a count of what people wear in two photographs, P1 (35 garments, a winter's evening in the hall,
 * docs/research/interior-images.md) and 31 (38, July on the steps, docs/research/exterior-images.md), and between them for a spring day: of ten tops three are black or nearly, two white, two navy or
 * charcoal, two grey, olive or beige, and one is red, mustard, green or blue. Trousers are black or denim more often than not, and shoes dark.
 */
import type { Colour, Denim, Wearing } from './dress.js';

/** Weight, garment, and its colours: a colour, or a colour with a second one. */
export type Choice<T extends string, C extends string = Colour> = readonly [weight: number, garment: T, colours: readonly (C | readonly [C, Colour])[]];

type Top = Wearing['top'][0];
type Low = NonNullable<Wearing['low']>[0];

export const TOPS: Readonly<Record<'man' | 'woman', readonly Choice<Top>[]>> = {
  man: [
    [15, 'teeM', ['black', 'white', 'navy', 'grey', 'black', 'olive', 'charcoal', 'burgundy', 'sky']],
    [4, 'teeM.stripes', [['white', 'navy'], ['navy', 'white'], ['grey', 'black']]],
    [5, 'teeM.badge', [['black', 'cream'], ['navy', 'white'], ['grey', 'navy'], ['red', 'white']]],
    [13, 'shirtM', ['white', 'sky', 'navy', 'black', 'white', 'olive', 'stone', 'charcoal']],
    [7, 'shirtM.checks', [['white', 'navy'], ['stone', 'charcoal'], ['burgundy', 'navy'], ['sky', 'navy']]],
    [13, 'sweatM', ['grey', 'navy', 'charcoal', 'black', 'burgundy', 'green', 'stone', 'navy']],
    [3, 'sweatM.badge', [['grey', 'navy'], ['navy', 'cream'], ['black', 'grey']]],
    [11, 'hoodieM', ['black', 'grey', 'navy', 'charcoal', 'olive', 'rust']],
  ],
  woman: [
    [10, 'teeW', ['white', 'black', 'navy', 'grey', 'black', 'olive', 'pink']],
    [4, 'teeW.stripes', [['white', 'navy'], ['navy', 'white'], ['white', 'black']]],
    [9, 'tuckedW', ['white', 'black', 'navy', 'cream', 'black', 'rust', 'teal']],
    [19, 'knitW', ['black', 'grey', 'cream', 'navy', 'beige', 'charcoal', 'burgundy', 'yellow', 'black', 'green', 'pink']],
    [4, 'knitW.stripes', [['cream', 'navy'], ['navy', 'cream'], ['black', 'white']]],
    [8, 'shirtW', ['white', 'sky', 'black', 'olive', 'white']],
    [3, 'shirtW.pinstripes', [['white', 'navy'], ['sky', 'navy']]],
  ],
};
/** What goes over the first garment, how often, and what that one is then. */
export const OVERS: Readonly<Record<'man' | 'woman', { readonly often: number; readonly list: readonly Choice<Top, Colour | Denim>[]; readonly under: readonly Choice<Top>[] }>> = {
  man: {
    often: 0.31,
    list: [[1, 'jacketM', [['black', 'charcoal'], ['navy', 'black'], ['olive', 'charcoal'], ['charcoal', 'black'], ['black', 'black'], ['beige', 'brown'], ['brown', 'black'], ['grey', 'black'], ['navy', 'navy']]]],
    under: [[4, 'underM', ['white', 'grey', 'black', 'navy', 'white']], [1, 'underM.stripes', [['white', 'navy'], ['navy', 'white']]]],
  },
  woman: {
    often: 0.4,
    list: [
      [17, 'jacketW', ['mid', 'indigo', ['black', 'black'], 'light', ['olive', 'brown'], ['navy', 'brown'], ['black', 'charcoal'], ['stone', 'brown']]],
      [20, 'trenchW', [['beige', 'brown'], ['black', 'black'], ['navy', 'black'], ['olive', 'brown'], ['charcoal', 'black'], ['khaki', 'brown'], ['black', 'charcoal'], ['burgundy', 'black']]],
    ],
    under: [[1, 'underW', ['white', 'black', 'grey', 'cream', 'navy', 'white']]],
  },
};
/** Dresses, for those who do not sit on the steps. */
export const DRESSES: readonly Choice<Top>[] = [[5, 'dressW', ['black', 'navy', 'burgundy', 'green', 'black']], [5, 'dressW.flowers', [['navy', 'cream'], ['black', 'rust'], ['burgundy', 'cream'], ['green', 'cream']]]];
export const DRESSED = 0.09;

export const LOWS: Readonly<Record<'man' | 'woman', readonly Choice<Low, Colour | Denim>[]>> = {
  man: [
    [56, 'jeansM', ['indigo', 'indigo', 'indigo', 'mid', 'mid', 'black', 'black', 'light']],
    [44, 'chinosM', ['navy', 'khaki', 'charcoal', 'black', 'black', 'olive', 'stone', 'charcoal', 'brown']],
  ],
  woman: [
    [56, 'jeansW', ['indigo', 'indigo', 'mid', 'mid', 'black', 'black', 'black', 'light', 'white']],
    [32, 'wideW', ['black', 'black', 'navy', 'charcoal', 'cream', 'olive', 'beige', 'brown']],
  ],
};
export const SHORTS: Choice<Low, Colour | Denim> = [9, 'shortsM', ['navy', 'khaki', 'olive', 'black', 'grey']];
export const SKIRTS: readonly Choice<Low, Colour | Denim>[] = [[7, 'skirtW', ['black', 'navy', 'rust', 'burgundy', 'beige']], [7, 'pleatedW', ['black', 'beige', 'navy', 'green', 'grey']]];

export const SHOES: Readonly<Record<'man' | 'woman', readonly Choice<Wearing['shoes'][0]>[]>> = {
  man: [[14, 'sneaker', ['white']], [40, 'sneaker', ['black', 'black', 'navy', 'grey', 'charcoal']], [15, 'boot', ['brown', 'black']], [14, 'derby', ['black', 'brown']], [8, 'loafer', ['brown', 'black']]],
  woman: [[15, 'sneaker', ['white']], [27, 'sneaker', ['black', 'grey', 'navy', 'black', 'beige']], [25, 'boot', ['black', 'black', 'black', 'brown']], [23, 'loafer', ['black', 'black', 'brown', 'tan']]],
};
export const BAGS: Readonly<Record<'man' | 'woman', readonly Choice<NonNullable<Wearing['bag']>[0]>[]>> = {
  man: [[8, 'backpack', ['black', 'charcoal', 'navy', 'black', 'olive', 'grey']]],
  woman: [[35, 'tote', ['cream', 'black', 'navy', 'cream', 'beige']], [38, 'across', ['black', 'brown', 'tan', 'black']], [27, 'backpack', ['black', 'navy', 'grey', 'olive', 'burgundy']]],
};
