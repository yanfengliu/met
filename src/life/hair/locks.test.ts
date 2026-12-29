/** Inspect the cut before the sheet filters it. A hole only a millimetre
 * across can separate a loose tip from the rest of the fringe. */
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { FACES } from '../cast/faces.js';
import { SHEET_H, SHEET_W } from '../draw/atlas.js';
import { B } from '../rig/skeleton.js';
import { rigid } from '../rig/weights.js';
import { strands } from './locks.js';
import { hairPart } from './shell.js';
import type { Shell } from './shell.js';
import { MIDDLE, skullOf } from './skull.js';
import { HAIR } from './styles.js';
import type { Style } from './styles.js';

function shells(style: Style): readonly Shell[] {
  const { face, edge } = FACES[style.on];
  return style.shells({ skull: skullOf(face), edge, clear: (p) => p, drape: () => rigid(B.head) });
}

const sample = () => ({ high: 0, tone: 0, shade: 0, scalp: 0, cover: 0, own: 0 });

describe('visitor hair', () => {
  it('keeps the receding hair in one band, without detached locks above the ears', () => {
    const { sheet } = hairPart(shells(HAIR.ring), HAIR.ring.seed, [0, 0, 0], 1, 0);
    // Check the whole sheet. Each column runs from the bare crown down to
    // the cut, and its covered span must overlap the one beside it.
    for (const threshold of [64, 128, 192]) {
      let count = 0, broken = 0, previous = -1, top = 0, bottom = 0;
      for (let x = 0; x < SHEET_W; x++) {
        let first = SHEET_H, last = -1, filled = 0;
        for (let y = 0; y < SHEET_H; y++) {
          if ((sheet.tint[(y * SHEET_W + x) * 4 + 3] ?? 0) < threshold) continue;
          first = Math.min(first, y);
          last = y;
          filled++;
        }
        if (!filled) continue;
        if (filled !== last - first + 1 || (count > 0 && (x !== previous + 1 || first > bottom || last < top))) broken++;
        previous = x;
        top = first;
        bottom = last;
        count++;
      }
      // From one temple to the other around the back, about half the head.
      expect(count).toBeGreaterThan(SHEET_W * 0.4);
      expect(count).toBeLessThan(SHEET_W * 0.6);
      expect(broken).toBe(0);
    }
  });

  it('lets sparse roots show across several millimetres above both ears', () => {
    const [shell] = shells(HAIR.ring);
    if (shell?.thin === undefined) throw Error('Missing receding hair');
    const density = shell.thin;
    // The hair shader cuts at half coverage. At the seated head close-up
    // one pixel spans about a millimetre. Leave several pixels for the
    // first strands but keep the spread under a centimetre.
    for (const side of [-1, 1]) for (const angle of [0.31, 0.32, 0.33, 0.34]) {
      const turn = side * angle;
      const at = (amount: number) => {
        let lo = 0, hi = 1;
        for (let j = 0; j < 14; j++) {
          const v = (lo + hi) / 2;
          if (density(v, turn) < amount) lo = v;
          else hi = v;
        }
        return shell.at(hi, turn);
      };
      const a = at(0.45), b = at(0.55), span = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      expect(span).toBeGreaterThan(2.5);
      expect(span).toBeLessThan(10);
    }
  });

  it('keeps both halves joined and covered to the brow along the whole part', () => {
    for (const style of [HAIR.bob, HAIR.long, HAIR.wavy]) {
      const [shell] = shells(style);
      if (shell === undefined) throw Error('Missing hair');
      for (let j = 1; j <= shell.cols / 2; j++) {
        const u = j / shell.cols, a = shell.at(0, u), b = shell.at(0, -u);
        expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeLessThan(1e-6);
        for (const side of [u, -u]) expect(shell.thin?.(0, side) ?? 1).toBe(1);
      }
    }
  });

  it('curves the first rows of the parted locks over the brow without a kink', () => {
    for (const style of [HAIR.long, HAIR.wavy, HAIR.bob]) {
      const [mesh] = hairPart(shells(style), style.seed, [0, 0, 0], 1, 0).meshes;
      if (!mesh) throw Error('Missing hair');
      // Trace the locks from their roots on the actual mesh. The first
      // and last columns meet at the parting just above the forehead.
      const locks = new Map<number, number[]>();
      for (let i = 0; i < mesh.position.length / 3; i++) {
        if (mesh.kind[4 * i + 3] !== 1) continue;
        const u = mesh.chart[2 * i] ?? 0;
        if (Math.min(u, 65535 - u) > 65535 / 6) continue;
        const lock = locks.get(u) ?? [];
        lock.push(i);
        locks.set(u, lock);
      }
      const point = (i: number): Vector3 => new Vector3().fromArray(mesh.position, 3 * i);
      let turn = 0;
      expect(locks.size).toBeGreaterThan(10);
      for (const lock of locks.values()) {
        lock.sort((a, b) => (mesh.chart[2 * a + 1] ?? 0) - (mesh.chart[2 * b + 1] ?? 0));
        if (lock.length < 7) throw Error('Incomplete lock');
        for (let i = 1; i <= 5; i++) {
          const a = point(lock[i - 1] ?? 0), b = point(lock[i] ?? 0), c = point(lock[i + 1] ?? 0);
          turn = Math.max(turn, b.clone().sub(a).angleTo(c.sub(b)));
        }
      }
      // A 15 mm step on an 80 mm radius turns about 11 degrees.
      // Allow for the extra turn as the locks lift off the scalp.
      expect(turn).toBeLessThan(Math.PI / 6);
    }
  });

  it('shows scalp at the roots of close cuts and keeps the fringe opaque', () => {
    for (const [style, close] of [[HAIR.crew, true], [HAIR.bun, true], [HAIR.tousled, false]] as const) {
      const [shell] = shells(style);
      if (shell === undefined) throw Error('Missing hair');
      const read = strands(shell.locks, style.seed, 525, 190), s = sample();
      for (const turn of [-0.13, -0.05, 0, 0.08, 0.14]) {
        // Walk inwards from the individual cut, in half millimetres.
        let end = 190;
        while (end > 0 && read(end / 190, turn, s).cover < 0.5) end -= 0.5;
        expect(end).toBeGreaterThan(100);
        if (close) expect(s.scalp).toBeGreaterThan(0.18);
        else expect(s.scalp).toBe(0);
        expect(read((end - 9) / 190, turn, s).scalp).toBe(0);
      }
    }
    const [bob] = shells(HAIR.bob);
    if (bob === undefined) throw Error('Missing hair');
    const read = strands(bob.locks, HAIR.bob.seed, 525, 240);
    for (const turn of [-0.49, 0.49]) {
      expect(read(0.045, turn, sample()).scalp).toBeGreaterThan(0.2);
      expect(read(0.2, turn, sample()).scalp).toBe(0);
    }
  });

  it('folds the hair back towards the forehead while leaving the crown full', () => {
    for (const style of [HAIR.tousled, HAIR.pixie, HAIR.mop]) {
      const [shell] = shells(style), skull = skullOf(FACES[style.on].face);
      if (shell === undefined || shell.locks.end === undefined) throw Error('Missing fringe');
      const thickness = (v: number): number => {
        const p = shell.at(v, 0);
        const x = p[0] - MIDDLE[0], y = p[1] - MIDDLE[1], z = p[2] - MIDDLE[2], r = Math.hypot(x, y, z);
        return r - skull.at([x / r, y / r, z / r]);
      };
      // The envelope at the longest tips is under a centimetre thick.
      expect(thickness(shell.locks.end(0))).toBeLessThan(8);
      expect(thickness(0.5)).toBeGreaterThan(10);
    }
  });

  it('tapers the loose fringe onto the temples on both sides', () => {
    for (const style of [HAIR.tousled, HAIR.pixie, HAIR.mop]) {
      const [shell] = shells(style), skull = skullOf(FACES[style.on].face);
      if (shell === undefined || shell.locks.end === undefined) throw Error('Missing fringe');
      const read = strands(shell.locks, style.seed, 525, 190), s = sample();
      for (const turn of [-0.23, -0.21, 0.21, 0.23]) {
        const p = shell.at(shell.locks.end(turn), turn);
        const x = p[0] - MIDDLE[0], y = p[1] - MIDDLE[1], z = p[2] - MIDDLE[2], r = Math.hypot(x, y, z);
        const thickness = r - skull.at([x / r, y / r, z / r]);
        expect(thickness).toBeGreaterThan(0);
        expect(thickness).toBeLessThan(3.5);
        let end = 190;
        while (end > 0 && read(end / 190, turn, s).cover < 0.5) end -= 0.5;
        expect(end).toBeGreaterThan(100);
        expect(s.scalp).toBeGreaterThan(0.18);
      }
    }
  });

  it('ends each lock once without leaving detached tips below the fringe', () => {
    for (const style of [HAIR.tousled, HAIR.mop, HAIR.pixie]) {
      const [shell] = shells(style);
      if (shell === undefined) throw Error('Missing hair');
      const read = strands(shell.locks, style.seed, 525, 190), s = sample();
      let uncovered = 0, missing = 0;
      for (let j = -75; j <= 75; j++) {
        const turn = j / 500;
        read(0.75, turn, s);
        if (s.cover !== 1) missing++;
        for (let i = 301; i <= 400; i++) {
          const before = s.cover;
          read(i / 400, turn, s);
          uncovered = Math.max(uncovered, s.cover - before);
        }
        if (s.cover >= 0.5) missing++;
      }
      expect(missing).toBe(0);
      expect(uncovered).toBe(0);
    }
  });

  it('staggers the groups across the brow and layers the hair over the shoulders', () => {
    for (const style of [HAIR.tousled, HAIR.mop]) {
      const [shell] = shells(style);
      if (shell === undefined) throw Error('Missing fringe');
      // Several millimetres of variation across the brow, before the
      // individual tips. A tight row of short teeth still looks ruler-straight.
      const { fringe, fray } = shell.locks;
      const tips = Array.from({ length: 31 }, (_, i) => fray * (fringe?.((i - 15) / 100) ?? 1));
      expect(Math.max(...tips) - Math.min(...tips)).toBeGreaterThan(6);
    }
    const [wave] = shells(HAIR.wavy);
    const end = wave?.locks.end;
    if (end === undefined) throw Error('Missing shoulder layers');
    for (const side of [-1, 1]) {
      const ends = Array.from({ length: 16 }, (_, i) => end(side * (0.25 + i / 100)));
      expect(Math.min(...ends)).toBeLessThan(end(0));
      expect(Math.max(...ends) - Math.min(...ends)).toBeGreaterThan(0.01);
    }
  });

  it('shows fine strands crossing the long locks while keeping the direction of the cut', () => {
    for (const [style, length] of [[HAIR.bob, 240], [HAIR.long, 420], [HAIR.wavy, 360], [HAIR.bun, 210], [HAIR.ponytail, 210], [HAIR.plaits, 205]] as const) {
      const [shell] = shells(style);
      if (!shell) throw Error('Missing hair');
      const read = strands(shell.locks, style.seed, 525, length), s = sample();
      // Two millimetres span about two texels. A fine group should stray
      // a fraction of its width in that distance. An unchanged stripe has
      // almost no contrast along it. Random dots have as much as across it.
      let along = 0, across = 0;
      for (let i = 2; i <= 7; i++) for (let j = -100; j <= 100; j++) {
        const v = i / 10, turn = j / 240, tone = read(v, turn, s).tone;
        along += (read(v + 2 / length, turn, s).tone - tone) ** 2;
        across += (read(v, turn + 2 / 525, s).tone - tone) ** 2;
      }
      const contrast = Math.sqrt(along / across);
      expect(contrast).toBeGreaterThan(0.15);
      expect(contrast).toBeLessThan(0.6);
    }
  });

  it('carries the same locks around the back of the head across the atlas seam', () => {
    for (const style of Object.values(HAIR)) {
      for (const [layer, shell] of shells(style).entries()) {
        if (shell.open === true) continue;
        const read = strands(shell.locks, style.seed + layer * 31, 525, 190), a = sample(), b = sample();
        let error = 0;
        for (let i = 0; i <= 100; i++) {
          read(i / 100, -0.5, a);
          read(i / 100, 0.5, b);
          error = Math.max(error, Math.abs(a.cover - b.cover), Math.abs(a.high - b.high), Math.abs(a.tone - b.tone), Math.abs(a.shade - b.shade));
        }
        expect(error).toBeLessThan(1e-7);
      }
    }
  });

  it('bends loose tips at their cut height and faces them along the curve at that height', () => {
    // A flared shell 100 mm deep, with radius 50 + 50 v². The tips end
    // halfway between rows 7 and 8, where the outward normal slopes up by
    // 0.625. Their neck weight increases linearly with depth.
    const cut = 0.625;
    const shell: Shell = {
      rows: 12, cols: 16, share: 32, rough: 0,
      locks: { wide: 8, long: 60, lift: 0.5, fray: 0, end: () => cut },
      at: (v, turn) => {
        const r = 50 + 50 * v * v, angle = 2 * Math.PI * turn;
        return [r * Math.sin(angle), -100 * v, r * Math.cos(angle)];
      },
      hold: (p) => {
        const neck = Math.max(0, Math.min(1, -10 * p[1]));
        return { bone: [B.head, B.neck, 0, 0], share: [1 - neck, neck, 0, 0] };
      },
    };
    const { meshes } = hairPart([shell], 31, [0, 0, 0], 1, 0);
    expect(meshes).toHaveLength(3);
    for (const mesh of meshes.slice(0, 2)) {
      let tips = 0;
      for (let i = 0; i * 3 < mesh.position.length; i++) {
        if (mesh.kind[4 * i + 3] !== 5 || mesh.chart[2 * i + 1] !== 65535) continue;
        const depth = -10 * (mesh.position[3 * i + 1] ?? NaN), up = (mesh.normal[4 * i + 1] ?? NaN) / 32767;
        expect(Math.abs(depth - cut)).toBeLessThan(0.02);
        expect(Math.abs(up - cut / Math.hypot(1, cut))).toBeLessThan(0.002);
        expect(mesh.bone[4 * i + 1]).toBe(B.neck);
        expect(Math.abs((mesh.weight[4 * i + 1] ?? NaN) - depth * 255)).toBeLessThan(0.51);
        tips++;
      }
      expect(tips).toBeGreaterThan(0);
    }
  });
});
