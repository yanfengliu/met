/** 08.202.8a, object 547287. The Met gives both sets of outside dimensions.
 * Width of the four rails, recess of the linen and the backing cloth are estimates. */
export const SHROUD = 547287;
export const LINEN = { w: 0.69, h: 1.006 } as const;
export const MOUNT = { w: 0.813, h: 1.092, d: 0.032 } as const;
export const RAIL = 0.021;
export const OPENING = { w: MOUNT.w - 2 * RAIL, h: MOUNT.h - 2 * RAIL, d: 0.018 } as const;
