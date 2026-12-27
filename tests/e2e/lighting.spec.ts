/**
 * Read the rendered surface, including the direct renderer on hardware without multisampled HDR.
 * The samples are inside the named views' frame, floor and wall at 16:9. They check local contrast
 * and hue, allowing for differences in shadows and filtering between GPUs.
 */
import { expect, test, type Page } from '@playwright/test';

import { MAIN_FLOOR_Y } from '../../src/model/frame.js';
import { lumaGrid, open, settle, watchErrors } from './helpers.js';

async function frameShadow(page: Page): Promise<number> {
  const cells = await lumaGrid(page, 16, 90);
  // Across the centre of the frame. The top rail starts at 19.5% of the image height.
  const wall = (row: number): number => cells.slice(row * 16 + 6, row * 16 + 10).reduce((a, b) => a + b) / 4;
  expect(wall(10), 'lit plaster').toBeGreaterThan(85);
  return wall(10) - wall(16);
}

test('a frame shades its wall, also after resize, and the same scene draws without multisampled float colour', async ({ page }) => {
  const errors = watchErrors(page);
  const query = 'shot=1&noui=1&view=gallery-822';
  await open(page, query);
  const capable = await page.evaluate(() => {
    const gl = document.querySelector('canvas')?.getContext('webgl2');
    if (!gl?.getExtension('EXT_color_buffer_float')) return false;
    return [gl.RGBA16F, gl.DEPTH_COMPONENT24].every((format) => {
      const counts: unknown = gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES);
      return counts instanceof Int32Array && counts.includes(4);
    });
  });
  const regular = await frameShadow(page);
  await page.setViewportSize({ width: 1119, height: 629 });
  await settle(page);
  const resized = await frameShadow(page);
  await page.addInitScript(() => {
    const proto = WebGL2RenderingContext.prototype;
    const original = Reflect.get(proto, 'getInternalformatParameter');
    proto.getInternalformatParameter = function (this: WebGL2RenderingContext, target, format, pname): unknown {
      if (format === this.RGBA16F && pname === this.SAMPLES) return new Int32Array();
      return Reflect.apply(original, this, [target, format, pname]) as unknown;
    };
  });
  await open(page, query);
  const direct = await frameShadow(page);
  expect(Math.abs(direct), 'the fallback keeps the wall evenly lit').toBeLessThan(5);
  if (capable) {
    expect(regular - direct, 'shadow above the top rail').toBeGreaterThan(8);
    expect(resized - direct, 'same shadow on an odd-sized canvas').toBeGreaterThan(8);
  } else {
    expect(Math.abs(resized - direct)).toBeLessThan(2);
  }
  errors.expectClean();
});

test('tree crowns retain leaf detail in more than one direction on sloping faces', async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 1600, height: 900 });
  await open(page, 'shot=1&noui=1&view=ref-park-south');
  const patches = await page.evaluate(() => {
    const source = document.querySelector('canvas');
    const copy = document.createElement('canvas');
    copy.width = 1600;
    copy.height = 900;
    const ctx = copy.getContext('2d');
    if (!source || !ctx) throw new Error('Missing tree view.');
    ctx.drawImage(source, 0, 0, copy.width, copy.height);
    // The old projections stretched the grain across these three facets. The ratio of
    // the difference to the sum of the two structure tensor eigenvalues approaches 1
    // for parallel stripes at any angle. Measure the green channel inside each face.
    const regions = [[752, 65, 70], [541, 193, 40], [410, 3, 34]] as const;
    return regions.map(([x, y, side]) => {
      const width = side + 2;
      const { data } = ctx.getImageData(x - 1, y - 1, width, width);
      let xx = 0, xy = 0, yy = 0;
      for (let j = 1; j <= side; j++) {
        for (let i = 1; i <= side; i++) {
          const k = (j * width + i) * 4 + 1;
          const dx = (data[k + 4] ?? 0) - (data[k - 4] ?? 0);
          const dy = (data[k + 4 * width] ?? 0) - (data[k - 4 * width] ?? 0);
          xx += dx * dx;
          xy += dx * dy;
          yy += dy * dy;
        }
      }
      return { x, detail: Math.sqrt(xx + yy) / side, directionality: Math.hypot(xx - yy, 2 * xy) / (xx + yy) };
    });
  });
  for (const patch of patches) {
    expect(patch.detail, String(patch.x)).toBeGreaterThan(4);
    expect(patch.directionality, String(patch.x)).toBeLessThan(.7);
  }
  errors.expectClean();
});

