/**
 * The size, the turn and the fineness a work is built at. The record's own measures stand; an axis it only estimates is taken from the form's natural
 * proportions, and a figure is never pressed or stretched by more than a third. Long animals and riders show their side, dishes stand on edge, books lie open.
 */
import type { FormShape } from '../../src/build/forms.js';
import type { Cast } from '../../src/model/galleries/forms/cast.js';
import type { Size, Told } from '../../src/model/galleries/forms/work.js';
import type { Said } from './lines.js';
import type { Row } from './stuffs.js';

/** The most triangles one work may have near by. */
export const MOST = 9000;
const LONG = 1.25, PRESS = 1.33, BY_HAND = /^1[0-3]\d$/;

export interface Kit { readonly natural: (line: string, told: Told) => Size; readonly assemble: (line: string, told: Told) => Cast }
export interface Settled { readonly size: Size; readonly told: Told; readonly shape: FormShape; readonly notes: string }

type V = readonly [w: number, h: number, d: number];
const spread = (a: number, b: number): number => Math.max(a / b, b / a);
/** Things held in the hand or hung up: the record gives their measures in any order. */
const HELD = /^(handled|amulet|jewel (?!bracelet|ring)|sword|dagger|warclub|polearm|gun|wind|strung|spoon|tusk|limb|idol|warbow|rod|wear|struck)\b/;
const EDGE = /^(plate|jewel (bracelet|ring)|buckler|tondo)\b/, FURNITURE = /^(mingtable|wardrobe|yokechair|daybed|mingstool|chair|sofa|bench|stool|throne-seat|table|chest|clock|bed|keyboard|screen|coffin|candlestick|cart)\b/;
const FREE = /^(vessel|architecture|plaque|frieze|niche|altar|hanging|cloth|costume|garment|casket|basketry|model|boat|sheet|game|column|mantel|cross|arms|lunette|picture|pane|kakemono|stone|fountain|tub|monument|grille|door|linga|block|coffin|mummy|drum|lamp|keman|fanleaf|sledge|obelisk|andiron|stove|firescreen|cantoria)\b/;
const PERMUTED: readonly (readonly [number, number, number])[] = [[0, 1, 2], [2, 1, 0], [1, 0, 2], [2, 0, 1], [1, 2, 0], [0, 2, 1]];

/** The record's three measures in the order that suits the form best; the order given is kept unless another suits it clearly better. */
function ordered(have: V, like: V, among: typeof PERMUTED): V {
  const off = (v: V): number => { const r = v.map((x, i) => Math.log(x / (like[i] ?? 1))); return Math.max(...r) - Math.min(...r); };
  let best = have, least = off(have) - 0.35;
  for (const p of among.slice(1)) { const v = p.map((i) => have[i] ?? 0) as unknown as V, o = off(v); if (o < least) { least = o; best = v; } }
  return best;
}

