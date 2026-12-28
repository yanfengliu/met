/**
 * What the museum's front mirrors of Fifth Avenue. Its panes are near black and send back what stands across from them: the houses, and the sky where 82nd Street runs out between them,
 * which makes the light over the middle doors white and leaves those beside it black (exterior-images.md #1 and #2). The page takes one picture of the avenue from before the doors
 * (src/viewer/avenue-mirror.ts); a pane, or a bar of bronze, finds in it what its own mirrored ray meets.
 */
import type { MeshPhysicalMaterial, MeshStandardMaterial, Texture, WebGLProgramParametersWithUniforms } from 'three';

/** The picture: the eye it is taken from, the Z of the houses' fronts, and what of that line it holds on X and Y. Metres. */
export const AVENUE_VIEW = { eye: [0, 6.5, 2.9], line: 51.9, x: 110, y: [-8, 83.7], near: 0.6, far: 25_000 } as const;

/** Set by the page once it has the picture; without a page the glass mirrors the open sky's map, as other glass does. */
export const avenuePicture = { picture: { value: null as Texture | null }, depth: { value: null as Texture | null }, shown: { value: 0 } };

/**
 * What a sheet of the doors' glass sends back at a right angle. Plain glass sends 8%; these carry a film. In Haklai's frontal view under an even sky (exterior-images.md #2) one
 * sheet that shows the sky has .82 of the light of the stone beside it, and two behind each other 1.7 times one; from below (exterior-images.md #4) a door's pane is as bright as the
 * sky's blue under lunettes that stay near black before the same sky.
 */
const FILM = 0.25;
/** The same of the front's windows, plain glass with two faces. */
const PLAIN = 0.08;
/**
 * How much of a room comes out through a pane to an eye in the street. The rooms are lit for an eye that has got used to them, 4.5 times too strongly for one in the sun (./lamp-gain.ts),
 * and from the street they are as dark as they are.
 */
const LEAVES = 0.22;

const { eye, line, x, y, near, far } = AVENUE_VIEW;
const f = (v: number): string => v.toFixed(3);
const EYE = `vec3(${eye.map(f).join(', ')})`;

const declarations = /* glsl */ `
  uniform sampler2D avenuePicture;
  uniform highp sampler2D avenueDepth;
  uniform float avenueShown;

  // Where the picture shows a point of the street.
  vec2 avenueSpot(vec3 to) {
    vec2 on = ${EYE}.xy + (to.xy - ${EYE}.xy) * ${f(line - eye[2])} / max(to.z - ${f(eye[2])}, .5);
    return vec2(${f(x)} - on.x, on.y - ${f(y[0])}) / vec2(${f(2 * x)}, ${f(y[1] - y[0])});
  }
  // How far the picture holds what a ray toward "ray" meets there.
  float avenueHeld(vec2 uv, vec3 ray) {
    return smoothstep(0., .06, uv.y) * smoothstep(0., .16, 1. - uv.y) * smoothstep(.03, .12, ray.z);
  }
  // Past either end of the picture the row of houses goes on as its own mirror image.
  void avenueFold(inout vec3 at, inout vec3 ray) {
    float end = at.x + ray.x * (${f(line)} - at.z) / max(ray.z, .02);
    if (abs(end) > ${f(x)}) {
      at.x = sign(end) * ${f(2 * x)} - at.x;
      ray.x = -ray.x;
    }
  }
`;

const inGlass = /* glsl */ `
  uniform bool avenueUndimmed;
  // The Z of what the picture shows at uv.
  float avenueReach(vec2 uv) {
    return min(${f(eye[2])} + ${f(near * far)} / (${f(far)} - textureLod(avenueDepth, uv, 0.).r * ${f(far - near)}), 9000.);
  }
  // What a ray from "at" meets: first on the line of the houses, then, by the picture's own depth, what stands before that line or beyond it.
  vec4 avenueToward(vec3 at, vec3 ray) {
    // At the ends of the picture, bending a ray back to a nearby tree stretches its last row of
    // pixels across the pane. Ease out the depth shift toward the houses before folding the street.
    float across = abs(at.x + ray.x * (${f(line)} - at.z) / max(ray.z, .02)) / ${f(x)};
    float wide = smoothstep(.44, .9, across);
    avenueFold(at, ray);
    vec3 go = ray / max(ray.z, .02);
    vec2 uv = avenueSpot(at + go * (${f(line)} - at.z));
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    float z = avenueReach(uv);
    for (int k = 0; k < 3; k++) {
      // Keep the near bank of trees and kiosks on the avenue. A single picture cannot show what
      // is behind them as a door swings. Hold the nearest sample in the far lane, 3 m short of the curb.
      float depth = mix(max(z, max(40., at.z + 2.)), ${f(line)}, wide);
      vec2 next = avenueSpot(at + go * (depth - at.z));
      float beyond = avenueReach(next);
      // A ray that passes close by a house finds the house and the sky by turns: it goes on to the sky.
      if (k == 2 && beyond < .9 * z) break;
      uv = next;
      z = beyond;
    }
    // Beyond the reflected row there is only the broad light of the environment.
    return vec4(textureGrad(avenuePicture, uv, dx, dy).rgb, avenueHeld(uv, ray) * smoothstep(.17, .32, ray.z));
  }
`;

