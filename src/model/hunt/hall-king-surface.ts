/**
 * What the seated king's stone (./hall-king.ts) shows closer than his form is cut, and what lights it, in GLSL for the carvings' shader (src/model/collection/sculpture/surface.ts):
 * the fine pleats of his headcloth, which run level down its front and fan up over the crown and the back (P1, P2), the rows of the collar under his chin, his two lamps and the domes'
 * eyes in his polish. His vertices carry the share of his front lamp that reaches them (./hall-king-light.ts) where other works carry their metal.
 */
import { linearOfHex } from '../collection/sculpture/vec.js';
import { MAIN, NAVE_MID_Z } from './dims.js';
import { KING } from './hall-dims.js';
import { KING_FIGURE, KING_STONE } from './hall-king.js';
import { LEVEL } from './hall-king-light.js';
import { kingLamps } from './hall-king-lamps.js';

/** Metres from one pleat to the next. */
const PLEAT = 0.0085;
/** The collar: its lowest row, how many there are, and how far apart. */
const COLLAR = { foot: 2.118, rows: 6, every: 0.02 } as const;

/** Ahead of the shader's own function: a bed of grains about a unit wide, its height, 0 to 1, and how that rises along each axis. */
export const kingGrain = /* glsl */ `
  // Off the axes of the stone, so that the bed's own net shows on none of its faces.
  const mat3 KING_BED = mat3(.36, .48, -.8, -.8, .6, 0., .48, .64, .6);
  float kingSpeck(vec3 c) { c = fract(c * vec3(.1031, .1030, .0973)); c += dot(c, c.yxz + 33.33); return fract((c.x + c.y) * c.z); }
  vec4 kingGrain(vec3 p) {
    vec3 c = floor(p), f = p - c, e = 6. * f * (1. - f);
    f *= f * (3. - 2. * f);
    vec4 low = vec4(kingSpeck(c), kingSpeck(c + vec3(1., 0., 0.)), kingSpeck(c + vec3(0., 1., 0.)), kingSpeck(c + vec3(1., 1., 0.)));
    vec4 high = vec4(kingSpeck(c + vec3(0., 0., 1.)), kingSpeck(c + vec3(1., 0., 1.)), kingSpeck(c + vec3(0., 1., 1.)), kingSpeck(c + 1.));
    vec4 level = mix(low, high, f.z);
    vec2 row = mix(level.xz, level.yw, f.x), rise = mix(high.xz - low.xz, high.yw - low.yw, f.x);
    return vec4(mix(row.x, row.y, f.y), e * vec3(mix(level.y - level.x, level.w - level.z, f.y), row.y - row.x, mix(rise.x, rise.y, f.y)));
  }
`;

