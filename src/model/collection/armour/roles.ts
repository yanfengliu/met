/**
 * The armour kit's roles: how each is drawn (its colour, roughness, metalness and how its etched areas are toned), the palette every armour starts
 * from, the ornament kinds of the etched bands and the far form's tone for a band (./sculpt.ts). Data only, no three.js: the form worker loads it.
 */

/** How a role is drawn: its colour (sRGB '#rrggbb'), roughness and metalness, and how its etched areas are toned (bright steel by default, or gilt). */
export interface Finish {
  readonly colour: string;
  readonly roughness: number;
  readonly metalness: number;
  /** What the material draws on the role: etched bands in steel or gilt, gilt bands with gilt figures strewn between them, or mail of 9.5 mm or 13.5 mm links. */
  readonly etched?: 'steel' | 'gilt' | 'mail' | 'coarse mail' | 'strewn';
}

/** The pseudo-role of a cell that keeps the current role and is etched: the material draws the etching from the `finish` attribute's third value. */
export const ETCHED = 'band';
/** The far form's band tone: each ornament's mean brightness over its tile (the etched light's multiplier) and its share of bitten ground. */
export const FAR_BAND: Record<string, { readonly tone: number; readonly ground: number }> & { run: { readonly tone: number; readonly ground: number } } = {
  run: { tone: 0.632, ground: 0.56 },
  roundel: { tone: 0.451, ground: 0.807 },
  figure: { tone: 0.587, ground: 0.623 },
  field: { tone: 0.642, ground: 0.576 },
  scales: { tone: 0.907, ground: 0.155 },
  stacked: { tone: 0.93, ground: 0.105 },
};

/**
 * What a band carries: the running ornament (a vine scroll, or an interlace when the band is narrow), a roundel medallion, a standing figure, the
 * etched field (large foliate scrolls drawn at a fixed scale on the plate's own surface, `FIELD_PERIOD`, whatever the cells' shape), a row of
 * raised scales side by side with their round ends down the band, or a column of scales stacked along it, each lapping the next (35739,
 * DT271714). A column's cells are given their places by the plate (./loft.ts `PlateSpec.place`).
 */
export type Ornament = 'run' | 'roundel' | 'figure' | 'field' | 'scales' | 'stacked';
/** The tile's rows for each ornament: across a band runs from 2k to 2k + 1 for ornament k (palette.ts reads it). */
export const KIND: Readonly<Record<Ornament | 'narrow', number>> = { run: 0, narrow: 1, roundel: 2, figure: 3, field: 4, scales: 5, stacked: 6 };
/**
 * The kinds the pattern carries as first encoded (src/viewer/detail-pattern.ts): the third value 1 in a band and the second its rows, 2k + across;
 * a later kind carries 1 + k in the third value and its own place across in the second, which the field's runs past 1. So the armours placed
 * before the field and the scales keep their bytes.
 */
export const FIRST_KINDS = 4;
/** The field's period across, in metres: its along runs in these, a repeat of the tile two of them along and one across. */
export const FIELD_PERIOD = 0.096;
/** A row of scales' tongues, one every so many band widths (35739, DT271714: an etched lunette and a polished tongue in each). */
export const SCALE_RUN = 1.25;
/**
 * Each ornament's mean over its block of the tile, by its kind (`KIND`): its tone (the etched light's multiplier), its share of bitten ground and
 * its share of gilt figure (the patterned material's smoothstep(0.5, 1) of the tone). A band too far for a pixel to draw its ornament is drawn in
 * them (src/viewer/detail-pattern.ts), as the far form draws one in its kind's tone and ground (`FAR_BAND`).
 */
export const BAND_MEAN: readonly { readonly tone: number; readonly ground: number; readonly gilt: number }[] = [
  { tone: 0.632, ground: 0.56, gilt: 0.442 },
  { tone: 0.647, ground: 0.534, gilt: 0.467 },
  { tone: 0.451, ground: 0.807, gilt: 0.195 },
  { tone: 0.587, ground: 0.623, gilt: 0.377 },
  { tone: 0.642, ground: 0.576, gilt: 0.428 },
  { tone: 0.907, ground: 0.155, gilt: 0.837 },
  { tone: 0.93, ground: 0.105, gilt: 0.889 },
];
/**
 * How much of a band's width a pixel spans, along or across it, where each kind's ornament begins to fade to its mean and where it is gone: the
 * wide kinds' strokes are 0.09 to 0.18 of a band width, the field's lines and stems 0.024 to 0.08, the scales' lines 0.03 and their lunettes 0.3.
 */
