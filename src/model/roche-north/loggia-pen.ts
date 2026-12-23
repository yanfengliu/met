/** What the loggia's carving and its drawings of glass share. No three.js here: a worker draws the glass (./loggia-glass.ts). */
export const TAU = Math.PI * 2;

/** Repeatable colour and contour variation within one drawing. */
export function sequence(seed: number): () => number {
  let value = seed;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}
