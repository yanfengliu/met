/**
 * The page's light field: the traced probes (./field-shape.ts and its data) as the texture every lit material reads (./field-shader.ts), and the same probes on the
 * CPU for the visitor's eye (./eye.ts). The texture and the numbers beside it stand in the uniforms three.js starts every lit material from, so `FieldUniforms` is
 * made before the first of them compiles, which is before the probes have arrived (../early-links.ts).
 */
import { Data3DTexture, NearestFilter, RGBAIntegerFormat, ShaderLib, UnsignedIntType } from 'three';

import { FIELD_GRIDS, FIELD_OPEN, FIELD_PARTS } from './field-shape.js';
import { lightInView } from './eye.js';
import { FieldReader, WORDS, encodeProbe, packed, probesOf } from './field.js';
import type { Field } from './field.js';
import { sideBySide, unpackField } from './unpack.js';
import type { PackedField, UnpackedField } from './unpack.js';

/** The field, and its words as the texture holds them if they are known already. */
export type LoadedField = Field & { readonly laid?: Uint32Array };

/** Fetches the traced field, which `unpack` unpacks. */
export async function loadField(unpack: (field: PackedField) => Promise<UnpackedField> = unpackField): Promise<LoadedField> {
  const parts = await Promise.all(FIELD_PARTS.map((part) => part()));
  return { grids: FIELD_GRIDS, open: FIELD_OPEN, ...await unpack({ text: parts.map((part) => part.default).join(''), grids: FIELD_GRIDS }) };
}

/** A field of open air everywhere, for a model the traced light was not made for: a few chapters on their own. */
export function openAir(): Field {
  const texels = new Uint32Array(FIELD_GRIDS.reduce((n, g) => n + probesOf(g), 0) * WORDS);
  const one = new Uint32Array(WORDS);
  encodeProbe([...FIELD_OPEN, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5], one, 0);
  for (let i = 0; i < texels.length; i += WORDS) texels.set(one, i);
  return { grids: FIELD_GRIDS, texels, open: FIELD_OPEN };
}

/** Every material has the one texture: three.js clones a shader's uniforms for each, and clones of this would each be sent to the graphics card. */
class SharedTexture extends Data3DTexture {
  override clone(): this {
    return this;
  }
}

/** Mean radiance and lean of what a reflection map shows, for `fieldMirrored` (./field-shader.ts). */
export interface MapLight { readonly mean: readonly [number, number, number]; readonly lean: readonly [number, number, number] }

/** The mean and lean of open air (FIELD_OPEN), its lean the green's. */
export const OPEN_LIGHT: MapLight = {
  mean: [FIELD_OPEN[0] ?? 1, FIELD_OPEN[4] ?? 1, FIELD_OPEN[8] ?? 1],
  lean: [FIELD_OPEN[5] ?? 0, FIELD_OPEN[6] ?? 0, FIELD_OPEN[7] ?? 0],
};

/** What every lit material reads the field from. Make it before any material compiles; its texture is empty until the field's probes are here. */
export class FieldUniforms {
  readonly map: SharedTexture;
  // Plain numbers, which three.js hands on uncloned, so that a change here reaches every material: what the reflection map shows (./field-shader.ts), and, in the
  // first of `opened`, how far the light of enclosed places is brought up to open air's.
  readonly mean = new Float32Array(3);
  readonly lean = new Float32Array(3);
  readonly opened = new Float32Array(3);

  constructor() {
    const [width, height, depth] = packed(FIELD_GRIDS).size;
    const map = new SharedTexture(null, width, height, depth);
    map.format = RGBAIntegerFormat;
    map.type = UnsignedIntType;
    map.internalFormat = 'RGBA32UI';
    map.minFilter = NearestFilter;
    map.magFilter = NearestFilter;
    map.unpackAlignment = 4;
    this.map = map;
    for (const name of ['standard', 'physical', 'lambert', 'phong', 'toon']) {
      const uniforms = (ShaderLib as Record<string, { uniforms: Record<string, { value: unknown }> } | undefined>)[name]?.uniforms;
      if (uniforms?.['probesSH'] === undefined) throw new Error(`light field: three.js's ${name} shader has no uniform for a volume of light probes.`);
      uniforms['probesSH'] = { value: map };
      uniforms['probesMin'] = { value: this.mean };
      uniforms['probesMax'] = { value: this.lean };
      uniforms['probesResolution'] = { value: this.opened };
    }
  }
}

export class LightField {
  readonly reader: FieldReader;
  /** The light an eye outside meets, looking level across the avenue from the plaza. */
  readonly outside: number;

  constructor(private readonly uniforms: FieldUniforms, field: LoadedField) {
    this.reader = FieldReader.of(field);
    this.outside = lightInView(this.reader.read(0, 6, 1000, 0, 0, 0), 0, 0, -1);
    this.mapShows(OPEN_LIGHT);
    uniforms.map.image.data = field.laid ?? sideBySide(field.grids, field.texels);
    uniforms.map.needsUpdate = true;
  }

  /** With the roof cut away (src/viewer/section-cut.ts) daylight falls in: rooms are drawn nearly as light as open air, and keep what shade they have. */
  openedUp(open: boolean): void {
    this.uniforms.opened[0] = open ? 0.82 : 0;
  }

  /** Says what the scene's reflection map shows from now on. */
  mapShows(light: MapLight): void {
    this.uniforms.mean.set(light.mean);
    this.uniforms.lean.set(light.lean);
  }
}
