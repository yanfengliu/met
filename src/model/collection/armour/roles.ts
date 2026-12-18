/**
 * The armour kit's roles: how each is drawn (its colour, roughness, metalness and how its etched areas are toned), the palette every armour starts
 * from, the ornament kinds of the etched bands and the far form's tone for a band (./sculpt.ts). Data only, no three.js: the form worker loads it.
 */

/** How a role is drawn: its colour (sRGB '#rrggbb'), roughness and metalness, and how its etched areas are toned (bright steel by default, or gilt). */
export interface Finish {
  readonly colour: string;
  readonly roughness: number;
  readonly metalness: number;
  /** What the material draws on the role: etched bands in steel or gilt, gilt bands with gilt figures strewn between them, or mail. */
  readonly etched?: 'steel' | 'gilt' | 'mail' | 'strewn';
}

/** The pseudo-role of a cell that keeps the current role and is etched: the material draws the etching from the `finish` attribute's third value. */
export const ETCHED = 'band';
/** The far form's band tone: each ornament's mean brightness over its tile (the etched light's multiplier) and its share of bitten ground. */
export const FAR_BAND: Record<string, { readonly tone: number; readonly ground: number }> & { run: { readonly tone: number; readonly ground: number } } = {
  run: { tone: 0.632, ground: 0.56 },
  roundel: { tone: 0.451, ground: 0.807 },
  figure: { tone: 0.587, ground: 0.623 },
};

/** What a band carries: the running ornament (a vine scroll, or an interlace when the band is narrow), a roundel medallion or a standing figure. */
export type Ornament = 'run' | 'roundel' | 'figure';
/** The tile's rows for each ornament: across a band runs from 2k to 2k + 1 for ornament k (palette.ts reads it). */
export const KIND: Readonly<Record<Ornament | 'narrow', number>> = { run: 0, narrow: 1, roundel: 2, figure: 3 };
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
];
/** How long a motif is, in band widths: a band carrying one is centred on it. */
export const MOTIF: Readonly<Record<string, number>> = { roundel: 1, figure: 2 };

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
  // what it mirrors (src/viewer/steel-environment.ts; work unit 35, 6(a)); the gilt a little rougher.
  steel: { colour: '#c2c5c8', roughness: 0.22, metalness: 0.86 },
  gilt: { colour: '#c4a45e', roughness: 0.3, metalness: 0.85 },
  mail: { colour: '#74767a', roughness: 0.62, metalness: 0.75, etched: 'mail' },
  void: { colour: '#060606', roughness: 1, metalness: 0 },
  // The mannequins' charcoal felt.
  cloth: { colour: '#505153', roughness: 0.97, metalness: 0 },
  leather: { colour: '#2b211a', roughness: 0.85, metalness: 0 },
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
