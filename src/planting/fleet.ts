/**
 * Draws a set of vehicles: near the eye as ./vehicles.ts builds them, farther off as two lighter profiles in one draw, and under every one its shade
 * on the road. The shade is worked out from the vehicle's own size, so cars far from the museum, which no shadow map reaches, stand on the road like the near.
 */
import {
  Color, CustomBlending, DstColorFactor, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry,
  Sphere, Vector3, Vector4, ZeroFactor,
} from 'three';
import type { BufferGeometry, Material } from 'three';

import { CURB_WEST_Z } from '../model/frame.js';
import { CURB_REVEAL, TRANSVERSE_MOUTH } from '../model/site/ground.js';
import { ClearSky, SUN_LIGHT } from '../viewer/light/daylight.js';
import { geometryOf } from './arrays.js';
import type { Sight } from './sight.js';
import type { StreetMeshes } from './street-meshes.js';
import type { Car } from './street-plan.js';
import { VEHICLES } from './vehicles.js';

/** Vehicles are drawn whole to this distance, metres. */
const WHOLE_TO = 80;

const UP = new Vector3(0, 1, 0);
/** A vehicle's frame on the road: its front along `turn` from +X, tipped as the road rises between its axles. */
export function onRoad(x: number, z: number, turn: number, level: (x: number, z: number) => number, out: Matrix4): Matrix4 {
  const [c, s] = [1.4 * Math.cos(turn), -1.4 * Math.sin(turn)];
  const [back, front] = [level(x - c, z - s), level(x + c, z + s)];
  const along = new Vector3(2 * c, front - back, 2 * s).normalize();
  const across = new Vector3().crossVectors(along, UP).normalize();
  return out.makeBasis(along, new Vector3().crossVectors(across, along), across).setPosition(x, (back + front) / 2, z);
}

/** What level ground keeps of its light, by colour, in the sun's shade: the sky's share of the day's light. */
function keptInShade(toSun: Vector3): Vector3 {
  const whole = new ClearSky([toSun.x, toSun.y, toSun.z]).onGround();
  const [r, g, b] = [0, 1, 2].map((k) => 1 - ((SUN_LIGHT[k] ?? 0) * toSun.y) / (whole[k] ?? 1));
  return new Vector3(r, g, b);
}

/**
 * Shade under and beside a car, which multiplies the light on the ground under it: soft where the sky is hidden, sharp where the sun is, and there no more
 * than the shade of trees has left. `toSun` points at the sun. A car by the museum's side throws its shade over the kerb, so there the card climbs onto the
 * sidewalk.
 */
