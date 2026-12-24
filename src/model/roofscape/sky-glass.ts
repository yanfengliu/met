/**
 * The mirror glass of the wings of 1975 to 1990, "reflecting glass" in Heckscher's words (The Metropolitan Museum of Art: An Architectural History, p. 73): from the park a dark
 * wall that shows the trees, from the air the sky between white bars, from within clear. Evidence: docs/research/exterior.md section 7, the architects' aerial photograph.
 * One material does both, by the side of the pane one looks at: a pane seen from above, or an upright one seen from its front, is outside. There it is nearly
 * opaque and mirrors a third of what falls on it, as metal-coated panes do; from the other side it stays the clear glass its own colour and opacity say.
 * Fine bars are drawn, not built: a pane's uv is in metres along it and up it, with a hundred times its kind of bay added to v (`panes`), so that sheets with
 * bars of their own, whose v stays under fifty, have none drawn over them.
 */
import type { BufferGeometry, MeshPhysicalMaterial } from 'three';

import { MeshBuilder, polygonNormal } from '../lib/builder.js';
import { sheet, type V3 } from '../lib/index.js';
import { palette } from '../palette.js';
import { laid, vector } from './sheets.js';

interface Bars {
  readonly bar: number;
  readonly cross: number;
  readonly wide: number;
  readonly mirror: number;
  /** The colour of what the pane sends back whole, and its own colour under that, where they are not the coating's. */
  readonly tint?: V3;
  readonly body?: V3;
  /** How much paler or darker one run of nine panes is than the next. */
  readonly uneven?: number;
  /** The width of the white frit along the bars, which shows from outside only. */
  readonly frit?: number;
  /** How much brighter the level bars are than the upright ones, where they stand out as ledges and catch the sky. */
  readonly ledge?: number;
}
/** What the older mirror panes send back, per colour, and the dark body under the coating. */
const COATING: V3 = [0.28, 0.46, 0.46];
const BODY: V3 = [0.02, 0.03, 0.036];
/**
 * Bays of drawn bars, metres: their pitch along the pane and up it, and the bar's width; and the share of the coating's mirror that a kind of pane has, since the
 * court's ridges and its wall toward the park are plainer glass than its slopes. The southern slopes are the palest glass in the photograph, so theirs is a plainer
 * silver over a milkier pane. Read there (docs/research/exterior.md section 7).
 */
