/**
 * Pictures the page's helpers draw before the first frame asks for them (src/viewer/first-model.ts `askForPictures`). Whoever needs one asks for it by name and
 * says how to draw it, and gets a helper's texels if they are there. Either way they are the same bytes, since each picture depends on its question alone.
 */
const waiting = new Map<string, Uint8Array>();

export function prepare(name: string, texels: Uint8Array): void {
  waiting.set(name, texels);
}

export function texelsOf(name: string, draw: () => Uint8Array): Uint8Array {
  const found = waiting.get(name);
  if (found === undefined) return draw();
  waiting.delete(name);
  return found;
}
