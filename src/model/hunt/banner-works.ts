/**
 * The banners' cloths and the two paintings on them: sizes measured in Schneider 2019 (exterior-images.md #1), from 0.6 m over the railing to the sill's
 * moulding, and from the doors' cornice to the same.
 */
export const SIDE_CLOTH = { w: 7.89, h: 7.13 } as const;
export const CENTRE_CLOTH = { w: 7.8, h: 1.92 } as const;

/** The two paintings, south arch then north. `title` is broken into the lines it is set in; `crop` is the part shown, as fractions of the work from its top left, in the cloth's own proportions. */
export const PRINTS = [
  { id: 436535, title: ['Wheat Field', 'with Cypresses'], maker: 'Vincent van Gogh', crop: [0.124, 0.012, 0.862, 0.975] },
  { id: 437881, title: ['Young Woman', 'with a Water', 'Pitcher'], maker: 'Johannes Vermeer', crop: [0.012, 0.122, 0.97, 0.779] },
] as const;

/** The cords' spacing up each side, metres: eight on the red cloth (entrance-up at full size) and seventeen on a painting (Epicgenius 2023, frame 45), the first and the last at the corners; and how far in their eyelets stand. */
export const EYELET = { centre: CENTRE_CLOTH.h / 7, side: SIDE_CLOTH.h / 16, inset: 0.02 } as const;
