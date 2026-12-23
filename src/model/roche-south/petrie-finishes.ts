/**
 * The Petrie Court's own stone and brick, read by eye from its photographs (docs/research/interior-images.md #33, #35, #46 and #50): Weston's front in a deep brown-red
 * brick whose fine courses and red joints melt together a few steps away, slabs of warm cream and tan underfoot, and two walls of pale limestone.
 */
import { CanvasTexture, MeshStandardMaterial } from 'three';

import { surfaced } from '../finishes.js';
import { MAIN_FLOOR_Y } from '../frame.js';
import { textureUniform } from '../texture-uniform.js';

/** A brick with its joint, metres: American commons of the 1880s, five courses in 34 cm. */
const BRICK = { long: 0.213, high: 0.068, joint: 0.0028 };

const bond = /* glsl */ `
  {
    vec3 face = abs(normalize(vBuildingNormal));
    vec2 on = vec2(face.x > face.z ? vBuildingPosition.z : vBuildingPosition.x, vBuildingPosition.y);
    vec2 size = vec2(${String(BRICK.long)}, ${String(BRICK.high)});
    vec2 seen = fwidth(on);
    vec2 course = on / size;
    course.x += .5 * mod(floor(course.y), 2.);
    float close = (1. - smoothstep(.3, 1.1, max(seen.x, seen.y) / size.y)) * step(face.y, .3);
    float seam = joint(course, size, seen, ${String(BRICK.joint)});
    float burnt = stoneSeed(floor(course)) - .5;
    // Some bricks are plum, some orange. The joints are pointed in red mortar, a shade darker than the wall.
    diffuseColor.rgb *= 1. + close * (vec3(.34, .3, .26) * burnt + vec3(.1, -.04, -.08) * (stoneSeed(floor(course) + 7.) - .5) - .34 * seam);
  }
`;

export const westonBrick = surfaced(new MeshStandardMaterial({ name: 'westonBrick', color: '#7d4a3b', roughness: 0.88 }), 'plaster');
const weathered = westonBrick.onBeforeCompile.bind(westonBrick);
westonBrick.onBeforeCompile = (shader, renderer) => {
  weathered(shader, renderer);
  shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', bond + '#include <roughnessmap_fragment>');
};
westonBrick.customProgramCacheKey = () => 'weston-brick';

/** The floor of the court: a warmer stone than the galleries' round it. */
export const petriePaving = surfaced(new MeshStandardMaterial({ name: 'petriePaving', color: '#c8b394', roughness: 0.55 }), 'paving');

/** What a part of the court's stone walls is (./petrie-walls.ts): a moulding or a smooth face, the coursed wall itself, or a window. */
export const PETRIE_WORK = { plain: 0, ashlar: 1, glass: 2 } as const;
export type PetrieWork = keyof typeof PETRIE_WORK;

/**
 * The rustication between the giant pilasters: horizontal channels on courses of 0.425 m, which over each arch turn toward its middle and end on the plain band
 * (docs/research/interior.md, "The court's east wall and the south wall's trim"). `fan` is how far from the arch's middle they turn, by eye from #47: three courses past the band.
 */
const RUSTIC = { course: 0.425, spring: 4.25, fan: 2.7, foot: 0.34, top: 7.6, from: -118.92, to: -83.0, arches: [-114.255, -107.725, -100.925, -94.195, -87.68] } as const;
/** The court's name on the east wall: two lines of dark capitals about 0.2 m tall (the same reading). */
const NAME = { lines: ['CARROLL AND MILTON PETRIE', 'EUROPEAN SCULPTURE COURT'], x: -56.28, y0: 7.35, wide: 3.9, high: 0.6 } as const;
/** The three windows: their middles, their heads and the height of a pane. */
const PANES = { x: -56.22, apart: 1.78, head: 11.6, high: 0.6 } as const;

const n = (v: number): string => v.toFixed(4);

