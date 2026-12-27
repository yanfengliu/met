/** Vessels: which outline, handles and decoration a record's name, medium, date and measures call for, in the words of src/model/galleries/forms/vessels.ts. */
import { stuffOf, yearOf } from './stuffs.js';
import type { Row } from './stuffs.js';

const pick = <T>(among: readonly T[], id: number): T => among[id % among.length] as T;

/** A vase's outline by how slim it is; `h` over `w`. */
function vase(row: Row): string {
  const { w, h } = row.size, k = row.measured.w && row.measured.h ? h / w : pick([1.5, 2.1, 1.2, 2.8], row.id);
  if (k > 2.7) return pick(['tall', 'gu', 'bottle'], row.id);
  if (k > 1.85) return pick(['vase', 'meiping', 'bottle', 'tall'], row.id);
  if (k > 1.35) return pick(['jar', 'vase wide:1.25', 'ginger', 'hu'], row.id);
  return k > 0.95 ? pick(['round', 'jar', 'ginger wide:1.15'], row.id) : pick(['deep', 'round wide:1.1'], row.id);
}

/** The Greek painters' pots by the names archaeologists give them, and their technique by the room, the date and the stuff. */
function greek(row: Row, says: string): string | null {
  const year = yearOf(row.date), m = row.medium.toLowerCase(), glaze = /glass/.test(m) ? 'skin:glass' : /bronze/.test(m) ? 'plain skin:green-bronze' : /gold/.test(m) ? 'chased skin:gilt' : /silver/.test(m) ? 'fluted skin:silver' : /marble/.test(m) ? 'skin:marble' : /alabaster/.test(m) ? 'skin:alabaster' : '';
  const room = Number(row.gallery), art = glaze !== '' ? glaze : year < -1050 ? 'bands skin:clay' : year < -690 ? 'geometric' : year < -520 || room === 154 || room === 155 ? (row.id % 5 === 4 ? 'red' : 'black') : /lekythos/.test(says) && row.id % 2 === 1 ? 'white' : 'red';
  const KINDS: readonly (readonly [RegExp, string])[] = [
    [/volute/, 'krater volutes'], [/bell[- ]krater/, 'krater loops'], [/calyx/, 'calyx loops'], [/column[- ]krater/, 'column ears'], [/lebes gamikos/, 'round ears lid steep'], [/dinos|lebes|cauldron/, 'deep'], [/krater/, 'krater loops'], [/psykter/, 'psykter'], [/pelike/, 'belly ears'], [/loutrophoros/, 'tall ears wide:0.8'], [/amphoriskos|amphora/, /neck/.test(says) || row.id % 2 ? 'amphora ears' : 'belly ears'], [/stamnos/, 'jar level lid'],
    [/hydria|kalpis|water jar/, 'hydria level one'], [/kantharos|cantharus/, 'cup wings'], [/skyphos|cotyle/, 'skyphos level'], [/kylix|drinking cup|stemless/, 'kylix level'], [/lekythos|oil flask/, 'lekythos one'], [/oinochoe|chous|\bjug\b|olpe/, 'oinochoe loop trefoil'], [/alabastron/, 'alabastron'], [/aryballos/, 'aryballos one'], [/pyxis/, 'pyxis lid'], [/phiale|libation/, 'phiale'], [/askos/, 'round loop beak'], [/rhyton/, 'jug one'], [/plate/, 'plate'],
    [/mortar/, 'mortar'], [/situla|bucket/, 'deep bail'], [/amphora/, 'amphora ears'], [/bottle|flask|unguent/, 'flask'], [/ladle/, 'cup one'], [/cup|beaker/, 'cup one'], [/bowl|dish/, 'bowl'], [/jar|vase|urn/, 'jar loops'], [/ewer/, 'oinochoe loop'], [/lamp/, ''],
  ];
  const kind = KINDS.find(([k]) => k.test(says))?.[1];
  if (kind === undefined || kind === '') return null;
  return kind === 'plate' ? `plate ${art}` : `vessel ${kind} ${art}`;
}