export const BAYS = {
  /** No bars. */
  bare: { bar: 1.4, cross: 1.4, wide: 0, mirror: 1 },
  /** The long west slope over the Engelhard Court. */
  slope: { bar: 0.57, cross: 1.42, wide: 0.05, mirror: 1 },
  /** The American Wing's own west slope, and the strips that turn round its corners, barred across only. */
  west: { bar: 0.93, cross: 1.03, wide: 0.06, mirror: 1 },
  rungs: { bar: 40, cross: 0.86, wide: 0.05, mirror: 0.7 },
  /** The Engelhard Court's ridges, with two bars along each face, and their hipped ends. */
  ridge: { bar: 1.45, cross: 1.08, wide: 0.025, mirror: 0.22 },
  hip: { bar: 0.55, cross: 0.8, wide: 0.06, mirror: 0.5 },
  /** Square panes, between the wing and the Sackler's tower. */
  square: { bar: 1, cross: 1, wide: 0.06, mirror: 0.7 },
  /** The Engelhard Court's west wall, whose bars are built. */
  curtain: { bar: 0.7, cross: 1.53, wide: 0, mirror: 0.18 },
  /** The glass barrel over the Roman court: its double ribs and the bars between them (../mmw/roman-upper.ts). */
  barrel: { bar: 2.25, cross: 1.5, wide: 0.1, mirror: 0.24, tint: [0.36, 0.38, 0.32], body: [0.12, 0.1, 0.07] },
  /** Kravis' and Wallace's slopes, which look away from the sun, and the one leg of them that faces it; Kravis' wall under them, whose level bars are ledges; its court's ridge and cross roofs; the ridges over the Rockefeller Wing's galleries; the dull pane over gallery 153; the lean-to on the Lehman Wing's roof (lehman-roof.ts), whose bars are broad and white. */
  flight: { bar: 0.57, cross: 1.42, wide: 0.04, mirror: 1, tint: [0.12, 0.26, 0.36], body: [0.5, 0.78, 1], uneven: 0.4, frit: 0.24 },
  leg: { bar: 0.57, cross: 1.42, wide: 0.04, mirror: 1, tint: [0.12, 0.26, 0.36], body: [0.2, 0.33, 0.46], uneven: 0.3, frit: 0.1 },
  /** Panes of the same slopes with something pale close under them; the strips that climb round Wallace's corners, whose bars stand closer than those of `rungs`, and the level ones they run out into. */
  blind: { bar: 0.57, cross: 1.42, wide: 0.04, mirror: 1, tint: [0.12, 0.26, 0.36], body: [0.82, 1.05, 1.2], uneven: 0.1, frit: 0.24 },
  ladder: { bar: 40, cross: 0.77, wide: 0.09, mirror: 0.7 },
  strip: { bar: 0.93, cross: 40, wide: 0.03, mirror: 0.35, tint: [0.3, 0.42, 0.45], body: [0.12, 0.19, 0.27] },
  park: { bar: 0.7, cross: 1.43, wide: 0.11, mirror: 0.42, tint: [0.28, 0.42, 0.62], body: [0.012, 0.024, 0.07], ledge: 3 },
  court: { bar: 1, cross: 1, wide: 0.02, mirror: 0.2 },
  gallery: { bar: 0.8, cross: 40, wide: 0.03, mirror: 0.8, tint: [0.36, 0.46, 0.44], body: [0.17, 0.19, 0.19], uneven: 0.25 },
  dull: { bar: 2.6, cross: 5, wide: 0, mirror: 0.24, body: [0.2, 0.24, 0.2] },
  lean: { bar: 0.73, cross: 40, wide: 0.2, mirror: 0.3, tint: [0.28, 0.42, 0.62], body: [0.05, 0.1, 0.2] },
} as const satisfies Record<string, Bars>;
export type Bay = keyof typeof BAYS;
const KINDS = Object.keys(BAYS) as Bay[];
const kinds: readonly Bars[] = KINDS.map((k) => BAYS[k]);

export interface Pane {
  readonly bay: Bay;
  /** Counter-clockwise from outside, on one plane. */
  readonly corners: readonly V3[];
}

/** Panes as one sheet of glass, each laid out in whole bays. */
export function panes(list: readonly Pane[]): BufferGeometry {
  const b = new MeshBuilder();
  for (const { bay, corners } of list) {
    const points = corners.map(vector);
    const n = polygonNormal(points);
    const at = laid(points, n, BAYS[bay]);
    // A pane without cross bars is one bay of 40 high; it is drawn in to the middle of that bay, so that no bar falls on its edges and it stays within its kind's hundred.
    const lift = 100 * KINDS.indexOf(bay);
    const up = (v: number): number => (BAYS[bay].cross < 40 ? v : 16 + v / 5);
    const first = points.map((p, i) => b.vertexAt(p, n, at[i]?.[0] ?? 0, up(at[i]?.[1] ?? 0) + lift));
    for (let k = 1; k + 1 < first.length; k += 1) b.triangle(first[0] ?? 0, first[k] ?? 0, first[k + 1] ?? 0);
  }
  return sheet(b.build());
}

