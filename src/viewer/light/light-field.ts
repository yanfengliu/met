/**
 * The page's light field: the traced probes (./field-shape.ts and its data) as the texture every lit material reads (./field-shader.ts), and the same probes on the
 * CPU for the visitor's eye (./eye.ts). It joins the scene as three.js's volume of light probes, which the renderer hands to the materials.
 */
import { Data3DTexture, NearestFilter, Object3D, RGBAIntegerFormat, UnsignedIntType, Vector3 } from 'three';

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

/** The grids side by side in one 3D texture (./field.ts `packed`). */
function texture(field: Field): Data3DTexture {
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
  const map = new Data3DTexture(data, width, height, depth);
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

export class LightField extends Object3D {
  /** What three.js's renderer looks for: it binds `texture`, `boundingBox` and `resolution` to every lit material. */
  readonly isLightProbeGrid = true;
  readonly texture: Data3DTexture;
  /** Not a box: the two vectors of the reflection map's light, in the uniforms three.js has for the volume's corners. */
  readonly boundingBox = { min: new Vector3(), max: new Vector3() };
  /** Its x says how far the light of enclosed places is brought up to open air's (`openedUp`); the rest is unused. */
  readonly resolution = new Vector3(0, 0, 0);
  readonly reader: FieldReader;
  /** The light an eye outside meets, looking level across the avenue from the plaza. */
  readonly outside: number;

  constructor(field: Field) {
    super();
    this.name = 'light-field';
    this.texture = texture(field);
    this.reader = FieldReader.of(field);
    this.outside = lightInView(this.reader, 0, 6, 1000, 0, 0, -1);
    this.mapShows(OPEN_LIGHT);
  }

  /** With the roof cut away (src/viewer/section-cut.ts) daylight falls in: rooms are drawn nearly as light as open air, and keep what shade they have. */
  openedUp(open: boolean): void {
    this.resolution.x = open ? 0.82 : 0;
  }

  /** Says what the scene's reflection map shows from now on. */
  mapShows(light: MapLight): void {
    this.boundingBox.min.set(...light.mean);
    this.boundingBox.max.set(...light.lean);
  }
}
