/** Makes parts of visitors off the page's thread, one piece of work a message, and hands their numbers back without a copy. It imports no three.js. */
import type { Goods, Job } from './factory.js';
import { makeParts } from './parts.js';

/** What the worker uses of its global scope: the DOM's types, which this project compiles against, name the page's window instead. */
interface Scope {
  onmessage: ((event: { readonly data: Job }) => void) | null;
  postMessage(goods: Goods, transfer: Transferable[]): void;
}

const scope = self as unknown as Scope;
scope.onmessage = ({ data: { names, layers } }) => {
  const made = [...makeParts(names, (sheet) => layers[sheet] ?? 0)].map(([name, { meshes, sheet }]) => ({
    name, meshes, ...(sheet === undefined ? {} : { sheet: { facing: sheet.facing, tint: sheet.tint } }),
  }));
  const arrays = made.flatMap((m) => [...m.meshes.flatMap((q) => [q.position, q.normal, q.bone, q.weight, q.chart, q.kind, q.index]), ...(m.sheet === undefined ? [] : [m.sheet.facing, m.sheet.tint])]);
  scope.postMessage(made, [...new Set(arrays.map((a) => a.buffer as ArrayBuffer))]);
};
