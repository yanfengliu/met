/**
 * Trees seen from afar, two triangles each: a card that faces the eye, on which every pixel looks into the crown for itself. A crown is a cluster of leafy
 * balls round a core; the ray of the pixel meets the nearest of them, so a crown turns, shades and hides itself as a solid one would, with a ragged edge.
 * All of the park beyond the site is drawn this way in one call. Trees with leaves of their own (./leaf-layer.ts) are backed by the same bodies once they
 * are far enough for the leaves to thin out.
 */
import { BufferAttribute, BufferGeometry, Color, Mesh, MeshStandardMaterial, Vector4 } from 'three';
import type { InstancedBufferGeometry, Vector3 } from 'three';

import { grainTile } from '../model/finish-grain.js';
import { seeded } from '../model/site/random.js';
import { CROWN_LIGHT, CROWN_REACH } from './crown-light.js';
import type { Field } from './fields.js';
import { FOLIAGE_TILE } from './foliage-tile.js';
import { PICTURES } from './pictures.js';
import type { Sight } from './sight.js';
import { Tiles } from './tiles.js';

/** A body has grown in between these distances from the eye, metres; behind leaves it is dark, as a crown's inside is, until they thin out. */
export const BODY = { from: 52, to: 115, lightFrom: 100, lightTo: 230 } as const;

const LUMPS = 10;
const KINDS = 4;

/** Four clusters of leafy balls, each within a ball of radius 1: a core, and nine about it from the top down to below the middle. */
export function lumps(): Vector4[] {
  const random = seeded(1873);
  const out: Vector4[] = [];
  for (let kind = 0; kind < KINDS; kind += 1) {
    out.push(new Vector4(0, -0.06, 0, 0.6));
    for (let k = 1; k < LUMPS; k += 1) {
      const y = 0.86 - (1.42 * (k - 1)) / (LUMPS - 2) + 0.16 * (random() - 0.5);
      const flat = Math.sqrt(Math.max(0, 1 - y * y));
      const turn = k * 2.399963 + kind * 1.7 + 0.7 * (random() - 0.5);
      const r = 0.36 + 0.13 * random();
      const out_ = 1.0 - r * (0.92 + 0.1 * random());
      out.push(new Vector4(out_ * flat * Math.cos(turn), out_ * y, out_ * flat * Math.sin(turn), r));
    }
  }
  return out;
}

const VARYINGS = /* glsl */ `
varying vec3 vCard;
flat varying vec3 vCentre;
flat varying vec4 vBody;
flat varying vec3 vLook;
flat varying float vInside;
varying float vStem;
`;

const VERTEX = /* glsl */ `
float bodyR = abs(treeLook.x);
vCentre = treeAt.xyz + vec3(0., treeAt.w * .6, 0.);
vec3 toCrown = vCentre - cameraPosition;
float crownAway = length(toCrown);
float grown = treeLook.x < 0. ? smoothstep(${BODY.from.toFixed(1)}, ${BODY.to.toFixed(1)}, crownAway) : 1.;
vec3 look_ = toCrown / crownAway;
vec3 right_ = normalize(vec3(-look_.z, 0., look_.x) + vec3(1e-4, 0., 0.));
vec3 up_ = cross(right_, look_);
vec2 half_ = vec2(bodyR, treeAt.w * .41) * grown;
float rise = 1.1 * sqrt(half_.x * half_.x * dot(up_.xz, up_.xz) + half_.y * half_.y * up_.y * up_.y);
float fall = treeLook.x < 0. ? rise : max(rise, treeAt.w * .6 * up_.y);
vec3 transformed = vCentre + right_ * position.x * half_.x * 1.1 + up_ * (position.y > 0. ? rise : -fall);
if (grown <= 0.) transformed = vec3(0., -1e5, 0.);
vCard = transformed;
vStem = position.x * half_.x * 1.1;
vBody = vec4(half_, treeLook.y * 6.2832, floor(fract(treeLook.y * 7.31) * ${KINDS.toFixed(1)}));
vLook = vec3(treeLook.zw, treeAt.w);
vInside = treeLook.x < 0. ? mix(.56, 1., smoothstep(${BODY.lightFrom.toFixed(1)}, ${BODY.lightTo.toFixed(1)}, crownAway)) : 1.;
`;

