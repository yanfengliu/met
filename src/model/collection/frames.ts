/**
 * Frames and mounts (docs/research/frames.md). The outside edges and the canvas stay where
 * the catalogue placed them. All rails use one material. Their instance colour names the profile,
 * the rail's position in the frame and a small variation of finish shared by all four pieces.
 * A frame that follows a shaped canvas (./shaped-canvas.ts) is one piece with its mouldings modelled, and takes the leaf alone.
 */
import { DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RepeatWrapping } from 'three';

import type { InstanceColour } from '../../build/types.js';
import { asTheRoom } from './exhibit-light.js';
import { grainTile } from '../finish-grain.js';
import { reflects } from '../reflects.js';
import { texelsOf } from '../prepared.js';
import { textureUniform } from '../texture-uniform.js';
import { ACROSS, ALONG, cutMouldings, MOULDINGS } from './frames-relief.js';
import type { Moulding } from './frames-relief.js';
import { CREST_ACROSS, HOLLOW_ACROSS, INNER_ACROSS } from './shaped-canvas.js';
import type { PlaceholderEntry } from './types.js';

const sides = ['top', 'bottom', 'left', 'right'] as const;
type Side = (typeof sides)[number];
const layer = (name: Moulding): string => String(MOULDINGS.indexOf(name));

/** The support follows the object, including records the hang has converted from blocks to frames.
 * Period and gallery are estimates for the paintings whose installed frames the records don't name. */
export function mouldingOf(entry: PlaceholderEntry): Moulding {
  const { objectName: name, classification, medium, department, date, gallery } = entry;
  if (/scroll|screen/i.test(name) || /scroll|folding screen/i.test(medium)) return 'scroll';
  if (/^shroud fragment\b/i.test(name) || /^textiles/i.test(classification) || /^(carpet|rug|quilt|tapestry|coverlet|hanging|wall hanging|embroidered picture)$/i.test(name)) return 'cloth';
  if (/^(drawing|photograph|print|woodblock print|etching|engraving|lithograph|watercolor|pastel|poster|illustrated single work|folio|carte-de-visite|album)\b/i.test(name)
    || /^(photographs|drawings|prints|codices)$/i.test(classification) || (/paper/i.test(medium) && !/oil/i.test(medium))) return 'paper';
  if (/fresco/i.test(medium) || /wall painting|ceiling painting|^mural/i.test(name) || department === 'Modern and Contemporary Art') return 'plain';
  // The Aristotle's frame is carved and gilt (interior-images.md #143).
  if (entry.id === 437394) return 'palmette';
  if (/^61[4-7]$/.test(gallery) && /\b16\d\d/.test(date)) return 'ripple';
  if (gallery === '600' || /tempera|gold ground/i.test(medium)) return 'cove';
  if (entry.id === 436535 || department === 'Robert Lehman Collection') return 'palmette';
  return /\b1[789]\d\d/.test(date) ? 'bead' : 'cove';
}

export function railColour(entry: PlaceholderEntry, side: Side): InstanceColour {
  const kind = mouldingOf(entry);
  // The photograph galleries have narrower black rails and cooler mats than Drawings and Prints.
  const variation = kind === 'paper' ? (/photograph|carte-de-visite/i.test(entry.objectName) ? 0 : 1) : (entry.id * 47 % 101) / 100;
  // Normal finishes use hundredths. Halfway between 0 and .01 marks the exposed timber backing.
  const standing = kind === 'cloth' && entry.display === 'plinth';
  return [MOULDINGS.indexOf(kind) / MOULDINGS.length, sides.indexOf(side) / sides.length, standing ? .005 : variation];
}

/** The colour of a frame in one piece round a shaped canvas: its place in the frame is the code after the four sides'. */
export function shapedColour(entry: PlaceholderEntry): InstanceColour {
  const [kind, , variation] = railColour(entry, 'top');
  return [kind, 1, variation];
}