export const BAND_FADES: readonly { readonly from: number; readonly to: number }[] = [
  { from: 0.09, to: 0.18 },
  { from: 0.09, to: 0.18 },
  { from: 0.09, to: 0.18 },
  { from: 0.09, to: 0.18 },
  { from: 1, to: 2.5 },
  { from: 0.8, to: 1.6 },
  { from: 0.8, to: 1.6 },
];
/** How long a motif is, in band widths: a band carrying one is centred on it. */
export const MOTIF: Readonly<Record<string, number>> = { roundel: 1, figure: 2, scales: 1 };

/**
 * An etched cell of the band `name`: cells of one name that touch make one band, and bands of different names stay apart even where they
 * touch, so that bands may abut with only their border lines between them. `ETCHED` alone is the band 'band'.
 */
export function etched(name: string, ornament: Ornament = 'run'): string {
  return `${ETCHED}:${name}:${ornament}`;
}

export type Palette = Readonly<Record<string, Finish>>;

/** The roles every armour may use. A style overrides the ones that differ: blued plate, gilt bands, the horse's cloth. */
export const ROLES: Palette = {
  // Polished: beside the photographs a roughness of 0.36 read as satin plastic, where polished steel shows crisp dark and bright reflections of
  // what it mirrors (src/viewer/steel-environment.ts; work unit 35, 6(a)); the gilt a little rougher. Wholly metal at polished steel's own
  // reflectance, 0.55 to 0.58 of what it mirrors, mirroring the court as the page draws it at a gain of 1 (./metal-light.ts `SURROUNDINGS`): the
  // court-colour pass's darker #7f7b79 at 0.86 metal, over a darker court raised 1.8 times, read near black from above, where the plates mirror
  // the floor. Beside the court's photographs the riders' plates read lighter: they mirror the tan stone the page draws under the horses, where
  // the photographs show a dark wooden stage (work unit 35, the steel room pass).
  steel: { colour: '#c4c7c9', roughness: 0.22, metalness: 1 },
  gilt: { colour: '#c4a45e', roughness: 0.3, metalness: 0.85 },
  // Etched deep and filled black: 35739's medallion's ground between the arms of its bright cross (DT271714). Not a metal: a dark metal mirrors
  // the court's bright sky in a blur and reads light grey under it.
  blackened: { colour: '#34322f', roughness: 0.7, metalness: 0 },
  mail: { colour: '#74767a', roughness: 0.62, metalness: 0.75, etched: 'mail' },
  void: { colour: '#060606', roughness: 1, metalness: 0 },
  // The mannequins' charcoal felt.
  cloth: { colour: '#505153', roughness: 0.97, metalness: 0 },
  leather: { colour: '#2b211a', roughness: 0.85, metalness: 0 },
  // Reins and a bridle of cloth: 35739's olive, as DP272451 shows its broad reins and its bridle's straps (./tack.ts, ./shaffron.ts).
  rein: { colour: '#6d5f49', roughness: 0.95, metalness: 0 },
  // Red velvet, darkened with age: the Field and Tilt armour's shoulder straps (DP-13125-002, its median 132, 28, 19 under the studio's light).
  strap: { colour: '#7d2a20', roughness: 0.95, metalness: 0 },
  // The Field and Tilt armour's tasset straps: velvet faded to salmon, as the front photograph shows them beside the red shoulder straps.
  faded: { colour: '#c27a66', roughness: 0.92, metalness: 0 },
  base: { colour: '#d8d2c4', roughness: 0.9, metalness: 0 },
  wood: { colour: '#5a3a26', roughness: 0.7, metalness: 0 },
  lance: { colour: '#5c2b22', roughness: 0.6, metalness: 0 },
  coat: { colour: '#35261d', roughness: 0.64, metalness: 0 },
  hair: { colour: '#1e1814', roughness: 0.85, metalness: 0 },
  hoof: { colour: '#2b2521', roughness: 0.7, metalness: 0 },
  saddle: { colour: '#d9d0bb', roughness: 0.92, metalness: 0 },
  velvet: { colour: '#5c1f1c', roughness: 0.95, metalness: 0 },
};

export function palette(overrides: Palette = {}): Palette {
  return { ...ROLES, ...overrides };
}
