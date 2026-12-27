/**
 * The sky that a seam, a pocket's edge or a lapel leaves beside it: from every texel, along eight ways over the surface, how high the ground climbs within a finger's breadth. Bigger folds are judged on the garment itself (../wear/folds.ts).
 * What is left also comes from elsewhere on the whole, so a texel turns a little toward its open side.
 */

/** Metres along each way at which the ground is looked at beside a seam. */
export const SEAMS = [0.004, 0.009] as const;
const WAYS = [[1, 0], [0, 1], [1, 1], [1, -1]] as const;

/** `place` and `face` are three numbers a texel, `shade` one. `rim`: rows and columns at the edges that only repeat what they begin with. `reach`: metres at which the ground is looked at. `turn`: how far a texel turns to its open side, 0 to 1. */
export function hollows(place: Float32Array, face: Float32Array, shade: Float32Array, rows: number, cols: number, rim: readonly [number, number], reach: readonly number[], turn: number): void {
  const n = rows * cols, get = (v: Float32Array, i: number): number => v[i] ?? 0;
  // Texels are not square: a step is counted in metres, from the middle of the sheet's own spacing.
  let down = 0, across = 0, many = 0;
  for (let i = 1; i < rows - 1; i += 5) for (let j = 1; j < cols - 1; j += 5) {
    const k = (i * cols + j) * 3, a = k + cols * 3, b = k + 3;
    down += Math.hypot(get(place, a) - get(place, k), get(place, a + 1) - get(place, k + 1), get(place, a + 2) - get(place, k + 2));
    across += Math.hypot(get(place, b) - get(place, k), get(place, b + 1) - get(place, k + 1), get(place, b + 2) - get(place, k + 2));
    many++;
  }
  down /= many;
  across /= many;
  // Four ways and their opposites, `far` places on each, as how many rows and columns off and as how many numbers on in the list.
  const far = reach.length, rowsOff = new Int32Array(4 * far), colsOff = new Int32Array(4 * far), marksOf = new Int32Array(4);
  WAYS.forEach(([a, b], w) => {
    const long = Math.hypot(a * down, b * across), marks = [...new Set(reach.map((r) => Math.max(1, Math.round(r / long))))];
    marksOf[w] = marks.length;
    marks.forEach((m, i) => {
      rowsOff[w * far + i] = a * m;
      colsOff[w * far + i] = b * m;
    });
  });
  const [rimRows, rimCols] = rim;
  // Every texel of every sheet comes through here, so nothing is made on the way: no lists, no pairs.
  for (let k = 0; k < n; k++) {
    // Only the current normal is read. Neighbours contribute their positions.
    const i = Math.floor(k / cols), j = k - i * cols, o = k * 3, px = place[o] ?? 0, py = place[o + 1] ?? 0, pz = place[o + 2] ?? 0, nx = face[o] ?? 0, ny = face[o + 1] ?? 0, nz = face[o + 2] ?? 0;
    // Near an edge neither side is looked at farther than the other: the cloth goes on there, on another rectangle.
    const freeRows = Math.min(i - rimRows, rows - rimRows - 1 - i), freeCols = Math.min(j - rimCols, cols - rimCols - 1 - j);
    let open = 0, tx = 0, ty = 0, tz = 0;
    for (let w = 0; w < 4; w++)
      for (let side = 1; side >= -1; side -= 2) {
        let high = 0, dx = 0, dy = 0, dz = 0, length = 1;
        for (let m = w * far, end = m + (marksOf[w] ?? 0); m < end; m++) {
          const a = rowsOff[m] ?? 0, b = colsOff[m] ?? 0;
          if (a > freeRows || (b < 0 ? -b : b) > freeCols) break;
          const q = o + (a * cols + b) * side * 3, x = (place[q] ?? 0) - px, y = (place[q + 1] ?? 0) - py, z = (place[q + 2] ?? 0) - pz, l = Math.sqrt(x * x + y * y + z * z) + 1e-9, up = (x * nx + y * ny + z * nz) / l;
          if (up > high) high = up;
          dx = x;
          dy = y;
          dz = z;
          length = l;
        }
        const left = 1 - high * high;
        open += left;
        tx += (dx / length) * left;
        ty += (dy / length) * left;
        tz += (dz / length) * left;
      }
    shade[k] = ((shade[k] ?? 0) * open) / 8;
    const x = nx + (turn * tx) / 5, y = ny + (turn * ty) / 5, z = nz + (turn * tz) / 5, l = Math.sqrt(x * x + y * y + z * z) || 1;
    face[o] = x / l;
    face[o + 1] = y / l;
    face[o + 2] = z / l;
  }
}