const varying = /* glsl */ `
  varying vec2 vShapedRail;
  varying vec3 vRail;
  flat varying vec3 vFrameRight;
  flat varying vec3 vFrameUp;
  flat varying vec2 vRailSize;
  flat varying vec3 vRailFace;
`;

const vertex = /* glsl */ `
  mat3 axes = mat3(modelViewMatrix * instanceMatrix);
  vFrameRight = normalize(axes[0]);
  vFrameUp = normalize(axes[1]);
  vRailSize = vec2(length(axes[0]), length(axes[1]));
  vRail = position + vec3(.5, 0., .5);
  vRailFace = normal;
  vShapedRail = uv;
`;

/** The uprights run the full height and carry the corner squares. In each corner
 * square change direction on the diagonal. The horizontal rails start one rail width in, where the turned
 * pattern leaves the corner. Complete a whole number of motifs in the span between the corner
 * squares so that a bead or cartouche always ends cleanly at the line of reflection. */
const surface = /* glsl */ `
  float railFill = 1.;
  float frameOpen = 1.;
  int kind = int(round(vColor.r * ${MOULDINGS.length.toFixed(1)}));
  int side = int(round(vColor.g * ${sides.length.toFixed(1)}));
  bool shaped = side > 3;
  bool horizontal = side < 2;
  float width = horizontal ? vRailSize.y : vRailSize.x;
  vec2 p = (vRail.xy - .5) * vRailSize / width;
  vec2 span = vRailSize / width;
  float inward = side == 0 || side == 3 ? -1. : 1.;
  float across = .5 + inward * (horizontal ? p.y : p.x);
  float end = horizontal ? 1. + .5 * span.x - abs(p.x) : .5 * span.y - abs(p.y);
  bool corner = !horizontal && end < across;
  float run = horizontal ? span.x : span.y - 2.;
  float repeatScale = run > 1.5 ? 2. * round(.5 * run) / run : 1.;
  float along = max(end, across) + (repeatScale - 1.) * max(0., end - 1.);
  vec2 uv = vec2(.5 * along, min(end, across));
  bool standing = kind == ${layer('cloth')} && abs(vColor.b - .005) < .0025;
  bool photo = kind == ${layer('paper')} && vColor.b < .5;
  if (photo) uv.y = min(1.6 * uv.y, 1. - .9 * (1. - uv.y));
  vec2 alongAxis = horizontal ? vec2(-sign(p.x), 0.) : vec2(0., -sign(p.y));
  vec2 acrossAxis = horizontal ? vec2(0., inward) : vec2(inward, 0.);
  vec2 footprint = fwidth(p);
  float pitch = max(footprint.x, footprint.y);
  float closeUp = 1. - smoothstep(.05, .39, pitch);
  float mitre = !horizontal ? 1. - smoothstep(.0, .009 + .65 * pitch, abs(across - end)) : 0.;
  vec4 relief = texture(frameRelief, vec3(uv, float(kind)));
  vec4 grain = texture(railGrain, (shaped ? vShapedRail.yx : vec2(2., 1.) * uv * width) * 3.6 + vColor.b);
  float wear = grain.r - .5 + .48 * (grain.b - .5);
  // Old leaf, from brown gold to yellow: interior-images.md #142 and #143 show gilt frames at 0.4 to 0.7 of a pale wall and at twice a deep blue one.
  vec3 leaf = mix(vec3(.36, .165, .046), vec3(.6, .335, .108), vColor.b);
  leaf *= 1. + .5 * wear + .2 * (grain.a - .5);
  bool gilded = kind == GILDED_0 || kind == GILDED_1 || kind == GILDED_2;
  vec3 wood = vec3(.037, .023, .016) * (.6 + .84 * grain.a);
  vec3 lining = (photo ? vec3(.92, .915, .89) : vec3(.85, .792, .686)) * (1. + .06 * wear);
  vec3 frameColour = leaf;
  float frameMetal = .55;
  float frameRough = .36 + .095 * wear + .11 * (1. - closeUp);
  float trim = relief.a;
  float seam = mitre * closeUp;
  // The hollows of the mouldings keep their dirt and show the red ground; the ridges are rubbed bright.
  if (gilded && !shaped) {
    float hollow = 1. - smoothstep(.6, .9, relief.b);
    frameColour = mix(leaf * (1. + .5 * smoothstep(.9, .99, relief.b)), vec3(.05, .021, .009), .82 * hollow);
    railFill = .5;
  }
  if (kind == ${layer('ripple')}) {
    // Waxed black wood under a wide light: each ripple a soft sheen, not a glint.
    frameColour = mix(wood * .59, leaf, trim);
    frameMetal = .63 * trim;
    frameRough = mix(.52, frameRough, trim);
    railFill = mix(.3, .5, trim);
  } else if (kind == ${layer('paper')} || kind == ${layer('plain')}) {
    frameColour = mix(wood, kind == ${layer('paper')} ? lining : lining * .32, trim);
    frameMetal = .04;
    frameRough = mix(.46, .87, trim);
    seam *= 1. - trim;
  } else if (kind == ${layer('scroll')} || kind == ${layer('cloth')}) {
    frameColour = standing ? mix(wood, vec3(.145, .093, .049) * (1. + .35 * wear), trim) : mix(wood, lining * mix(.47, .89, vColor.b), trim);
    frameMetal = 0.;
    frameRough = .83;
    if (!standing) seam = 0.;
  }
  vec2 tilt = vec2(0.);
  if (shaped) {
    // Old leaf (interior-images.md #42): the outer band orange over its red ground and rubbed to it here and there, the inner one yellower and palest beside the
    // canvas, dirt in the hollow and on the inmost edge. The leaf is as the photograph shows it through the page's film, which pales what is bright.
    float rub = smoothstep(.12, .42, grain.b - .5 + .4 * grain.r - .2);
    float across = vShapedRail.y;
    float soft = max(.004, .7 * fwidth(across));
    float hollow = smoothstep(HOLLOW_0 - soft, HOLLOW_0 + soft, across) * (1. - smoothstep(HOLLOW_1 - soft, HOLLOW_1 + soft, across));
    hollow = max(hollow, .8 * smoothstep(INNER_END - .006 - soft, INNER_END - .006 + soft, across));
    leaf = mix(vec3(.56, .165, .005), mix(vec3(.7, .26, .01), vec3(.76, .38, .035), smoothstep(HOLLOW_1, INNER_END, across)), smoothstep(HOLLOW_0, HOLLOW_1, across));
    leaf = mix(leaf, vec3(.26, .06, .012), .4 * rub) * (1. + .25 * wear);
    // What faces up keeps its dust and has lost its shine: in #42 the foot rail is no more than half again as bright as the uprights.
    float above = dot(normalize(vNormal), vFrameUp);
    float dust = smoothstep(.1, .5, above);
    // Along the foot the inner band keeps the light off the hollow under it and off the outer band down to its crest.
    float under = smoothstep(CREST - soft, CREST + .012, across) * (1. - smoothstep(HOLLOW_1 - soft, HOLLOW_1 + soft, across)) * smoothstep(.05, .4, above);
    diffuseColor.rgb *= mix(leaf, vec3(.06, .018, .004), .9 * hollow) * (1. - .5 * dust) * (1. - .85 * under);
    frameOpen = (1. - .7 * hollow) * (1. - .85 * under);
    frameMetal = (.8 - .5 * hollow) * (1. - .8 * dust);
    frameRough = .5 + .12 * wear + .1 * rub + .25 * hollow + .2 * dust;
    railFill = .66;
  } else if (vRailFace.z > .5) {
    vec2 slopes = relief.rg * 2. - 1.;
    if (corner) slopes = slopes.yx;
    tilt = (slopes.x * alongAxis + slopes.y * acrossAxis) * closeUp * (kind == RIPPLE ? .6 : 1.);
    diffuseColor.rgb *= frameColour * (1.08 * relief.b) * (1. - .66 * seam);
    frameRough = mix(.59, frameRough, relief.b);
  } else if (kind == ${layer('paper')} && inward * (horizontal ? vRailFace.y : vRailFace.x) > .5) {
    // The inner reveal in a window mat shows the paper core.
    diffuseColor.rgb *= lining * .87;
    frameRough = .87;
  } else {
    // The sides: gilt frames' are painted ochre, darker toward the wall. A side seen edge-on is sampled past its ends, where the depth would run far below nought.
    float forward = clamp(vRail.z, 0., 1.);
    vec3 edge = gilded ? vec3(.135, .072, .03) * (.55 + .6 * forward) * (1. + .5 * wear) : wood;
    // The back is exposed on standing textiles. A fitted board sits inside the dark timber rails.
    if (standing && vRailFace.z < -.5) {
      vec2 rim = min(vRail.xy, 1. - vRail.xy) * vRailSize;
      float gap = min(rim.x, rim.y);
      float face = smoothstep(.017, .023, gap);
      edge = mix(wood, vec3(.21, .166, .115) * (1. + .15 * wear), face);
    }
    diffuseColor.rgb *= mix(edge, leaf * .72, frameMetal * smoothstep(.45, .82, forward));
  }
`.replace(/HOLLOW_(\d)/g, (_, k: string) => (HOLLOW_ACROSS[Number(k)] ?? 0).toFixed(4)).replace(/CREST/g, CREST_ACROSS.toFixed(4)).replace(/INNER_END/g, INNER_ACROSS.toFixed(4)).replace('RIPPLE', layer('ripple')).replace(/GILDED_(\d)/g, (_, k: string) => layer((['palmette', 'bead', 'cove'] as const)[Number(k)] ?? 'cove'));