const PARS = /* glsl */ `
${VARYINGS}
${CROWN_REACH}
uniform vec4 crownLumps[${String(LUMPS * KINDS)}];
uniform sampler2D canopyGrain;
uniform sampler2D canopyLeaves;
uniform vec3 toSun;
/** The grain tile is 256 texels wide (src/model/finish-grain.ts), and so is the leaves' (./foliage-tile.ts). */
const float canopyTexels = 256.;
vec4 canopy(vec3 p, vec3 lay, float level) {
  return lay.x * textureLod(canopyGrain, p.zy, level) + lay.y * textureLod(canopyGrain, p.xz, level) + lay.z * textureLod(canopyGrain, p.xy, level);
}
/** Leaves from the one side the surface faces most, so that they are never seen through each other. */
vec4 canopyLeaf(vec3 p, vec3 lay, float level) {
  p /= ${FOLIAGE_TILE.toFixed(1)};
  vec2 at = lay.x > max(lay.y, lay.z) ? p.zy : lay.y > lay.z ? p.xz + .31 : p.xy + .67;
  return textureLod(canopyLeaves, at, level);
}
`;

const FRAGMENT = /* glsl */ `
vec3 crownSize = vec3(vBody.x, vBody.y, vBody.x);
float turnC = cos(vBody.z), turnS = sin(vBody.z);
mat2 turned = mat2(turnC, -turnS, turnS, turnC);
vec3 rayDir = normalize(vCard - cameraPosition);
vec3 o = (vCard - vCentre) / crownSize, e = rayDir / crownSize, s = toSun / crownSize;
o.xz = turned * o.xz; e.xz = turned * e.xz; s.xz = turned * s.xz;
e = normalize(e); s = normalize(s);
float grainOf = max(1e-3, .75 * length(fwidth(vCard)) / vBody.x);
int kind = int(vBody.w) * ${String(LUMPS)};
float near_ = 1e9, cover = -1.;
vec3 n = vec3(0., 1., 0.);
// Boughs and sprays break the outline up, with sky between them: grain laid across the pixel's view of the crown, gone where a pixel holds a whole bough.
vec3 across = pow(abs(rayDir), vec3(4.)) + 1e-4;
across /= across.x + across.y + across.z;
float edgeLevel = log2(max(1e-3, grainOf * vBody.x * canopyTexels));
vec3 edgeAt = vCard + vLook.xyx * 9.;
float fray = .55 * (canopy(edgeAt * .17, across, edgeLevel - 2.55).r - .5) + .4 * (canopy(edgeAt.zxy * .52, across.zxy, edgeLevel - .95).r - .5) + .34 * (canopyLeaf(edgeAt, across, edgeLevel - 2.68).r - .5);
fray *= clamp(1.5 - 8. * grainOf, 0., 1.);
for (int k = 0; k < ${String(LUMPS)}; k++) {
  vec4 l = crownLumps[kind + k];
  vec3 c = o - l.xyz;
  float along = dot(c, e);
  vec3 off = c - along * e;
  float d = length(off);
  vec3 w = off / max(d, 1e-4) * 3.1 + l.xyz * 9.;
  float r = l.w * (1. + fray + .07 * sin(3.1 * w.x + 1.7 * w.y + vBody.z) + .06 * sin(4.3 * w.z - 2.9 * w.y) + .045 * sin(11. * w.x + 9. * w.z) * sin(10. * w.y + 3. * w.x));
  float inside = r - d;
  cover = max(cover, inside);
  if (inside <= 0.) continue;
  float t = -along - sqrt(r * r - d * d);
  if (t < near_) { near_ = t; n = (c + t * e) / r; }
}
float crownAlpha = clamp(cover / grainOf + .5, 0., 1.);
vec3 crownN;
float crownLit = 1., crownOpen = 1.;
if (crownAlpha > 0. && near_ < 1e8) {
  vec3 p = o + near_ * e;
  float shadow = 0.;
  for (int k = 0; k < ${String(LUMPS)}; k++) {
    vec4 l = crownLumps[kind + k];
    vec3 c = p - l.xyz;
    float along = dot(c, s);
    shadow = max(shadow, smoothstep(-.03, .2, l.w - length(c - along * s)) * smoothstep(.02, .2, -along));
  }
  vec3 hull = p;
  p.xz = p.xz * turned; n.xz = n.xz * turned;
  vec3 metres = p * crownSize;
  crownN = normalize(n / crownSize);
  // The card stands in the middle of the crown; the light is that before the lump the ray met.
  crownReach = vCentre + 1.1 * metres + 1.2 * crownN - vCard;
  float fine = clamp(1.4 - 9. * grainOf, 0., 1.);
  // The grain is laid on from the side the surface faces, so that it never draws out into streaks.
  vec3 lay = pow(abs(crownN), vec3(6.)) + 1e-4;
  lay /= lay.x + lay.y + lay.z;
  float level = log2(max(1e-3, grainOf * vBody.x * canopyTexels));
  vec4 tuft = canopy(metres * .115 + vLook.xyx * 7., lay, level - 3.1);
  vec4 leaf = fine > 0. ? canopyLeaf(metres + vLook.yxy * 5., lay, level - 2.68) : vec4(.5);
  float bough = clamp(.42 + 1.1 * (tuft.r - .5) + 1.25 * (leaf.r - .5) * fine, 0., 1.);
  crownN = normalize(crownN + (vec3(tuft.r, tuft.a, tuft.b) - .5) * vec3(1.2, .8, 1.2) + vec3(leaf.g - .5, .4 * (leaf.g + leaf.b - 1.), leaf.b - .5) * 1.5 * fine);
  // Leaves pass some of the sun on, so a crown's far side is dimmer, not dark.
  crownN = normalize(crownN + .38 * toSun);
  crownLit = (1. - .68 * shadow) * mix(.55, 1., smoothstep(-.8, .15, hull.y)) * (.72 + .6 * bough);
  crownOpen = (.58 + .5 * smoothstep(-.9, .75, hull.y)) * mix(.66, 1.05, smoothstep(.62, .98, length(hull))) * (.7 + .55 * bough);
  vec3 green = mix(vec3(.038, .077, .018), vec3(.09, .156, .037), .25 + .75 * bough);
  green *= mix(vec3(.72, .86, .92), vec3(1.42, 1.13, .82), vLook.x) * (.74 + .52 * vLook.y);
  diffuseColor.rgb = green * vInside;
} else {
  // The stem, from the crown down to the ground: round, no two as thick, spreading at the foot, and in the crown's shade at its top.
  float below = (vCentre.y - vCard.y) / (.6 * vLook.z);
  float half_ = vLook.z * (.0088 + .006 * vLook.y) * (.8 + .35 * below + .5 * smoothstep(.9, 1., below));
  float stem = half_ > .06 && below > 0. ? clamp((half_ - abs(vStem)) / max(1e-3, fwidth(vStem)) + .5, 0., 1.) : 0.;
  crownAlpha = stem;
  float round_ = clamp(vStem / half_, -1., 1.);
  crownN = normalize(vec3(-rayDir.z, 0., rayDir.x) * round_ - vec3(rayDir.x, -.05, rayDir.z) * sqrt(1.02 - round_ * round_));
  crownLit = mix(.25, .8, smoothstep(.35, .8, below)); crownOpen = mix(.4, .85, smoothstep(.3, .9, below));
  diffuseColor.rgb = vec3(.15, .124, .097) * (.75 + .5 * vLook.x);
}
diffuseColor.a = crownAlpha;
`;

