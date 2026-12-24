/**
 * Trees seen from afar, two triangles each: a card that faces the eye, on which every pixel looks into the crown for itself. A crown is a cluster of leafy
 * balls (./far-lumps.ts), different for every kind; the ray of the pixel meets the nearest of them, so a crown turns, shades and hides itself as a solid one
 * would, with a ragged edge, and the boughs of ./foliage-tile.ts stand out of it. All of the park beyond the site is drawn this way in one call. Trees with
 * leaves of their own (./leaf-layer.ts) are backed by the same bodies once they are far enough for the leaves to thin out, and the park's are these bodies
 * alone from where a leaf is smaller than a pixel (PARK_LEAVES).
 */
import { BufferAttribute, BufferGeometry, Color, Mesh, MeshStandardMaterial } from 'three';
import type { InstancedBufferGeometry, Vector3 } from 'three';

import { grainTile } from '../model/finish-grain.js';
import { cornered } from './corner-share.js';
import { CROWN_LIGHT, CROWN_REACH } from './crown-light.js';
import { FORM_COUNT, LUMPS, formNumbers, lumps } from './far-lumps.js';
import type { Field } from './fields.js';
import { FOLIAGE_SIDE, FOLIAGE_TILE } from './foliage-tile.js';
import { PARK_LEAVES, STEMS_TO } from './leaf-material.js';
import { OPEN } from './park-kinds.js';
import { PICTURES } from './pictures.js';
import type { Sight } from './sight.js';
import { Tiles } from './tiles.js';

/**
 * A body with leaves before it begins to show at a distance of its own (./crowns-far.ts), bough by bough, and is whole at `full` times that. Behind the leaves
 * it is darker, as a crown's inside is, until they thin out, between `lightFrom` and `lightTo` times that distance.
 */
const BODY = { full: 2.3, lightFrom: 1.6, lightTo: 4, dark: 0.6 } as const;
/** How much larger the card is than the crown's own half breadth and height: sprays stand out of it. */
const CARD = 1.2;

const VARYINGS = /* glsl */ `
varying vec3 vCard;
flat varying vec3 vCentre;
/** Half the crown's breadth, the height of a ball of radius 1, and the crown's turn as a cosine and a sine. */
flat varying vec4 vBody;
/** The kind, the tree's own number, its height, and how much of the light it has behind its leaves. */
flat varying vec4 vLook;
flat varying vec3 vTone;
/** How much of the crown its own leaves still stand for: 1 where no bough of the body shows yet, 0 where all do. */
flat varying float vThin;
varying float vStem;
`;

const VERTEX = /* glsl */ `
bool leafy_ = treeLook.x < 0.;
vec4 form_ = crownForms[int(treeLook.z + .5)];
vCentre = treeAt.xyz + vec3(0., treeAt.w * form_.x, 0.);
vec3 toCrown = vCentre - cameraPosition;
float crownAway = length(toCrown);
float from_ = max(1., treeTone.a);
vThin = leafy_ ? 1. - smoothstep(from_, from_ * ${BODY.full.toFixed(2)}, crownAway) : 0.;
// Leaves stand out of the body behind them; where they are gone it fills the whole crown.
float full_ = leafy_ && from_ < ${(PARK_LEAVES.from / 2).toFixed(1)} ? mix(.86, 1., smoothstep(${PARK_LEAVES.from.toFixed(1)}, ${PARK_LEAVES.to.toFixed(1)}, crownAway)) : 1.;
vec3 look_ = toCrown / crownAway;
vec3 right_ = normalize(vec3(-look_.z, 0., look_.x) + vec3(1e-4, 0., 0.));
vec3 up_ = cross(right_, look_);
vec2 half_ = vec2(abs(treeLook.x), treeAt.w * form_.y) * full_;
float rise = ${CARD.toFixed(2)} * sqrt(half_.x * half_.x * dot(up_.xz, up_.xz) + half_.y * half_.y * up_.y * up_.y);
// A tree with leaves stands on a stem of its own as far as those are drawn; beyond that, and for the others, the card draws one down to the ground.
bool post_ = !leafy_ || crownAway > ${STEMS_TO.toFixed(1)};
float fall = post_ ? max(rise, treeAt.w * form_.x * up_.y) : rise;
vec3 transformed = vCentre + right_ * position.x * half_.x * ${CARD.toFixed(2)} + up_ * (position.y > 0. ? rise : -fall);
if (vThin >= 1.) transformed = vec3(0., -1e5, 0.);
vCard = transformed;
// The card stands in the middle of the crown, but hides what a crown would: the limbs before its middle too.
float crownFront = 1. - .85 * half_.x * (leafy_ ? smoothstep(60., 120., crownAway) : 1.) / crownAway;
vStem = post_ ? position.x * half_.x * ${CARD.toFixed(2)} : 1e3;
vBody = vec4(half_.x, half_.y / form_.z, cos(treeLook.y * 6.2832), sin(treeLook.y * 6.2832));
vLook = vec4(treeLook.z, treeLook.w, treeAt.w, leafy_ ? mix(${BODY.dark.toFixed(2)}, 1., smoothstep(from_ * ${BODY.lightFrom.toFixed(2)}, from_ * ${BODY.lightTo.toFixed(2)}, crownAway)) : 1.);
vTone = treeTone.rgb;
`;

