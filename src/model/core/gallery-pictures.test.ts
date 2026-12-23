/**
 * The two pictures the page's helpers draw for the European Paintings galleries, as far as they can be told without a canvas: the labels' type (gallery-cards.ts) and
 * the soft shade (gallery-shade-maps.ts). No label loses its end and every letter has a cell of its own; each frame's shade hangs from its own foot, on its own wall,
 * also where one hangs over another (none does today); and the floor is dark under what stands on it and light away from it.
 * Red (2026-12-23, each made and undone): `sure: 400` in gallery-labels.ts cuts 15 labels; one place for both pictures in `shadeWalls` loses the lower one's foot.
 */
import { describe, expect, it } from 'vitest';

import { archOver } from '../collection/canvas-shapes.js';
import { MOST, alphabetOf, linesIn, linesOf } from './gallery-cards.js';
import { galleryCasters } from './gallery-hang.js';
import { cardTexts } from './gallery-labels.js';
import { PLAN, RISE, STEP, mapsIn, shadeMaps, type HungCaster } from './gallery-shade-maps.js';

/** The hung works whose own foot is not in the maps at their middle, on the wall they hang on. */
function astray(hung: readonly HungCaster[], { rows, feet }: ReturnType<typeof mapsIn>): readonly HungCaster[] {
  return hung.filter(({ side, face, from, to, foot, arched }) => {
    const [along, across] = side === 'west' || side === 'east' ? [PLAN.x, PLAN.z] : [PLAN.z, PLAN.x];
    const row = rows.texels[['south', 'north', 'west', 'east'].indexOf(side) * rows.width + Math.floor((face - across) / STEP)] ?? 0;
    const middle = (from + to) / 2;
    const step = Math.floor((middle - along) / STEP);
    const own = foot + (arched === undefined ? 0 : archOver(arched, along + (step + 0.5) * STEP - middle));
    const at = (row * feet.width + step) * 4;
    return row === 0 || ![0, 2].some((k) => feet.texels[at + k + 1] === 255 && Math.abs(((feet.texels[at + k] ?? 0) * RISE) / 255 - own) < RISE / 255);
  });
}

describe('the pictures drawn for the paintings galleries', () => {
  it('give every label all its lines and every letter a cell', () => {
    const cards = cardTexts();
    expect(cards.length).toBeGreaterThan(450);
    expect(cards.filter(({ says, lines }) => linesIn(says).length > lines).map(({ says }) => says.map(([, text]) => text).join(' / '))).toEqual([]);
    const letters = alphabetOf(cards.flatMap(linesOf));
    expect(letters.title.length).toBeLessThanOrEqual(MOST.title);
    expect(letters.text.length).toBeLessThanOrEqual(MOST.text);
  });

  it('hang each frame’s shade from its own foot and lay the rest where things stand', () => {
    const casters = galleryCasters();
    const maps = mapsIn(shadeMaps(casters));
    expect(casters.hung.length).toBeGreaterThan(450);
    expect(astray(casters.hung, maps)).toEqual([]);
    const over: HungCaster[] = [{ side: 'west', face: -80, from: 0, to: 1, foot: 2.5 }, { side: 'west', face: -80, from: 0.2, to: 0.8, foot: 1 }];
    expect(astray(over, mapsIn(shadeMaps({ hung: over, standing: [] })))).toEqual([]);

    const { texels, width, height } = maps.ground;
    const lit = (x: number, z: number): number => (texels[Math.floor(((z - PLAN.z) / PLAN.depth) * height) * width + Math.floor(((x - PLAN.x) / PLAN.width) * width)] ?? 0) / 255;
    expect(casters.standing.length).toBeGreaterThan(75);
    for (const { x, z } of casters.standing) expect(lit(x, z), `under what stands at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeLessThan(0.65);
    const open = (x: number, z: number): boolean => casters.standing.every((s) => Math.hypot(s.x - x, s.z - z) > 4);
    for (let x = PLAN.x + 1; x < PLAN.x + PLAN.width; x += 3) for (let z = PLAN.z + 1; z < PLAN.z + PLAN.depth; z += 3) if (open(x, z)) expect(lit(x, z), `open floor at ${String(x)}, ${String(z)}`).toBe(1);
  });
});
