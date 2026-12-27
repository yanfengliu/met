/** Furniture, looking glasses, clocks and lights: the words for src/model/galleries/forms/{seats,cases,lights}.ts that a record's name, woods, date and country call for. */
import { coverOf, stuffOf, woodOf, yearOf } from './stuffs.js';
import type { Row } from './stuffs.js';

const skin = (row: Row): string => `skin:${woodOf(row)}`;
const american = (row: Row): boolean => row.dept.startsWith('The American');
const french = (row: Row, says: string): boolean => /fauteuil|berg.re|canap|chaise|\bla reine\b|commode|secr.taire|lustre|bras de|ottomane/.test(says) || (/^(52[2-9]|539|54[0-9])$/.test(row.gallery) && !american(row));

/** Chairs, sofas, stools and benches. */
function seat(row: Row, says: string): string | null {
  const y = yearOf(row.date), wood = skin(row), cover = `cloth:${coverOf(row)}`, arms = /arm|easy|berg|fauteuil|corner|throne|desk chair/.test(says) ? 'arms ' : '';
  if (/garden/.test(says)) return `sofa lattice straight ${wood}`;
  if (/stool/.test(says)) return `stool ${row.id % 2 ? 'cabriole' : 'turned'} padded ${wood} ${cover}`;
  if (/t.te-.-t.te/.test(says)) return `sofa oval pierced carved cabriole ${wood} ${cover}`;
  if (/bench/.test(says)) return `bench padded carved ${wood} ${cover}`;
  if (/sofa|settee|couch|canap|cassapanca|daybed/.test(says)) {
    if (/cassapanca/.test(says)) return `sofa straight carved panel plank ${wood}`;
    if (french(row, says)) return `sofa padded carved ${y < 1768 ? 'cabriole' : 'fluted'} ${wood} ${cover}`;
    if (y > 1890) return `sofa slats square ${wood} cloth:leather`;
    if (y > 1868) return `sofa padded tufted turned carved ${wood} ${cover}`;
    if (y > 1838) return `sofa oval tufted carved cabriole ${wood} ${cover}`;
    if (y > 1812) return `sofa rolled ${row.id % 2 ? 'sabre' : 'ball'} carved ${wood} ${cover}`;
    if (y > 1788) return `sofa straight carved ${row.id % 2 ? 'fluted' : 'taper'} ${wood} ${cover}`;
    return `sofa rolled ${y < 1760 ? 'cabriole' : 'square'} ${wood} ${cover}`;
  }
  if (!/chair|sgabello|fauteuil|berg/.test(says)) return null;
  if (/easy chair/.test(says)) return `chair arms wing ${y < 1835 ? 'cabriole' : 'turned tufted'} ${wood} ${cover}`;
  if (/rocking/.test(says)) return `chair arms ladder rockers turned ${wood} cloth:straw`;
  if (/sgabello/.test(says)) return `chair splat carved plank ${wood}`;
  if (/slipper/.test(says)) return `chair oval pierced carved cabriole ${wood} ${cover}`;
  if (row.dept.startsWith('Asian')) return `chair ${arms}splat square stretcher ${wood} cloth:straw`;
  if (row.dept.startsWith('Islamic')) return `chair splat pierced cane taper ${wood} cloth:straw`;
  if (french(row, says)) return `chair ${arms}${y > 1768 && y < 1795 ? pick(['oval', 'padded'], row.id) : 'padded'} carved ${y < 1725 ? 'baluster stretcher' : y < 1768 ? 'cabriole' : y < 1795 ? 'fluted' : 'sabre'} ${wood} ${cover}`;
  if (y < 1700) return american(row) ? `chair ${arms}${row.id % 2 ? 'panel plank' : 'spindle'} turned stretcher ${wood} cloth:straw` : `chair ${arms}padded carved baluster stretcher ${wood} ${cover}`;
  if (y < 1732) return `chair ${arms}${row.id % 2 ? 'ladder' : 'splat'} turned stretcher ${wood} cloth:straw`;
  if (y < 1758) return `chair ${arms}splat cabriole ${wood} ${cover}`;
  if (y < 1790) return `chair ${arms}splat pierced carved ${row.id % 3 ? 'cabriole' : 'square stretcher'} ${wood} ${cover}`;
  if (y < 1812) return `chair ${arms}${pick(['shield', 'lattice', 'shield'], row.id)} taper ${wood} ${cover}`;
  if (y < 1838) return `chair ${arms}${pick(['lyre', 'straight', 'lyre'], row.id)} sabre ${wood} ${cover}`;
  if (y < 1870) return `chair ${arms}oval pierced carved cabriole ${wood} ${cover}`;
  if (y < 1893) return `chair ${arms}padded turned carved ${wood} ${cover}`;
  return `chair ${arms}${row.id % 2 ? 'spindle' : 'slats'} square ${wood} cloth:leather`;
}
const pick = <T>(among: readonly T[], id: number): T => among[id % among.length] as T;