test('Gallery 600 shows picture detail, its deep blue wall and the parquet of 601 through the door', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page, 'view=int-european-paintings-600&shot=1&noui=1');
  const values = await page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    if (!canvas) throw new Error('Missing drawing');
    const copy = document.createElement('canvas');
    copy.width = 1600;
    copy.height = 900;
    const ctx = copy.getContext('2d');
    if (!ctx) throw new Error('Cannot read drawing');
    ctx.drawImage(canvas, 0, 0, copy.width, copy.height);
    const sample = (x: number, y: number, w: number, h: number): { blue: number; detail: number } => {
      const data = ctx.getImageData(x, y, w + 2, h).data;
      let blue = 0;
      let detail = 0;
      for (let j = 0; j < h; j++) {
        for (let i = 0; i < w; i++) {
          const k = 4 * (j * (w + 2) + i);
          blue += (data[k + 2] ?? 0) - (data[k] ?? 0);
          detail += Math.abs((data[k + 1] ?? 0) - (data[k + 9] ?? 0));
        }
      }
      return { blue: blue / (w * h), detail: detail / (w * h) };
    };
    // The south wall over the Battle of Vercellae, that canvas, and 601's floor past the nearer door.
    return { wall: sample(640, 262, 100, 60), canvas: sample(640, 380, 110, 100), floor: sample(1420, 700, 150, 60) };
  });
  expect(values.wall.blue).toBeGreaterThan(20);
  expect(values.canvas.detail).toBeGreaterThan(5);
  expect(values.floor.detail).toBeGreaterThan(0.9);
  errors.expectClean();
});

test('both registers of sunk relief survive on the sandstone at Dendur', async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 1600, height: 900 });
  await open(page, 'shot=1&noui=1&view=int-dendur-se');
  // Two patches of the south wall west of its side door, which P4 shows 3.3 m behind the front (docs/research/dendur.md). Look for chisel-width changes across the
  // surface, against the stone beside them, since the wall stands in the shade: 23% and 30% of the pixels. The same wall without its relief gave 5.4% and 4.4%.
  const contrast = await page.evaluate(() => {
    const gl = document.querySelector('canvas')?.getContext('webgl2');
    if (!gl) throw new Error('Missing WebGL canvas');
    const pixels = new Uint8Array(196 * 100 * 4);
    return [340, 480].map((top) => {
      gl.readPixels(540, gl.drawingBufferHeight - top - 100, 196, 100, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      let count = 0;
      for (let y = 0; y < 100; y++) {
        for (let x = 2; x < 194; x++) {
          const i = (196 * y + x) * 4 + 1;
          const neighbours = ((pixels[i - 8] ?? 0) + (pixels[i + 8] ?? 0)) / 2;
          if (Math.abs((pixels[i] ?? 0) - neighbours) > .1 * neighbours) count++;
        }
      }
      return count / 19200;
    });
  });
  for (const [row, fraction] of contrast.entries()) expect(fraction, row === 0 ? 'upper register' : 'lower register').toBeGreaterThan(.14);
  errors.expectClean();
});

