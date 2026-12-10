/**
 * The Collection API's disk and browser side, shared by the catalogue script (scripts/met-catalogue.ts) and the galleries' (scripts/met-galleries.ts):
 * the response cache under research/cache/met-api/ (ignored) and the image sampler that bins a decoded image in the system Chrome.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Page } from '@playwright/test';

import type { Bins } from './met-catalogue-rules.js';
import type { Cached, Store } from './met-catalogue-run.js';

/** The cache file for a URL: its path made safe, with a short hash so two URLs never share a file. */
export function cacheFile(cache: string, url: string): string {
  const tail = url.replace(/^https?:\/\//, '').replace(/[^A-Za-z0-9._-]+/g, '_').slice(-80);
  return join(cache, `${tail}-${createHash('sha1').update(url).digest('hex').slice(0, 8)}`);
}

/** The disk cache: each response as `<file>.json` (its metadata) and `<file>.body` (its bytes). */
export function diskStore(cache: string): Store {
  return {
    get(url: string): Cached | null {
      const file = cacheFile(cache, url);
      if (!existsSync(`${file}.json`) || !existsSync(`${file}.body`)) return null;
      const meta = JSON.parse(readFileSync(`${file}.json`, 'utf8')) as Omit<Cached, 'body'>;
      return { ...meta, body: new Uint8Array(readFileSync(`${file}.body`)) };
    },
    put(entry: Cached): void {
      mkdirSync(cache, { recursive: true });
      const file = cacheFile(cache, entry.url);
      writeFileSync(`${file}.body`, entry.body);
      const meta: Omit<Cached, 'body'> = { url: entry.url, status: entry.status, fetched: entry.fetched, contentType: entry.contentType };
      writeFileSync(`${file}.json`, JSON.stringify(meta, null, 1));
    },
  };
}

/** Decodes an image in the page and returns its bins (`n` a side): per bin, the sums of its pixels' sRGB values and their count. */
export async function sampleImage(page: Page, body: Uint8Array, type: string, n: number): Promise<Bins> {
  return page.evaluate(
    async ({ b64, mime, n: side }) => {
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const bitmap = await createImageBitmap(new Blob([bytes], { type: mime }));
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const context = canvas.getContext('2d');
      if (context === null) throw new Error('no 2D canvas context');
      context.drawImage(bitmap, 0, 0);
      const { data, width, height } = context.getImageData(0, 0, bitmap.width, bitmap.height);
      const sums = new Array<number>(side * side * 3).fill(0);
      const counts = new Array<number>(side * side).fill(0);
      for (let y = 0; y < height; y++) {
        const j = Math.min(side - 1, Math.floor((y * side) / height));
        for (let x = 0; x < width; x++) {
          const i = Math.min(side - 1, Math.floor((x * side) / width));
          const k = j * side + i;
          const p = (y * width + x) * 4;
          sums[k * 3] = (sums[k * 3] ?? 0) + (data[p] ?? 0);
          sums[k * 3 + 1] = (sums[k * 3 + 1] ?? 0) + (data[p + 1] ?? 0);
          sums[k * 3 + 2] = (sums[k * 3 + 2] ?? 0) + (data[p + 2] ?? 0);
          counts[k] = (counts[k] ?? 0) + 1;
        }
      }
      return { width, height, n: side, sums, counts };
    },
    { b64: Buffer.from(body).toString('base64'), mime: type === '' ? 'image/jpeg' : type, n },
  );
}
