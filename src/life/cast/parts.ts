/**
 * Everything a visitor can be put together from, by name: heads, hair, clothes, shoes, arms, bags, hats and things in the hand.
 * A name is its kind, the piece and what varies, with dots between: `top.shirtM.checks`. Making one takes a tenth of a second or more, so workers do it (./factory.ts).
 */
import { head, headFrame } from '../body/head.js';
import { GRIPS, RELAXED, SUPPORT, bareArm, hand } from '../body/hand.js';
import type { GripName } from '../body/hand.js';
import { INTO_SHOE, bareLeg } from '../body/leg.js';
import { MeshBuilder } from '../draw/mesh.js';
import type { Mesh } from '../draw/mesh.js';
import { Sheet } from '../draw/atlas.js';
import type { Rect } from '../draw/atlas.js';
import { hairPart } from '../hair/shell.js';
import { skullOf } from '../hair/skull.js';
import { drape } from '../hair/drape.js';
import { HAIR, roots } from '../hair/styles.js';
import type { HairName } from '../hair/styles.js';
import { bagPart } from '../wear/bags.js';
import type { BagName } from '../wear/bags.js';
import { glassesPart, hatPart } from '../wear/hats.js';
import type { GlassesName, HatName } from '../wear/hats.js';
import { heldPart } from '../wear/held.js';
import type { HeldName } from '../wear/held.js';
import { SHOES, bakeShoe, shoes } from '../wear/shoes.js';
import type { ShoeName } from '../wear/shoes.js';
import { figureOf } from '../wear/figures.js';
import { SKIRTS, TOPS, makeBottom, makeSkirt, makeTop } from '../wear/wardrobe.js';
import type { BottomName, SkirtName, TopName } from '../wear/wardrobe.js';
import { FACES } from './faces.js';
import type { FaceName, Portrait } from './faces.js';
import { sheetOf, workOf } from './names.js';

/** A part: three meshes, from the finest to the one for far off, and the sheet they are drawn from, if any. */
export interface Made {
  readonly meshes: readonly Mesh[];
  readonly sheet?: Sheet;
}

const three = (add: (out: MeshBuilder, step: number) => void): Mesh[] => [1, 2, 4].map((step) => {
  const out = new MeshBuilder();
  add(out, step);
  return out.done();
});

function hairOf(name: HairName, layer: number, garment?: Mesh): Made {
  const style = HAIR[name], { figure, face, edge } = FACES[style.on], { body, weights } = figureOf(figure), { eyes, scale } = headFrame(body);
  return hairPart(style.shells({ skull: skullOf(face), edge, ...drape(body, weights, garment) }), style.seed, eyes, scale, layer);
}

const SOLE: Rect = { x: 0, y: 0, w: 512, h: 160 };
/** Metres of bare thigh that a skirt hides as long as it hangs. */
const THIGH = 0.18;