/** How a pot is decorated. */
function decked(row: Row, says: string): string {
  const m = row.medium.toLowerCase(), { id, dept } = row, glazed = `skin:!${row.colour}`, year = yearOf(row.date);
  if (/enamel on copper|painted enamel/.test(m)) return 'scene';
  if (/porcelain|bone china|stonepaste|faience|tin-glazed|delft|earthenware|stoneware|terracotta|ceramic|clay|pottery|maiolica|raku|glaz|jasperware/.test(m)) {
    if (/maiolica/.test(m) || (/tin-glazed/.test(m) && dept.startsWith('Robert'))) return 'maiolica';
    if (/luster|lustre/.test(m)) return 'lustre';
    if (/cobalt|underglaze[- ]blue|painted in (?:cobalt[- ])?blue|underglaze painted in blue/.test(m) && !/enamels/.test(m)) return 'blue';
    if (/tin-glazed|faience/.test(m)) return dept.startsWith('Islamic') ? 'islamic' : pick(['blue', 'flowers', 'maiolica'], id);
    if (dept.startsWith('Islamic')) {
      if (/slip-painted|slip decoration|white slip/.test(m)) return /splash/.test(m) ? 'splash skin:!#c9a45a' : /inscription|arabic|kufic/.test(says) ? 'script skin:!#e6dcc2' : 'carved skin:!#d9c79a';
      if (/polychrome|several colors/.test(m)) return pick(['flowers', 'blue', 'islamic'], id);
      if (/blue|turquoise/.test(m)) return 'islamic';
      return /monochrome|unglazed/.test(m) ? `carved ${glazed}` : pick(['blue', 'islamic', 'lustre'], id);
    }
    if (dept.startsWith('Asian') || /jingdezhen|imari|kakiemon/.test(m)) {
      if (/overglaze|enamel/.test(m)) return pick(['flowers', 'posies', 'scene'], id);
      if (/iron|ash glaze|tenmoku|natural ash|temmoku/.test(m)) return `drip ${glazed}`;
      if (/celadon|carved|incised|relief/.test(m)) return `carved ${glazed}`;
      if (/crackle|raku/.test(m)) return `crackle ${glazed}`;
      return year < 0 ? 'bands skin:clay' : /white|porcelain/.test(m) && !/glaze/.test(m) ? 'plain skin:porcelain' : `plain ${glazed}`;
    }
    if (/porcelain/.test(m)) {
      if (/s.vres|soft-paste/.test(m) || (/ground/.test(m) && id % 2)) return `ground`;
      if (/monumental|century|jasmin/.test(says)) return 'ground';
      return pick(['posies', 'scene', 'flowers', 'ground'], id);
    }
    if (/jasperware/.test(m)) return 'relief skin:!#6f8fb8 cloth:porcelain';
    if (/salt-glazed|stoneware/.test(m)) return dept.startsWith('The American') && year < 1880 ? `drip ${glazed}` : pick([`plain ${glazed}`, `drip ${glazed}`, `petals ${glazed}`], id);
    if (/lead-glazed|lead glaze/.test(m)) return `relief ${glazed}`;
    if (/slip/.test(m)) return 'feather skin:!#b5762f';
    if (/terracotta|clay|ceramic|burnished/.test(m) || /burnish/.test(m)) return `${pick(['bands', 'carved', 'net'], id)} skin:clay`;
    return pick([`petals ${glazed}`, `plain ${glazed}`, `ribbed ${glazed}`, 'posies'], id);
  }
  if (/glass|crystal/.test(m)) return /enamel|gilded|gilt/.test(m) ? pick(['scene', 'script', 'chased'], id) + ' skin:glass gilt:gilt' : /vetro|opaque white/.test(m) ? 'stripes skin:!#c9d2d0' : /favrile|opal/.test(m) ? `feather ${glazed}` : pick(['plain', 'ribbed', 'fluted'], id) + ' skin:glass';
  const stuff = stuffOf(row);
  if (['gilt', 'silver', 'brass', 'bronze', 'green-bronze', 'pewter', 'steel'].includes(stuff)) return `${pick(year > 1890 ? ['plain', 'petals', 'chased'] : ['chased', 'gadroon', 'fluted', 'plain', 'relief'], id)} skin:${stuff}`;
  return `${/carved/.test(m) ? 'carved' : 'plain'} skin:${stuff}`;
}

