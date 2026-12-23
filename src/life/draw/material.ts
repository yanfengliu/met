/**
 * Two materials for everyone, one for bodies and clothes and one for hair, whose edge is finer than a pixel. Skin and every cloth differ by what each person's row of `looks` says of a slot (./mesh.ts).
 * Both stay three's standard material, so whatever light the page has reaches the visitors like everything else. Only the vertex's place and the surface's colour, roughness, facing and open sky are ours.
 */
import { DoubleSide, MeshDepthMaterial, MeshStandardMaterial, RGBADepthPacking } from 'three';
import type { DataArrayTexture, DataTexture, WebGLProgramParametersWithUniforms } from 'three';
import { STUFF } from '../cast/guise.js';
import { SKIN } from '../rig/skin.js';
import { glsl } from './glsl.js';
import { SHADE, shadeShader } from './shade.js';
import { SLOT, SLOTS } from './slots.js';

/** Instances of the bodies' batch that belong to one person, one after another. */
export const PARTS = 10;
/** The texel after a person's bones: where the eyes turn (millimetres to the left and up), how far the lids are down, and how much of the person is there at all. */
export const LIVE = SKIN / 4;
/** The texel after that, where what throws shade begins (./shade.ts), and all the numbers in a person's row. */
export const RODS = LIVE + 1;
export const ROW = SKIN + 4 + SHADE * 4;
/** Share of the page's own corner shading (src/viewer/contact-shading.ts) that the visitors take: their sheets already hold what folds and limbs keep out, and it cannot tell a shallow fold from a corner. */
const CORNERS = 0.4;
/**
 * A shadow map of the whole plaza has texels as wide as a wrist: an arm's shadow on the chest beside it would be a row of teeth.
 * In a map wider than `WIDE` metres everyone looks for the sun from `AWAY` metres nearer to it, so that the shadows that reach them are others'.
 */
const AWAY = 0.2, WIDE = 30;

export interface Tables {
  readonly bones: { value: DataTexture };
  readonly looks: { value: DataTexture };
  readonly facing: { value: DataArrayTexture };
  readonly tint: { value: DataArrayTexture };
  /** Counts the pictures, up to 64 and round again. */
  readonly tick: { value: number };
}

/**
 * Someone who is only coming into being, or into whom the eye has walked, is there in part of the pixels: in others with each picture, so that the eye sees a dissolve and no pattern.
 * Their shadow comes with them, in part of its map's texels. The noise is Jimenez's, with his step from one picture to the next.
 */
const PARTLY = glsl`
uniform float uTick;
bool away(float there) {
  return there < 1. && fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * uTick, vec2(.06711056, .00583715)))) >= there;
}
`;

const BEND = glsl`
attribute vec4 aBone;
attribute vec4 aShare;
uniform highp sampler2D uBones;
mat4 boneAt(int person, float bone) {
  int i = int(bone + 0.5) * 3;
  vec4 a = texelFetch(uBones, ivec2(i, person), 0), b = texelFetch(uBones, ivec2(i + 1, person), 0), c = texelFetch(uBones, ivec2(i + 2, person), 0);
  return mat4(a.x, b.x, c.x, 0., a.y, b.y, c.y, 0., a.z, b.z, c.z, 0., a.w, b.w, c.w, 1.);
}
mat4 bend(int person) {
  mat4 m = boneAt(person, aBone.x) * aShare.x;
  if (aShare.y > 0.) m += boneAt(person, aBone.y) * aShare.y;
  if (aShare.z > 0.) m += boneAt(person, aBone.z) * aShare.z;
  if (aShare.w > 0.) m += boneAt(person, aBone.w) * aShare.w;
  return m;
}
int whose() { return int(getIndirectIndex(gl_DrawID) + 0.5) / EACH; }
`;

const FRAGMENT = glsl`
uniform highp sampler2D uLooks;
uniform mediump sampler2DArray uFacing;
uniform mediump sampler2DArray uTint;
varying mat3 vTurn;
varying vec2 vChart;
varying vec3 vRest;
flat varying ivec4 vKind;
flat varying vec4 vLive;
varying float vShade;
float gOpen;
float gRough;
vec3 gFacing;
vec3 gComb;
float grainAt(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  vec4 k = vec4(0., 1., 57., 58.) + dot(i, vec3(1., 57., 113.));
  vec4 a = fract(sin(k) * 43758.5453), b = fract(sin(k + 113.) * 43758.5453);
  vec4 z = mix(a, b, f.z);
  return mix(mix(z.x, z.y, f.x), mix(z.z, z.w, f.x), f.y);
}
${PARTLY}${shadeShader(RODS)}`;

