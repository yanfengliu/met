/** Draw every spray still open along Fifth Avenue. Skip only the ones already flat at their anchors. */
import { InstancedMesh, MeshBasicMaterial, PerspectiveCamera } from 'three';
import type { BufferGeometry } from 'three';
import { expect, it } from 'vitest';

import { CARD_INDICES } from './crown.js';
import type { CrownMesh } from './crown.js';
import { LeafLayer, SHARES } from './leaf-layer.js';
import { keepAt } from './leaf-material.js';
import { Sight } from './sight.js';

/** Four cards per shoot and a twig at the end. Repeated ranks land together on byte boundaries. */
function trial(open: boolean) {
  const cards = 8192;
  const tone = new Uint8Array((cards + 1) * 4);
  const index = new Uint16Array(cards * CARD_INDICES + 3);
  for (let i = 0; i < cards; i += 1) {
    tone[i * 4] = Math.round(255 * (Math.floor(i / 4) + 0.5) / (cards / 4));
    index.fill(i, i * CARD_INDICES, (i + 1) * CARD_INDICES);
  }
  index.fill(cards, cards * CARD_INDICES);
  tone[4 * cards + 3] = 255;
  const crown: CrownMesh = {
    index, cards, indices: index.length, ball: [0, 0, 0, 1],
    parts: { position: { array: new Float32Array((cards + 1) * 3), size: 3 }, tone: { array: tone, size: 4, share: true } },
  };
  const plants = [0, -5].map((z) => ({ x: 0, y: 0, z, scale: 1, yaw: 0 }));
  const layer = new LeafLayer('pair', crown, new MeshBasicMaterial(), plants, open ? SHARES.wide : SHARES.street, 1, Infinity, undefined, open);
  const camera = new PerspectiveCamera(60, 1, 0.01, 500);
  const sight = new Sight();
  sight.standing = false;
  return (away: number) => {
    camera.position.z = away;
    camera.updateMatrixWorld();
    sight.look(camera);
    layer.update(sight);
    const drawn = layer.children.filter((item) => item.visible);
    const call = drawn[0];
    if (drawn.length !== 1 || !(call instanceof InstancedMesh)) throw new Error('expected a shared call');
    expect(call.count).toBe(2);
    const geometry: BufferGeometry = (call as InstancedMesh).geometry;
    const count = geometry.drawRange.count;
    const wood = geometry.getIndex()?.getX(count - 1) === cards;
    const shown = (count - (wood ? 3 : 0)) / CARD_INDICES;
    const next = tone[4 * shown] ?? 0;
    if (shown < cards) expect(next / 255).toBeGreaterThan(keepAt(away) * 1.0001);
    expect(tone[4 * cards]).toBe(0);
    return { wood, share: shown / cards };
  };
}

it('shortens a shared draw to the nearer crown and restores its fine wood on approach', () => {
  const pair = trial(false);
  const atStreet = pair(37);
  expect(atStreet.wood).toBe(false);
  expect(atStreet.share).toBeLessThan(0.45);
  // Stay in the same call. Its two matrices need no upload but its index range has grown.
  expect(pair(33).share).toBeGreaterThan(atStreet.share);
  expect(pair(75).share).toBeLessThan(0.21);
  expect(pair(2)).toEqual({ wood: true, share: 1 });
  expect(pair(37)).toEqual(atStreet);
});

it('holds the open park twigs behind the shortened crown for their longer reach', () => {
  const pair = trial(true);
  expect(pair(37).wood).toBe(true);
  expect(pair(67).wood).toBe(false);
  expect(pair(2)).toEqual({ wood: true, share: 1 });
});
