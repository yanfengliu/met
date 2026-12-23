/**
 * The works of the Egyptian galleries that have forms of their own: what stands for each, the size it is built at, and the stone or paint it is made of.
 * The galleries' shared code asks here first (src/model/galleries/display.ts, steps.ts). Where a form differs from its record's box, the reason is with it.
 */
import { Matrix4 } from 'three';
import type { BufferGeometry } from 'three';

import type { InstanceColour } from '../../build/types.js';
import { canvas } from '../collection/kinds.js';
import type { PlaceholderEntry } from '../collection/types.js';
import { ALONG_WIDTH, coffinForm, STANDING } from './coffin.js';
import { ON_PEDESTALS } from './entrance.js';
import { statueOf } from './figures.js';
import { LION, LION_SIZE, lionForm } from './lion.js';
import { KING, kingForm, MENTUHOTEP } from './mentuhotep.js';
import { COLUMN, palmColumn, SAHURE } from './palm-column.js';
import { RANEB, STELA_SIZE, stelaForm } from './stela.js';
import { ROCK, rock } from './statuary.js';
import { facsimileColour, FRAMED, isFacsimile, SHEET, sheet } from './tomb-painting.js';

export interface Work {
  readonly entry: PlaceholderEntry;
  readonly form?: BufferGeometry;
  /** The form's pieces in the unit box of its size, where it does not simply fill that box. */
  readonly parts?: readonly Matrix4[];
}

/**
 * Whatever is shaped as a mummy, by record: anthropoid coffins and sarcophagi, wrapped mummies, two statues of Senwosret I as Osiris in gallery 110, and the
 * statuettes of Osiris and Ptah, funerary figures and sons of Horus of galleries 122, 123, 127, 133 and 134; and the small mummy of Prince Amenemhat.
 */
const ANTHROPOID = new Set([
  555886, 555885, 555869, 555884, 555882, 543865, 544788, 546956, 552357, 546957, 554324, 548211, 547688, 684755, 544704, 544705, 548265, 548297, 551144, 551164, 551162, 558143, 544127, 544189,
  544686, 545907, 925594, 587598, 546747, 551302, 564553, 551149, 564552, 564551, 545952, 560258, 545661,
]);
/** It lies down: the record's height is the body's length, and the rest of its size an estimate. */
const PRINCE = { id: 545661, size: { h: 0.17, w: 0.21, d: 0.6 } } as const;
/**
 * Square ones, plain boxes whose faces are drawn: of painted wood, but the sarcophagus of Henhenet of limestone slabs and Wennefer's of granite, cut all
 * over; with them goes the model of the Tomb of Perneb, a block of courses.
 */
const CHESTS = new Map<number, number>([
  [545123, SHEET.wood], [545442, SHEET.wood], [546303, SHEET.wood], [544323, SHEET.wood], [544326, SHEET.wood], [558152, SHEET.wood], [551128, SHEET.wood], [590975, SHEET.wood], [544365, SHEET.wood], [555883, SHEET.wood],
  [544207, SHEET.slabs], [551899, SHEET.cut], [587738, SHEET.model],
]);

/** Two painted flat pieces the records make blocks of, a leaf of a Book of the Dead and a piece of cartonnage, by their widths: they hang framed, as the facsimiles do. */
const SHEETS = new Map([[553673, 0.769], [552247, 0.698]]);
const LION_HEAD = 591138;
/** Carved blocks the records do not call slabs: door jambs of Amenemhat I and Ramesses II, and Akhenaten's small building blocks. */
const CARVED = new Map<number, number>([[576912, SHEET.registers], [544142, SHEET.registers], [544718, SHEET.registers], [544060, SHEET.stela], [544893, SHEET.stela], [544056, SHEET.stela], [544682, SHEET.stela]]);
/** A painted linen shroud, which the record makes a block of, stretched on a board. */
const SHROUD = 547287;
/** Papyri, blocks in their records too: books of the dead with their pictures, and letters and accounts. They stand under glass, a finger thick. */
const isPapyrus = ({ kind, medium, department }: PlaceholderEntry): boolean => kind === 'plinth' && department === 'Egyptian Art' && /^papyrus/i.test(medium);
const GLAZED = 0.02;
/**
 * The Metternich Stela, in boxes: its plinth, the slab, and the slab's round top in three facets, in metres from the middle of its foot, read from The Met's
 * picture of its face against the record's height.
 */
