/**
 * The labels beside the pictures of the European Paintings galleries: cards 0.22 m wide with their middle 1.36 m over the floor, a hand's width to the right of
 * the frame or, where that has no room, to its left (interior-images.md #42, #142 and #143). Each gives its work's maker, title, date, medium, credit line and
 * number from its record; the three in gallery 600 also say in a few words what the canvas shows, and the two on its pedestals that the busts are made up.
 * The type is generic (gallery-type.ts), and larger than the museum's, so that it can be read from the page at a metre.
 */
import { Color, Matrix4, Vector3 } from 'three';

import type { Kit } from '../../build/types.js';
import { plainText } from '../collection/plain-text.js';
import type { PlaceholderEntry } from '../collection/types.js';
import { L2 } from './constants.js';
import { HOLDER, PEDESTALS, holderAt } from './gallery-fittings.js';
import { hungWorks, type Hung } from './gallery-hang.js';
import { openingsIn, runOf, type GalleryRoom, type Side } from './gallery-plan.js';
import { CARD_WIDTH, linesIn, type CardText } from './gallery-cards.js';
import { cardData, cardHeight, printedCard } from './gallery-type.js';
import { UNIT_BOX, memo, placed } from './shapes.js';

/** The middle of a card over the floor, and the gaps from the frame it is tried at: #42 has 0.19 m. */
const MIDDLE = 1.36;
const GAPS = [0.19, 0.12, 0.06] as const;
/** The least from a card to anything else on the wall. */
const CLEAR = 0.05;
const THICK = 0.004;

/** What the labels of Tiepolo's canvases say of them. */
const STORIES: ReadonlyMap<number, string> = new Map([
  [437788, 'The Roman general Marius rides in triumph through the city. Before his chariot walks Jugurtha, the African king he has beaten, in chains. The words at the top say that the people of Rome look on. Tiepolo painted ten scenes of Roman history for the great hall of the Dolfin family’s palace in Venice; three hang in this room. They were set into the walls there, and kept the curved outlines of their places.'],
  [437794, 'In northern Italy the army of Rome breaks the Cimbri, a people who had come down from beyond the Alps. The canvas hung in the great hall of the Dolfin family’s palace in Venice with nine others by Tiepolo, and makes a pair with the one across the room.'],
  [437795, 'Roman soldiers take Carthage, the great city on the coast of Africa and for a century their rival. The canvas hung in the great hall of the Dolfin family’s palace in Venice with nine others by Tiepolo, and makes a pair with the one across the room.'],
]);

/** The lines a card has room for: a plain card has one size, and grows where a long credit line needs it. A text no longer than `sure` letters always fits. */
const LINES = { plain: 8, story: 17, sure: 200 } as const;

/** What a card says of its work. */
function textOf(entry: PlaceholderEntry): CardText {
  const story = STORIES.get(entry.id);
  const record: CardText['says'] = [['title', plainText(entry.maker)], ['title', plainText(entry.title)], ['text', plainText(entry.date)], ['text', plainText(entry.medium)]];
  const says: CardText['says'] = [
    ...record.filter(([, text]) => text !== ''),
    ...(story === undefined ? [] : ([['text', ''], ['text', story], ['text', '']] as const)),
    ['text', `${plainText(entry.creditLine)}  ${plainText(entry.accession)}`],
  ];
  if (story !== undefined) return { lines: LINES.story, says };
  const letters = says.reduce((sum, [, text]) => sum + text.length, 0);
  return { lines: letters <= LINES.sure ? LINES.plain : Math.max(LINES.plain, linesIn(says).length), says };
}

/** A visitor's right along a wall: +1 where that is the way the wall's coordinate grows. */
const rightOf = (side: Side): 1 | -1 => (side === 'west' || side === 'north' ? 1 : -1);
const alongX = (side: Side): boolean => side === 'west' || side === 'east';

export interface Card {
  readonly room: GalleryRoom;
  readonly side: Side;
  /** Its middle along the wall. */
  readonly along: number;
  readonly text: CardText;
}