function table(row: Row, says: string): string | null {
  if (!/table|stand\b|work ?table|desk with folding|tabouret/.test(says) || /clock|mantel|tomb/.test(says)) return null;
  const y = yearOf(row.date), m = row.medium.toLowerCase(), wood = skin(row), marble = /marble|scagliola|sarrancolin|porphyry|granite/.test(m), top = marble ? ` top:${/verde|green porphyry/.test(m) ? '#5a7360' : /rouge|rosso|griotte|sarrancolin/.test(m) ? '#9a5448' : /granite|nero/.test(m) ? 'dark-stone' : 'marble'}` : /leather/.test(m) ? ' top:#5b3a2a' : '', gilt = /gilt|gilded|ormolu|brass/.test(m) ? ' gilt:gilt' : '';
  const legs = y < 1705 ? 'baluster stretcher' : y < 1768 ? 'cabriole' : y < 1812 ? (american(row) ? 'taper' : 'fluted') : y < 1840 ? 'sabre' : y < 1870 ? 'cabriole' : y < 1893 ? 'turned' : 'square';
  if (/candle ?stand|candlestand|light stand|\bstand\b/.test(says) && !/book|umbrella|card stand|cabinet/.test(says)) return `table round pedestal ${wood}${top}${gilt}`;
  if (/round|tilt|circular/.test(says) || (/center|centre/.test(says) && Math.abs(row.size.w - row.size.d) < 0.04 && y < 1860)) return `table round pedestal carved ${wood}${top}${gilt}`;
  if (/console|pier table/.test(says)) return `table console carved ${y > 1800 ? 'shelf fluted' : y < 1768 ? 'cabriole stretcher' : 'fluted stretcher'} ${wood}${top === '' ? ' top:marble' : top}${gilt}`;
  if (/marble-slab|slab table/.test(says)) return `table legs4 carved cabriole ${wood} top:marble`;
  if (/work ?table|sewing/.test(says)) return `table legs4 deep drawers:1 ${y < 1812 ? 'taper' : 'turned'} ${wood}`;
  if (/dressing/.test(says)) return `table legs4 deep drawers:3 cabriole carved bail ${wood}${gilt}`;
  if (/writing|bureau/.test(says)) return `table legs4 deep drawers:3 ${legs} bail ${wood}${top}${gilt}`;
  if (/mechanical|eating|traveling|game|card and|backgammon/.test(says)) return `table legs4 deep drawers:1 ${legs} ${wood}${top}${gilt}`;
  if (/library/.test(says)) return `table legs4 drawers:2 ${legs} ${y > 1890 ? 'shelf ' : 'carved stretcher '}${wood}${top}${gilt}`;
  if (/pembroke|drop-leaf|draw-top/.test(says)) return `table legs4 leaves ${legs} ${wood}${top}`;
  if (/side table/.test(says)) return `table legs4 console carved ${legs} ${wood}${top}${gilt}`;
  if (/card table/.test(says)) return `table legs4 ${legs} ${y < 1790 ? 'carved ' : ''}${wood}${top}${gilt}`;
  if (row.dept.startsWith('Asian')) return `table legs4 square ${wood}`;
  return `table legs4 ${legs} ${y < 1700 ? '' : 'carved '}${wood}${top}${gilt}`;
}