const walls = /* glsl */ `
  #include <alphamap_fragment>
  {
    int work = int(vWork.x + .5);
    float over = vBuildingPosition.y - (${n(MAIN_FLOOR_Y)});
    float along = axis.x > axis.z ? vBuildingPosition.z : vBuildingPosition.x;
    if (work == 2) {
      float side = mod(along - (${n(PANES.x - PANES.apart / 2)}), ${n(PANES.apart)}) - ${n(PANES.apart / 2)};
      float row = mod(over - ${n(PANES.head)} + .3, ${n(PANES.high)}) - .3;
      float bar = min(min(abs(side), abs(row)), .5 - abs(side));
      float wood = 1. - smoothstep(.02, .024 + pitch, bar);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.52, .49, .43), wood);
      polish = mix(-.62, -.1, wood);
    } else if (work == 1 && axis.y < .5) {
      bool rustic = axis.x > .9 && over > ${n(RUSTIC.foot)} && over < ${n(RUSTIC.top)} && along > ${n(RUSTIC.from)} && along < ${n(RUSTIC.to)};
      if (rustic) {
        float middle = ${RUSTIC.arches.slice(1).reduce((nearest, z, i) => `(along < ${n(((RUSTIC.arches[i] ?? z) + z) / 2)} ? ${i === 0 ? n(RUSTIC.arches[0]) : nearest} : ${n(z)})`, n(RUSTIC.arches[0]))};
        vec2 arm = vec2(abs(along - middle), over - ${n(RUSTIC.spring)});
        float reach = length(arm);
        float course = floor(arm.y / ${n(RUSTIC.course)} + .5);
        float off = arm.y - course * ${n(RUSTIC.course)};
        float turned = 0.;
        if (arm.y > 0. && reach < ${n(RUSTIC.fan)}) {
          // Each course's joint runs on toward the arch's middle from where it meets the fan's edge.
          course = floor(${n(RUSTIC.fan)} * arm.y / (reach * ${n(RUSTIC.course)}) + .5);
          float rise = min(course * ${n(RUSTIC.course / RUSTIC.fan)}, 1.);
          off = course > ${n(Math.floor(RUSTIC.fan / RUSTIC.course))} ? 1. : arm.y * sqrt(1. - rise * rise) - arm.x * rise;
          turned = 1.;
        }
        float soft = max(pitch, .002);
        float channel = (1. - smoothstep(.013 - .3 * soft, .017 + soft, abs(off))) * min(1., .034 / soft);
        // Light falls from the roof: a channel's upper side is in its own shade and its lower side catches the light.
        float shade = mix(smoothstep(-.012, .008, off), .6, turned);
        float block = stoneSeed(vec2(floor(along / 1.42 + .5 * mod(course, 2.)), course + 40. * turned)) - .5;
        diffuseColor.rgb *= 1. + .05 * block + channel * mix(.1, -.62, shade);
      } else {
        vec2 size = vec2(1.36, .6);
        vec2 q = vec2(along, over) / size;
        q.x += .5 * mod(floor(q.y), 2.);
        diffuseColor.rgb *= 1. + .06 * (stoneSeed(floor(q)) - .5) - .3 * joint(q, size, footprint, .0035);
        vec2 title = vec2(.5 - (along - (${n(NAME.x)})) / ${n(NAME.wide)}, (over - ${n(NAME.y0)}) / ${n(NAME.high)});
        if (axis.z > .9 && title.x > 0. && title.x < 1. && title.y > 0. && title.y < 1.) diffuseColor.rgb *= 1. - .8 * texture(courtName, title).a;
      }
    }
  }`;

function courtName(): CanvasTexture {
  const sheet = document.createElement('canvas');
  [sheet.width, sheet.height] = [1950, 300];
  const pen = sheet.getContext('2d');
  if (pen === null) throw new Error('petrieStone: no 2D canvas for the court’s name.');
  pen.font = '148px "Times New Roman", serif';
  pen.textAlign = 'center';
  for (const [i, line] of NAME.lines.entries()) pen.fillText(line, 975, 125 + 150 * i, 1870);
  const name = new CanvasTexture(sheet);
  name.anisotropy = 8;
  return name;
}

/** The court's limestone, coloured by its vertices, with the channels, joints, panes and letters its geometry leaves out. */
export const petrieStone = surfaced(new MeshStandardMaterial({ name: 'petrieStone', color: '#ffffff', roughness: 0.86, vertexColors: true }), 'plaster');
const dressed = petrieStone.onBeforeCompile.bind(petrieStone);
const title = textureUniform(petrieStone, courtName);
petrieStone.onBeforeCompile = (shader, renderer) => {
  dressed(shader, renderer);
  shader.uniforms['courtName'] = title;
  shader.vertexShader = `varying vec2 vWork;\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vWork = uv;')}`;
  shader.fragmentShader = `varying vec2 vWork;\nuniform sampler2D courtName;\n${shader.fragmentShader.replace('#include <alphamap_fragment>', walls)}`;
};
petrieStone.customProgramCacheKey = () => 'petrie-stone';