const METTERNICH = 546037;
const METTERNICH_SIZE = { h: 0.835, w: 0.335, d: 0.144 } as const;
const metternich: readonly Matrix4[] = ([
  [0, 0.17, 0.335, 0.17, 0.144, 0], [0, 0.77, 0.244, 0.6, 0.09, 0], [0, 0.835, 0.096, 0.07, 0.089, 0], [-0.085, 0.8025, 0.099, 0.05, 0.088, 0.72], [0.085, 0.8025, 0.099, 0.05, 0.088, -0.72],
] as const).map(([x, top, w, h, d, turn]) => {
  const { h: H, w: W, d: D } = METTERNICH_SIZE;
  return new Matrix4().makeScale(1 / W, 1 / H, 1 / D).multiply(new Matrix4().makeTranslation(x, top, 0)).multiply(new Matrix4().makeRotationZ(turn)).multiply(new Matrix4().makeTranslation(0, -h, 0)).multiply(new Matrix4().makeScale(w, h, d));
});

const bytes = (hex: string): readonly [number, number, number] => {
  const rgb = Number.parseInt(hex.slice(1), 16);
  return [rgb >>> 16, (rgb >>> 8) & 255, rgb & 255];
};
/** A record whose picture is black and white, or whose object fills little of it, says nothing of the object's colour. */
const colourless = (hex: string): boolean => Math.max(...bytes(hex)) - Math.min(...bytes(hex)) < 14;
/** Varnished and painted wood is a warm yellow brown. */
const WOOD = '#b08a55';

/** Colours as The Met's pictures show them, where the record's mean takes in the ground behind the work. */
const COLOURS = new Map<number, InstanceColour>([
  [LION, rock('#b9a999', ROCK.granite)],
  [RANEB, rock('#ab9689', ROCK.granite)],
  [SAHURE, rock('#a48d7c', ROCK.granite)],
  [MENTUHOTEP, rock('#96644f', ROCK.quartzite)],
  [543903, rock('#a87c58', ROCK.quartzite)],
  [552339, rock('#c9b08a', ROCK.limestone)],
  [547688, rock('#a08a80', ROCK.granite)],
]);

/** What a work of these galleries is cut from, where it has a form of its own. */
export function rockOf(entry: PlaceholderEntry): InstanceColour | undefined {
  const own = COLOURS.get(entry.id);
  if (own) return own;
  if (!ANTHROPOID.has(entry.id) && !statueOf(entry)) return undefined;
  const m = entry.medium;
  if (/bronze|cupreous/i.test(m)) return rock(entry.colour, ROCK.greywacke);
  if (/granodiorite|gr[ae]ywacke|diorite|basalt/i.test(m) && !/^granite/i.test(m)) return rock(colourless(entry.colour) || bytes(entry.colour)[1] > 120 ? '#62635b' : entry.colour, ROCK.greywacke);
  if (/granite|gneiss/i.test(m)) return rock(colourless(entry.colour) ? '#a08a80' : entry.colour, ROCK.granite);
  if (/quartzite|sandstone/i.test(m)) return rock(entry.colour, ROCK.quartzite);
  if (/limestone/i.test(m)) return rock(entry.colour, ROCK.limestone);
  return rock(colourless(entry.colour) ? WOOD : entry.colour, ROCK.painted);
}

