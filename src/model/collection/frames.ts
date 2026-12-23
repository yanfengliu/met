/**
 * Frames and mounts (docs/research/frames.md). The outside edges and the canvas stay where
 * the catalogue placed them. All rails use one material. Their instance colour names the profile,
 * the rail's position in the frame and a small variation of finish shared by all four pieces.
 */
import { DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RepeatWrapping } from 'three';

import type { InstanceColour } from '../../build/types.js';
import { grainTile } from '../finish-grain.js';
import { reflects } from '../reflects.js';
import { texelsOf } from '../prepared.js';
import { textureUniform } from '../texture-uniform.js';
import { ACROSS, ALONG, cutMouldings, MOULDINGS } from './frames-relief.js';
import type { Moulding } from './frames-relief.js';
import type { PlaceholderEntry } from './types.js';

const sides = ['top', 'bottom', 'left', 'right'] as const;
type Side = (typeof sides)[number];
const layer = (name: Moulding): string => String(MOULDINGS.indexOf(name));

/** The support follows the object, including records the hang has converted from blocks to frames.
 * Period and gallery are estimates for the paintings whose installed frames the records don't name. */
export function mouldingOf(entry: PlaceholderEntry): Moulding {
  const { objectName: name, classification, medium, department, date, gallery } = entry;
  if (/scroll|screen/i.test(name) || /scroll|folding screen/i.test(medium)) return 'scroll';
  if (/^textiles/i.test(classification) || /^(carpet|rug|quilt|tapestry|coverlet|hanging|wall hanging|embroidered picture)$/i.test(name)) return 'cloth';
  if (/^(drawing|photograph|print|woodblock print|etching|engraving|lithograph|watercolor|pastel|poster|illustrated single work|folio|carte-de-visite|album)\b/i.test(name)
    || /^(photographs|drawings|prints|codices)$/i.test(classification) || (/paper/i.test(medium) && !/oil/i.test(medium))) return 'paper';
  if (/fresco/i.test(medium) || /wall painting|ceiling painting|^mural/i.test(name) || department === 'Modern and Contemporary Art') return 'plain';
  if (/^61[4-7]$/.test(gallery) && /\b16\d\d/.test(date)) return 'ripple';
  if (gallery === '600' || /tempera|gold ground/i.test(medium)) return 'cove';
  if (entry.id === 436535 || department === 'Robert Lehman Collection') return 'palmette';
  return /\b1[789]\d\d/.test(date) ? 'bead' : 'cove';
}

export function railColour(entry: PlaceholderEntry, side: Side): InstanceColour {
  const kind = mouldingOf(entry);
  // The photograph galleries have narrower black rails and cooler mats than Drawings and Prints.
  const variation = kind === 'paper' ? (/photograph|carte-de-visite/i.test(entry.objectName) ? 0 : 1) : (entry.id * 47 % 101) / 100;
  return [MOULDINGS.indexOf(kind) / MOULDINGS.length, sides.indexOf(side) / sides.length, variation];
}

const varying = /* glsl */ `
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
`;

/** From the outer corner inward, the top and bottom pieces run the full length. In each corner
 * square change direction on the diagonal. The uprights start one rail width in, where the turned
 * pattern leaves the corner. Complete a whole number of motifs in the span between the corner
 * squares so that a bead or cartouche always ends cleanly at the line of reflection. */
