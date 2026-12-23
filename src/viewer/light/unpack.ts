/** Unpacks the traced field from what the page fetches of it, in a worker (../help.ts). Imports no three.js. */
import { WORDS, packed, probesOf } from './field.js';
import type { Grid } from './field.js';
import { unpackWords } from './pack.js';

export interface PackedField {
  /** The words, packed (./pack.ts), zipped and written in base 64. */
  readonly text: string;
  readonly grids: readonly Grid[];
}

export interface UnpackedField {
  /** The probes of each grid in turn (./field.ts `Field`). */
  readonly texels: Uint32Array<ArrayBuffer>;
  /** The same as one 3D texture holds them, the grids side by side. */
  readonly laid: Uint32Array<ArrayBuffer>;
}

/** The grids' words as the words of one 3D texture (./field.ts `packed`). */
export function sideBySide(grids: readonly Grid[], texels: Uint32Array): Uint32Array<ArrayBuffer> {
  const { size: [width, height, depth], at } = packed(grids);
  const data = new Uint32Array(width * height * depth * WORDS);
  let from = 0;
  grids.forEach(({ size: [nx, ny, nz] }, i) => {
    const [ox, oy, oz] = at[i] ?? [0, 0, 0];
    for (let z = 0; z < nz; z += 1) {
      for (let y = 0; y < ny; y += 1) {
        data.set(texels.subarray(from, from + nx * WORDS), (ox + width * (oy + y + height * (oz + z))) * WORDS);
        from += nx * WORDS;
      }
    }
  });
  return data;
}

export async function unpackField({ text, grids }: PackedField): Promise<UnpackedField> {
  const letters = atob(text);
  const zipped = new Uint8Array(letters.length);
  for (let i = 0; i < letters.length; i += 1) zipped[i] = letters.charCodeAt(i);
  const stream = new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'));
  const texels = unpackWords(new Uint8Array(await new Response(stream).arrayBuffer()));
  const expected = grids.reduce((n, g) => n + probesOf(g), 0) * WORDS;
  if (texels.length !== expected) throw new Error(`light field: ${String(texels.length)} words where its grids need ${String(expected)}; run npm run light.`);
  return { texels, laid: sideBySide(grids, texels) };
}