/** The one card each tree is drawn on. */
function card(): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
  return g.setIndex([0, 1, 2, 0, 2, 3]);
}

function bodies(toSun: Vector3): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name: 'far-trees', color: new Color(1, 1, 1), roughness: 1, metalness: 0, alphaTest: 0.02 });
  material.alphaToCoverage = true;
  material.customProgramCacheKey = () => 'met-far-trees';
  material.onBeforeCompile = (shader) => {
    shader.uniforms['crownLumps'] = { value: lumps() };
    shader.uniforms['canopyGrain'] = { value: grainTile() };
    shader.uniforms['canopyLeaves'] = { value: PICTURES.foliage.texture };
    shader.uniforms['toSun'] = { value: toSun.clone().normalize() };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec4 treeAt;\nattribute vec4 treeLook;\n${VARYINGS}`)
      .replace('#include <begin_vertex>', VERTEX);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${PARS}`)
      .replace('#include <map_fragment>', FRAGMENT)
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${CROWN_LIGHT}`)
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.;\nvec3 normal = normalize((viewMatrix * vec4(crownN, 0.)).xyz);\nvec3 nonPerturbedNormal = normal;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor = material.specularColorBlended = vec3(0.);\nmaterial.specularF90 = 0.;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= crownLit;\nreflectedLight.indirectDiffuse *= crownOpen;');
  };
  return material;
}

export class FarTrees extends Mesh<InstancedBufferGeometry, MeshStandardMaterial> {
  private readonly tiles: Tiles;

  /** `toSun` points at the sun. */
  constructor(trees: Field, toSun: Vector3) {
    const tiles = new Tiles(card(), trees);
    super(tiles.geometry, bodies(toSun));
    this.name = 'far-trees';
    this.frustumCulled = false;
    this.matrixAutoUpdate = false;
    this.tiles = tiles;
  }

  /** Draws the trees of the squares in sight. */
  sort(sight: Sight): void {
    this.tiles.update(sight);
  }
}