export function settle(row: Row, said: Said, kit: Kit): Settled {
  const { words } = said, seed = row.id % 9973, many = words.includes(' || '), notes: string[] = [], held = !many && HELD.test(words), free = !many && FREE.test(words), piece = !many && FURNITURE.test(words);
  const from: V = row.fixed === true ? [row.size.w, row.size.h, row.size.d] : said.size ?? [row.measured.w ? row.size.w : 0, row.measured.h || !(row.measured.w || row.measured.d) ? row.size.h : 0, row.measured.d ? row.size.d : 0];
  const tall = from[1] > 0 ? from[1] : Math.max(from[0], from[2]), base: Told = { sample: row.colour, seed, size: { w: 0, h: tall, d: 0 }, fine: 0.4 };
  const plain = kit.natural(words, base), beastly = /(^|\|\| )(beast|ride|creature|turtle|snake|lizard|geometric)/.test(words);
  // A rider on a post, no wider than the post, keeps facing its visitor.
  const narrow = row.measured.w && row.measured.d && plain.d / plain.h > 2 * (Math.max(row.size.w, row.size.d) / row.size.h);
  const turn = beastly && plain.d > LONG * plain.w && !narrow ? (row.id % 2 === 0 ? 90 : -90) : 0;
  const own: V = turn === 0 ? [plain.w, plain.h, plain.d] : [plain.d, plain.h, plain.w];
  let known = from;
  if (said.size === undefined && row.fixed !== true) {
    const all = known.every((v) => v > 0), [w, h, d] = known;
    if (/^book\b/.test(words) && all) {
      // A page's height and breadth, whichever way it was measured: an open book is two pages wide on its cradle.
      const [thick = 0.02, narrow = 0.2, long = 0.3] = [...known].sort((a, b) => a - b);
      known = /open|album/.test(words) ? [2 * narrow, 0.42 * long + thick, 0.85 * long] : [narrow, long, 0];
    } else if (!many && EDGE.test(words) && all && h < 0.6 * Math.min(w, d)) known = [Math.max(w, d), Math.min(w, d), h];
    else if (all && held) known = ordered(known, own, PERMUTED);
    else if (all && (!many || turn !== 0)) known = ordered(known, own, PERMUTED.slice(0, 2));
    else if (w === 0 && d > 0 && own[0] > LONG * own[2] && spread(d / h, own[0] / own[1]) < spread(d / h, own[2] / own[1])) known = [d, h, 0];
    if (known !== from) notes.push(`as ${known.map((v) => v.toFixed(2)).join('×')}`);
  }
  // A basin or a dish that would come out more than 0.7 m wide for its one measure has its breadth given, not its height.
  if (!many && words.startsWith('vessel') && row.fixed !== true && known[0] === 0 && known[2] === 0 && own[0] > 1.7 * own[1] && (own[0] / own[1]) * known[1] > 0.7) known = [known[1], (known[1] * own[1]) / own[0], 0];
  const small = piece && known[1] > 0 && known[1] < 0.3 ? Math.min(12, 0.75 / known[1]) : 1, asked: Told = { ...base, size: { w: known[0], h: known[1], d: known[2] }, turn, grow: small };
  const real = kit.natural(words, asked), shown: V = [real.w / small, real.h / small, real.d / small];
  const pot = !many && words.startsWith('vessel'), size = row.fixed === true ? { w: known[0], h: known[1], d: known[2] } : pot && known[0] > 0 && known[1] > 0 ? potSize(known, own) : fitted(known, shown, { free, piece, held }, notes);
  // The Egyptian rooms were set by hand, each work lying the way its record's measures run: what is long that way stays so, and shows its side to the other.
  const across = BY_HAND.test(row.gallery) && spread(size.w, size.d) > LONG && spread(row.size.w, row.size.d) > LONG && size.w > size.d !== row.size.w > row.size.d;
  if (across) notes.push('kept its way of lying');
  // The worker sees the rounded measures. Use them here too, even where a tenth of a millimetre changes a row of stitches.
  const fine = (v: number): number => Math.max(0.001, Math.round(v * 10_000) / 10_000);
  const whole = { w: fine(across ? size.d : size.w), h: fine(size.h), d: fine(across ? size.w : size.d) };
  let told: Told = { sample: row.colour, seed, size: whole, turn: across ? (turn === 0 ? 90 : 0) : turn, grow: small, fine: 1 }, cast = kit.assemble(words, told);
  // First pare the turned pieces and figures. Below a quarter, a crowded group also needs fewer samples on its surfaces.
  for (let k = 0; k < 18 && cast.idx.length / 3 > MOST && (told.fine ?? 1) > 0.14; k += 1) {
    const old = told.fine ?? 1, factor = Math.min(0.92, Math.sqrt((MOST - 300) / (cast.idx.length / 3)));
    told = { ...told, fine: Math.max(old > 0.25 ? 0.25 : 0.14, Math.round(100 * old * factor) / 100) };
    cast = kit.assemble(words, told);
  }
  // Fitting needs only the triangle count. Light and colour the final mesh once, after the last reduction.
  const shape = cast.shape(told.size.w, told.size.h, told.size.d, told.seed);
  return { size: told.size, told, shape, notes: notes.join(', ') };
}

/**
 * A vessel at its measures, once they are read for what they are. A record that gives three of them, or two that suit the shape, is taken at its word.
 * One that gives a bowl higher than wide names its height first; one that gives the same number twice names a diameter and no height; and a pot a third as
 * wide as its shape is given by its foot or its mouth, so it is made as wide as lies between that and the shape's own.
 */
function potSize([w, h, d]: V, own: V): Size {
  const like = own[0] / own[1], open = like > 1.7, off = (r: number): number => Math.abs(Math.log(r / like)), whole = d > 0 && Math.abs(w - d) > 0.005 * w, deep = (wide: number): number => (wide * own[2]) / own[0];
  if (open && Math.abs(w - h) < 0.005 * w) return { w, h: w / like, d: deep(w) };
  if (open && !whole && w < h && off(h / w) + 0.35 < off(w / h)) return { w: h, h: w, d: deep(h) };
  const broad = w / h / like;
  if (!whole && broad < (open ? 0.22 : 0.45)) { const wide = Math.sqrt(w * like * h); return { w: wide, h, d: deep(wide) }; }
  if (broad > 4.5) return { w, h: w / like, d: deep(w) };
  return { w, h, d: d > 0 && d > 0.4 * deep(w) && d < 2.5 * deep(w) ? d : deep(w) };
}

/** Any other work at its known measures, the rest in proportion to `shown`, what it comes out at by itself. */
function fitted(known: V, shown: V, { free, piece, held }: { readonly free: boolean; readonly piece: boolean; readonly held: boolean }, notes: string[]): Size {
  const loose = free || piece;
  // The height decides the scale; where the form follows its measures the most of them do.
  const shares = known.map((v, i) => (v > 0 ? v / (shown[i] ?? 1) : 0)).filter((v) => v > 0).sort((a, b) => a - b), scale = !loose && known[1] > 0 ? known[1] / shown[1] : (shares[Math.floor((shares.length - 1) / 2)] ?? 1);
  const axis = (i: 0 | 1 | 2): number => {
    const have = known[i], like = shown[i] * scale, off = have / like;
    if (have <= 0) return like;
    if (i === 1 && !free) return have;
    if (off > (loose ? 4 : 2.6) || off < (loose ? 0.25 : 1 / 2.6)) { notes.push(`${'whd'[i] ?? ''} ${have.toFixed(3)} for ${like.toFixed(3)}`); return like; }
    return loose || held ? have : Math.max(like / PRESS, Math.min(like * PRESS, have));
  };
  return { w: axis(0), h: axis(1), d: axis(2) };
}