function kist(row: Row, says: string): string | null {
  const y = yearOf(row.date), m = row.medium.toLowerCase(), wood = skin(row), gilt = /gilt|gilded/.test(m) ? ' gilt:gilt' : '', veneer = /marquetry|tulipwood|veneered with (?:maple|burl|panels)|purplewood|holly/.test(m) && wood !== 'skin:black-wood' ? ' cloth:#a8703f' : '', lacquer = wood === 'skin:black-wood' ? ' painted cloth:#2a2320' : '';
  if (/cassone|marriage chest|blanket chest|dower|^chest\b(?! of)/.test(says)) return `chest ${/paint/.test(m) ? `painted cloth:${pick(['#c9a86a', '#8a3a30', '#4d6a50'], row.id)}` : american(row) ? 'painted cloth:#d8c8a0' : 'people'} plinth flat ${wood}${gilt}`;
  if (/high chest|chest-on-chest|highboy/.test(says)) return `chest feet:0.3 upper at:0.52 drawers:2 over:4 pair ${y > 1740 ? 'pediment ' : ''}cabriole bail ${wood}${/japanned/.test(m) ? ' cloth:#7a3a28' : ''}`;
  if (/chest of drawers|chest-on-frame/.test(says)) return `chest feet:0.1 drawers:4 pair bail ${wood}${veneer}`;
  if (/commode/.test(says)) return y < 1768 ? `chest bombe mounts marble feet:0.24 cabriole ${wood}${gilt}` : `chest doors:3 mounts marble feet:0.12 fluted ring ${wood}${gilt}${veneer}${lacquer}`;
  if (/rolltop|cylinder|secretary[- ]book|desk and book/.test(says)) return `chest slant drawers:3 upper at:0.42 doors:2 ${/glass|glomis/.test(m) || y > 1790 ? 'glass' : 'panel'} ${y > 1735 && y < 1800 ? 'pediment ' : ''}feet:0.05 bail ${wood}${gilt}`;
  if (/secretary|drop-front|abattant|desk on chest|secretaire/.test(says)) return `chest doors:1 plain mounts marble feet:0.1 fluted drawers:1 upper at:0.38 flat ${wood}${gilt}${veneer}${lacquer}`;
  if (/\bdesk\b/.test(says)) return `chest slant drawers:3 feet:0.1 bail ${wood}${gilt}${veneer}`;
  if (/bookcase/.test(says)) return `chest upper at:0.34 doors:${row.size.w > 1.8 ? '4' : '2'} glass pediment plinth ${wood}${gilt}`;
  if (/wardrobe|armoire|cupboard|french press|linen press/.test(says)) return `chest doors:2 panel ${/inlay/.test(m) ? 'people inlaid ' : row.dept.startsWith('Asian') ? '' : y < 1720 ? 'carved ' : ''}plinth drawers:0 ${wood}${gilt}`;
  if (/sideboard|buffet|credenza/.test(says)) return `chest doors:${row.size.w > 1.6 ? '4' : '3'} panel feet:${y > 1785 && y < 1815 ? '0.4' : '0.08'} ${y > 1785 && y < 1815 ? 'taper' : 'turned carved'} ${wood}${gilt}`;
  if (/corner cabinet/.test(says)) return `chest doors:2 plain mounts marble feet:0.08 ${wood}${gilt}${lacquer}`;
  if (/filing|medal cabinet|coin cabinet/.test(says)) return `chest drawers:6 ring feet:0.05 flat ${wood}${gilt}`;
  if (/cabinet/.test(says)) return `chest doors:2 ${/glass/.test(m) ? 'glass' : y > 1840 ? 'panel people' : 'panel carved'} feet:0.12 turned pediment ${wood}${gilt}${veneer}`;
  if (/wash ?stand|dry sink/.test(says)) return `chest doors:1 feet:0.08 taper knob ${wood}`;
  return null;
}

