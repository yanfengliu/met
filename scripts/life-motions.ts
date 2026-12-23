/**
 * Packs the few motion clips the visitors use into `src/life/motions/clips.ts`. Run by hand, when the choice of clips changes:
 *
 *   node scripts/life-motions.ts <folder of *.clip.gz>
 *
 * The clips are Quaternius's CC0 motions as PolyFork retargeted them (src/life/motions/CREDITS.md). Each is 22 joints at 30 frames a second; here they keep 20, and each turn takes four bytes.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import type * as PackModule from '../src/life/motions/pack.js';
import type * as SkeletonModule from '../src/life/rig/skeleton.js';

const load = async <T>(path: string): Promise<T> => (await import(new URL(path, import.meta.url).href)) as T;
const { JOINT_NAMES } = await load<typeof SkeletonModule>('../src/life/rig/skeleton.ts');
const { packTurn } = await load<typeof PackModule>('../src/life/motions/pack.ts');

const CLIPS = ['walk', 'walk-formal', 'walk-carrying', 'idle', 'talking', 'arms-folded', 'phone-call', 'leaning-on-rail', 'sitting', 'sitting-talking', 'agree', 'head-shake'];
const RATE = 20;

interface Raw {
  readonly times: number[];
  readonly hips: number[];
  readonly tracks: Partial<Record<string, number[]>>;
}

const folder = process.argv[2];
if (folder === undefined) throw new Error('Give the folder that holds the clips');
const lines = CLIPS.map((name) => {
  const raw = JSON.parse(gunzipSync(readFileSync(join(folder, `${name}.clip.gz`))).toString('utf8')) as Raw;
  const last = raw.times.length - 1, seconds = raw.times[last] ?? 1, frames = Math.max(2, Math.round(seconds * RATE));
  const bytes = new DataView(new ArrayBuffer(frames * (6 + JOINT_NAMES.length * 4)));
  let at = 0;
  for (let f = 0; f < frames; f++) {
    // Clips loop: the last frame repeats the first and is left out.
    const u = (f / frames) * last, i = Math.floor(u), t = u - i;
    for (let c = 0; c < 3; c++, at += 2) bytes.setInt16(at, Math.round(((raw.hips[i * 3 + c] ?? 0) * (1 - t) + (raw.hips[(i + 1) * 3 + c] ?? 0) * t) * 10000), true);
    for (const joint of JOINT_NAMES) {
      const track = raw.tracks[joint], q = [0, 0, 0, 1];
      if (track !== undefined) {
        const dot = [0, 1, 2, 3].reduce((s, c) => s + (track[i * 4 + c] ?? 0) * (track[(i + 1) * 4 + c] ?? 0), 0);
        for (let c = 0; c < 4; c++) q[c] = (track[i * 4 + c] ?? 0) * (1 - t) + (track[(i + 1) * 4 + c] ?? 0) * (dot < 0 ? -t : t);
      }
      bytes.setUint32(at, packTurn(q), true);
      at += 4;
    }
  }
  const text = Buffer.from(bytes.buffer).toString('base64');
  return `  '${name}': { seconds: ${seconds.toFixed(4)}, frames: ${String(frames)}, data: '${text}' },`;
});
const file = `/** Written by scripts/life-motions.ts from CC0 clips (./CREDITS.md). ${String(RATE)} frames a second, 22 joints; ./clip.ts reads them. */\nexport const CLIP_DATA = {\n${lines.join('\n')}\n} as const;\n`;
writeFileSync(join(import.meta.dirname, '../src/life/motions/clips.ts'), file);
console.log(`${String(CLIPS.length)} clips, ${String(Math.round(file.length / 1024))} KB`);
