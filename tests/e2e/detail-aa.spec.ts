/**
 * The detail layer's drawing against its supersampled self (docs/design/spec.md, Page: Detail layer): the armour for man and horse 35739's crupper,
 * its stacked scales between etched fields, and its peytral, the medallion in its etched field, each from an orbit camera 1, 2 and 6 m off at the
 * walker's pixel, 1.6 mm a pixel at 1 m (a canvas 518 pixels square under the orbit camera's 45 degrees, as the walker's 60 degrees on 720), drawn
 * in detail at 1 and 2 m and in its mid form at 6 m. Each frame is read against the page drawn from the same camera on a canvas four times as
 * wide and tall, its samples averaged in linear light, both within contact shading's limit (src/viewer/contact-shading.ts `MAX_PIXELS`) and so
 * drawn alike, over a window of the armour about the canvas centre that holds no outline: the share of its pixels whose display luminance stands
 * more than 48 levels off the reference's, the speckle, at most 0.6%, and the share more than 24 apart after a 3 by 3 binomial on both, which
 * keeps stair-steps where a filter's shape within a pixel drops out, at most 2.5% at 1 m and 1% at 2 and 6 m: the bounds of work unit 35's fourth
 * studio checkpoint, where every edge of the drawing is box-filtered by its own width on screen (src/viewer/detail-pattern.ts). On this machine
 * (2026-12-19) the six views read at most 0.35% and 0.56%.
 * Red proof: docs/learning/gate-proofs.md, under this file's name.
 * Bound: six views of one armour, its windows chosen by hand on the frames to hold none of its outline or another object; the reference is the
 * page itself, so what both sizes draw alike, a wrong tone or a missing band, passes: this holds the drawing's aliasing, not its look, which the
 * studio's comparison sheets judge beside the photographs.
 */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { Vector3 } from 'three';

import { LOCHNER } from '../../src/model/mmw/armor-court.js';
import { placed } from '../../src/model/mmw/shapes.js';
import { MAX_PIXELS } from '../../src/viewer/contact-shading.js';
import { open, settle, watchErrors } from './helpers.js';

/** The canvas's side, in pixels, and the reference's scale. */
const SIDE = 518;
const SCALE = 4;

type Vec3 = readonly [number, number, number];
interface View {
  readonly part: string;
  /** The point looked at and the way to the camera, in the armour's frame: x toward its head, y up from its hooves, z to the rider's right. */
  readonly target: Vec3;
  readonly toward: Vec3;
  readonly metres: number;
  /** The window, half its width and half its height on the plane `metres` off, in metres. */
  readonly half: readonly [number, number];
  /** The layer's objects drawn, of them in their mid forms, and their triangles: 35739 in detail with the others' mid forms, or in its mid form. */
  readonly forms: readonly [number, number, number];
}

// The views on the rider's right, the court's south side, clear of 22874 on his left; at 6 m the crupper is looked down on from the south-east,
// over the strip's standing armours, the court's south wall standing 5.6 m off his side.
const CRUPPER = { part: 'crupper', target: [-0.55, 1.22, 0.42], toward: [-0.2501, 0.3002, 0.9205] } as const;
const PEYTRAL = { part: 'peytral', target: [0.9, 1.2, 0.3], toward: [0.8, 0.2, 0.56] } as const;
const VIEWS: readonly View[] = [
  { ...CRUPPER, metres: 1, half: [0.16, 0.12], forms: [3, 2, 193_195] },
  { ...CRUPPER, metres: 2, half: [0.16, 0.12], forms: [3, 2, 193_195] },
  { ...CRUPPER, toward: [-0.45, 0.6, 0.66], metres: 6, half: [0.25, 0.18], forms: [3, 3, 83_617] },
  { ...PEYTRAL, metres: 1, half: [0.16, 0.1], forms: [3, 2, 193_195] },
  { ...PEYTRAL, metres: 2, half: [0.16, 0.1], forms: [3, 2, 193_195] },
  { ...PEYTRAL, metres: 6, half: [0.25, 0.12], forms: [2, 2, 64_675] },
];

/**
 * The display luminance (0 to 255) of each pixel of a window `w` by `h` pixels of the frame from (x0, y0), bottom row first, read from the
 * drawing buffer of a canvas `scale` times as wide and tall: each the mean of its scale by scale samples' luminance in linear light, encoded again.
 */