/**
 * The page's traced light (src/viewer/light/field-shader.ts) looks for its probes on the side a surface faces, as walls and floors need it: the back of someone who sits on the steps
 * would be lit by probes inside the stone behind them. People stand in the open, so they take the light of the air round a place as it is, and only then turn it to where they face.
 */
const IN_THE_AIR = glsl`
#ifdef USE_LIGHT_PROBES_GRID
  vec3 lightInTheAir(vec3 p, vec3 n) {
    getLightProbeGridIrradiance(p, vec3(0., 1., 0.));
    return PI * fieldFacing(n);
  }
  #define getLightProbeGridIrradiance(p, n) lightInTheAir(p, n)
#endif
`;

const SURFACE = glsl`
{
  int slot = vKind.x, person = vKind.w;
  if (away(vLive.w)) discard;
  vec4 colourA = texelFetch(uLooks, ivec2(slot * 2, person), 0), colourB = texelFetch(uLooks, ivec2(slot * 2 + 1, person), 0);
  vec4 facing = texture(uFacing, vec3(vChart, float(vKind.y))), tint = texture(uTint, vec3(vChart, float(vKind.y)));
  bool drawn = vKind.z == 1 || vKind.z == 2;
#ifdef HAIR
  // On the surface, straight across the sheet's height: across the strands.
  vec3 across = dFdx(vRest) * dFdy(vChart.y) - dFdy(vRest) * dFdx(vChart.y);
#endif
  gFacing = drawn ? facing.xyz * 2. - 1. : vec3(0.);
  gComb = vec3(0.);
  if (vKind.z == 2) gFacing.x = -gFacing.x;
  if (!drawn) tint = vec4(vKind.z == 3 ? 1. : vKind.z == 4 ? tint.r : 0., 0., 0., 0.);
  gOpen = vShade * (drawn ? facing.w : 1.) * (gl_FrontFacing ? 1. : 0.6);
  gRough = colourA.w;
  int stuff = int(colourB.w + 0.5);
  float size = length(vViewPosition);
  // Fine grain is only there for an eye close enough to see it.
  float near = 1. - smoothstep(0.8, 3.2, size);
  vec3 c = colourA.rgb;
#ifdef HAIR
  c = mix(c, colourB.rgb, tint.r);
  // Strands thin out to nothing at the ends; the edge is as wide as a pixel, whatever the distance.
  float fine = max(fwidth(tint.a), 0.02);
  diffuseColor.a = smoothstep(0.5 - fine, 0.5 + fine, tint.a);
  if (diffuseColor.a < 0.05) discard;
  // Single hairs run along the sheet's height, and each shines by itself; far off they are only a rougher shine. Strands finer than a pixel would beat against the picture's own grid, so each width goes before it comes to that.
  float hairs = 1. - smoothstep(1.5, 7., size), wide = length(vec2(dFdx(vChart.x), dFdy(vChart.x)));
  float thread = (grainAt(vec3(vChart.x * 1300., vChart.y * 11., 3.)) - 0.5) * (1. - smoothstep(0.3, 0.8, wide * 1300.))
    + 0.8 * (grainAt(vec3(vChart.x * 520., vChart.y * 7., 7.)) - 0.5) * (1. - smoothstep(0.3, 0.8, wide * 520.)) + 0.6 * (grainAt(vec3(vChart.x * 210., vChart.y * 5., 5.)) - 0.5) * (1. - smoothstep(0.3, 0.8, wide * 210.));
  c *= 1. + 0.5 * thread * hairs;
  gComb = across / (length(across) + 1e-12) * thread * hairs * 0.8 * (1. - tint.b);
  gRough = clamp(gRough + 0.12 * (1. - hairs) + 0.35 * tint.b, 0.08, 1.);
#else
  if (stuff == ${STUFF.skin}) {
    vec4 eyes = texelFetch(uLooks, ivec2(${SLOTS * 2}, person), 0), gaze = texelFetch(uLooks, ivec2(${SLOTS * 2 + 1}, person), 0);
    vec3 hair = texelFetch(uLooks, ivec2(2, person), 0).rgb;
    float mottle = grainAt(vRest * 160.) - 0.5;
    c *= 1. + 0.07 * mottle * near;
    // Blood shows in lips, cheeks and the tip of the nose: less green and blue comes back.
    c = mix(c, colourB.rgb, tint.g);
    // Light that has been under the skin comes back redder in the creases.
    c *= mix(vec3(1.), vec3(1.05, 0.93, 0.9), 1. - gOpen);
    c = mix(c, hair, tint.r);
    gRough = mix(gRough, 0.36, smoothstep(0.4, 0.8, tint.a) * 0.8);
    if (tint.b > 0.02) {
      vec2 place = (vRest.xy - vec2(sign(vRest.x) * eyes.w, gaze.z)) * 1000., at = place - vLive.xy;
      float r = length(at), fine = fwidth(r) + 0.05, edge = clamp(fwidth(tint.b), 0.05, 0.5);
      // The upper lid follows a look down, and comes all the way in a blink.
      float lid = mix(6.5 + 1.2 * min(0., vLive.y), -7., vLive.z), open = smoothstep(0.5 - edge, 0.5 + edge, tint.b) * (1. - smoothstep(lid - fine, lid + fine, place.y));
      vec3 white = vec3(0.36, 0.335, 0.32);
      vec3 iris = eyes.rgb * (1.1 - 0.35 * smoothstep(1.8, 5., r));
      vec3 ball = mix(iris * 0.3, white, smoothstep(5.4 - fine, 5.9 + fine, r));
      ball = mix(ball, iris, smoothstep(5.2 + fine, 4.6 - fine, r));
      ball = mix(vec3(0.012), ball, smoothstep(1.9 - fine, 2.3 + fine, r));
      // The lid and its lashes keep the sun off the upper part: no shadow map is as fine as that.
      c = mix(c, ball * (1. - 0.6 * smoothstep(0., 5., place.y)), open);
      gRough = mix(gRough, 0.12, open);
    }
  } else {
    c = mix(c, colourB.rgb, tint.r);
    float thread = 0.;
    if (stuff == ${STUFF.denim}) {
      // Twill: pale weft shows through dyed warp, and wear lifts the dye on the thighs and seams.
      thread = grainAt(vec3(vRest.x * 900. + vRest.y * 700., vRest.y * 90., vRest.z * 900.)) - 0.5;
      c = mix(c, colourB.rgb, 0.5 * tint.g);
      c *= 1. + 0.42 * thread * near;
    } else if (stuff == ${STUFF.knit}) {
      thread = grainAt(vRest * vec3(420., 300., 420.)) - 0.5;
      c *= 1. + 0.3 * thread * near;
    } else if (stuff == ${STUFF.cloth}) {
      thread = grainAt(vRest * 700.) - 0.5;
      c *= 1. + 0.14 * thread * near;
    }
    c *= 1. - 0.5 * tint.b;
    gRough = clamp(gRough + (tint.a - 0.5) * step(0.01, tint.a) * 0.6, 0.08, 1.);
  }
#endif
  diffuseColor.rgb = c;
}
`;

