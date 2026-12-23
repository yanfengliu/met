/**
 * What lights the seated king (./hall-pharaoh.ts) more sharply than the traced light can tell. That light (src/viewer/light/) is kept at places .8 m apart, which holds what a
 * room gives a dark stone as a whole but no beam and no bright point for a polish to show, and dark granite without them reads as grey felt. So the page draws
 * two things itself on him and his platform: the strong beam from the north dome's ring that whitens his shoulders, his lap and the edges of his headcloth while
 * his breast stays dark (P2), and the pale eyes of the two domes nearest him, mirrored.
 */
import { Color, type MeshStandardMaterial } from 'three';

import { LAMP_GAIN } from '../lamp-gain.js';
import { MAIN, NAVE_MID_Z } from './dims.js';
import { KING, SPRING } from './hall-dims.js';
import { GLOBES, KING_BEAM } from './lamps.js';

const n = (v: number): string => v.toFixed(4);
const v3 = (v: readonly number[]): string => `vec3(${v.map(n).join(', ')})`;

const hue = new Color(KING_BEAM.colour);
const [tx = 0, ty = 0, tz = 0] = KING_BEAM.aim ?? [];
const long = Math.hypot(tx - KING_BEAM.x, ty - KING_BEAM.y, tz - KING_BEAM.z);
const AXIS = [(tx - KING_BEAM.x) / long, (ty - KING_BEAM.y) / long, (tz - KING_BEAM.z) / long];
const CONE = Math.cos(KING_BEAM.angle ?? 0);
/** Light on a square metre one metre from the lamp, in the page's units, for each colour, as scripts/light/lamp-light.ts reckons it. */
const AT_ONE = [hue.r, hue.g, hue.b].map((c) => ((KING_BEAM.lumens / (2 * Math.PI * (1 - CONE)) / 10_000) * LAMP_GAIN * c) / (0.2126 * hue.r + 0.7152 * hue.g + 0.0722 * hue.b));

/** An eye as the stone mirrors it: its glass by day and its ring of globes in one, and its half width. */
const EYE = { light: [0.74, 0.7, 0.64], r: 2.7 } as const;
const EYES = [0, 17.345].map((x) => [x, SPRING + GLOBES.y + 0.2, NAVE_MID_Z]);
/** His head under its cloth, which keeps the beam off his throat and his breast: its middle and its half sizes, in the world. */
const HEAD = { at: [KING.back - 0.5, MAIN + 0.345 + 2.66, NAVE_MID_Z], half: [0.27, 0.36, 0.235] } as const;
const FROM = [KING.south - 0.1, MAIN - 0.05, NAVE_MID_Z - KING.half - 0.1];
const TO = [KING.north + 0.1, MAIN + 4, NAVE_MID_Z + KING.half + 0.1];

const light = /* glsl */ `
  if (all(greaterThan(vHallPlace, ${v3(FROM)})) && all(lessThan(vHallPlace, ${v3(TO)}))) {
    vec3 toLamp = ${v3([KING_BEAM.x, KING_BEAM.y, KING_BEAM.z])} - vHallPlace;
    float far = length(toLamp);
    vec3 way = toLamp / far;
    float beam = clamp((dot(-way, ${v3(AXIS)}) - ${n(CONE)}) / ${n((1 - CONE) * 0.35)}, 0., 1.);
    // How near the way up to the lamp passes his head's middle, in the head's own measure: a soft edge where it grazes it.
    vec3 from = (vHallPlace - ${v3(HEAD.at)}) / ${v3(HEAD.half)};
    vec3 up = normalize(way / ${v3(HEAD.half)});
    float along = dot(from, up);
    float past = sqrt(max(0., dot(from, from) - along * along));
    float open = along < -.3 ? smoothstep(.8, 1.15, past) : 1.;
    IncidentLight lamp;
    lamp.visible = true;
    lamp.direction = (viewMatrix * vec4(way, 0.)).xyz;
    lamp.color = ${v3(AT_ONE)} * (beam * beam * (3. - 2. * beam) * open / (far * far));
    RE_Direct(lamp, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
    if (metalnessFactor < .1 && roughnessFactor < .5) {
      vec3 face = transformNormalByInverseViewMatrix(geometryNormal, viewMatrix);
      vec3 eye = transformNormalByInverseViewMatrix(geometryViewDir, viewMatrix);
      vec3 seen = reflect(-eye, face);
      float a = pow2(material.roughness);
      float nv = max(dot(face, eye), .02);
      for (int k = 0; k < 2; k++) {
        vec3 to = (k == 0 ? ${v3(EYES[0] ?? [])} : ${v3(EYES[1] ?? [])}) - vHallPlace;
        // The point of the disc nearest to where the mirrored ray meets its plane stands for the whole of it.
        vec2 miss = seen.xz * (to.y / max(seen.y, .05)) - to.xz;
        vec3 l = vec3(to.x, to.y, to.z);
        l.xz += miss * min(1., ${n(EYE.r)} / max(length(miss), 1e-3));
        float d = length(l);
        l /= d;
        vec3 h = normalize(l + eye);
        float nl = max(dot(face, l), 0.);
        float wide = min(1., a + ${n(EYE.r / 2)} / d);
        float lobe = a * a / (PI * pow2(pow2(max(dot(face, h), 0.)) * (a * a - 1.) + 1.)) * pow2(a / wide);
        float hidden = .5 / max(nl * sqrt(nv * nv * (1. - a * a) + a * a) + nv * sqrt(nl * nl * (1. - a * a) + a * a), 1e-4);
        float solid = ${n(Math.PI * EYE.r ** 2)} * l.y / (d * d);
        reflectedLight.directSpecular += ${v3(EYE.light)} * min(1., solid * lobe * hidden * nl) * (.045 + .955 * pow(1. - max(dot(eye, h), 0.), 5.)) * open;
      }
    }
  }
`;

/** Lets the king's beam and the domes' eyes light the hall's fittings where they stand under them. The material keeps its own program's name. */
export function gleaming<T extends MeshStandardMaterial>(material: T): T {
  const finish = material.onBeforeCompile.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    finish(shader, renderer);
    shader.vertexShader = 'varying vec3 vHallPlace;\n' + shader.vertexShader.replace('#include <project_vertex>', /* glsl */ `#include <project_vertex>
      vec4 hallPlace = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        hallPlace = instanceMatrix * hallPlace;
      #endif
      vHallPlace = (modelMatrix * hallPlace).xyz;`);
    shader.fragmentShader = 'varying vec3 vHallPlace;\n' + shader.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + light);
  };
  return material;
}