async function luminance(page: Page, x0: number, y0: number, w: number, h: number, scale: number): Promise<number[]> {
  await settle(page);
  return page.evaluate(([x0, y0, w, h, s]) => {
    const gl = document.querySelector('canvas')?.getContext('webgl2');
    if (!gl) throw new Error('luminance: the page has no WebGL2 canvas.');
    const decoded = Array.from({ length: 256 }, (_, b) => (b / 255 <= 0.04045 ? b / 255 / 12.92 : ((b / 255 + 0.055) / 1.055) ** 2.4));
    const encoded = (v: number): number => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
    const px = new Uint8Array(w * h * s * s * 4);
    gl.readPixels(x0 * s, y0 * s, w * s, h * s, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const out: number[] = [];
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        let sum = 0;
        for (let by = 0; by < s; by += 1) {
          for (let bx = 0; bx < s; bx += 1) {
            const i = ((y * s + by) * w * s + x * s + bx) * 4;
            sum += 0.2126 * (decoded[px[i] ?? 0] ?? 0) + 0.7152 * (decoded[px[i + 1] ?? 0] ?? 0) + 0.0722 * (decoded[px[i + 2] ?? 0] ?? 0);
          }
        }
        out.push(encoded(sum / (s * s)));
      }
    }
    return out;
  }, [x0, y0, w, h, scale] as const);
}

test.describe('the detail layer’s drawing of the armour 35739 against its 4x supersampled self', () => {
  for (const view of VIEWS) {
    test(`draws its ${view.part} ${String(view.metres)} m off with no stepped edge or speckle its supersampled self does not have`, async ({ page }) => {
      const errors = watchErrors(page);
      expect((SIDE * SCALE) ** 2, 'the reference’s canvas within contact shading’s limit').toBeLessThanOrEqual(MAX_PIXELS);
      const at = placed(LOCHNER.x, LOCHNER.y, LOCHNER.z, LOCHNER.turn);
      const target = new Vector3(...view.target).applyMatrix4(at);
      const position = new Vector3(...view.toward).normalize().multiplyScalar(view.metres).add(new Vector3(...view.target)).applyMatrix4(at);
      const cam = [...position.toArray(), ...target.toArray()].map((v) => Number(v.toFixed(3)));
      const query = `shot=1&cam=${cam.join(',')}`;
      const read = async (tab: Page, scale: number) => {
        await tab.setViewportSize({ width: SIDE * scale, height: SIDE * scale });
        const f = await open(tab, query);
        expect([...f.camera.position, ...f.camera.target].map((v) => Number(v.toFixed(3))), 'the camera as asked').toEqual(cam);
        expect([f.detail.drawn, f.detail.mid, f.detail.triangles], `×${String(scale)}: the layer’s forms`).toEqual(view.forms);
        const perMetre = SIDE / (2 * view.metres * Math.tan((f.camera.fov * Math.PI) / 360));
        const [hw, hh] = view.half.map((m) => Math.round(m * perMetre)) as [number, number];
        // The window and a pixel's border round it, so each of its pixels has its 3 by 3 neighbours.
        const [w, h] = [2 * hw + 3, 2 * hh + 3];
        return { w, h, luma: await luminance(tab, Math.floor(SIDE / 2) - hw - 1, Math.floor(SIDE / 2) - hh - 1, w, h, scale) };
      };
      const frame = await read(page, 1);
      const tab = await page.context().newPage();
      const tabErrors = watchErrors(tab);
      const reference = await read(tab, SCALE);
      tabErrors.expectClean();
      await tab.close();
      const { w, h } = frame;
      const lum = (l: readonly number[], x: number, y: number): number => l[y * w + x] ?? Number.NaN;
      const binomial = (l: readonly number[], x: number, y: number): number => {
        let sum = 0;
        for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) sum += lum(l, x + dx, y + dy) * (dx === 0 ? 2 : 1) * (dy === 0 ? 2 : 1);
        return sum / 16;
      };
      let [count, speckled, stepped] = [0, 0, 0];
      for (let y = 1; y < h - 1; y += 1) {
        for (let x = 1; x < w - 1; x += 1) {
          count += 1;
          if (!(Math.abs(lum(frame.luma, x, y) - lum(reference.luma, x, y)) <= 48)) speckled += 1;
          if (!(Math.abs(binomial(frame.luma, x, y) - binomial(reference.luma, x, y)) <= 24)) stepped += 1;
        }
      }
      const bound = view.metres === 1 ? 0.025 : 0.01;
      console.log(`35739's ${view.part} ${String(view.metres)} m off, ${String(count)} pixels: ${(100 * speckled / count).toFixed(2)}% speckled and ${(100 * stepped / count).toFixed(2)}% stepped against its 4x supersampled self`);
      expect(speckled / count, 'the share of pixels more than 48 levels off the reference’s').toBeLessThanOrEqual(0.006);
      expect(stepped / count, `the share more than 24 apart after a 3 by 3 binomial, at most ${String(100 * bound)}%`).toBeLessThanOrEqual(bound);
      errors.expectClean();
    });
  }
});