/** A picture light above and in front of the frame. Like the other exhibit fill this uses the
 * standard BRDF, and the source stays fixed in the room as the viewer walks past. */
const light = /* glsl */ `
  IncidentLight railLight;
  railLight.visible = true;
  railLight.direction = normalize(.78 * vFrameUp + .6 * cross(vFrameRight, vFrameUp) - .18 * vFrameRight);
  railLight.color = railFill * vec3(1.42, 1.32, 1.17);
${asTheRoom('railLight.color')}  RE_Direct(railLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
`;

/** Made for the material's first compile only. Placement and collision never need the texels. Each layer has its own mip chain. */
export function frameRelief(): DataArrayTexture {
  const tile = new DataArrayTexture(texelsOf('mouldings', cutMouldings), ALONG, ACROSS, MOULDINGS.length);
  tile.wrapS = RepeatWrapping;
  tile.magFilter = LinearFilter;
  tile.minFilter = LinearMipmapLinearFilter;
  tile.generateMipmaps = true;
  tile.anisotropy = 4;
  tile.needsUpdate = true;
  return tile;
}

export const gilt = reflects(new MeshStandardMaterial({ name: 'gallery-frame' }), [.26, .18, .09]);
const reliefTile = textureUniform(gilt, frameRelief);
gilt.customProgramCacheKey = () => 'met-frame-relief';
gilt.onBeforeCompile = (shader) => {
  shader.uniforms['frameRelief'] = reliefTile;
  shader.uniforms['railGrain'] = { value: grainTile() };
  shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vertex);
  shader.fragmentShader = varying + 'uniform highp sampler2DArray frameRelief;\nuniform sampler2D railGrain;\n' + shader.fragmentShader
    .replace('#include <color_fragment>', surface)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = frameRough;')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = frameMetal;')
    .replace('#include <normal_fragment_maps>', `
      normal = normalize(normal * sqrt(max(.12, 1. - dot(tilt, tilt))) + vFrameRight * tilt.x + vFrameUp * tilt.y);
    `)
    // Rubbed leaf on a hand-cut moulding is too rough to turn white at a slant, as polished metal does.
    .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      if (shaped) {
        material.specularColor *= frameOpen;
        material.specularColorBlended = mix(material.specularColor, diffuseColor.rgb, metalnessFactor);
        material.specularF90 = .15 * frameOpen;
      }
    `)
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + light);
};