/** Ahead of a fragment's colour: where on him it lies, how the pleats tilt his skin there (`pleat`, in his own axes) and how much light their hollows keep. */
export const kingStone = /* glsl */ `
  vec3 pleat = vec3(0.);
  vec3 kingWide = fwidth(carvingPosition);
  if (hallStone) {
    vec3 k = carvingPosition + vec3(0., ${KING_FIGURE.foot.toFixed(3)}, ${KING_FIGURE.middle.toFixed(3)});
    float x = abs(k.x), facing = normalize(carvingNormal).z;
    // The lappets on his breast, the wings beside his face without the ears before them, the crown over its band, and the bag behind.
    float lappet = step(.085, x) * step(2.15, k.y) * step(k.y, 2.55) * smoothstep(0., .012, k.z - .672 + .668 * (k.y - 2.158)) * smoothstep(.2, .5, facing);
    float wing = step(.15, x) * step(2.55, k.y) * step(k.y, 2.95) * step(.4, k.z) * smoothstep(.474, .468, k.z) * smoothstep(.5, .8, facing);
    float fan = max(step(2.803, k.y) * step(.47, k.z) * smoothstep(.05, .07, x + step(k.z, .6)), smoothstep(2.41, 2.45, k.y) * step(k.z, .34));
    vec2 run = mix(vec2(0., ${(1 / PLEAT).toFixed(1)}), vec2(1., -k.x / (k.y - 1.9)) * (98.9 / (k.y - 1.9)), step(.5, fan));
    float turn = fan > .5 ? 98.9 * k.x / (k.y - 1.9) : k.y * ${(1 / PLEAT).toFixed(1)};
    float cloth = max(fan, max(lappet, wing)) * (1. - smoothstep(.22, .6, dot(kingWide.xy, abs(run))));
    pleat.xy = normalize(run) * (-.26 * cloth * sin(6.2832 * turn));
    float hollow = cloth * (.5 - .5 * cos(6.2832 * turn));
    float row = (k.y - 1.2 * k.x * k.x - ${COLLAR.foot.toFixed(3)}) * ${(1 / COLLAR.every).toFixed(1)};
    float collar = step(x, .15) * step(.5, k.z) * step(-.3, row) * step(row, ${(COLLAR.rows - 0.7).toFixed(1)}) * (1. - lappet) * (1. - smoothstep(.12, .4, kingWide.y * ${(1 / COLLAR.every).toFixed(1)}));
    float off = (fract(row + .5) - .5) / .17;
    float groove = collar * exp(-off * off);
    pleat.y += .3 * off * groove;
    diffuseColor.rgb *= 1. - .3 * hollow - .3 * groove;
    // Where the stone broke it is a mass of grains, coarse ones and fine ones between them, as far off as each can be told apart.
    float spread = max(kingWide.x, max(kingWide.y, kingWide.z)), broke = smoothstep(.62, .78, vDetailFinish.x) * (1. - smoothstep(.004, .016, spread));
    if (broke > 0.) {
      vec3 at = KING_BED * k;
      vec4 lump = kingGrain(at * 83.), grit = kingGrain(at * 239. + .6 * lump.yzw) * (1. - smoothstep(.0014, .005, spread));
      pleat += broke * ((.42 * lump.yzw + .5 * grit.yzw) * KING_BED);
      diffuseColor.rgb *= 1. + broke * (.5 * (lump.x - .5) + .7 * (grit.x - .5 * step(.0001, grit.x)));
    }
  }
`;

/** After the other lights: his own. */
export const kingLight = /* glsl */ `
  if (hallStone) {
    vec3 kingPlace = vec3(${(KING.back - KING_FIGURE.middle).toFixed(4)} - carvingPosition.z, ${(MAIN + LEVEL + KING_FIGURE.foot).toFixed(4)} + carvingPosition.y, ${NAVE_MID_Z.toFixed(4)} + carvingPosition.x);
    vec3 kingFace = transformNormalByInverseViewMatrix(geometryNormal, viewMatrix);
    // The front lamp's share is kept on his stone; what his own head and shoulders leave of the rear one is reckoned here.
    vec3 rearWay;
    kingLamp(1, kingPlace, rearWay);
    vec2 open = vec2(vDetailFinish.y, kingHimself(kingOwn(kingPlace + .01 * kingFace), kingTurned(rearWay)));
    ${kingLamps('kingPlace', (lamp) => `(${lamp} == 0 ? open.x : open.y)`)}
    vec3 kingView = transformNormalByInverseViewMatrix(geometryViewDir, viewMatrix);
    reflectedLight.directSpecular += kingEyes(kingPlace, kingFace, kingView, pow2(material.roughness), open);
    // His colour is one, so how dark a hollow has it says how much of the room its polish sees.
    reflectedLight.directSpecular *= KING_WAX;
    reflectedLight.indirectSpecular *= KING_WAX * kingRoom(reflect(-kingView, kingFace)) * smoothstep(.1, .95, diffuseColor.g / ${linearOfHex(KING_STONE)[1].toFixed(5)});
  }
`;