/** What is painted or cut on a flat work without colour samples: facsimiles, square coffins, and stelae and reliefs, whose signs and figures are drawn. */
export function drawnOn(entry: PlaceholderEntry): InstanceColour | undefined {
  if (isFacsimile(entry)) return facsimileColour(entry);
  if (SHEETS.has(entry.id)) return sheet(entry.colour, SHEET.gods, 0, entry.id);
  if (entry.id === SHROUD) return sheet(entry.colour, SHEET.figures, 0, entry.id);
  if (isPapyrus(entry)) return /funerary|book of the dead/i.test(entry.objectName) ? sheet(entry.colour, SHEET.gods, 0, entry.id) : sheet(entry.colour, SHEET.relief, SHEET.spells, 1 + (entry.id % 7));
  const carved = CARVED.get(entry.id);
  if (carved !== undefined) return sheet(entry.colour, SHEET.relief, carved, entry.id);
  if (entry.id === METTERNICH) return sheet('#5b5c52', SHEET.relief, SHEET.spells, 0);
  if (entry.id === LION_HEAD) return sheet('#cdb596', SHEET.relief, SHEET.lion, 0);
  const chest = CHESTS.get(entry.id);
  if (chest !== undefined) return sheet(chest === SHEET.wood && colourless(entry.colour) ? WOOD : entry.colour, SHEET.chest, chest, entry.id);
  if (entry.kind === 'slab' && /^1[0-3]\d$/.test(entry.gallery) && entry.department === 'Egyptian Art') return sheet(colourless(entry.colour) ? '#a89d88' : entry.colour, SHEET.relief, 0, entry.id);
  return undefined;
}

export function egyptianWork(entry: PlaceholderEntry): Work | null {
  if (entry.id === LION) return { entry: { ...entry, display: 'floor', size: LION_SIZE }, form: lionForm() };
  if (entry.id === RANEB) return { entry: { ...entry, display: 'floor', size: STELA_SIZE }, form: stelaForm() };
  if (entry.id === SAHURE) return { entry: { ...entry, size: COLUMN }, form: palmColumn() };
  // He stands on the floor: the block is his own.
  if (entry.id === MENTUHOTEP) return { entry: { ...entry, display: 'floor', size: KING }, form: kingForm() };
  const wide = SHEETS.get(entry.id) ?? (isFacsimile(entry) ? entry.size.w : undefined);
  if (wide !== undefined) return { entry: { ...entry, kind: 'slab', display: 'wall', size: { h: entry.size.h + 2 * FRAMED, w: wide + 2 * FRAMED, d: 0.03 } }, form: canvas() };
  if (entry.id === METTERNICH) return { entry: { ...entry, size: METTERNICH_SIZE }, form: canvas(), parts: metternich };
  if (entry.id === LION_HEAD) return { entry: { ...entry, size: { ...entry.size, d: 0.06 } }, form: canvas() };
  if (CHESTS.has(entry.id)) return { entry: { ...entry, kind: 'frame' } };
  if (CARVED.has(entry.id)) return { entry, form: canvas() };
  if (entry.id === SHROUD) return { entry: { ...entry, kind: 'slab', size: { ...entry.size, d: 0.05 } }, form: canvas() };
  if (isPapyrus(entry)) {
    const { h, w, d } = entry.size;
    // A long roll's record gives its length as a depth.
    const long = entry.sizeFrom.d === 'estimate' ? w : Math.max(w, d);
    return { entry: { ...entry, kind: 'slab', size: { h, w: long, d: GLAZED } }, form: canvas() };
  }
  if (ANTHROPOID.has(entry.id)) {
    const { h, w, d } = entry.id === PRINCE.id ? PRINCE.size : entry.size;
    // Records of standing ones estimate a square plan, or take in a base.
    if (h > Math.max(w, d)) return { entry: { ...entry, size: { h, w: Math.min(w, 0.5 * h, 0.32 * h + 0.2), d: Math.min(d, 0.3 * h) } }, form: coffinForm(), parts: [STANDING] };
    return { entry: { ...entry, size: { h, w, d } }, form: coffinForm(), ...(w > d ? { parts: [ALONG_WIDTH] } : {}) };
  }
  const statue = statueOf(entry);
  return statue && { entry: ON_PEDESTALS.has(entry.id) ? { ...statue.entry, display: 'floor' } : statue.entry, form: statue.form };
}