/** Makes the parts called `names`, which belong to one piece of work. `layerOf` says which layer of the picture stack a sheet will have. */
export function makeParts(names: readonly string[], layerOf: (sheet: string) => number): Map<string, Made> {
  const made = new Map<string, Made>(), layer = (name: string): number => layerOf(sheetOf(name) ?? '');
  const work = workOf(names[0] ?? ''), [kind = '', piece = ''] = work.split('.');
  if (kind === 'top' && piece in TOPS) {
    const cloth = makeTop(piece as TopName), { body, weights } = figureOf(TOPS[piece as TopName].body), parts = names.map((name) => [name, ...name.split('.')] as const);
    // The garment comes first: the rest lies on it.
    for (const [name, what, , third] of parts) if (what === 'top') made.set(name, cloth.part(layer(name), third));
    const garment = (made.values().next().value ?? cloth.part(0)).meshes[1];
    for (const [name, what, item] of parts) {
      // `bag.tote.teeW`, `hair.long.jacketW`: a bag as worn over that garment, and hair that falls over it.
      if (what === 'bag') made.set(name, { meshes: bagPart(item as BagName, body, weights, cloth.hung) });
      else if (what === 'hair') made.set(name, hairOf(item as HairName, layer(name), garment));
    }
  } else if (kind === 'bottom') {
    // `bottom.jeansM.low` goes under a top that hangs over it. Both show one sheet: that of the whole garment, if it is among them.
    const cut = piece in SKIRTS ? undefined : makeBottom(piece as BottomName, layer(work)), whole = (name: string): number => (name.endsWith('.low') ? 1 : 0);
    for (const name of [...names].sort((a, b) => whole(a) - whole(b))) made.set(name, cut?.(whole(name) === 1) ?? makeSkirt(piece as SkirtName, layer(name)));
  } else if (kind === 'head') {
    const { figure, face, edge, bald }: Portrait = FACES[piece as FaceName];
    for (const name of names) made.set(name, head(figureOf(figure).body, face, layer(name), roots(edge, 1.3, bald)));
  } else if (kind === 'hair') {
    for (const name of names) made.set(name, hairOf(piece as HairName, layer(name)));
  } else if (kind === 'hat' || kind === 'glasses') {
    // `hat.sun.soft`: shaped to that face's head.
    const { figure, face } = FACES[(work.split('.')[2] ?? '') as FaceName], { eyes, scale } = headFrame(figureOf(figure).body);
    for (const name of names) made.set(name, { meshes: kind === 'hat' ? hatPart(piece as HatName, face, eyes, scale) : glassesPart(piece as GlassesName, face, eyes, scale) });
  } else if (kind === 'held') {
    for (const name of names) made.set(name, { meshes: heldPart(piece as HeldName, figureOf(name.split('.')[2] as 'man' | 'woman').body) });
  } else if (kind === 'shoes') {
    const cut = SHOES[piece as ShoeName], sheet = new Sheet();
    bakeShoe(sheet, SOLE, cut);
    names.forEach((name, i) => {
      // `shoes.sneaker.man`; `.bare.0.3` for legs that show from 0.3 m below the hip, over short socks, and `.skin.0.3` with none to see.
      const [, , figure = 'man', legs, ...from] = name.split('.'), { body, weights } = figureOf(figure as 'man' | 'woman');
      const meshes = three((out, step) => {
        shoes(out, body, weights, cut, layer(name), SOLE, step, legs === 'bare' ? 0.052 : legs === 'skin' ? 0 : 0.11);
        if (legs !== undefined) for (const side of [0, 1] as const) bareLeg(out, body, weights, side, Number(from.join('.')), layer(name), step, legs === 'bare' ? 0.045 : -INTO_SHOE, legs === 'bare' ? 0 : THIGH);
      });
      made.set(name, i === 0 ? { meshes, sheet } : { meshes });
    });
  } else if (kind === 'arms') {
    for (const name of names) {
      // `arms.man.flat.0.1`: skin from 0.1 m below the shoulder, with that grip in the right hand.
      const [, figure = 'man', grip = 'relaxed', ...from] = name.split('.'), { body, weights } = figureOf(figure as 'man' | 'woman'), start = Number(from.join('.'));
      const left = grip === 'tapLeft' ? GRIPS.tap : grip === 'flat' ? GRIPS.flat : grip === 'relaxed' ? RELAXED : SUPPORT;
      made.set(name, {
        meshes: three((out, step) => {
          for (const side of [0, 1] as const) {
            bareArm(out, body, weights, side, start, 0, step);
            // The distant fist would stop 3 cm short of the ticket screen.
            // Keep the reaching index separate, even on a coarse arm.
            const fingers = side === 1 ? GRIPS[grip as GripName] : left;
            hand(out, body, weights, side, fingers, 0, fingers === GRIPS.tap ? Math.min(step, 2) : step);
          }
        }),
      });
    }
  } else throw new Error(`Nobody knows how to make ${work}`);
  return made;
}