/** A slope of `flight` panes, given by its foot and back along its head, both level along X, in which the panes from `x0` to `x1` are `blind`, up to `share` of its height. */
export function flightWithBlind([a, b, c, d]: readonly [V3, V3, V3, V3], x0: number, x1: number, share = 1): Pane[] {
  const at = (x: number, t: number): V3 => [x, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
  // The panes beside the strip share all its corners, so that no hairline opens between them.
  const edge = (x: number): V3[] => (share < 1 ? [0, share, 1] : [0, 1]).map((t) => at(x, t));
  const above: Pane[] = share < 1 ? [{ bay: 'flight', corners: [at(x0, share), at(x1, share), at(x1, 1), at(x0, 1)] }] : [];
  return [{ bay: 'flight', corners: [a, ...edge(x0), d] }, { bay: 'blind', corners: [at(x0, 0), at(x1, 0), at(x1, share), at(x0, share)] }, ...above, { bay: 'flight', corners: [c, ...edge(x1).reverse(), b] }];
}

const numbers = (v: readonly number[]): string => v.map((n) => n.toFixed(4)).join(', ');
const table = (name: string, row: (kind: Bars) => readonly number[]): string => `const vec4 ${name}[${String(kinds.length)}] = vec4[](${kinds.map((k) => `vec4(${numbers(row(k))})`).join(', ')});`;

const helpers = /* glsl */ `
  varying vec2 vPane;
  ${table('paneBay', ({ bar, cross, wide, mirror }) => [bar, cross, wide / 2, mirror])}
  ${table('paneTint', ({ tint = COATING, uneven = 0 }) => [...tint, uneven])}
  ${table('paneBody', ({ body = BODY, frit = 0 }) => [...body, frit / 2])}
  const float paneLedge[${String(kinds.length)}] = float[](${kinds.map(({ ledge = 0 }) => ledge.toFixed(2)).join(', ')});
  float paneHash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  /** How much of a pixel a bar covers whose edge lies \`half_\` from its middle, \`off\` metres away, a pixel being \`wide\` metres. */
  float paneLine(float off, float half_, float wide) {
    return clamp((half_ + .5 * wide - abs(off)) / wide, 0., min(1., 2. * half_ / wide));
  }
`;

/** Makes a glass mirror the sky from outside. `cover`: how much it hides of what is behind it. */
export function reflecting(material: MeshPhysicalMaterial, { cover = 0.88 }: { readonly cover?: number } = {}): MeshPhysicalMaterial {
  material.forceSinglePass = true;
  const key = `met-reflecting-${cover.toFixed(3)}`;
  material.customProgramCacheKey = () => key;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = `varying vec2 vPane;\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vPane = uv;')}`;
    shader.fragmentShader = helpers + shader.fragmentShader
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      int paneKind = int(floor(vPane.y * .01 + .5));
      paneKind = clamp(paneKind, 0, ${String(KINDS.length - 1)});
      vec4 paneIn = paneBay[paneKind], paneBack = paneTint[paneKind];
      vec2 paneAt = vec2(vPane.x, mod(vPane.y + 50., 100.) - 50.) / paneIn.xy;
      vec3 paneSide = transformNormalByInverseViewMatrix(normal, viewMatrix);
      bool paneOut = paneSide.y > .1 || (paneSide.y > -.1 && gl_FrontFacing);
      float paneBar = 0., paneShelf = 0., paneFrit = paneOut ? max(paneBody[paneKind].w, paneIn.z) : paneIn.z;
      if (paneKind > 0) {
        vec2 wide = max(fwidth(vPane), vec2(1e-4)), off = (fract(paneAt + .5) - .5) * paneIn.xy;
        paneShelf = paneLine(off.y, paneFrit, wide.y);
        paneBar = max(paneLine(off.x, paneFrit, wide.x), paneShelf);
        paneShelf *= paneOut ? paneLedge[paneKind] : 0.;
        // No two panes lie quite in one plane: each shows a slightly different piece of sky.
        vec2 lean = vec2(paneHash(floor(paneAt) + 3.), paneHash(floor(paneAt) + 71.)) - .5;
        normal = normalize(normal + mat3(viewMatrix) * vec3(lean.x, 0., lean.y) * .022 * paneIn.w * (1. - paneBar));
      }`)
      .replace('#include <lights_physical_fragment>', `
      // Runs of panes differ, and here and there one was set anew.
      float paneRun = 1. + paneBack.w * (paneHash(vec2(floor(paneAt.x / 9.), 5.)) - .5 + .8 * step(.985, paneHash(floor(paneAt) + 11.)));
      if (paneOut) diffuseColor = vec4(paneBody[paneKind].rgb * paneRun, ${cover.toFixed(3)});
      diffuseColor = mix(diffuseColor, vec4(vec3(.6, .65, .67) * (paneFrit > paneIn.z ? 1.3 : 1.) + vec3(.55, .65, .85) * paneShelf, 1.), paneBar);
      roughnessFactor = mix(roughnessFactor, .5, paneBar);
      #include <lights_physical_fragment>
      if (paneOut) {
        material.specularColor = mix(min(paneBack.rgb * paneIn.w * paneRun, vec3(.95)), vec3(.04), paneBar);
        material.specularColorBlended = material.specularColor;
      }`);
  };
  return material;
}

/** Mirror glass over the older wings' courts, which were roofed or roofed anew in the same years. */
export const skyGlass = (() => {
  const material = palette.glass.clone();
  material.name = 'sky-glass';
  return reflecting(material);
})();
