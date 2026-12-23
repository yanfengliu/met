/**
 * The page's light field: the traced probes (./field-shape.ts and its data) as the texture every lit material reads (./field-shader.ts), and the same probes on the
 * CPU for the visitor's eye (./eye.ts). It stands in the uniforms three.js starts every lit material from, so it must be made before the first of them compiles.
 */
import { Data3DTexture, NearestFilter, RGBAIntegerFormat, ShaderLib, UnsignedIntType } from 'three';

import { FIELD_GRIDS, FIELD_OPEN, FIELD_PARTS } from './field-shape.js';
import { lightInView } from './eye.js';
import { FieldReader, WORDS, encodeProbe, packed, probesOf } from './field.js';
import type { Field } from './field.js';
import { unpackWords } from './pack.js';

/** Fetches, unzips and unpacks the traced field. */
export async function loadField(): Promise<Field> {
  const parts = await Promise.all(FIELD_PARTS.map((part) => part()));
  const text = atob(parts.map((part) => part.default).join(''));
  const zipped = Uint8Array.from(text, (c) => c.charCodeAt(0));
  const stream = new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'));
  const texels = unpackWords(new Uint8Array(await new Response(stream).arrayBuffer()));
  const expected = FIELD_GRIDS.reduce((n, g) => n + probesOf(g), 0) * WORDS;
  if (texels.length !== expected) throw new Error(`light field: ${String(texels.length)} words where its grids need ${String(expected)}; run npm run light.`);
  return { grids: FIELD_GRIDS, texels, open: FIELD_OPEN };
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

/** The grids side by side in one 3D texture (./field.ts `packed`). */
function texture(field: Field): SharedTexture {
  const { size: [width, height, depth], at } = packed(field.grids);
  const data = new Uint32Array(width * height * depth * WORDS);
  let from = 0;
  field.grids.forEach(({ size: [nx, ny, nz] }, i) => {
    const [ox, oy, oz] = at[i] ?? [0, 0, 0];
    for (let z = 0; z < nz; z += 1) {
      for (let y = 0; y < ny; y += 1) {
        data.set(field.texels.subarray(from, from + nx * WORDS), (ox + width * (oy + y + height * (oz + z))) * WORDS);
        from += nx * WORDS;
      }
    }
  });
  const map = new SharedTexture(data, width, height, depth);
  map.format = RGBAIntegerFormat;
  map.type = UnsignedIntType;
  map.internalFormat = 'RGBA32UI';
  map.minFilter = NearestFilter;
  map.magFilter = NearestFilter;
  map.unpackAlignment = 4;
  map.needsUpdate = true;
  return map;
}

/** Mean radiance and lean of what a reflection map shows, for `fieldOverMap`. */
export interface MapLight { readonly mean: readonly [number, number, number]; readonly lean: readonly [number, number, number] }

/** The mean and lean of open air (FIELD_OPEN), its lean the green's. */
export const OPEN_LIGHT: MapLight = {
  mean: [FIELD_OPEN[0] ?? 1, FIELD_OPEN[4] ?? 1, FIELD_OPEN[8] ?? 1],
  lean: [FIELD_OPEN[5] ?? 0, FIELD_OPEN[6] ?? 0, FIELD_OPEN[7] ?? 0],
};

export class LightField {
  readonly reader: FieldReader;
  /** The light an eye outside meets, looking level across the avenue from the plaza. */
  readonly outside: number;
  // Plain numbers, which three.js hands on uncloned, so that a change here reaches every material: what the reflection map shows (./field-shader.ts), and, in the
  // first of `opened`, how far the light of enclosed places is brought up to open air's.
  private readonly mean = new Float32Array(3);
  private readonly lean = new Float32Array(3);
  private readonly opened = new Float32Array(3);

  constructor(field: Field) {
    this.reader = FieldReader.of(field);
    this.outside = lightInView(this.reader, 0, 6, 1000, 0, 0, -1);
    this.mapShows(OPEN_LIGHT);
    const map = texture(field);
    for (const name of ['standard', 'physical', 'lambert', 'phong', 'toon']) {
      const uniforms = (ShaderLib as Record<string, { uniforms: Record<string, { value: unknown }> } | undefined>)[name]?.uniforms;
      if (uniforms?.['probesSH'] === undefined) throw new Error(`light field: three.js's ${name} shader has no uniform for a volume of light probes.`);
      uniforms['probesSH'] = { value: map };
      uniforms['probesMin'] = { value: this.mean };
      uniforms['probesMax'] = { value: this.lean };
      uniforms['probesResolution'] = { value: this.opened };
    }
  }

  /** With the roof cut away (src/viewer/section-cut.ts) daylight falls in: rooms are drawn nearly as light as open air, and keep what shade they have. */
  openedUp(open: boolean): void {
    this.opened[0] = open ? 0.82 : 0;
  }

  /** Says what the scene's reflection map shows from now on. */
  mapShows(light: MapLight): void {
    this.mean.set(light.mean);
    this.lean.set(light.lean);
  }
}
