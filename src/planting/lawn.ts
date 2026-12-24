/**
 * Grass blades on the site's lawns near the eye: tufts cut from the leaf atlas, standing on the lawn's own mesh and coloured by the same rules as the skin
 * under them (./land-material.ts), so that they melt into it where they end. They thin out by rings, each finer one ending nearer, and grow neither on a way,
 * nor on worn earth, nor farther from the ground than an eye that walks. Every tuft is worked out in the shader from its cell's number, so a lawn is the same
 * from wherever it is seen; the program only picks the blocks of cells in sight.
 */
import { BufferAttribute, DataTexture, DoubleSide, FloatType, InstancedBufferAttribute, InstancedBufferGeometry, LOD, Mesh, MeshStandardMaterial, NearestFilter, RedFormat, Sphere, Vector3 } from 'three';
import type { Camera, IUniform } from 'three';

import { grainTile } from '../model/finish-grain.js';
import { cornered } from './corner-share.js';
import { LAND_PARS, LAND_SHADE, landUniforms } from './land-material.js';
import { DEEP, FROM_X, FROM_Z, NONE, WIDE } from './lawn-levels.js';
import { ATLAS_SIZE, cellUv } from './leaf-atlas.js';
import type { LeafClock } from './leaf-material.js';
import { PICTURES } from './pictures.js';
import type { Sight } from './sight.js';

/** A block is this many tufts a side. */
const SLOTS = 8;
/** Rings of tufts, finest first: one tuft to a cell this wide, out to this far from the eye, metres. */
const RINGS: readonly (readonly [cell: number, reach: number])[] = [[0.06, 3.4], [0.085, 6.5], [0.16, 12]];
/** An eye higher than this over the lawn sees none of them. */
const EYE_TO = 9;

/** Each tuft shows this share of the drawn cell's width, from a place of its own, so that its blades keep their proportions. */
const SHARE = 0.7;

const VARYINGS = /* glsl */ `
varying vec2 vTuftUv;
varying vec3 vTuftTint;
varying float vTuftUp;
varying float vTuftLit;
`;

const VERTEX_PARS = /* glsl */ `
attribute vec4 tuft;
attribute vec4 block;
uniform sampler2D lawnLevels;
uniform float lawnTime;
${VARYINGS}
vec3 lawnHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
float lawnLevel(vec2 at) {
  vec2 g = at - vec2(${FROM_X.toFixed(1)}, ${FROM_Z.toFixed(1)});
  ivec2 c = ivec2(floor(g));
  if (c.x < 0 || c.y < 0 || c.x >= ${String(WIDE - 1)} || c.y >= ${String(DEEP - 1)}) return ${NONE.toFixed(1)};
  vec4 y = vec4(texelFetch(lawnLevels, c, 0).r, texelFetch(lawnLevels, c + ivec2(1, 0), 0).r, texelFetch(lawnLevels, c + ivec2(0, 1), 0).r, texelFetch(lawnLevels, c + ivec2(1, 1), 0).r);
  if (min(min(y.x, y.y), min(y.z, y.w)) < ${(NONE + 1).toFixed(1)}) return ${NONE.toFixed(1)};
  vec2 f = fract(g);
  return mix(mix(y.x, y.y, f.x), mix(y.z, y.w, f.x), f.y);
}
`;

