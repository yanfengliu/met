/** The inverse of scripts/met-paintings-codec.ts. Each block is a four-colour sRGB palette and 16 two-bit indices. */
export const SAMPLE_SIDE = 128;

/** Write each grid straight into its slot. DataView's big-endian writes keep the RGBA byte order on every platform. */
export function writeSamples(packed: string, target: DataView, width: number, col: number, row: number): void {
  const bytes = atob(packed);
  if (bytes.length !== SAMPLE_SIDE * SAMPLE_SIDE / 2) throw new Error('Incorrect painting sample count.');
  const palette = new Uint32Array(4);
  let i = 0;
  for (let y = row * SAMPLE_SIDE; y < (row + 1) * SAMPLE_SIDE; y += 4) {
    for (let x = col * SAMPLE_SIDE; x < (col + 1) * SAMPLE_SIDE; x += 4) {
      const lo = bytes.charCodeAt(i++) | (bytes.charCodeAt(i++) << 8);
      const hi = bytes.charCodeAt(i++) | (bytes.charCodeAt(i++) << 8);
      const r = Math.round((lo >> 11) * 255 / 31);
      const g = Math.round(((lo >> 5) & 63) * 255 / 63);
      const b = Math.round((lo & 31) * 255 / 31);
      const r1 = Math.round((hi >> 11) * 255 / 31);
      const g1 = Math.round(((hi >> 5) & 63) * 255 / 63);
      const b1 = Math.round((hi & 31) * 255 / 31);
      for (let k = 0; k < 4; k++) {
        const red = Math.round(((3 - k) * r + k * r1) / 3);
        const green = Math.round(((3 - k) * g + k * g1) / 3);
        const blue = Math.round(((3 - k) * b + k * b1) / 3);
        palette[k] = (red << 24) | (green << 16) | (blue << 8) | 255;
      }
      for (let j = 0; j < 4; j++) {
        const indices = bytes.charCodeAt(i++);
        const offset = ((y + j) * width + x) * 4;
        for (let k = 0; k < 4; k++) {
          target.setUint32(offset + k * 4, palette[(indices >> (2 * k)) & 3] ?? 0);
        }
      }
    }
  }
}
