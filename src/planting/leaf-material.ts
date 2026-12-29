/**
 * How leaves take the light. One material draws every spray, twig and tuft of the planting layer from the leaf atlas (./leaf-atlas.ts): three.js's own
 * standard surface, so any light the page adds reaches it, with four things of a leaf's added:
 *   its cut outline, kept crisp near by and as dense far away; a blade that turns its own way inside a crown that faces the sky; the light that comes
 *   through a blade when the sun is behind it, yellower than the light off its face; and the dark inside a crown, where little sky reaches.
 * Far trees draw fewer, larger cards (`KEEP`) with smaller leaves on them, each tree by its own distance, so nothing jumps as a visitor walks up.
 */
import { Color, DoubleSide, MeshStandardMaterial, Vector2, Vector4 } from 'three';
import type { IUniform } from 'three';

import { cornered } from './corner-share.js';
import { CROWN_LIGHT, CROWN_REACH } from './crown-light.js';
import { FAR_CELL } from './leaf-atlas.js';
import { PICTURES } from './pictures.js';

/** Cards thin out past `full` metres, their number falling with distance to this power, and grow to at most `most` times their size. */
export const KEEP = { full: 17.9, power: 1.15, least: 0.07, most: 2.6 } as const;

/** How a plant's cards thin out where not as `KEEP` says: as if it stood `nearer` times nearer, and their number to a power of its own. */
export interface Thinning {
  readonly nearer: number;
  readonly power: number;
}

/** The share of a tree's cards drawn from `away` metres. */
export const keepAt = (away: number, power: number = KEEP.power): number => Math.max(KEEP.least, Math.min(1, (KEEP.full / Math.max(1, away)) ** power));

/** The park's crowns lose their cards between these distances, metres: farther off a leaf is about a pixel and the bodies of ./far-trees.ts stand alone. */
export const PARK_LEAVES = { from: 72, to: 112 } as const;
/** Stems outside the model are drawn to this distance from the eye, metres; farther off a crown's body draws its own (./far-trees.ts). */
export const STEMS_TO = 260;

/** Fine wood tapers away by this distance, metres. The open park tree needs its branches until just before the third draw takes over. */
export const TWIGS_TO = 30;
export const OPEN_TWIGS_TO = 56;

/** What every leaf material reads: the moment, for the wind. */
export interface LeafClock {
  readonly time: IUniform<number>;
}

const VERTEX_PARS = /* glsl */ `
attribute vec3 anchor;
attribute vec4 tone;
attribute vec4 tint;
uniform float leafTime;
uniform vec2 leafThins;
uniform float leafThin;
uniform vec2 leafEnds;
varying vec2 vLeafUv;
varying vec3 vLeafTint;
varying vec4 vLeafTone;
${FAR_CELL}`;

/** Between these distances the cards change over, one by one, from a spray to a clump of smaller ones, metres. */
const CLUMP_FROM = 48;
const CLUMP_AT = 85;

/** Moves each card for its tree's distance and the wind. An instance's scale is its height's; its matrix places its foot. */
const VERTEX_BEGIN = /* glsl */ `
vec3 transformed = vec3(position);
#ifdef USE_INSTANCING
  vec3 leafRoot = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz;
#else
  vec3 leafRoot = modelMatrix[3].xyz;
#endif
float leafAway = distance(cameraPosition, leafRoot);
float leafKeep = clamp(pow(${KEEP.full.toFixed(1)} / max(1., leafAway * leafThins.x), leafThins.y), ${KEEP.least.toFixed(3)}, 1.);
// Thin even the last rank gradually as the camera leaves the full crown. Enlarge the survivors only as the others shrink.
float leafFull = smoothstep(.86, 1., leafKeep);
float leafRank = tone.x - .14 * leafFull;
float leafScale = min(${KEEP.most.toFixed(2)}, inversesqrt(mix(leafKeep, 1., leafFull)));
float leafGrow = leafScale * (1. - smoothstep(leafKeep * .86, leafKeep * 1.0001, leafRank));
leafGrow *= 1. - smoothstep(leafEnds.x, leafEnds.y, leafAway + 12. * tone.z);
// Each twig ring is anchored at its centre. Narrow the wood without shortening the branch.
float twigEnd = mix(${TWIGS_TO.toFixed(1)}, ${OPEN_TWIGS_TO.toFixed(1)}, tone.x);
leafGrow = mix(leafGrow, 1. - smoothstep(.8 * twigEnd, twigEnd, leafAway), step(.5, tone.w));
transformed = anchor + (transformed - anchor) * leafGrow;
// A light breeze: whole boughs lean a little, each spray flutters on its own, a stiff thick leaf hardly.
vec3 leafGust = sin(leafTime * vec3(.9, 1.3, 1.1) + leafRoot.xzx * .13 + anchor.yxz * .35);
transformed += (leafGust * .012 * anchor.y * .12 + .02 * (.25 + .75 * leafThin) * sin(leafTime * 4.1 + tone.z * 40.) * normal * (1. - tone.w)) * min(1., leafTime);
vLeafUv = leafAway * leafThins.x > mix(${CLUMP_FROM.toFixed(1)}, ${CLUMP_AT.toFixed(1)}, tone.z) && tone.w < .5 ? farCell(uv) : uv;
vLeafTint = tint.rgb * tint.rgb;
vLeafTone = vec4(tone.y, tone.w, leafAway, tone.z);
`;

