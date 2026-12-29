/**
 * What the page asks of its helpers as it starts (./helpers.ts): long work that needs nothing but numbers and gives nothing but numbers. Each answer depends on its
 * question alone, so a worker's bytes are the page's own. The worker (./detail-worker.ts) loads this module too, so nothing here imports three.js.
 */
import type { FormShape } from '../build/forms.js';
import type { FormRecord } from '../build/types.js';
import { standingArmourFar } from '../model/collection/armour/form.js';
import { mountedArmourFar } from '../model/collection/armour/mounted-form.js';
import { cutMouldings } from '../model/collection/frames-relief.js';
import { terrazzoTexels } from '../model/terrazzo.js';
import { shadowOf } from '../model/collection/sculpture/contact.js';
import type { Footing } from '../model/collection/sculpture/contact.js';
import { eleusisTile } from '../model/collection/sculpture/eleusis-texture.js';
import { carving } from '../model/collection/sculpture/form.js';
import { pavingShade } from '../model/collection/sculpture/paving-shade.js';
import type { FloorRect, Installation } from '../model/collection/sculpture/paving-shade.js';
import { setType } from '../model/galleries/case-type.js';
import { linenStudy } from '../model/galleries/painted/linen.js';
import { procession } from '../model/galleries/painted/procession.js';
import { paintRow } from '../model/galleries/painted/read.js';
import type { PaintedRow } from '../model/galleries/painted/read.js';
import { gild } from '../model/galleries/picture-window.js';
import { drawAtlas } from '../model/galleries/samples-decode.js';
import type { Atlas } from '../model/galleries/samples-decode.js';
import { drawMedieval } from '../model/medieval/drawn.js';
import type { Drawing } from '../model/medieval/drawn.js';
import { doDendurWork } from '../model/roche-north/dendur-work.js';
import type { DendurWork } from '../model/roche-north/dendur-work.js';
import { glassPicture } from '../model/roche-north/loggia-glass.js';
import type { Glass, Picture } from '../model/roche-north/loggia-glass.js';
import { setCards } from '../model/core/gallery-cards.js';
import type { CardText } from '../model/core/gallery-cards.js';
import { shadeMaps } from '../model/core/gallery-shade-maps.js';
import type { Casters } from '../model/core/gallery-shade-maps.js';
import type { PackedField, UnpackedField } from './light/unpack.js';
import { unpackField } from './light/unpack.js';

/** The kinds of work: what each is given, and what it gives. */
export interface Work {
  /** A sculpture as it is seen from afar. */
  readonly carve: { readonly of: FormRecord; readonly answer: FormShape };
  /** An armour as it is seen from afar. */
  readonly armour: { readonly of: { readonly id: number; readonly kind: 'standing' | 'mounted' }; readonly answer: FormShape };
  /** A drawing of the loggia's glass. */
  readonly glass: { readonly of: Glass; readonly answer: Picture };
  /** The stones of the Temple of Dendur's gallery, and the pictures they are dressed with. */
  readonly dendur: { readonly of: DendurWork; readonly answer: Uint8Array };
  /** The medieval galleries' linings, floors and works, a mesh each. */
  readonly medieval: { readonly of: Drawing; readonly answer: Uint8Array };
  /** The traced light (./light/light-field.ts). */
  readonly field: { readonly of: PackedField; readonly answer: UnpackedField };
  /** The shade under a room's works. */
  readonly floor: { readonly of: { readonly rect: FloorRect; readonly works: readonly Installation[] }; readonly answer: Uint8Array };
  /** The shadow of a carving on its stand. */
  readonly stand: { readonly of: Footing; readonly answer: Uint8Array };
  /** The colours of works on the walls, unpacked into one picture. */
  readonly atlas: { readonly of: Atlas; readonly answer: Uint8Array };
  /** The standing shroud for the close studies. The question gives the number of cells to a side. */
  readonly procession: { readonly of: number; readonly answer: Uint8Array };
  readonly linen: { readonly of: number; readonly answer: Uint8Array };
  /** One row of drawings for the ordinary painting atlas. */
  readonly paint: { readonly of: PaintedRow; readonly answer: Uint8Array };
  /** The type of the vitrines' labels. */
  readonly type: { readonly of: readonly (readonly string[])[]; readonly answer: Uint8Array };
  /** The type of the labels in the European Paintings galleries. */
  readonly cards: { readonly of: readonly CardText[]; readonly answer: Uint8Array };
  /** The shade on those galleries' walls and floors. */
  readonly shade: { readonly of: Casters; readonly answer: Uint8Array };
  /** A picture that depends on nothing: the relief of the picture frames' mouldings, that of the great Eleusinian slab, or the marble of the terrazzo floors. */
  readonly relief: { readonly of: 'mouldings' | 'eleusis' | 'terrazzo'; readonly answer: Uint8Array };
}
export type Kind = keyof Work;
export type Question = { readonly [K in Kind]: { readonly ask: K; readonly of: Work[K]['of'] } }[Kind];
export type Answer = Work[Kind]['answer'];

const HELP: { readonly [K in Kind]: (of: Work[K]['of']) => Work[K]['answer'] | Promise<Work[K]['answer']> } = {
  carve: (record) => carving(record, false),
  armour: ({ id, kind }) => (kind === 'standing' ? standingArmourFar(id) : mountedArmourFar(id)),
  glass: glassPicture,
  dendur: doDendurWork,
  medieval: drawMedieval,
  field: unpackField,
  floor: ({ rect, works }) => pavingShade(rect, works),
  stand: shadowOf,
  atlas: (atlas) => gild(drawAtlas(atlas), atlas.width, atlas.shaped ?? []),
  paint: paintRow,
  procession,
  linen: linenStudy,
  type: setType,
  cards: setCards,
  shade: shadeMaps,
  relief: (of) => (of === 'mouldings' ? cutMouldings() : of === 'eleusis' ? eleusisTile() : terrazzoTexels()),
};

export async function help(question: Question): Promise<Answer> {
  return await (HELP[question.ask] as (of: unknown) => Answer | Promise<Answer>)(question.of);
}

/** The buffers of an answer that can be handed over without a copy. A relief's tile stays with whoever drew it. */
export function handedOver(answer: Answer): ArrayBuffer[] {
  const arrays = answer instanceof Uint8Array ? [answer]
    : 'texels' in answer ? [answer.texels, answer.laid]
      : 'pixels' in answer ? [answer.pixels]
        : [answer.position, answer.normal, answer.index, answer.colour, answer.finish];
  return [...new Set(arrays.map((a) => a.buffer as ArrayBuffer))];
}
