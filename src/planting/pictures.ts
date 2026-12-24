/**
 * The pictures the planting's shaders read, each one texture for the whole page. They take long to draw, so a worker grows them (./grow.ts) while the page
 * compiles the materials that read them, and `Avenue` hands them over before the first frame. Where nobody does (a page without that layer), the page draws a
 * picture itself when it first goes to the graphics card.
 */
import { ClampToEdgeWrapping, DataTexture, LinearFilter, LinearMipmapLinearFilter, NearestFilter, RepeatWrapping } from 'three';

import { BLADE_SIDE, bladeTexels } from './blade-tile.js';
import { COLUMNS, ROWS, farCrowns } from './crowns-far.js';
import { FOLIAGE_SIDE, foliageTexels } from './foliage-tile.js';
import { TEXELS, landTexels } from './land-map.js';
import { ATLAS_ACROSS, ATLAS_UP, leafTexels } from './leaf-atlas.js';

export type Texels = Uint8Array<ArrayBuffer>;

class Picture {
  readonly texture: DataTexture;
  private texels: Texels | null = null;

  /** `draw` makes `width` × `height` texels of four bytes. A `tile` repeats; a `table` is read texel by texel. */
  constructor(name: string, width: number, height: number, private readonly draw: () => Texels, kind: 'tile' | 'map' | 'table', anisotropy = 1) {
    const read = (): Texels => this.read();
    const texture = new DataTexture(null, width, height);
    texture.image = {
      width,
      height,
      get data(): Texels {
        return read();
      },
    };
    texture.name = name;
    texture.wrapS = texture.wrapT = kind === 'tile' ? RepeatWrapping : ClampToEdgeWrapping;
    texture.magFilter = kind === 'table' ? NearestFilter : LinearFilter;
    texture.minFilter = kind === 'table' ? NearestFilter : LinearMipmapLinearFilter;
    texture.generateMipmaps = kind !== 'table';
    texture.anisotropy = anisotropy;
    texture.needsUpdate = true;
    this.texture = texture;
  }

  /** The texels: those handed over, or else drawn here and now. */
  read(): Texels {
    return (this.texels ??= this.draw());
  }

  give(texels: Texels): void {
    if (texels === this.texels) return;
    this.texels = texels;
    this.texture.needsUpdate = true;
  }
}

const land = new Picture('land-map', TEXELS, TEXELS, landTexels, 'map', 8);

export const PICTURES = {
  /** Every plant's leaves. */
  atlas: new Picture('leaf-atlas', ATLAS_ACROSS, ATLAS_UP, leafTexels, 'map', 4),
  /** A lawn seen from above. */
  blades: new Picture('grass-blades', BLADE_SIDE, BLADE_SIDE, bladeTexels, 'tile', 8),
  /** The outside of a crown. */
  foliage: new Picture('crown-foliage', FOLIAGE_SIDE, FOLIAGE_SIDE, foliageTexels, 'tile'),
  /** Paths, roads, waters and woods from above. */
  land,
  /** Where the park's trees beyond the site stand, for their shade. */
  crowns: new Picture('far-crowns', COLUMNS, ROWS, () => farCrowns(land.read()).table, 'table'),
} as const;
export type PictureName = keyof typeof PICTURES;