const VERTEX = /* glsl */ `
vec2 tuftId = block.xy + tuft.xy;
vec3 tuftA = lawnHash(tuftId + block.z * 613.), tuftB = lawnHash(tuftId.yx + block.z * 271. + 17.);
vec2 tuftAt = (tuftId + .06 + .88 * tuftA.xy) * block.z;
float tuftLevel = lawnLevel(tuftAt);
float tuftAway = distance(cameraPosition, vec3(tuftAt.x, tuftLevel, tuftAt.y));
vec4 tuftLand = landAt(tuftAt);
vTuftTint = landGrass(vec3(tuftAt.x, tuftLevel, tuftAt.y), tuftLand, tuftAway) * mix(vec3(1.), vec3(1.35, 1.08, .8), .8 * (tuftB.y - .5));
float tuftGrown = step(${(NONE + 1).toFixed(1)}, tuftLevel) * (1. - smoothstep(.6, 1., tuftAway / block.w)) * (1. - smoothstep(.25, .7, landBare)) * smoothstep(-.02, -.2, tuftLand.r);
// Taller where feet and mowers do not reach: against stems and in the shade.
float tuftTall = (.034 + .03 * tuftA.z + .022 * landLush) * (1. + .6 * smoothstep(.75, 1., tuftLand.b)) * tuftGrown;
float tuftTurn = 6.2832 * tuftB.x;
vec3 tuftSide = vec3(cos(tuftTurn), 0., sin(tuftTurn));
vec3 tuftUp = normalize(vec3(tuftB.y - .5, .75, tuftB.z - .5));
tuftUp.xz += .1 * sin(lawnTime * 1.7 + tuftAt * .9 + 5. * tuftA.xy) * min(1., lawnTime);
vec3 transformed = vec3(tuftAt.x, tuftLevel - .004, tuftAt.y);
if (tuftGrown > .02) transformed += (tuftSide * tuft.z * ${(0.5 * SHARE).toFixed(3)} + tuftUp * tuft.w) * tuftTall;
vTuftUp = tuft.w;
vTuftLit = landShade(vec3(tuftAt.x, tuftLevel, tuftAt.y));
`;

const FRAGMENT = /* glsl */ `
vec4 tuftTexel = texture2D(leafAtlas, vTuftUv);
vec2 tuftDx = dFdx(vTuftUv) * ${ATLAS_SIZE}, tuftDy = dFdy(vTuftUv) * ${ATLAS_SIZE};
diffuseColor.a = tuftTexel.a * (1. + .1 * max(0., .5 * log2(max(dot(tuftDx, tuftDx), dot(tuftDy, tuftDy)))));
// Dark at the root, where the blades stand in each other's shade; as light toward the tip as the topmost blades of the lawn under them. A pixel that a
// blade only grazes is worked out from beyond its ends.
diffuseColor.rgb = vTuftTint * (.45 + 1.05 * tuftTexel.b) * mix(.75, 1.9, clamp(vTuftUp, 0., 1.));
`;

/** One block of tufts, two triangles each; the instances are the blocks in sight. */
function blocks(most: number): InstancedBufferGeometry {
  const g = new InstancedBufferGeometry();
  const count = SLOTS * SLOTS;
  const tuft = new Float32Array(count * 16);
  const normal = new Float32Array(count * 12);
  const uv = new Float32Array(count * 8);
  const index = new Uint16Array(count * 6);
  const cell = cellUv('grass');
  for (let k = 0; k < count; k += 1) {
    const [i, j] = [k % SLOTS, Math.floor(k / SLOTS)];
    const from = (1 - SHARE) * ((k * 0.618034) % 1);
    [[-1, 0], [1, 0], [1, 1], [-1, 1]].forEach(([u = 0, v = 0], c) => {
      const at = 4 * k + c;
      tuft.set([i, j, u, v], 4 * at);
      normal.set([0, 1, 0], 3 * at);
      uv.set([cell.u + cell.w * (from + 0.5 * SHARE * (u + 1)), cell.v + cell.h * v], 2 * at);
    });
    index.set([4 * k, 4 * k + 1, 4 * k + 2, 4 * k, 4 * k + 2, 4 * k + 3], 6 * k);
  }
  g.setAttribute('position', new BufferAttribute(normal, 3));
  g.setAttribute('normal', new BufferAttribute(normal, 3));
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  g.setAttribute('tuft', new BufferAttribute(tuft, 4));
  g.setAttribute('block', new InstancedBufferAttribute(new Float32Array(most * 4), 4));
  g.setIndex(new BufferAttribute(index, 1));
  g.boundingSphere = new Sphere(new Vector3(), 1e5);
  g.instanceCount = 0;
  return g;
}