function bend(shader: WebGLProgramParametersWithUniforms, tables: Tables): void {
  shader.uniforms.uBones = tables.bones;
  shader.uniforms.uTick = tables.tick;
  shader.vertexShader = shader.vertexShader.replace('#include <batching_pars_vertex>', `#include <batching_pars_vertex>\n${BEND}`);
}

/** Bodies and clothes, `each` instances to a person, or hair, one to a person. */
export function visitorMaterial(tables: Tables, hair: boolean): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ roughness: 1, metalness: 0, side: DoubleSide, alphaToCoverage: hair });
  m.name = hair ? 'visitors-hair' : 'visitors';
  m.defines = { ...m.defines, EACH: hair ? 1 : PARTS, ...(hair ? { HAIR: '' } : {}) };
  m.onBeforeCompile = (shader) => {
    bend(shader, tables);
    Object.assign(shader.uniforms, { uLooks: tables.looks, uFacing: tables.facing, uTint: tables.tint });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aChart;\nattribute vec4 aKind;\nvarying mat3 vTurn;\nvarying vec2 vChart;\nvarying vec3 vRest;\nflat varying ivec4 vKind;\nflat varying vec4 vLive;\nvarying float vShade;')
      .replace('#include <beginnormal_vertex>', glsl`
        int person = whose();
        mat4 bones = bend(person);
        vTurn = mat3(bones);
        vec3 objectNormal = vTurn * normal;
        vChart = aChart;
        vRest = position;
        vShade = aKind.z / 255.;
        vLive = texelFetch(uBones, ivec2(${LIVE}, person), 0);
        vKind = ivec4(int(aKind.x + 0.5), int(aKind.y + 0.5), int(aKind.w + 0.5), person);`)
      .replace('#include <begin_vertex>', 'vec3 transformed = (bones * vec4(position, 1.)).xyz;')
      .replace('#include <shadowmap_vertex>', `#include <shadowmap_vertex>
        #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
          for (int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i++) {
            mat4 m = directionalShadowMatrix[i];
            if (length(vec3(m[0][0], m[1][0], m[2][0])) < ${(1 / WIDE).toFixed(5)}) vDirectionalShadowCoord[i].z -= ${AWAY.toFixed(2)} * length(vec3(m[0][2], m[1][2], m[2][2]));
          }
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAGMENT}`)
      .replace('#include <lights_pars_begin>', `#include <lights_pars_begin>\n${IN_THE_AIR}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${SURFACE}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace('#include <normal_fragment_maps>', `
        if (vKind.z == 1 || vKind.z == 2) normal = normalize((viewMatrix * vec4(vTurn * (gFacing + gComb), 0.)).xyz) * faceDirection;`)
      .replace('#include <aomap_fragment>', glsl`
        vec3 place = ((vec4(-vViewPosition, 1.) - viewMatrix[3]) * viewMatrix).xyz;
        float air = airLeft(place, (vec4(normal, 0.) * viewMatrix).xyz, vKind.w);
        // Between two sleeves the light goes to and fro, and the paler they are the more of it is left.
        reflectedLight.indirectDiffuse *= gOpen * air / (1. - diffuseColor.rgb * (1. - air));
        reflectedLight.indirectSpecular *= gOpen * gOpen * air;
        reflectedLight.directSpecular *= smoothstep(0.1, 0.7, gOpen);
        #if NUM_DIR_LIGHTS > 0
          if (reflectedLight.directDiffuse.g + reflectedLight.directSpecular.g > 0.) {
            vec3 toSun = (vec4(directionalLights[0].direction, 0.) * viewMatrix).xyz;
            float sun = smoothstep(.1, .4, gOpen) * sunLeft(place, toSun, vKind.w, vKind.x == ${SLOT.skin} || vKind.x == ${SLOT.hair}, vKind.x == ${SLOT.hat});
            reflectedLight.directDiffuse *= sun;
            reflectedLight.directSpecular *= sun;
          }
        #endif`)
      // Where the picture is still to have its corners shaded, an opaque pixel's alpha says how much of its light they may take.
      .replace('#include <opaque_fragment>', glsl`#include <opaque_fragment>\n#if defined(OPAQUE) && !defined(TONE_MAPPING)\ngl_FragColor.a *= ${CORNERS};\n#endif`);
  };
  m.customProgramCacheKey = () => m.name;
  return m;
}

/** The same bodies for the sun's shadow maps. */
export function visitorDepth(tables: Tables, hair: boolean): MeshDepthMaterial {
  // The side and the alpha are what three.js gives it anyway when it draws the shadow of the material above, so that its program can be linked before.
  const m = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide, alphaTest: hair ? 0.5 : 0 });
  m.defines = { ...m.defines, EACH: hair ? 1 : PARTS };
  m.onBeforeCompile = (shader) => {
    bend(shader, tables);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nflat varying float vThere;')
      .replace('#include <begin_vertex>', glsl`
        int person = whose();
        vThere = texelFetch(uBones, ivec2(${LIVE}, person), 0).w;
        vec3 transformed = (bend(person) * vec4(position, 1.)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nflat varying float vThere;\n${PARTLY}`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (away(vThere)) discard;');
  };
  m.customProgramCacheKey = () => (hair ? 'visitors-hair-depth' : 'visitors-depth');
  return m;
}
