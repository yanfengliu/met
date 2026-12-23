/** Suspended octagonal lanterns. Each has an open mouth, a rolled lower
 * lip, eight separate glass panels and a swept crown. */
import { Vector3 } from 'three';

import { BAY, DEPTH, type Inlay, shell, turned } from './loggia-parts.js';
import { TAU } from './loggia-pen.js';

const BASE = 2.676;
const TOP = 3.249;

function suspension(b: Inlay, x: number): void {
  b.finish(0x463b2e);
  b.box([x - .149, 5.453, DEPTH - .135], [x + .149, 5.51, DEPTH + .135]);
  turned(b, x, 8, [[.026, 5.402], [.036, 5.431], [.084, 5.453]]);
  b.finish(0x332f2a);
  // The bottom of each ring passes through the one beneath, with a
  // quarter-turn between them. Give each chain a little overall twist.
  const n = 47, pitch = 2.018 / n;
  for (let j = 0; j < n; j++) {
    const h = 3.393 + pitch * (j + .5);
    const a = .47 + .87 * x + .013 * j + (j % 2) * Math.PI / 2;
    const rings = Array.from({ length: 6 }, (_, i) => {
      const t = (i + .5) * TAU / 6;
      return Array.from({ length: 3 }, (_, k) => {
        const s = TAU * k / 3;
        const radius = .0038 * Math.cos(s);
        const u = (.014 + radius) * Math.cos(t), v = -.0038 * Math.sin(s);
        return new Vector3(x + u * Math.cos(a) - v * Math.sin(a), h + (pitch * .5 + .0019 + radius) * Math.sin(t),
          DEPTH + u * Math.sin(a) + v * Math.cos(a));
      });
    });
    b.grid([...rings, rings[0] ?? []], { wrapU: true, flattest: true });
  }
  b.finish(0x433933);
  turned(b, x, 8, [[.117, 3.24], [.134, 3.253], [.136, 3.279], [.128, 3.303],
    [.064, 3.322], [.034, 3.349], [.02, 3.398]]);
  b.finish(0x695447);
  turned(b, x, 8, [[.128, 3.251], [.135, 3.252], [.135, 3.258]]);
}

function bell(b: Inlay, panes: Inlay, x: number): void {
  const point = (i: number, r: number, y: number): Vector3 =>
    new Vector3(x + Math.sin((i - .5) * TAU / 8) * r, y, DEPTH + Math.cos((i - .5) * TAU / 8) * r);
  b.finish(0x322920);
  for (let j = 0; j < 8; j++) {
    const post = (r: number, y: number): Vector3[] => {
      const d = .011 / r;
      return [point(j - d, r + .01, y), point(j + d, r + .01, y),
        point(j + d, r - .015, y), point(j - d, r - .015, y)];
    };
    shell(b, [post(.188, BASE), post(.106, TOP)]);

    // Glass inside and out, tapering to the crown. Several horizontal
    // slices keep the leading aligned as the panel widens.
    const rows = Array.from({ length: 3 }, (_, k) => {
      const r = .188 - .082 * k / 2;
      const h = BASE + (TOP - BASE) * k / 2;
      return [point(j, r, h), point(j + 1, r, h), point(j + 1, r - .006, h), point(j, r - .006, h)];
    });
    const t = j * TAU / 8;
    panes.finish(0xffffff, (p) => {
      const v = (TOP - p.y) / (TOP - BASE);
      const s = (p.x - x) * Math.cos(t) - (p.z - DEPTH) * Math.sin(t);
      return [(.25 + .5 * (j % 2)) + s * .25 / ((.106 + .082 * v) * Math.sin(Math.PI / 8)), v];
    });
    shell(panes, rows);
  }
  // The bottom is an annulus, so the reverse of the glass stays visible.
  const loop = [[.181, 2.653], [.198, 2.653], [.198, 2.67], [.203, 2.673], [.203, 2.684], [.181, 2.684], [.181, 2.653]] as const;
  b.grid(loop.map(([r, y]) => Array.from({ length: 8 }, (_, i) => point(i, r, y))), { wrapU: true, flat: true });
}

export function lanterns(metal: Inlay, panes: Inlay): void {
  for (const x of [-BAY, 0, BAY]) {
    suspension(metal, x);
    bell(metal, panes, x);
  }
}