/** Gives `shader` the picture and the functions that look into it. */
function withPicture(shader: WebGLProgramParametersWithUniforms, more: string): void {
  shader.uniforms['avenuePicture'] = avenuePicture.picture;
  shader.uniforms['avenueDepth'] = avenuePicture.depth;
  shader.uniforms['avenueShown'] = avenuePicture.shown;
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${declarations}\n${more}\nvoid main() {`);
}

/** How a pane hangs. */
export interface Pane {
  /** The program key depends on the film, tilt and second sheet. The mirror strength is a uniform. */
  readonly key: string;
  /** Its glass carries the entrance's film. */
  readonly film?: boolean;
  /** Its own lean, a `vec3` in GLSL from its place `avenueAt`. */
  readonly tilt?: string;
  /** Where a second sheet stands behind the first, 0 or 1 in GLSL. */
  readonly second?: string;
  /** Its mirror stands undimmed over its glass from every side; three.js dims it by the pane's opacity. */
  readonly undimmed?: boolean;
}

/** The windows and lunettes share the same glass program on each side. The doors have their own film and tilt. */
export const AVENUE_WINDOW = { key: 'met-avenue-window' } as const;

/** Makes `glass` a pane that mirrors the avenue where it looks east from the front; elsewhere, and from its own room, it stays what it was. */
export function facesAvenue<T extends MeshPhysicalMaterial>(glass: T, { key, film = false, tilt = 'vec3(0.)', second = '0.', undimmed = false }: Pane): T {
  glass.customProgramCacheKey = () => key;
  glass.onBeforeCompile = (shader) => {
    withPicture(shader, inGlass);
    shader.uniforms['avenueUndimmed'] = { value: undimmed };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <lights_fragment_end>', /* glsl */ `
        #include <lights_fragment_end>
        vec3 avenueNormal = transformNormalByInverseViewMatrix(normal, viewMatrix);
        vec3 avenueAt = cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz;
        // How far this is a pane of the front seen from the street, and all that it sends back.
        float avenueFace = smoothstep(.35, .7, avenueNormal.z) * step(-12., avenueAt.z);
        float avenueSlant = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 5.);
        float avenueMirror = mix(material.specularColor.g, 1., avenueSlant);
        #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
          if (avenueShown > 0.) {
            float sheet = mix(${f(film ? FILM : PLAIN)}, 1., avenueSlant);
            vec3 along = normalize(avenueAt - cameraPosition);
            // No large pane is quite flat, and no two hang quite alike.
            vec3 hung = avenueNormal + ${tilt} + .0009 * vec3(sin(1.7 * avenueAt.x + 2.3 * avenueAt.y), sin(2.9 * avenueAt.y - 1.1 * avenueAt.x + 1.), 0.);
            vec4 across = avenueToward(avenueAt, reflect(along, normalize(hung)));
            vec3 back = mix(radiance, across.rgb, across.a) * sheet;
            ${second === '0.' ? '' : /* glsl */ `
            float behind = (1. - sheet) * (1. - sheet) * sheet * .9 * ${second};
            across = avenueToward(avenueAt, reflect(along, normalize(hung + vec3(.0032, -.0041, 0.))));
            back += mix(radiance, across.rgb, across.a) * behind;
            sheet += behind;
            `}
            reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, back, avenueFace);
            avenueMirror = mix(avenueMirror, sheet, avenueFace);
          }
        #endif
      `)
      .replace('#include <opaque_fragment>', /* glsl */ `
        float avenueOwn = avenueUndimmed ? 1. : avenueFace;
        float avenueVeil = 1. - (1. - diffuseColor.a) * (1. - avenueMirror) * mix(1., ${f(LEAVES)}, avenueFace);
        // Glass sends back no light of its own body to speak of; the tint of the palette's dark glass is for what one sees through it.
        outgoingLight = (outgoingLight - .85 * avenueFace * totalDiffuse) / mix(1., avenueVeil, avenueOwn);
        diffuseColor.a = mix(diffuseColor.a, avenueVeil, avenueOwn);
        #include <opaque_fragment>
      `);
  };
  return glass;
}

/** Has `metal`, bronze or iron on the front, mirror the avenue as dully as it is rough. Keeps what the material does already; `key` names its program. */
export function sheenOfAvenue<T extends MeshStandardMaterial>(metal: T, key: string): T {
  const before = metal.onBeforeCompile.bind(metal);
  metal.customProgramCacheKey = () => key;
  metal.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    withPicture(shader, '');
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_maps>', /* glsl */ `
      #include <lights_fragment_maps>
      #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
        if (avenueShown > 0.) {
          vec3 ray = transformNormalByInverseViewMatrix(normalize(mix(reflect(-geometryViewDir, geometryNormal), geometryNormal, pow4(material.roughness))), viewMatrix);
          vec3 at = cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz;
          float share = step(-12., at.z);
          avenueFold(at, ray);
          vec2 uv = avenueSpot(at + ray * (${f(line)} - at.z) / max(ray.z, .02));
          // The lobe's width there, in the picture's own dots.
          float blur = log2(${f(2 * 28 * (line - eye[2]) * 0.5)} * material.roughness * material.roughness);
          radiance = mix(radiance, textureLod(avenuePicture, uv, blur).rgb, share * avenueHeld(uv, ray));
        }
      #endif
    `);
  };
  return metal;
}