const PARS = /* glsl */ `
${VARYINGS}
${CROWN_REACH}
uniform vec4 crownLumps[${String(LUMPS * FORM_COUNT)}];
uniform vec4 crownForms[${String(FORM_COUNT)}];
uniform sampler2D canopyGrain;
uniform sampler2D canopyLeaves;
uniform vec3 toSun;
/** The grain at p, metres, laid on from the sides that \`lay\` weighs: 256 texels to a repeat of 1 / \`often\` (src/model/finish-grain.ts). */
vec4 canopy(vec3 p, vec3 lay, float often, float level) {
  p *= often;
  level += log2(256. * often);
  vec4 sum = vec4(0.);
  float held = 0.;
  if (lay.x > .06) { sum += lay.x * textureLod(canopyGrain, p.zy, level); held += lay.x; }
  if (lay.y > .06) { sum += lay.y * textureLod(canopyGrain, p.xz, level); held += lay.y; }
  if (lay.z > .06) { sum += lay.z * textureLod(canopyGrain, p.xy, level); held += lay.z; }
  return sum / held;
}
/** The boughs' tile from one side: 0 along X, 1 from above, 2 along Z. */
vec4 canopyLeaf(vec3 p, int side, float level) {
  p /= ${FOLIAGE_TILE.toFixed(1)};
  return textureLod(canopyLeaves, side == 0 ? p.zy : side == 1 ? p.xz + .31 : p.xy + .67, level + ${Math.log2(FOLIAGE_SIDE / FOLIAGE_TILE).toFixed(2)});
}
/** The side a direction runs along most. */
int canopySide(vec3 d) { d = abs(d); return d.x > max(d.y, d.z) ? 0 : d.y > d.z ? 1 : 2; }
/**
 * Where on the boughs' tile a point of a ball lies, metres: laid flat over its crown, and wound round its flanks a whole number of times, so that no bough is
 * drawn out down a slope. n is the ball's own normal there, r its radius; along and down are then the tile's two sides on the ball.
 */
vec2 canopyWrap(vec3 n, float r, out vec3 along, out vec3 down) {
  if (n.y > .84) {
    along = vec3(1., 0., 0.); down = vec3(0., 0., 1.);
    return n.xz * r * 1.08;
  }
  float flat_ = max(1e-3, length(n.xz)), round_ = 6.2832 * r * .86, times = max(1., floor(round_ / ${FOLIAGE_TILE.toFixed(1)} + .5));
  along = vec3(-n.z, 0., n.x) / flat_;
  down = vec3(n.x * n.y, -flat_ * flat_, n.z * n.y) / flat_;
  return vec2(atan(n.z, n.x) / 6.2832 * times * ${FOLIAGE_TILE.toFixed(1)}, acos(clamp(n.y, -1., 1.)) * r);
}
/** The boughs' tile at a point of it, metres. */
vec4 canopyBoughs(vec2 p, float level) { return textureLod(canopyLeaves, p / ${FOLIAGE_TILE.toFixed(1)}, level + ${Math.log2(FOLIAGE_SIDE / FOLIAGE_TILE).toFixed(2)}); }
`;

