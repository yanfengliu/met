/**
 * The banners on the front: each painting is the public-domain work its lettering names, from that work's own colour study and shown unstretched, and each
 * cloth hangs in its own arch, clear of the stone round it.
 * Bounds: the lettering is drawn on a canvas, which these tests have none of, so what is written is checked and not how it looks. The clearance is read at the
 * vertices of the cloths and of their fittings, against the arch's clear opening, the lunette's sill and the doors' cornice, not against every piece.
 * Red with the red cloth's foot at Z −0.60, partly in the cornice's edge.
 */
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { collectStep } from '../../build/kit.js';
import { GALLERY_OBJECTS } from '../galleries/objects.js';
import { STUDIES } from '../galleries/studies.js';
import { DOOR_CORNICE_Z } from './arch-parts.js';
import { bannerCloth, PRINTS, SIDE_CLOTH } from './banner-print.js';
import { frontBanners2019Steps, HANGINGS } from './banners.js';
import { ARCH_CLEAR_X, BAY_X, LUNETTE_SILL_Y, SCREEN_ENTABLATURE_TOP_Y } from './dims.js';

describe('the banners', () => {
  it('show two public-domain paintings under their own titles and makers', () => {
    expect(new Set(PRINTS.map((p) => p.id)).size).toBe(2);
    for (const { id, title, maker } of PRINTS) {
      const work = GALLERY_OBJECTS.find((e) => e.id === id);
      expect(work?.publicDomain, `${title.join(' ')}: public domain`).toBe(true);
      expect([title.join(' '), maker]).toEqual([work?.title, work?.maker]);
      expect(STUDIES.find(([known]) => known === id)?.[1], `${title.join(' ')}: the image its study was cut from`).toBe(work?.image?.sha256);
    }
  });

  it('crop each painting within its image and in the cloth’s proportions, to 1%', () => {
    for (const { id, title, crop: [x, y, w, h] } of PRINTS) {
      const image = GALLERY_OBJECTS.find((e) => e.id === id)?.image;
      if (image === undefined) throw new Error(`${title.join(' ')}: no image on record.`);
      expect(Math.min(x, y, 1 - x - w, 1 - y - h), title.join(' ')).toBeGreaterThanOrEqual(0);
      expect((w * image.width) / (h * image.height) / (SIDE_CLOTH.w / SIDE_CLOTH.h), title.join(' ')).toBeCloseTo(1, 2);
    }
  });

  it('hang one in each arch, between its jambs, under the lunette’s sill, before the doors’ cornice and behind the wall’s face', () => {
    expect(HANGINGS.map((c) => c.x).sort((a, b) => a - b)).toEqual([...BAY_X]);
    const pieces = frontBanners2019Steps.flatMap((step) => collectStep(step).pieces);
    expect(pieces.map((p) => p.material === bannerCloth)).toEqual([true, false]);
    const v = new Vector3();
    for (const piece of pieces) {
      const position = piece.geometry.getAttribute('position');
      let [across, top, front, back] = [0, -Infinity, -Infinity, Infinity];
      for (let i = 0; i < position.count; i++) {
        v.fromBufferAttribute(position, i).applyMatrix4(piece.matrix);
        const away = BAY_X.map((x) => Math.abs(v.x - x));
        across = Math.max(across, Math.min(...away));
        top = Math.max(top, v.y);
        front = Math.max(front, v.z);
        if (away[1] === Math.min(...away) && v.y < SCREEN_ENTABLATURE_TOP_Y) back = Math.min(back, v.z);
      }
      // The brackets' plates lie on the jambs themselves.
      expect(across).toBeLessThanOrEqual(ARCH_CLEAR_X + 1e-6);
      expect(top).toBeLessThan(LUNETTE_SILL_Y);
      expect(front).toBeLessThan(0);
      expect(back, 'what of the red one hangs lower than the doors’ cornice').toBeGreaterThan(DOOR_CORNICE_Z);
    }
  });
});