test('the angled label under the Lion Cub carries ink on all four lines and opens its own card', async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 1600, height: 900 });
  // Sight the same four lines from 898 mm over the floor. Its surface and the case rose 3 cm together.
  // At 52 cm from the label a fixed world height would read the shadow below the card as the fourth line.
  const eye = (MAIN_FLOOR_Y + 0.898).toFixed(3);
  const aim = (MAIN_FLOOR_Y + 0.75).toFixed(3);
  await open(page, `shot=1&cam=37.51,${eye},-6.75,36.991,${aim},-6.75`);
  const ink = await page.evaluate(() => {
    const gl = document.querySelector('canvas')?.getContext('webgl2');
    if (!gl) throw new Error('Missing WebGL canvas');
    const patch = new Uint8Array(210 * 4 * 40);
    return [332, 395, 444, 520].map((y) => {
      gl.readPixels(494, gl.drawingBufferHeight - y - 40, 210, 40, gl.RGBA, gl.UNSIGNED_BYTE, patch);
      let dark = 0, paper = 0;
      for (let k = 1; k < patch.length; k += 4) {
        if ((patch[k] ?? 255) < 100) dark++;
        if ((patch[k] ?? 0) > 130) paper++;
      }
      return { dark, paper };
    });
  });
  for (const line of ink) {
    expect(line.dark).toBeGreaterThan(75);
    expect(line.paper).toBeGreaterThan(5000);
  }
  await page.mouse.click(800, 450);
  await expect(page.getByTestId('art-link')).toHaveAttribute('href', 'https://www.metmuseum.org/art/collection/search/544077');
  errors.expectClean();
});

for (const [side, toward] of Object.entries({ west: '0,900,-1000', north: '1000,900,0', east: '0,900,1000', south: '-1000,900,0' })) {
  test(`the ground beyond the city fades into the sky toward the ${side}`, async ({ page }) => {
    const errors = watchErrors(page);
    const f = await open(page, `shot=1&noui=1&cam=0,900,0,${toward}`);
    // Looking level from 900 m up, the ground some way off lies this share of the picture under its middle, where the sky begins.
    const under = (metres: number): number => -900 / (metres * 2 * Math.tan(f.camera.fov * Math.PI / 360));
    const [near = [], far = [], sky = []] = await page.evaluate((heights) => {
      const gl = document.querySelector('canvas')?.getContext('webgl2');
      if (!gl) throw new Error('Missing WebGL canvas');
      const px = new Uint8Array(4);
      return heights.map((from) => {
        gl.readPixels(Math.floor(gl.drawingBufferWidth / 2), Math.floor((.5 + from) * gl.drawingBufferHeight), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        return Array.from(px.subarray(0, 3));
      });
    }, [under(3000), under(24_000), .005]);
    const apart = (one: number[]): number => Math.max(...one.map((v, i) => Math.abs(v - (sky[i] ?? 0))));
    expect(apart(far), `${side}: the ground 24 km off, ${String(far)}, against the sky, ${String(sky)}`).toBeLessThan(4);
    expect(apart(near), `${side}: the ground 3 km off, ${String(near)}, is still ground against ${String(sky)}`).toBeGreaterThan(5);
    errors.expectClean();
  });
}

test('without float colour attachments the museum renders without a half-float reflection target', async ({ page }) => {
  const errors = watchErrors(page);
  await page.addInitScript(() => {
    const proto = WebGL2RenderingContext.prototype;
    const extension = Reflect.get(proto, 'getExtension');
    Reflect.set(proto, 'getExtension', function (this: WebGL2RenderingContext, name: string): unknown {
      if (/^EXT_color_buffer_(half_)?float$/.test(name)) return null;
      return Reflect.apply(extension, this, [name]) as unknown;
    });
    // A capable browser may have enabled the extension internally. Catch the actual allocation
    // too, so a framebuffer that works by accident on this GPU cannot pass.
    const allocate = Reflect.get(proto, 'texImage2D');
    Reflect.set(proto, 'texImage2D', function (this: WebGL2RenderingContext, ...args: unknown[]): void {
      if (args[2] === this.RGBA16F && args[8] === null) console.error('Allocated an unsupported half-float target');
      Reflect.apply(allocate, this, args);
    });
  });
  await open(page, 'shot=1&noui=1&view=gallery-822');
  expect(Math.abs(await frameShadow(page))).toBeLessThan(5);
  errors.expectClean();
});
