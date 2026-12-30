/**
 * Two materials for everyone, one for bodies and clothes and one for hair, whose edge is finer than a pixel. Skin and every cloth differ by what each person's row of `looks` says of a slot (./mesh.ts).
 * Both stay three's standard material, so whatever light the page has reaches the visitors like everything else. Only the vertex's place and the surface's colour, roughness, facing and open sky are ours.
 */
import { DoubleSide, MeshDepthMaterial, MeshStandardMaterial, RGBADepthPacking } from 'three';
import type { DataArrayTexture, DataTexture, WebGLProgramParametersWithUniforms } from 'three';
import { cornered } from '../../planting/corner-share.js';
import { SKIN } from '../rig/skin.js';
import { glsl } from './glsl.js';
import { CHEEK, LIPS } from './lips.js';
import { SHADE } from './shade.js';
import { SLOT } from './slots.js';
import { COAT, EDGE, FRAGMENT, IN_THE_AIR, KEPT, LIT, PARTLY, SURFACE } from './surface-shader.js';

/** Instances of the bodies' batch that belong to one person, one after another. */
export const PARTS = 10;
/** The texel after a person's bones: where the eyes turn (millimetres to the left and up), how far the lids are down, and how much of the person is there at all. */
export const LIVE = SKIN / 4;
/** A second texel holds the eyes' convergence, the opening of the jaw, the smile and the height and width of the mouth. A third records nearby shoulders and a fourth the eyebrows, followed by the rods that throw shade (./shade.ts). */
export const RODS = LIVE + 4;
export const ROW = (RODS + SHADE) * 4;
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
${LIPS}
// In both the visible mesh and its shadow, the chin follows the lower lip. Positions are in the build pose.
vec3 speaking(vec3 p, int person, vec4 kind) {
  #if EACH != 1
  if (kind.x == ${SLOT.skin.toFixed(1)} && kind.w > .5 && kind.w < 2.5 && p.z > .04 && abs(p.x) < .063) {
    vec4 face = texelFetch(uBones, ivec2(${LIVE + 1}, person), 0);
    vec2 mouth = lipFrame(face.w);
    vec2 q = vec2(abs(p.x), p.y - mouth.y) * 1000.;
    float front = smoothstep(.041, .068, p.z);
    // Keep the full breadth of the chin. Only the lower lip narrows to meet the upper one.
    float chin = 1. - smoothstep(13., 49., q.x);
    float span = mix(chin, partLips(q.x * mouth.x), smoothstep(-24., -6., q.y));
    float lower = (1. - smoothstep(-4., 3., q.y)) * smoothstep(-66., -32., q.y);
    float jaw = front * face.y * lower * span;
    float cheek = front * face.z * smoothstep(7., 25., q.x) * (1. - smoothstep(31., 58., q.x)) * (1. - smoothstep(7., 37., abs(q.y - 4.)));
    // One corner of a smile leads the other. The lift fades up toward the lower lid.
    float side = sign(p.x) * (fract(float(person + 1) * .618034) - .5);
    // Leave room above the gathering cheek for the lower wire of a pair of glasses.
    float support = mix(face.z, min(${CHEEK.rest}, face.z), .9 * smoothstep(28., 40., q.y));
    float lift = front * support * smoothstep(11., 29., q.x) * (1. - smoothstep(37., 56., q.x)) * smoothstep(5., 32., q.y) * (1. - smoothstep(34., 65., q.y));
    // Pull the corners out and up. The pad above each one rolls forward
    // below the rim of the eye. Neither motion stretches the central slit.
    float grin = front * smileLift(face.z);
    vec2 at = vec2(q.x * mouth.x - 26., q.y) / vec2(13., 16.);
    float corner = grin * (1. - smoothstep(0., 1., dot(at, at)));
    float roundness = grin * cheekPad(q).z;
    // Only the lips project. The corners draw together a little more
    // broadly so the cheek can move with them.
    vec2 onLip = vec2(q.x * mouth.x, q.y);
    float press = front * pucker(face);
    float purse = press * smoothstep(0., 19., onLip.x) * (1. - smoothstep(21., 43., onLip.x))
      * (1. - smoothstep(2., 18., abs(q.y)));
    // The stressed syllable raises the brow. Keep the movement
    // out of the eye itself and let it fade up the forehead.
    if (q.y > 55.) {
      vec4 brow = texelFetch(uBones, ivec2(${LIVE + 3}, person), 0);
      vec2 atBrow = vec2(abs(p.x), p.y - brow.z) * (1000. / max(.5, brow.w));
      float high = smoothstep(7., 17., atBrow.y) * (1. - smoothstep(24., 62., atBrow.y));
      float outer = 1. - smoothstep(31., 55., atBrow.x);
      float inner = .49 + .51 * smoothstep(0., 19., atBrow.x);
      float rise = mix(brow.y, brow.x, smoothstep(-.012, .012, p.x));
      p.y += .001 * brow.w * front * high * outer * inner * rise;
    }
    p.y += (.0048 + .0022 * side) * cheek + .0026 * lift - .0064 * jaw + .00084 * corner + .00074 * roundness;
    p.x += sign(p.x) * (.0018 * cheek + .0005 * lift + .00066 * corner - .00227 * purse);
    p.z += .0013 * lift - .0019 * jaw - .0008 * cheek + .001 * (roundness + press * pressedLip(onLip).z);
  }
  #endif
  return p;
}
`;

// The two directions along the surface follow the bones. Their cross product follows
// the normal even where a head grows wider or a sleeve is squeezed at the elbow.
// Retain vTurn itself for hair tangents and for bringing light into the eye's frame.
const FACING = glsl`
vec3 faceNormal(mat3 m, vec3 n) {
  vec3 v = cross(m[1], m[2]) * n.x + cross(m[2], m[0]) * n.y + cross(m[0], m[1]) * n.z;
  return dot(v, v) > 1e-10 ? v : m * n;
}
`;

function bend(shader: WebGLProgramParametersWithUniforms, tables: Tables): void {
  shader.uniforms.uBones = tables.bones;
  shader.uniforms.uTick = tables.tick;
  shader.vertexShader = shader.vertexShader.replace('#include <batching_pars_vertex>', `#include <batching_pars_vertex>\n${BEND}`);
}