function bladeMaterial(levels: DataTexture, clock: LeafClock): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name: 'lawn-blades', color: 0xffffff, roughness: 0.75, metalness: 0, side: DoubleSide, alphaTest: 0.42 });
  cornered(material);
  material.customProgramCacheKey = () => 'met-lawn-blades';
  material.onBeforeCompile = (shader) => {
    const uniforms: Record<string, IUniform> = shader.uniforms;
    uniforms['lawnLevels'] = { value: levels };
    uniforms['lawnTime'] = clock.time;
    Object.assign(uniforms, landUniforms());
    uniforms['landGrain'] = { value: grainTile() };
    uniforms['leafAtlas'] = { value: PICTURES.atlas.texture };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${LAND_PARS}${LAND_SHADE}${VERTEX_PARS}`)
      .replace('#include <begin_vertex>', `${VERTEX}\nvTuftUv = uv;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D leafAtlas;\n${VARYINGS}`)
      .replace('#include <map_fragment>', FRAGMENT)
      // A lawn takes the light as a whole, whichever way its blades happen to face.
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.;\nvec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= .3; material.specularColorBlended *= .3; material.specularF90 = .2;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= vTuftLit;\nreflectedLight.directSpecular *= vTuftLit;');
  };
  return material;
}

export class Lawn extends LOD {
  private readonly sight: Sight;
  private readonly ground: Float32Array;
  private readonly mesh: Mesh<InstancedBufferGeometry, MeshStandardMaterial>;
  private sorted = -1;

  /** `levels` are the lawns' own (./lawn-levels.ts). */
  constructor(sight: Sight, clock: LeafClock, levels: Float32Array<ArrayBuffer>) {
    super();
    this.name = 'lawn';
    this.sight = sight;
    this.ground = levels;
    const texture = new DataTexture(levels, WIDE, DEEP, RedFormat, FloatType);
    texture.name = 'lawn-levels';
    texture.minFilter = texture.magFilter = NearestFilter;
    texture.needsUpdate = true;
    const most = RINGS.reduce((n, [cell, reach]) => n + (2 * Math.ceil(reach / (cell * SLOTS)) + 2) ** 2, 0);
    this.mesh = new Mesh(blocks(most), bladeMaterial(texture, clock));
    this.mesh.name = 'lawn-blades';
    this.mesh.frustumCulled = false;
    this.mesh.matrixAutoUpdate = false;
    this.mesh.receiveShadow = true;
    this.add(this.mesh);
  }

  /** Whether the last picture shows any blade. */
  get stirs(): boolean {
    return this.mesh.visible;
  }

  /** The lawn's level at a point, or `NONE`. */
  private level(x: number, z: number): number {
    const [i, j] = [Math.round(x - FROM_X), Math.round(z - FROM_Z)];
    return i < 0 || j < 0 || i >= WIDE || j >= DEEP ? NONE : (this.ground[j * WIDE + i] ?? NONE);
  }

  override update(camera: Camera): void {
    const { sight, mesh } = this;
    const turn = sight.look(camera);
    if (turn === this.sorted) return;
    this.sorted = turn;
    const { eye } = sight;
    const list = mesh.geometry.getAttribute('block') as InstancedBufferAttribute;
    const into = list.array as Float32Array;
    const ball = new Sphere();
    let count = 0;
    for (const [cell, reach] of RINGS) {
      const side = cell * SLOTS;
      for (let j = Math.floor((eye.z - reach) / side); j * side < eye.z + reach; j += 1) {
        for (let i = Math.floor((eye.x - reach) / side); i * side < eye.x + reach; i += 1) {
          const [x, z] = [(i + 0.5) * side, (j + 0.5) * side];
          if (Math.hypot(x - eye.x, z - eye.z) > reach + 0.71 * side) continue;
          const level = Math.max(this.level(x, z), this.level(x - side / 2, z - side / 2), this.level(x + side / 2, z - side / 2), this.level(x - side / 2, z + side / 2), this.level(x + side / 2, z + side / 2));
          if (level === NONE || eye.y - level > EYE_TO) continue;
          ball.center.set(x, level, z);
          ball.radius = 0.71 * side + 0.3;
          if (!sight.sees(ball)) continue;
          into.set([i * SLOTS, j * SLOTS, cell, reach], 4 * count);
          count += 1;
        }
      }
    }
    mesh.visible = sight.standing && count > 0;
    if (count === mesh.geometry.instanceCount && count === 0) return;
    mesh.geometry.instanceCount = count;
    list.clearUpdateRanges();
    list.addUpdateRange(0, 4 * count);
    list.needsUpdate = true;
  }
}
