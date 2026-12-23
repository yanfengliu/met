/** What a colour belongs to. Each person has two colours and a stuff for every slot. */
export const SLOT = { skin: 0, hair: 1, top: 2, bottom: 3, shoe: 4, outer: 5, bag: 6, sock: 7, hat: 8, prop: 9, glass: 10 } as const;
export type Slot = keyof typeof SLOT;
export const SLOTS = 11;