const FRAGMENT_PARS = /* glsl */ `
${CROWN_REACH}
uniform sampler2D leafAtlas;
uniform vec4 leafDown;
uniform float leafThin;
uniform float leafSmall;
uniform float leafOwn;
/** How much of the sun's glint the blades' skin sends back, and how far a blade near by is lit as its crown is and not as it lies itself, 0 to 1. */
uniform vec2 leafSkin;
varying vec2 vLeafUv;
varying vec3 vLeafTint;
varying vec4 vLeafTone;
vec4 leafTexel;
float leafWood;
float leafUnder;
vec3 leafThrough;
`;

const FRAGMENT_MAP = /* glsl */ `
leafTexel = texture2D(leafAtlas, vLeafUv, -.5);
leafWood = max(vLeafTone.y, 1. - smoothstep(.09, .16, leafTexel.b));
// The atlas's smaller copies cover as much of a cell as the full one, to within a fiftieth (measured), so a far spray stays as open as a near one.
diffuseColor.a = mix(leafTexel.a, 1., step(.5, vLeafTone.y));
// A spray seen along its own plane is a stack of streaks, which no real one is: near by, where that shows, it thins away.
float leafTurned = abs(dot(normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), normalize(vViewPosition)));
diffuseColor.a *= mix(1., smoothstep(.06, .34, leafTurned), (1. - step(.5, vLeafTone.y)) * smoothstep(34., 20., vLeafTone.z));
vec3 leafFace = vLeafTint * (.4 + 1.05 * leafTexel.b);
// A blade's underside is paler and has no gloss.
leafUnder = gl_FrontFacing ? 0. : 1. - leafWood;
leafFace = mix(leafFace, mix(leafFace * .85 + .025, leafDown.rgb * (.55 + .8 * leafTexel.b), leafDown.a * step(.55, vLeafTone.w)), leafUnder);
diffuseColor.rgb *= mix(leafFace, vec3(.15, .122, .094), leafWood);
// What a blade lets through: as much green as it sends back, less blue.
leafThrough = leafThin * vLeafTint * vec3(1.1, 1.05, .5) * (.4 + 1.05 * leafTexel.b) * (1. - leafWood);
#ifdef USE_COLOR
  leafThrough *= mix(vec3(1.), vColor.rgb, leafOwn);
#endif
`;

/** A plant's tint. Where it is the whole of the leaves' colour, the twigs and limbs between them keep their bark's. */
const FRAGMENT_TINT = /* glsl */ `
#ifdef USE_COLOR
  diffuseColor.rgb *= mix(vColor.rgb, vec3(1.), leafOwn * leafWood);
#endif
`;

/** The blade's own facing, bent toward the crown's outside, and seen from the side the eye is on. */
const FRAGMENT_NORMAL = /* glsl */ `
float faceDirection = gl_FrontFacing ? 1. : -1.;
vec3 leafCrown = normalize(vNormal);
vec3 leafQ0 = dFdx(vViewPosition);
vec3 leafQ1 = dFdy(vViewPosition);
vec2 leafS0 = dFdx(vLeafUv);
vec2 leafS1 = dFdy(vLeafUv);
vec3 leafFlat = normalize(cross(leafQ0, leafQ1));
vec3 leafT = -(leafQ0 * leafS1.y - leafQ1 * leafS0.y);
vec3 leafB = -(leafQ1 * leafS0.x - leafQ0 * leafS1.x);
float leafArea = leafS0.x * leafS1.y - leafS1.x * leafS0.y;
float leafSpan = inversesqrt(max(max(dot(leafT, leafT), dot(leafB, leafB)), 1e-20)) * (leafArea < 0. ? -1. : 1.);
vec2 leafTilt = (leafTexel.rg * 2. - 1.) * 1.15;
// Far off, a card stands for many sprays that face every way: the crown shades it, and only its own leaves' tilts are left of it.
vec3 leafLies = mix(leafFlat, leafCrown, mix(leafSkin.y, .9, smoothstep(20., 90., vLeafTone.z)));
vec3 normal = normalize(leafLies + (leafT * leafTilt.x + leafB * leafTilt.y) * leafSpan * .6);
if (vLeafTone.y > .5) normal = leafCrown;
vec3 nonPerturbedNormal = normal;
// Out of the crown: the deeper the leaf, the farther.
crownReach = transformNormalByInverseViewMatrix(leafCrown, viewMatrix) * (1.2 + 2.6 * (1. - vLeafTone.x)) / (leafSmall * leafSmall);
`;