function light(row: Row, says: string): string | null {
  const stuff = stuffOf(row), m = row.medium.toLowerCase(), wood = woodOf(row), metal = `skin:${/^gilded wood|^gilt wood|gilded wood/.test(m) ? 'gilt' : /ivory/.test(m) ? 'ivory' : wood === 'wood' ? stuff : wood}`, many = ({ eight: '8', nine: '9', twelve: '12', fifteen: '15', eighteen: '12', 'twenty-four': '14' } as Partial<Record<string, string>>)[/(eight|nine|twelve|fifteen|eighteen|twenty-four)-light/.exec(says)?.[1] ?? ''] ?? '8';
  if (/chandelier|hanging light|gasolier/.test(says)) return /crystal|glass/.test(m) ? `chandelier glass arms:${many} skin:${/bronze|brass|steel|alloy/.test(m) ? 'gilt' : 'glass'}` : `chandelier arms:${many} ${metal}`;
  if (/hall lantern|lantern/.test(says) && !/clock/.test(says)) return `lamp lantern round ${metal}`;
  if (/sconce|wall light|wall bracket, lights/.test(says)) return `sconce arms:${/three-light/.test(says) ? '3' : '2'} ${metal}`;
  if (/candelabr|girandole \(|candlebranch/.test(says)) return `candlestick arms:${/seven/.test(says) ? '6' : /three/.test(says) ? '3' : '4'} ${metal}`;
  if (/candlestick/.test(says)) return `candlestick ${metal}`;
  if (/andiron/.test(says)) return `andiron ${metal}`;
  if (/fire ?screen/.test(says) && row.name !== 'Fire screen') return `firescreen ${/glass/.test(m) ? 'cloth:#8fae7a skin:brass' : `skin:${wood} cloth:${coverOf(row)}`}`;
  if (/\blamp\b/.test(says) && !/sanctuary/.test(says)) return /leaded/.test(m) ? 'lamp leaded skin:bronze' : 'lamp skin:gilt';
  if (/sanctuary lamp/.test(says)) return `chandelier arms:3 ${metal}`;
  if (/\bstove\b/.test(says) && !/board/.test(says)) return /iron/.test(m) ? 'stove iron skin:iron' : 'stove skin:porcelain cloth:#3f6a9a';
  return null;
}

/** A mirror, a clock or a bed. */
function other(row: Row, says: string): string | null {
  const y = yearOf(row.date), m = row.medium.toLowerCase(), wood = skin(row), gilt = /gilt|gilded|brass/.test(m) ? ' gilt:gilt' : '';
  if (/looking glass|pier glass|\bmirror\b|overmantel|girandole|cheval glass|dressing glass|mirror frame/.test(says) && !/greek|egypt|asian/i.test(row.dept)) {
    if (/girandole/.test(says)) return `mirror round eagle carved ogee ${wood}`;
    if (/cheval|dressing glass/.test(says)) return `mirror cheval ${/cheval/.test(says) ? '' : 'box '}${wood}${gilt}`;
    return `mirror ${y > 1788 && y < 1840 ? 'crest flat' : y < 1720 ? 'crest carved ripple' : 'crest carved ogee'} ${wood}${gilt}`;
  }
  if (/tall clock|longcase|tall case|tall-case|regulator/.test(says)) return `clock tall ${wood} gilt:brass${/marquetry|burl|oystershell|satinwood/.test(m) ? ' cloth:#a8703f' : ''}`;
  if (/wall clock|cartel|hooded/.test(says)) return `clock wall ${wood}${gilt}`;
  if (/lantern clock/.test(says)) return 'clock bracket skin:brass gilt:brass';
  if (/\bclock\b/.test(says)) return `clock ${/mantel|marble, bronze/.test(`${says} ${m}`) ? 'figures' : 'bracket'} ${wood}${gilt}`;
  if (/\bbed\b|bedstead/.test(says) && !/hanging|valance/.test(says)) return `bed ${wood} cloth:${coverOf(row)}`;
  return null;
}

/** A line for a piece of furniture or a light, or null. */
export function pieceOf(row: Row): string | null {
  const says = `${row.name} ${row.title}`.toLowerCase();
  if (/^(?:asian|egyptian|greek)/i.test(row.dept) && !/chair|table|bench|stool|couch|wardrobe|cabinet/.test(says)) return null;
  for (const say of [light, other, seat, table, kist]) { const line = say(row, row.name.toLowerCase()) ?? say(row, says); if (line !== null) return line; }
  return null;
}
