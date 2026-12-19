/** The shapes Sculpt (./sculpt.ts) takes and gives: a patch's options, and the finished figure's arrays, bounds and counts. */
import type { MeshArrays } from './mesh.js';

export interface PatchOptions {
  /** The last column joins the first. */
  readonly wrap?: boolean;
  /** Turn the faces over. */
  readonly flip?: boolean;
  /** The role of cell (i, j); undefined keeps the current role, null leaves the cell out, `ETCHED` keeps the current role and etches the cell. */
  readonly role?: (i: number, j: number) => string | null | undefined;
  /** The shade of vertex (i, j), 0 (black) to 1. */
  readonly shade?: (i: number, j: number) => number;
  /** The flute coordinate of vertex (i, j), 0 or more: the material draws one flute for each unit along it. A closed patch asks it for column `nu` too, its seam. */
  readonly flute?: (i: number, j: number) => number;
  /**
   * An etched cell's own place in its ornament, by corner: `[along, across]` at vertex (i, j) of cell (ci, cj), or undefined to keep its band's
   * (a column of scales whose width changes down it, ./roles.ts `Ornament`). A placed cell keeps its own corners.
   */
  readonly place?: (i: number, j: number, ci: number, cj: number) => readonly [number, number] | undefined;
  /** Which way a row of scales (kind 5) points: 1 (the default), its tongues' round ends toward the band's middle; -1, toward its ends. */
  readonly scaleSense?: number;
  /** The etched field's period on this patch, in metres, in place of ./roles.ts `FIELD_PERIOD` (finer etching on a small piece). */
  readonly period?: number;
  /** On the far form, the share of the cells of the patch's own role round vertex (i, j) that its bands cover, and their ornament (./grid.ts `meanBands`). */
  readonly cover?: (i: number, j: number) => readonly [number, string] | undefined;
}

/** Etched corners by their band's width: the shares under 15 mm, 15 to 35 mm and over 35 mm, and the widest, in metres. */
export interface BandWidths {
  readonly narrow: number;
  readonly fit: number;
  readonly wide: number;
  readonly widest: number;
}

/** The `BandWidths` of the band widths `list`, metres. */
export function bandSummary(list: readonly number[]): BandWidths {
  const n = Math.max(1, list.length);
  return {
    narrow: list.filter((w) => w < 0.015).length / n,
    fit: list.filter((w) => w >= 0.015 && w <= 0.035).length / n,
    wide: list.filter((w) => w > 0.035).length / n,
    widest: list.reduce((a, b) => Math.max(a, b), 0),
  };
}

export interface Built {
  readonly mesh: MeshArrays;
  /** Three floats a vertex: linear red, green and blue. */
  readonly colour: Float32Array;
  /** Two floats a vertex: roughness and metalness. */
  readonly finish: Float32Array;
  /** Four floats a vertex: along and across its band, how far it is etched, and its tone (src/build/forms.ts `FormShape.pattern`). */
  readonly pattern: Float32Array;
  /** Each named part's bounds. */
  readonly parts: Readonly<Record<string, { readonly min: readonly [number, number, number]; readonly max: readonly [number, number, number] }>>;
  /** Triangles by role. */
  readonly triangles: Readonly<Record<string, number>>;
  /** Triangles by part ('other' for those of no part). */
  readonly partTriangles: Readonly<Record<string, number>>;
  readonly total: number;
  /** Each vertex's part, an index into `partNames`, or -1 for none. */
  readonly partOf: Int32Array;
  readonly partNames: readonly string[];
  /** 1 for a vertex of a plate's smooth surface (./loft.ts `plate`), else 0. */
  readonly smooth: Uint8Array;
  /** The share of etched vertices by their band's width, overall and by part. */
  readonly bandWidths: BandWidths & { readonly parts: Readonly<Record<string, BandWidths>> };
}

/**
 * Which form a build makes (docs/design/spec.md, Collection: Armours): 'near', the detailed form the detail layer draws within the near reach;
 * 'mid', the form it draws out to the mid reach, the near form's plates on coarser grids (./grid.ts `MID_SCALE`), smooth and etched, with the
 * near form's helmet, gauntlets, sabatons and stand but without its other small things (rivets, straps, rolled edges); 'far', the timeline's cheap
 * piece, coarser still, its bands drawn as stripes of their mean tone (./roles.ts `FAR_BAND`).
 */
export type Level = 'near' | 'mid' | 'far';
