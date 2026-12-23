/** How the light field travels: the probes' bytes sorted by their place in the word, each as its step from the probe before, which gzip then halves. No imports. */

const BYTES = 16;

/** The bytes to compress for `words`, four 32-bit words a probe. */
export function packWords(words: Uint32Array): Uint8Array {
  const bytes = new Uint8Array(words.buffer, words.byteOffset, words.byteLength);
  const count = bytes.length / BYTES;
  const out = new Uint8Array(bytes.length);
  for (let b = 0; b < BYTES; b += 1) {
    let last = 0;
    for (let i = 0; i < count; i += 1) {
      const v = bytes[i * BYTES + b] ?? 0;
      out[b * count + i] = (v - last) & 255;
      last = v;
    }
  }
  return out;
}

/** The reverse of `packWords`. */
export function unpackWords(packed: Uint8Array): Uint32Array<ArrayBuffer> {
  const count = packed.length / BYTES;
  if (!Number.isInteger(count)) throw new Error(`light field: ${String(packed.length)} bytes are not whole probes of ${String(BYTES)}.`);
  const words = new Uint32Array(count * (BYTES / 4));
  const bytes = new Uint8Array(words.buffer);
  for (let b = 0; b < BYTES; b += 1) {
    let last = 0;
    for (let i = 0; i < count; i += 1) {
      last = (last + (packed[b * count + i] ?? 0)) & 255;
      bytes[i * BYTES + b] = last;
    }
  }
  return words;
}