const POTS: readonly (readonly [says: RegExp, line: (row: Row, says: string) => string])[] = [
  [/punch pot|tea ?pot|wine pot/, (r) => `teapot spout ${r.id % 2 ? 'grip' : 'one'} lid low`], [/tea ?kettle|kettle/, () => 'teapot spout bail lid low'], [/tea urn/, () => 'urn loops lid beast'], [/sugar caster|caster\b/, () => 'caster'],
  [/tankard/, () => 'tankard grip lid low'], [/roemer/, () => 'goblet'], [/goblet|standing cup|\bcovered cup|ciborium/, (r) => `goblet${/cover/.test(r.title.toLowerCase() + r.name.toLowerCase()) ? ' lid steep' : ''}`], [/chalice/, () => 'chalice'], [/tazza|compote/, (r) => `goblet wide:1.7${/cover/.test(r.title.toLowerCase()) ? ' lid' : ''}`],
  [/tureen/, () => 'tureen loops lid beast oval'], [/ewer and basin/, () => 'jug one beak'], [/ewer/, (r) => (r.dept.startsWith('Islamic') ? 'bottle one swan lid steep' : (r.id % 2 ? 'oinochoe loop beak' : 'jug one beak'))], [/cruet/, () => 'flask one swan'], [/pitcher|jug\b/, () => 'jug one beak'],
  [/monteith/, () => 'basin lobed'], [/wine cistern|cistern/, () => 'basin oval legs:4'], [/punch ?bowl/, () => 'bowl wide:0.9'], [/two-handled|cup with two handles|cup and cover|caudle/, () => 'cup loops lid'],
  [/salver|\btray\b|plateau/, () => 'tray'], [/platter/, () => 'PLATE oval'], [/large dish|charger|\bplate\b|tondino|tagliere/, () => 'PLATE'], [/\bdish\b|saucer/, (r) => (r.size.d < 0.25 * r.size.w ? 'PLATE' : r.size.h < 0.22 * r.size.w ? 'dish' : 'bowl')],
  [/potpourri/, () => 'urn lid steep'], [/perfume burner|incense burner|censer/, (r) => (r.dept.startsWith('Asian') ? 'censer legs:3 upright lid beast' : 'censer legs:3 lid steep')], [/ginger/, () => 'ginger lid'], [/apothecary|albarello|pharmacy/, () => 'beaker wide:1.2'], [/covered jar|jar with cover|covered vase|vase with cover|lidded jar/, (r) => `${r.id % 2 ? 'jar' : 'ginger'} lid`],
  [/double[- ]gourd|double vase|gourd[- ]shaped|gourd/, () => 'gourd'], [/beaker vase/, () => 'gu'], [/pilgrim|moon ?flask|canteen/, () => 'flask flat ears'], [/meiping|prunus vase/, () => 'meiping'], [/beaker|tumbler/, () => 'beaker'], [/broth bowl|porringer/, () => 'cup loops lid low'], [/sugar bowl/, () => 'jar loops lid low'],
  [/hearth jar|storage jar|water jar|\bjar\b|\bpot\b/, (r) => pick(['jar', 'ginger', 'round', 'jar lid'], r.id)], [/jardini|cachepot|flowerpot/, () => 'deep'], [/\burn\b/, () => 'urn ears lid steep'], [/bottle|decanter|flagon/, (r) => pick(['bottle', 'flask', 'tall'], r.id)], [/flask/, () => 'flask'],
  [/bowl with cover|lidded bowl|covered bowl/, () => 'deep lid'], [/\bbowl\b|tea ?bowl/, (r) => (r.size.h < 0.22 * r.size.w ? 'dish' : r.size.h < 0.55 * r.size.w ? 'bowl' : 'deep')], [/basin/, () => 'basin'], [/cup|\bmug\b/, (r) => pick(['cup', 'cup one'], r.id)], [/mortar/, () => 'mortar'], [/vase|vessel/, vase],
];

/** A vessel's line, or null when the record's name is no vessel's. */
export function potOf(row: Row): string | null {
  const says = `${row.name} ${row.title}`.toLowerCase();
  if (row.dept.startsWith('Greek')) return greek(row, says);
  const name = row.name.toLowerCase(), found = POTS.find(([k]) => k.test(name)) ?? POTS.find(([k]) => k.test(says));
  if (!found) return null;
  const shape = found[1](row, says), cover = decked(row, says), flat = shape === 'dish' && row.measured.h && (row.size.h < 0.24 * row.size.w || row.size.d < 0.25 * row.size.w), painted = /^(blue|flowers|posies|scene|islamic|maiolica|lustre|ground)/.test(cover);
  // A shallow painted dish stands on edge in its case, so its picture is seen.
  if (shape.startsWith('PLATE') || (flat && (painted || row.size.d < 0.25 * row.size.w))) return `plate${shape.startsWith('PLATE') ? shape.slice(5) : ''} ${cover === 'blue' && row.id % 5 < 3 ? 'willow' : cover}`;
  return `vessel ${shape} ${cover}`;
}
