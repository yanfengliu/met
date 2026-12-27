/** What a record says a work is made of, in the words the forms' paints know (src/model/galleries/forms/palette.ts). */

/** A placed work as the rules read it. */
export interface Row {
  readonly id: number;
  readonly name: string;
  readonly title: string;
  readonly medium: string;
  readonly date: string;
  readonly dept: string;
  readonly gallery: string;
  readonly colour: string;
  readonly kind: string;
  readonly display: string;
  /** Metres; an axis the record does not measure is an estimate, see `measured`. */
  readonly size: { readonly w: number; readonly h: number; readonly d: number };
  readonly measured: { readonly w: boolean; readonly h: boolean; readonly d: boolean };
  /** Its case or its place on the wall is built to this size (src/model/galleries/lehman.ts): it is taken as it stands. */
  readonly fixed?: boolean;
}

/** The year a record's date begins with; before our era it is negative. */
export function yearOf(date: string): number {
  const old = /B\.?C/i.test(date), year = /\b(\d{3,4})\b/.exec(date)?.[1], century = /(\d{1,2})(?:st|nd|rd|th)/.exec(date)?.[1], v = year ? Number(year) : century ? Number(century) * 100 - 50 : 1800;
  return old ? -v : v;
}

type Named = readonly (readonly [says: RegExp, stuff: string])[];
/** The stuff the medium names first. */
function first(medium: string, among: Named, other: string): string {
  let best = other, at = Infinity;
  for (const [says, stuff] of among) { const i = medium.search(says); if (i >= 0 && i < at) { at = i; best = stuff; } }
  return best;
}

const WOODS: Named = [
  [/ebony|ebonized/, 'black-wood'], [/mahogany|cherry|padouk|purpleheart/, 'red-wood'], [/rosewood|kingwood|walnut|purplewood|huanghuali|olivewood/, 'dark-wood'], [/tulipwood|satinwood|amboyna|marquetry|fruitwood|bois satin/, 'skin:#9a6238'],
  [/oak|teak|cedar|\belm\b|pear/, 'wood'], [/maple|pine|birch|poplar|\bash\b|beech|hickory|basswood|linden|limewood|cypress|butternut|spruce|softwood|aspen|bamboo/, 'pale-wood'], [/lacquer/, 'black-wood'],
];
/** A piece of furniture's stuff. */
export function woodOf(row: Row): string {
  const m = row.medium.toLowerCase();
  if (/japanned/.test(m)) return 'black-wood';
  if (/^gil(t|ded)[- ]?(gesso|wood|and)|^gilt gesso|^gilded gesso/.test(m) || /(?<!part(?:ly|ially) )(?:gilded|gilt)(?: and \w+)? (?:wood|walnut|beech\w*|oak|pine|gesso|mahogany|linden|limewood|fruitwood|mountain ash|poplar)/.test(m)) return 'gilt';
  if (/^(?:hard-paste|soft-paste) porcelain/.test(m)) return 'porcelain';
  if (/^(?:marble|statuary)/.test(m)) return 'marble';
  if (/^(?:cast |wrought )?iron/.test(m)) return 'iron';
  if (/^steel/.test(m)) return 'steel';
  if (/^brass/.test(m)) return 'brass';
  if (/^(?:gilt|gilded) (?:bronze|brass)/.test(m)) return 'gilt';
  if (/lacquer/.test(m) && /japanese|chinese|coromandel/.test(m)) return 'black-wood';
  return first(m, WOODS, 'wood').replace(/^skin:/, '');
}

const DYES: Named = [
  [/crimson|\bred\b|rouge/, '#8e2b32'], [/\bblue\b/, '#46689c'], [/\bgreen\b/, '#55805a'], [/lavender|lilac/, '#9d8fbb'], [/\bpink\b/, '#c98f96'], [/cream-colou?red|cream silk|\bwhite\b/, '#ddd0b4'], [/yellow|gold brocaded/, '#c09a48'], [/leather|morocco/, '#6b3a2a'], [/horsehair/, '#2b2624'],
];
const SILKS = ['#8a2f35', '#4f755c', '#45658f', '#b3914b', '#a35c64', '#7f7c4e', '#c8b48c', '#7a3f57'];
/** What covers a seat: the colour its medium tells, else one of the silks and wools such seats have worn, by the work's id. */
export function coverOf(row: Row): string {
  const m = row.medium.toLowerCase(), told = first(m, DYES, '');
  return told === '' ? (SILKS[row.id % SILKS.length] ?? '#8a2f35') : told;
}

const STUFFS: Named = [
  [/silver[- ]gilt|(?:gilded|gilt) (?:silver|bronze|brass|copper|metal|steel)|gilt[- ]bronze|(?:^|[ ,;])gold(?![ -]?leaf|en| lacquer| ground| thread)|ormolu|tombak/, 'gilt'], [/silver|platinum|nickel/, 'silver'], [/brass/, 'brass'], [/bronze|copper/, 'bronze'], [/steel/, 'steel'], [/iron/, 'iron'], [/pewter|zinc|\blead\b/, 'pewter'],
  [/porcelain|bone china/, 'porcelain'], [/faience/, 'glaze'], [/stoneware|stonepaste|earthenware|maiolica|raku|glazed/, 'glaze'], [/terracotta|terra-cotta/, 'terracotta'], [/ceramic|pottery|\bclay\b/, 'clay'],
  [/marble/, 'marble'], [/limestone/, 'limestone'], [/red sandstone/, 'red-stone'], [/sandstone/, 'sandstone'], [/quartzite/, 'red-stone'], [/schist|phyllite|chlorite/, 'schist'], [/granite|basalt|diorite|greywacke|granodiorite|black stone|volcanic|andesite|slate/, 'dark-stone'], [/travertine|alabaster|calcite/, 'alabaster'], [/jade|nephrite|serpentine|jasper|agate/, 'jade'], [/gypsum|plaster|stucco/, 'plaster'], [/\bstone\b/, 'grey-stone'],
  [/ivory|\bbone\b/, 'ivory'], [/shell|mother-of-pearl/, 'shell'], [/leather|\bhide\b/, 'leather'], [/lacquer/, 'lacquer'], [/bamboo|raffia|pandanus|\bcane\b|straw|reed|grass|fiber|root/, 'straw'], [/cotton|silk|wool|linen|velvet|camelid|flax|barkcloth/, 'cloth'], [/glass|rock crystal/, 'glass'],
  [/ebony|ebonized/, 'black-wood'], [/mahogany|cherry/, 'red-wood'], [/walnut|rosewood/, 'dark-wood'], [/maple|pine|birch|poplar|\bash\b/, 'pale-wood'], [/wood|oak|cedar|sycomore|sycamore/, 'wood'],
];
/** Any work's stuff. Bronze from the ground of Greece, Rome, Egypt and early China is green. */
export function stuffOf(row: Row): string {
  const m = row.medium.toLowerCase(), stuff = first(m, STUFFS, 'grey-stone');
  return stuff === 'bronze' && yearOf(row.date) < 700 ? 'green-bronze' : stuff;
}
