/**
 * Grows some of the planting layer's arrays (./grow.ts) apart from the page: the shares that its own name lists (./shares.ts). It asks for nothing: it begins as
 * soon as it is loaded, and what it posts is the arrays. A message to a worker that is still loading would have to wait until the page's own thread has a
 * moment, which while the page starts is over a second.
 */
import { SHARES, transferables } from './grow.js';
import { SHARE_NAMES } from './shares.js';
import type { Grew } from './shares.js';

interface Scope {
  readonly name: string;
  postMessage(grew: Grew, transfer: Transferable[]): void;
}
const scope = self as unknown as Scope;

const mine = new Set(scope.name.split(' '));
for (const share of SHARE_NAMES) {
  if (!mine.has(share)) continue;
  const grew = SHARES[share]();
  scope.postMessage({ share, grew } as Grew, transferables(grew));
}