const surface = /* glsl */ `
  int kind = int(round(vColor.r * ${MOULDINGS.length.toFixed(1)}));
  int side = int(round(vColor.g * ${sides.length.toFixed(1)}));
  bool horizontal = side < 2;
  float width = horizontal ? vRailSize.y : vRailSize.x;
  vec2 p = (vRail.xy - .5) * vRailSize / width;
  vec2 span = vRailSize / width;
  float inward = side == 0 || side == 3 ? -1. : 1.;
  float across = .5 + inward * (horizontal ? p.y : p.x);
  float end = horizontal ? .5 * span.x - abs(p.x) : 1. + .5 * span.y - abs(p.y);
  bool corner = horizontal && end < across;
  float run = horizontal ? span.x - 2. : span.y;
  float repeatScale = run > 1.5 ? 2. * round(.5 * run) / run : 1.;
  float along = max(end, across) + (repeatScale - 1.) * max(0., end - 1.);
  vec2 uv = vec2(.5 * along, min(end, across));
  bool photo = kind == ${layer('paper')} && vColor.b < .5;
  if (photo) uv.y = min(1.6 * uv.y, 1. - .9 * (1. - uv.y));
  vec2 alongAxis = horizontal ? vec2(-sign(p.x), 0.) : vec2(0., -sign(p.y));
  vec2 acrossAxis = horizontal ? vec2(0., inward) : vec2(inward, 0.);
  vec2 footprint = fwidth(p);
  float pitch = max(footprint.x, footprint.y);
  float closeUp = 1. - smoothstep(.05, .39, pitch);
  float mitre = horizontal ? 1. - smoothstep(.0, .009 + .65 * pitch, abs(across - end)) : 0.;
  vec4 relief = texture(frameRelief, vec3(uv, float(kind)));
  vec4 grain = texture(railGrain, vec2(2., 1.) * uv * width * 3.6 + vColor.b);
  float wear = grain.r - .5 + .48 * (grain.b - .5);
  vec3 leaf = mix(vec3(.59, .285, .078), vec3(.91, .588, .218), vColor.b);
  leaf *= 1. + .41 * wear + .14 * (grain.a - .5);
  vec3 wood = vec3(.037, .023, .016) * (.6 + .84 * grain.a);
  vec3 lining = (photo ? vec3(.92, .915, .89) : vec3(.85, .792, .686)) * (1. + .06 * wear);
  vec3 frameColour = leaf;
  float frameMetal = .55;
  float frameRough = .36 + .095 * wear + .11 * (1. - closeUp);
  float trim = relief.a;
  float seam = mitre * closeUp;
  if (kind == ${layer('ripple')}) {
    frameColour = mix(wood * .59, leaf, trim);
    frameMetal = .63 * trim;
  } else if (kind == ${layer('paper')} || kind == ${layer('plain')}) {
    frameColour = mix(wood, kind == ${layer('paper')} ? lining : lining * .32, trim);
    frameMetal = .04;
    frameRough = mix(.46, .87, trim);
    seam *= 1. - trim;
  } else if (kind == ${layer('scroll')} || kind == ${layer('cloth')}) {
    frameColour = mix(wood, lining * mix(.47, .89, vColor.b), trim);
    frameMetal = 0.;
    frameRough = .83;
    seam = 0.;
  }
  vec2 tilt = vec2(0.);
  if (vRailFace.z > .5) {
    vec2 slopes = relief.rg * 2. - 1.;
    if (corner) slopes = slopes.yx;
    tilt = (slopes.x * alongAxis + slopes.y * acrossAxis) * closeUp;
    diffuseColor.rgb *= frameColour * (1.08 * relief.b) * (1. - .66 * seam);
    frameRough = mix(.59, frameRough, relief.b);
  } else if (kind == ${layer('paper')} && inward * (horizontal ? vRailFace.y : vRailFace.x) > .5) {
    // The inner reveal in a window mat shows the paper core.
    diffuseColor.rgb *= lining * .87;
    frameRough = .87;
  } else {
    diffuseColor.rgb *= mix(wood, leaf * .72, frameMetal * smoothstep(.45, .82, vRail.z));
  }
`;

/** A picture light above and in front of the frame. Like the other exhibit fill this uses the
 * standard BRDF, and the source stays fixed in the room as the viewer walks past. */
const light = /* glsl */ `
  IncidentLight railLight;
  railLight.visible = true;
  railLight.direction = normalize(.78 * vFrameUp + .6 * cross(vFrameRight, vFrameUp) - .18 * vFrameRight);
  railLight.color = vec3(1.42, 1.32, 1.17);
  RE_Direct(railLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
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
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + light);
};
