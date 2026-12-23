/**
 * How the planting layer's growing (./grow.ts) is shared out: three parts that need nothing of each other and take about as long, each a worker's
 * (./grow-worker.ts), and how they are put together. It imports nothing at run time, so that the page can begin with it (src/viewer/head-start.ts).
 */
import type { Grown, SHARES } from './grow.js';

export type Share = keyof typeof SHARES;
export type Shares = { readonly [K in Share]: ReturnType<(typeof SHARES)[K]> };
/** What a worker posts: one share, by its name. */
export type Grew = { readonly [K in Share]: { readonly share: K; readonly grew: Shares[K] } }[Share];

export const SHARE_NAMES: readonly Share[] = ['leaves', 'park', 'plants'];

/** The shares put together. */
export function gather({ leaves, park, plants }: Shares): Grown {
  return {
    pictures: { atlas: leaves.atlas, blades: leaves.blades, foliage: park.foliage, land: park.land, crowns: park.crowns },
    leaves: plants.leaves,
    round: { ground: plants.ground, trees: park.trees, town: park.town },
    ring: park.ring,
    levels: plants.levels,
    street: plants.street,
    drops: plants.drops,
  };
}

/** Grows in `count` workers, each with its shares, and says when all is there, or that a worker failed. A worker reads what it is to grow in its name. */
export function growApart(count: number, start: (name: string) => Worker): Promise<Grown> {
  const lots = Array.from({ length: count }, (_, k) => SHARE_NAMES.filter((_name, i) => i % count === k)), there: Partial<Record<Share, Grew['grew']>> = {}, workers: Worker[] = [];
  return new Promise<Grown>((resolve, reject) => {
    const end = (): void => { for (const worker of workers) worker.terminate(); };
    for (const lot of lots) {
      const worker = start(`met-grower ${lot.join(' ')}`);
      workers.push(worker);
      worker.onmessage = ({ data }: MessageEvent<Grew>) => {
        there[data.share] = data.grew;
        if (SHARE_NAMES.some((name) => there[name] === undefined)) return;
        end();
        resolve(gather(there as Shares));
      };
      worker.onerror = (event) => {
        end();
        reject(new Error(event.message));
      };
    }
  });
}
