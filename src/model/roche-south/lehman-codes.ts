/** The finishes of the Lehman Wing's fit-out by their numbers in its shader (lehman-surface.ts and lehman-painted.ts draw them, lehman-finish.ts holds the material). */
export const FINISH = {
  paint: 0,
  ashlar: 1,
  band: 2,
  paving: 3,
  cloth: 4,
  velvet: 5,
  carpet: 6,
  wood: 7,
  planks: 8,
  gilt: 9,
  glow: 10,
  curtain: 11,
  /** Seed 5 is cast in level coils. */
  bronze: 12,
  marble: 13,
  /** A face with one framed panel drawn on it: seed 0 plain in its own wood, 1 with a gilt moulding, 2 gilt round a carved field, 3 carved, all of wood. */
  panel: 14,
  /** Flutes across `along`: seed 0 hollow with gilt fillets between them, 1 filled with gilt ones, 2 filled, all of wood. */
  fluted: 15,
  /**
   * A strip cut with leaves that lap one another: seed 0 of wood, 1 gilt, 2 gilt and finer, for a picture's frame; 3 a gilt frieze of scrolls; 4 the deep
   * carving of a swept frame, placed from the middle of its side and of its width.
   */
  ornament: 16,
  /** A tapestry `lampA` holds the middle and half size of: a border of leaves and a field of figures among trees, in its own colour's yarns. */
  tapestry: 17,
  /** The cloth back of a lit case: brightest under the light in its head, 2.2 m over the floor. */
  lining: 18,
  /** Clear glass before a lit cream lining: `along` is the angle round it, `up` its height as a share; seed 1 has a gilt band at its rim; tinted yellow it is gilt silver. */
  glass: 19,
  /** Painted tin-glazed ware: seed 0 a dish, placed from its middle in shares of its width; seed 1 a vessel's side. Each instance's tint picks its pattern; white makes a plate of glass. */
  maiolica: 20,
  /** Leaves: seed 0 to 1 one leaf's tone, `along` across it from the midrib, `up` from its stalk; seed 2 a bed of ivy. */
  leaf: 21,
  /** A printed card, placed from its middle: seed 0 a label 0.31 m wide, 1 a panel 0.62 x 0.86 m, 2 one 0.8 x 1 m, 3 the sign over the court, 4 a lit exit sign (lehman-front-surface.ts). */
  card: 22,
  /** A canvas whose record has no picture, placed from its middle in shares of its size: broad dim tones that show nothing, picked by each instance's tint. */
  canvas: 23,
  /** The old west front's pressed red brick (../pressed-brick.ts). Seed 1: a striped head, a course of stone after each of brick, `up` from its foot. */
  brick: 24,
  /** Rock-faced grey granite: `up` runs from the edge of the arch, along which a smooth margin is dressed. */
  rock: 25,
  /** Smooth-cut stone, its joints where the builder wants them: a level one where `up` is 0, upright ones at multiples of the seed, none when that is 0. */
  dressed: 26,
} as const;
