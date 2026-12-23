/**
 * Takes the grain out of traced probes. In a dim room lit by one far doorway a probe's light hangs on a few rays, and neighbours that see the same room disagree.
 * Each probe knows how far its own rays disagree; where that is much, it is averaged with the neighbours that see it, and never through a wall. Probes whose
 * light is sure, as all those outdoors are, keep it.
 */
import type { Grid } from '../../src/viewer/light/field.js';

/** A standard error of this part of the light is grain enough to share fully with the neighbours. */
const GRAIN = 0.04;

const STEPS = [[-1, 0, 0], [1, 0, 0], [0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1]] as const;

/** Smooths `probes` in place, `floats` numbers each (means and leans per colour, then six reaches), `rounds` times. */
export function smooth(grids: readonly Grid[], probes: Float32Array, doubt: Float32Array, floats: number, rounds: number): void {
  let base = 0;
  for (const { size: [nx, ny, nz] } of grids) {
    const count = nx * ny * nz;
    // The light with its lean multiplied by it, so that both average as light does; and how freely each probe shares.
    let now = new Float32Array(count * 12);
    const share = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const at = (base + i) * floats;
      for (let c = 0; c < 12; c += 1) now[i * 12 + c] = (probes[at + c] ?? 0) * (c % 4 === 0 ? 1 : (probes[at + c - (c % 4)] ?? 0));
      const green = probes[at + 4] ?? 0;
      share[i] = green > 0 ? Math.min(1, Math.sqrt(doubt[base + i] ?? 0) / (green * GRAIN)) : 0;
    }
    for (let round = 0; round < rounds; round += 1) {
      const next = now.slice();
      for (let i = 0; i < count; i += 1) {
        const at = (base + i) * floats;
        const [x, y, z] = [i % nx, Math.floor(i / nx) % ny, Math.floor(i / (nx * ny))];
        let total = 1;
        STEPS.forEach(([dx, dy, dz], k) => {
          const [a, b, c] = [x + dx, y + dy, z + dz];
          if (a < 0 || b < 0 || c < 0 || a >= nx || b >= ny || c >= nz) return;
          const j = a + nx * (b + ny * c);
          // Each sees the other: nothing stands between them.
          if ((probes[at + 12 + k] ?? 0) < 1 || (probes[(base + j) * floats + 12 + (k ^ 1)] ?? 0) < 1) return;
          const w = Math.max(share[i] ?? 0, share[j] ?? 0);
          total += w;
          for (let c12 = 0; c12 < 12; c12 += 1) next[i * 12 + c12] = (next[i * 12 + c12] ?? 0) + w * (now[j * 12 + c12] ?? 0);
        });
        for (let c = 0; c < 12; c += 1) next[i * 12 + c] = (next[i * 12 + c] ?? 0) / total;
      }
      now = next;
    }
    for (let i = 0; i < count; i += 1) {
      const at = (base + i) * floats;
      for (let c = 0; c < 12; c += 4) {
        const mean = now[i * 12 + c] ?? 0;
        probes[at + c] = mean;
        for (let a = 1; a < 4; a += 1) probes[at + c + a] = mean > 1e-9 ? (now[i * 12 + c + a] ?? 0) / mean : 0;
      }
    }
    base += count;
  }
}