/** The sun on a leaf: off its face when the eye and the sun are on one side, through it when the blade is between them. */
const FRAGMENT_LIGHT = /* glsl */ `
void RE_Direct_Leaf(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
  RE_Direct_Physical(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
  float turned = -dot(geometryNormal, directLight.direction);
  float against = pow(saturate(dot(geometryViewDir, -directLight.direction)), 3.);
  float share = saturate(turned * .75 + .3) * (.75 + .9 * against);
  vec3 behind = directLight.color;
  #if defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_PCF ) && NUM_DIR_LIGHT_SHADOWS >= 3
    // The page's sun leaves out the shadows of surfaces turned from it; a leaf lets that light through, so it asks for them itself.
    if (receiveShadow && turned >= 0.) behind *= sunShare();
  #endif
  reflectedLight.directDiffuse += behind * leafThrough * RECIPROCAL_PI * share;
}
#undef RE_Direct
#define RE_Direct RE_Direct_Leaf
`;

/** Leaves pass and send on enough light that no crown is black inside: green light from the blades around makes up for part of the sky they hide. */
const FRAGMENT_SKY = /* glsl */ `
#include <lights_fragment_end>
reflectedLight.indirectDiffuse *= mix(vec3(.2 + .8 * vLeafTone.x), vec3(.42, .5, .2) + 1.35 * vLeafTone.x, 1. - leafWood);
#if NUM_DIR_LIGHTS > 0
  // Some of the sun goes on from blade to blade, however deep.
  reflectedLight.indirectDiffuse += directionalLights[0].color * RECIPROCAL_PI * vec3(.018, .026, .008) * material.diffuseColor * (1. - .5 * leafWood);
#endif
reflectedLight.indirectSpecular *= vLeafTone.x * vLeafTone.x * (1. - .8 * leafUnder);
// Veins and dust break the sun's glint up, and a blade's underside has none.
reflectedLight.directSpecular *= leafSkin.x * vLeafTone.x * (1. - .9 * leafUnder);
`;

export interface LeafSurface {
  /** The atlas's name for the page's list of materials. */
  readonly name: string;
  /** How rough the blades' skin is near by; every leaf dulls with distance, where many blades share a pixel. */
  readonly rough: number;
  /** The colour of the blades' undersides, linear, where it is not a paler green: a magnolia's are brown with down. */
  readonly under?: readonly [number, number, number];
  /** How much light comes through a blade: 1 for a thin leaf. */
  readonly thin?: number;
  /** Whether a plant's tint is the whole of its colour, as the park's are, so that the light through its leaves takes it on too. */
  readonly own?: boolean;
  /** How much of the sun's glint comes off a blade: .38 where nothing is said, all but all of it off a waxed one. */
  readonly gloss?: number;
  /** How far a blade near by is lit as its crown is and not as it lies itself, 0 to 1: for cards of many leaves about .42, less for single ones. */
  readonly crowned?: number;
  /** How many times nearer than a tree's these leaves thin out: more than 1 for small sprays. */
  readonly small?: number;
  /** How the cards thin out, where not as every tree's do. */
  readonly thins?: Thinning;
  /** Between which distances from the eye the cards go, metres; they stay where nothing is said. */
  readonly ends?: { readonly from: number; readonly to: number };
}

/** A material for the crown meshes of ./crown.ts. */
export function leafMaterial(surface: LeafSurface, clock: LeafClock): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name: surface.name, color: new Color(1, 1, 1), roughness: surface.rough, metalness: 0, side: DoubleSide, alphaTest: 0.46 });
  cornered(material);
  material.userData['castShadow'] = false;
  material.customProgramCacheKey = () => 'met-leaf';
  material.onBeforeCompile = (shader) => {
    shader.uniforms['leafAtlas'] = { value: PICTURES.atlas.texture };
    shader.uniforms['leafTime'] = clock.time;
    shader.uniforms['leafDown'] = { value: new Vector4(...(surface.under ?? [0, 0, 0]), surface.under ? 1 : 0) };
    shader.uniforms['leafThin'] = { value: surface.thin ?? 1 };
    shader.uniforms['leafOwn'] = { value: surface.own === true ? 1 : 0 };
    shader.uniforms['leafSkin'] = { value: new Vector2(surface.gloss ?? 0.38, surface.crowned ?? 0.42) };
    shader.uniforms['leafSmall'] = { value: surface.small ?? 1 };
    shader.uniforms['leafThins'] = { value: new Vector2((surface.small ?? 1) / (surface.thins?.nearer ?? 1), surface.thins?.power ?? KEEP.power) };
    shader.uniforms['leafEnds'] = { value: new Vector2(surface.ends?.from ?? 1e6, surface.ends?.to ?? 2e6) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX_PARS}`)
      .replace('#include <begin_vertex>', VERTEX_BEGIN);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAGMENT_PARS}`)
      .replace('#include <map_fragment>', FRAGMENT_MAP)
      .replace('#include <color_fragment>', FRAGMENT_TINT)
      .replace('#include <normal_fragment_begin>', FRAGMENT_NORMAL)
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${CROWN_LIGHT}\n${FRAGMENT_LIGHT}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .95, max(max(leafWood, .8 * leafUnder), smoothstep(12., 80., vLeafTone.z) * .7));')
      .replace('#include <lights_fragment_end>', FRAGMENT_SKY);
  };
  return material;
}