/** The cards: each picture's beside it, where its wall is free of doors, corners, other pictures and their cards. */
export const galleryCards = (): readonly Card[] =>
  memo('gallery-cards', () => {
    const walls = new Map<string, { readonly room: GalleryRoom; readonly side: Side; readonly works: Hung[] }>();
    for (const work of hungWorks()) {
      const { wall } = work;
      if (wall === undefined) continue;
      const key = `${wall.room.id}:${wall.side}`;
      const found = walls.get(key);
      if (found === undefined) walls.set(key, { ...wall, works: [work] });
      else found.works.push(work);
    }
    return [...walls.values()].flatMap(({ room, side, works }) => {
      const [lo, hi] = runOf(room, side);
      const taken = [...openingsIn(room, side).map((o) => [o.from - o.casing, o.to + o.casing] as const), ...works.map((w) => [w.middle - w.half, w.middle + w.half] as const)];
      const right = rightOf(side);
      return works.flatMap(({ entry, middle, half }): Card[] => {
        for (const way of [right, -right]) {
          for (const gap of GAPS) {
            const along = middle + way * (half + gap + CARD_WIDTH / 2);
            const [a, b] = [along - CARD_WIDTH / 2 - CLEAR, along + CARD_WIDTH / 2 + CLEAR];
            if (a < lo || b > hi || taken.some(([p, q]) => p < b && q > a)) continue;
            taken.push([along - CARD_WIDTH / 2, along + CARD_WIDTH / 2]);
            return [{ room, side, along, text: textOf(entry) }];
          }
        }
        return [];
      });
    });
  });

/** A room's card: its wall's paint a shade lighter where that is deep (#143), in gallery 600 a clear step lighter (#42), and else a sixth lighter than it and a little warmer (#142). */
function cardColour(room: GalleryRoom): number {
  const c = new Color(room.scheme.wall);
  const light = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  if (light < DEEP) c.lerp(new Color(1, 1, 1), room.number === 600 ? 0.125 : 0.035);
  else c.multiply(new Color(1.26, 1.15, 1.15));
  return c.getHex();
}
/** What a deep paint reflects at the most: the cards on it are printed in white. */
const DEEP = 0.19;

/** The labels on gallery 600's two pedestals: their sentence takes two lines. */
const BUST_LINES = 4;
const BUSTS: readonly CardText[] = [['Veiled woman', 'Bust, marble'], ['Bearded man', 'Fragment of a figure, limestone']].map(([title = '', what = '']) => ({
  lines: BUST_LINES,
  says: [['title', title], ['text', what], ['text', 'Modelled for this page after a photograph of the room, and no record of the work that stands there.']],
}));

/** What every card says, in the order they number their lines: the pictures' and then the busts'. */
export const cardTexts = (): readonly CardText[] => [...galleryCards().map(({ text }) => text), ...BUSTS];

const TURN: Readonly<Record<Side, number>> = { west: 0, east: Math.PI, south: Math.PI / 2, north: -Math.PI / 2 };

/** The labels of every room. */
export function galleryLabels(kit: Kit): void {
  const printed = printedCard(cardTexts);
  let row = 0;
  for (const { room, side, along, text: { lines } } of galleryCards()) {
    const { face } = room.sides[side];
    const out = side === 'west' || side === 'south' ? THICK / 2 : -THICK / 2;
    const height = cardHeight(lines);
    const [x, z] = alongX(side) ? [along, face + out] : [face + out, along];
    kit.add(UNIT_BOX, printed, placed(x, L2 + MIDDLE - height / 2, z, TURN[side], [CARD_WIDTH, height, THICK]), cardData(row, lines, cardColour(room)));
    row += lines;
  }
  for (const [k, { lines }] of BUSTS.entries()) {
    const pedestal = PEDESTALS[k];
    if (pedestal === undefined) continue;
    const height = cardHeight(lines);
    const at = holderAt(pedestal).multiply(new Matrix4().makeTranslation(0, (HOLDER.long - height) / 2, HOLDER.thick / 2 + 0.001));
    kit.add(UNIT_BOX, printed, at.scale(new Vector3(CARD_WIDTH, height, 0.002)), cardData(row, lines, 0x8d8c8a));
    row += lines;
  }
}