/** Bodies and clothes, `each` instances to a person, or hair, one to a person. */
export function visitorMaterial(tables: Tables, hair: boolean): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ roughness: 1, metalness: 0, side: DoubleSide });
  // A hair uses its alpha to cut its edge. Blending gives the corner pass the same share as for clothes.
  if (hair) cornered(m, CORNERS);
  m.name = hair ? 'visitors-hair' : 'visitors';
  m.defines = { ...m.defines, EACH: hair ? 1 : PARTS, ...(hair ? { HAIR: '' } : {}) };
  m.onBeforeCompile = (shader) => {
    bend(shader, tables);
    Object.assign(shader.uniforms, { uLooks: tables.looks, uFacing: tables.facing, uTint: tables.tint });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aChart;\nattribute vec4 aKind;\nvarying vec4 vAcross, vUpright, vForward;\nvarying vec2 vChart;\nvarying vec3 vRest;\nflat varying ivec4 vKind;\nflat varying vec4 vLive;\nvarying float vShade;\n' + FACING)
      .replace('#include <beginnormal_vertex>', glsl`
        int person = whose();
        mat4 bones = bend(person);
        mat3 vTurn = mat3(bones);
        vec3 objectNormal = faceNormal(vTurn, normal);
        vChart = aChart;
        // Skin markings travel with the face. Light and reflections
        // have to start where the moving skin is now.
        vRest = position;
        vec3 vFace = speaking(position, person, aKind);
        // Put the moving coordinates in the fourth lanes of the three
        // columns. Six shadow maps can leave little room for varyings.
        vAcross = vec4(vTurn[0], vFace.x);
        vUpright = vec4(vTurn[1], vFace.y);
        vForward = vec4(vTurn[2], vFace.z);
        vShade = aKind.z / 255.;
        vLive = texelFetch(uBones, ivec2(${LIVE}, person), 0);
        vKind = ivec4(int(aKind.x + 0.5), int(aKind.y + 0.5), int(aKind.w + 0.5), person);`)
      .replace('#include <begin_vertex>', 'vec3 transformed = (bones * vec4(vFace, 1.)).xyz;')
      .replace('#include <shadowmap_vertex>', `#include <shadowmap_vertex>
        #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
          for (int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i++) {
            mat4 m = directionalShadowMatrix[i];
            if (length(vec3(m[0][0], m[1][0], m[2][0])) < ${(1 / WIDE).toFixed(5)}) vDirectionalShadowCoord[i].z -= ${AWAY.toFixed(2)} * length(vec3(m[0][2], m[1][2], m[2][2]));
          }
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FACING}\n${FRAGMENT(RODS)}`)
      .replace('#include <lights_pars_begin>', `#include <lights_pars_begin>\n${IN_THE_AIR}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${SURFACE}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace('#include <normal_fragment_maps>', `
        if (vKind.z == 1 || vKind.z == 2) normal = normalize((viewMatrix * vec4(faceNormal(vTurn, gFacing + gComb), 0.)).xyz) * faceDirection;
        #ifdef HAIR
          // A head of hair is full and no shell: what one sees of its inside is lit as its outside is.
          normal *= faceDirection;
        #endif
        ${EDGE}`)
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${LIT}`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n${COAT}`)
      .replace('#include <aomap_fragment>', KEPT)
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
      .replace('#include <common>', '#include <common>\nattribute vec4 aKind;\nflat varying float vThere;')
      .replace('#include <begin_vertex>', glsl`
        int person = whose();
        vThere = texelFetch(uBones, ivec2(${LIVE}, person), 0).w;
        // Loose hairs are too thin to throw a shadow.
        vec3 transformed = (bend(person) * vec4(aKind.w > 4.5 ? vec3(0.) : speaking(position, person, aKind), 1.)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nflat varying float vThere;\n${PARTLY}`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (away(vThere)) discard;');
  };
  m.customProgramCacheKey = () => (hair ? 'visitors-hair-depth' : 'visitors-depth');
  return m;
}