export function shadeMaterial(toSun: Vector3): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    name: 'vehicle-shade', roughness: 1, metalness: 0, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
    blending: CustomBlending, blendSrc: DstColorFactor, blendDst: ZeroFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor,
  });
  material.customProgramCacheKey = () => 'met-vehicle-shade';
  // How far the sun carries a shadow over level ground for each metre of height.
  const fall = new Vector3(-toSun.x / toSun.y, 0, -toSun.z / toSun.y);
  // The museum's kerb: its line, its height over the road, and the mouth of the transverse road, where there is none.
  const kerb = new Vector4(CURB_WEST_Z, CURB_REVEAL, TRANSVERSE_MOUTH.x0, TRANSVERSE_MOUTH.x1);
  const kept = keptInShade(toSun);
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { shadeFall: { value: fall }, shadeKerb: { value: kerb }, shadeKept: { value: kept } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 size;
        attribute vec4 glass;
        uniform vec3 shadeFall;
        uniform vec4 shadeKerb;
        varying vec2 vShadeAt;
        flat varying vec4 vShadeSize;
        flat varying vec4 vShadeGlass;
        flat varying vec2 vShadeFall;`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);')
      .replace('#include <begin_vertex>', `
        vec2 fallHere = vec2(dot(shadeFall, normalize(instanceMatrix[0].xyz)), dot(shadeFall, normalize(instanceMatrix[2].xyz)));
        vec2 reach = fallHere * size.w;
        vec2 most = .5 * size.xy + .55;
        vec2 low = min(reach, 0.) - most;
        vec2 high = max(reach, 0.) + most;
        // Four rows of points across the car: the two inner ones meet at the kerb, or lie on the outer ones where the card reaches none.
        float across = normalize(instanceMatrix[2].xyz).z;
        float kerbAt = (shadeKerb.x - instanceMatrix[3].z) / (abs(across) > .9 ? across : 1e-3);
        bool climbs = kerbAt > low.y && kerbAt < high.y && (instanceMatrix[3].x < shadeKerb.z || instanceMatrix[3].x > shadeKerb.w);
        float lift = climbs && position.y * across < 0. ? shadeKerb.y : 0.;
        vec2 cardAt = vec2(position.x > 0. ? high.x : low.x, climbs && abs(position.y) < .9 ? kerbAt : position.y > 0. ? high.y : low.y);
        vec3 transformed = vec3(cardAt.x, .022 + lift, cardAt.y);
        vShadeAt = cardAt + lift * fallHere;
        vShadeSize = size;
        vShadeGlass = glass;
        vShadeFall = fallHere;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec3 shadeKept;
        varying vec2 vShadeAt;
        flat varying vec4 vShadeSize;
        flat varying vec4 vShadeGlass;
        flat varying vec2 vShadeFall;
        float shadeMost(vec4 v) { return max(max(v.x, v.y), max(v.z, v.w)); }
        float shadeBox(vec2 p, vec2 h) { vec2 q = abs(p) - h; return length(max(q, 0.)) + min(max(q.x, q.y), 0.); }
        // The hull of two rectangles, each given as its rear, its front and half its width, laid at a and at b: how far p lies outside it.
        float shadeHull(vec2 p, vec3 one, vec2 a, vec3 two, vec2 b) {
          vec2 u = p - a;
          vec2 v = p - b;
          // The four sides, sliding from one rectangle to the other: p is inside where at some moment it lies within all four.
          vec4 start = vec4(one.x - u.x, u.x - one.y, -one.z - u.y, u.y - one.z);
          vec4 run = vec4(two.x - v.x, v.x - two.y, -two.z - v.y, v.y - two.z) - start;
          float best = min(shadeMost(start), shadeMost(start + run));
          for (int i = 0; i < 3; i++) for (int j = i + 1; j < 4; j++) {
            float apart = run[j] - run[i];
            if (abs(apart) > 1e-5) best = min(best, shadeMost(start + clamp((start[i] - start[j]) / apart, 0., 1.) * run));
          }
          return best;
        }`)
      // It is a share of the light and no light itself: neither lamps nor the curve nor the haze are for it.
      .replace('#include <tonemapping_fragment>', '')
      .replace('#include <opaque_fragment>', `
        // Three hulls: the doors, the bonnet and the lid over them, and the glass up to the roof.
        vec2 body = .5 * vShadeSize.xy - .05;
        vec3 whole_ = vec3(-body.x, body.x, body.y);
        vec3 belt = vec3(min(-.96 * body.x, vShadeGlass.x), max(.7 * body.x, vShadeGlass.y), .95 * body.y);
        vec3 roof = vec3(vShadeGlass.zw, body.y * (vShadeSize.w > 2.5 ? 1. : .8));
        vec2 door = vShadeFall * vShadeSize.z * .7;
        vec2 rail = vShadeFall * vShadeSize.z;
        float edge = shadeHull(vShadeAt, whole_, vec2(0.), whole_, door);
        edge = min(edge, shadeHull(vShadeAt, whole_, door, belt, rail));
        edge = min(edge, shadeHull(vShadeAt, vec3(vShadeGlass.xy, belt.z), rail, roof, vShadeFall * vShadeSize.w));
        float sun = 1. - smoothstep(-.04, .06, edge);
        float sky = .6 * (1. - smoothstep(-.35, .3, shadeBox(vShadeAt, body)));
        #if defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_PCF ) && NUM_DIR_LIGHT_SHADOWS >= 3
          if (receiveShadow) sun *= sunShare();
        #endif
        // The alpha tells the page how much of the light left is soft.
        gl_FragColor = vec4(mix(vec3(1.), shadeKept, sun) * (1. - sky), sun);`);
  };
  return material;
}

export class Fleet extends Group {
  private readonly cars: readonly Car[];
  private readonly whole: readonly (InstancedMesh | null)[];
  private readonly plain: InstancedMesh;
  private readonly profile: Mesh;
  private readonly shades: InstancedMesh;
  private readonly places: Matrix4[];
  private readonly stretch: Matrix4[];

  constructor(name: string, cars: readonly Car[], { vehicles, plain }: Pick<StreetMeshes, 'vehicles' | 'plain'>, material: Material, shade: Material) {
    super();
    this.name = name;
    this.cars = cars;
    this.places = cars.map(() => new Matrix4());
    this.stretch = VEHICLES.map((v) => new Matrix4().makeScale(v.length, v.height, v.width));
    const mesh = (label: string, geometry: BufferGeometry, skin: Material, count: number): InstancedMesh => {
      const m = new InstancedMesh(geometry, skin, count);
      m.name = `${name}-${label}`;
      m.frustumCulled = false;
      m.matrixAutoUpdate = false;
      m.receiveShadow = true;
      m.count = 0;
      m.instanceMatrix.setUsage(DynamicDrawUsage);
      if (skin === material) m.setColorAt(0, new Color(1, 1, 1));
      this.add(m);
      return m;
    };
    this.whole = VEHICLES.map((v, kind) => {
      const [count, built] = [cars.filter((c) => c.kind === kind).length, vehicles[kind]];
      return count === 0 || built === undefined ? null : mesh(v.name, geometryOf(built), material, count);
    });
    // Three's instanced morphs select either the saloon (weight 0) or the estate (1). Both have the same index and colours.
    // The seedling uses its one triangle for both profiles, so that it links exactly the program of the grown street.
    const body = geometryOf(plain);
    body.morphAttributes.position = [body.getAttribute(body.hasAttribute('estate') ? 'estate' : 'position')];
    body.morphAttributes.normal = [body.getAttribute(body.hasAttribute('estateNormal') ? 'estateNormal' : 'normal')];
    body.deleteAttribute('estate');
    body.deleteAttribute('estateNormal');
    this.profile = new Mesh(body, material);
    this.plain = mesh('far', body, material, cars.length);
    // The first call allocates the weights from the current count, before culling reduces it.
    this.plain.count = cars.length;
    if (cars.length > 0) this.plain.setMorphAt(0, this.profile);
    this.plain.count = 0;
    const card = new PlaneGeometry(2, 2, 1, 3);
    // The card is laid flat by the shader, which turns it over: its front must look up.
    card.setIndex([...(card.getIndex()?.array ?? [])].reverse());
    const [size, glass] = [new Float32Array(cars.length * 4), new Float32Array(cars.length * 4)];
    cars.forEach((c, k) => {
      const v = VEHICLES[c.kind];
      if (v === undefined) return;
      const [belt, roof, ...spans] = v.form;
      size.set([v.length, v.width, belt, roof], 4 * k);
      glass.set(spans, 4 * k);
    });
    card.setAttribute('size', new InstancedBufferAttribute(size, 4));
    card.setAttribute('glass', new InstancedBufferAttribute(glass, 4));
    this.shades = mesh('shade', card, shade, cars.length);
    this.shades.renderOrder = 1;
  }

  /** Stands car k at `place`; `update` draws it there. */
  place(k: number): Matrix4 {
    return this.places[k] ?? new Matrix4();
  }

  /** Sorts the vehicles in sight. */
  update(sight: Sight): void {
    const { eye } = sight;
    const colour = new Color();
    const stretched = new Matrix4();
    const ball = new Sphere();
    const counts = this.whole.map(() => 0);
    let far = 0;
    this.cars.forEach((c, k) => {
      const at = this.places[k];
      if (at === undefined) return;
      const e = at.elements;
      const away = Math.hypot(e[12] - eye.x, e[13] - eye.y, e[14] - eye.z);
      this.shades.setMatrixAt(k, at);
      const kind = VEHICLES[c.kind];
      ball.center.set(e[12], e[13] + 0.5 * (kind?.height ?? 2), e[14]);
      ball.radius = 0.5 * Math.hypot(kind?.length ?? 5, kind?.width ?? 2, kind?.height ?? 2);
      if (!sight.sees(ball)) return;
      const whole = this.whole[c.kind];
      const [r, g, b] = c.paint;
      if (whole && (away < WHOLE_TO || kind?.boxy === true)) {
        const n = counts[c.kind] ?? 0;
        whole.setMatrixAt(n, at);
        whole.setColorAt(n, colour.setRGB(r, g, b));
        counts[c.kind] = n + 1;
      } else {
        this.plain.setMatrixAt(far, stretched.multiplyMatrices(at, this.stretch[c.kind] ?? stretched));
        this.plain.setColorAt(far, colour.setRGB(r, g, b));
        if (this.profile.morphTargetInfluences !== undefined) this.profile.morphTargetInfluences[0] = kind?.name === 'estate' || kind?.name === 'tall-cab' ? 1 : 0;
        this.plain.setMorphAt(far, this.profile);
        far += 1;
      }
    });
    const done = (m: InstancedMesh, count: number): void => {
      m.count = count;
      m.visible = count > 0;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor !== null) m.instanceColor.needsUpdate = true;
    };
    this.whole.forEach((m, kind) => {
      if (m !== null) done(m, counts[kind] ?? 0);
    });
    done(this.plain, far);
    if (far > 0 && this.plain.morphTexture !== null) this.plain.morphTexture.needsUpdate = true;
    done(this.shades, this.cars.length);
  }
}