const FRAGMENT = /* glsl */ `
vec3 crownSize = vBody.xyx;
float tall = crownForms[int(vLook.x + .5)].z;
mat2 turned = mat2(vBody.z, -vBody.w, vBody.w, vBody.z);
vec3 rayDir = normalize(vCard - cameraPosition);
vec3 o = (vCard - vCentre) / crownSize, e = rayDir / crownSize, s = toSun / crownSize;
o.xz = turned * o.xz; e.xz = turned * e.xz; s.xz = turned * s.xz;
e = normalize(e); s = normalize(s);
// Metres to a pixel, and the same as a share of the crown's radius.
float pixel = .75 * length(fwidth(vCard));
float grainOf = max(1e-3, pixel / vBody.x);
float level = log2(max(1e-3, pixel));
int first = int(vLook.x + .5) * ${String(LUMPS)};
float near_ = 1e9, cover = -1.;
vec3 n = vec3(0., 1., 0.);
float ball = 0., ballSize = 1.;
for (int k = 0; k < ${String(LUMPS)}; k++) {
  vec3 c = o - crownLumps[first + k].xyz;
  float along = dot(c, e);
  cover = max(cover, crownLumps[first + k].w - sqrt(max(0., dot(c, c) - along * along)));
}
if (cover > -.2) {
  // Boughs and sprays break the outline up, with sky between them: they are laid across the pixel's view of the crown, and gone where a pixel holds a whole bough.
  vec3 across = pow(abs(rayDir), vec3(8.));
  across /= across.x + across.y + across.z;
  vec3 edgeAt = vCard + vLook.yxy * vec3(31., 0., 17.);
  float fray = .32 * (canopy(edgeAt, across, .13, level).r - .5) + .15 * (canopyLeaf(edgeAt, canopySide(rayDir), level).a - .5) + .1 * (canopy(edgeAt.zxy, across.zxy, .8, level).r - .5);
  fray *= clamp(1.5 - 8. * grainOf, 0., 1.);
  cover = -1.;
  for (int k = 0; k < ${String(LUMPS)}; k++) {
    vec4 l = crownLumps[first + k];
    vec3 c = o - l.xyz;
    float along = dot(c, e);
    float d2 = max(0., dot(c, c) - along * along);
    // No two trees of a kind have the same boughs.
    float r = l.w * (.88 + .24 * fract(vLook.y * 7.3 + float(k) * .618)) + fray;
    cover = max(cover, r - sqrt(d2));
    if (r * r <= d2 || r <= 0.) continue;
    float t = -along - sqrt(r * r - d2);
    if (t < near_) { near_ = t; n = (c + t * e) / r; ball = float(k); ballSize = r; }
  }
}
float crownAlpha = clamp(cover / grainOf + .5, 0., 1.);
vec3 crownN;
float crownLit = 1., crownOpen = 1.;
if (crownAlpha > 0. && near_ < 1e8) {
  vec3 p = o + near_ * e;
  float shadow = 0.;
  for (int k = 0; k < ${String(LUMPS)}; k++) {
    vec4 l = crownLumps[first + k];
    vec3 c = p - l.xyz;
    float along = dot(c, s);
    shadow = max(shadow, smoothstep(-.03, .2, l.w - length(c - along * s)) * smoothstep(.02, .2, -along));
  }
  vec3 hull = p / vec3(1., tall, 1.);
  p.xz = p.xz * turned; n.xz = n.xz * turned;
  vec3 metres = p * crownSize;
  crownN = normalize(n / crownSize);
  // The card stands in the middle of the crown; the light is that before the ball the ray met.
  crownReach = vCentre + 1.1 * metres + 1.2 * crownN - vCard;
  float fine = clamp(1.4 - 9. * grainOf, 0., 1.);
  // Each ball wears another part of the tile. The boughs on it stand up to 14 cm out, so the ray goes on between them.
  vec3 along, down;
  vec2 at = canopyWrap(n, ballSize * vBody.x, along, down) + vec2(3.7, 5.9) * ball + vLook.yy * 40.;
  float low = canopyBoughs(at, max(level + 2., -1.)).a;
  vec4 leaf = canopyBoughs(at + vec2(dot(rayDir, along), dot(rayDir, down)) * .14 * (1. - low) * fine / max(.7, -dot(rayDir, crownN)), level - .5);
  // Sprays about 20 cm across catch the light one by one, which reads as a grain at a distance.
  float spark = textureLod(canopyGrain, at * .019, level + 2.3).b;
  leaf = mix(vec4(.5, .5, .5, .52), leaf, fine);
  vec3 lay = pow(abs(crownN), vec3(8.));
  vec4 broad = canopy(metres + vLook.yxy * 23., lay / (lay.x + lay.y + lay.z), .07, level);
  vec2 lean = (leaf.gb - .5) * 2.;
  crownN = normalize(crownN + .75 * (lean.x * along + lean.y * down) + (broad.rab - .5) * .9);
  // Leaves pass some of the sun on, so a crown's far side is dimmer, not dark, and least so from below, where the eye has the leaves against the light.
  crownN = normalize(crownN + (.3 + .7 * smoothstep(-.05, .45, rayDir.y)) * toSun);
  float bough = mix(.5, leaf.r, .7) * (.36 + 1.28 * spark);
  float gap = smoothstep(.1, .6, mix(leaf.a, low, .6) + .45 * (spark - .5));
  // The sky and the limbs show through a tree half in leaf.
  if (first == ${String(OPEN * LUMPS)}) crownAlpha *= mix(1., smoothstep(.36, .6, leaf.a + .5 * (broad.b - .5)), fine);
  // Before its own leaves are gone a crown thickens bough by bough, those that stand out farthest first.
  if (vThin > 0.) crownAlpha *= smoothstep(1.2 * vThin - .16, 1.2 * vThin, leaf.a + .3 * broad.b);
  crownLit = (1. - .8 * shadow) * mix(.3, 1., smoothstep(-.6, .45, hull.y)) * mix(.45, 1., gap) * (.44 + .7 * bough);
  crownOpen = (.24 + .66 * smoothstep(-.8, .8, hull.y)) * mix(.4, 1.05, smoothstep(.5, .98, length(hull))) * mix(.5, 1., gap) * (.46 + .66 * bough);
  // The new leaves at a bough's end are yellower than those within it.
  diffuseColor.rgb = vTone * mix(vec3(.72, .8, .9), vec3(1.2, 1.18, .9), clamp(bough + .8 * (broad.a - .5), 0., 1.)) * (.86 + .56 * (broad.r - .25)) * vLook.w;
} else {
  // The stem, from the crown down to the ground: round, no two as thick, spreading at the foot, and in the crown's shade, the deeper the higher.
  float below = (vCentre.y - vCard.y) / (crownForms[int(vLook.x + .5)].x * vLook.z);
  float half_ = vLook.z * (.0088 + .006 * vLook.y) * (.8 + .35 * below + .5 * smoothstep(.9, 1., below));
  float stem = half_ > .06 && below > 0. ? clamp((half_ - abs(vStem)) / max(1e-3, fwidth(vStem)) + .5, 0., 1.) : 0.;
  crownAlpha = stem;
  float round_ = clamp(vStem / half_, -1., 1.);
  crownN = normalize(vec3(-rayDir.z, 0., rayDir.x) * round_ - vec3(rayDir.x, -.05, rayDir.z) * sqrt(1.02 - round_ * round_));
  crownLit = mix(.08, .28, smoothstep(.35, .9, below)); crownOpen = mix(.25, .6, smoothstep(.3, .9, below));
  diffuseColor.rgb = vec3(.15, .124, .097) * (.75 + .5 * fract(vLook.y * 5.7));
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
  cornered(material);
  material.customProgramCacheKey = () => 'met-far-trees';
  material.onBeforeCompile = (shader) => {
    shader.uniforms['crownLumps'] = { value: lumps() };
    shader.uniforms['crownForms'] = { value: formNumbers() };
    shader.uniforms['canopyGrain'] = { value: grainTile() };
    shader.uniforms['canopyLeaves'] = { value: PICTURES.foliage.texture };
    shader.uniforms['toSun'] = { value: toSun.clone().normalize() };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec4 treeAt;\nattribute vec4 treeLook;\nattribute vec4 treeTone;\nuniform vec4 crownForms[${String(FORM_COUNT)}];\n${VARYINGS}`)
      .replace('#include <begin_vertex>', VERTEX)
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 crownFore = projectionMatrix * vec4(mvPosition.xyz * crownFront, 1.);\ngl_Position.z = crownFore.z / crownFore.w * gl_Position.w;');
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
