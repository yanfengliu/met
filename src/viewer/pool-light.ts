/** A reflected court for the two bronze fountains. The mirror camera is
 * below the water. Its near plane lies on the surface, so none of the
 * paving below the pool can get between the water and the sculptures. */
import {
  DataTexture, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, PerspectiveCamera,
  Plane, PlaneGeometry, ShaderMaterial, UnsignedByteType, Vector3, Vector4, WebGLRenderTarget,
} from 'three';
import type { Scene, WebGLRenderer } from 'three';
import { CourtReflection } from './court-reflection.js';
import { BASIN } from '../model/roche-north/pool-waves.js';
import type { PoolWaves } from '../model/roche-north/pool-waves.js';
import { COURT_WATER, DUCK_BASE, FROG_BASE, POOL_CAP_LIP } from '../model/roche-north/plan.js';

const level = COURT_WATER + .001;
const up = new Vector3(0, 1, 0);

const normal = new Plane();
const direction = new Vector3();
const clip = new Vector4(), corner = new Vector4();

/** `mirror` becomes `eye` as the level surface at `height` shows it; what stands less than `clear` over the surface is left out. */
export function reflectedView(eye: PerspectiveCamera, mirror: PerspectiveCamera, height = level, clear = 0): boolean {
  if (eye.position.y <= height + 1e-5) return false;
  mirror.copy(eye, false);
  mirror.position.y = 2 * height - eye.position.y;
  mirror.up.copy(up).applyQuaternion(eye.quaternion).reflect(up).negate();
  eye.getWorldDirection(direction);
  mirror.lookAt(direction.reflect(up).add(mirror.position));
  mirror.updateMatrixWorld();
  normal.set(up, -height - clear).applyMatrix4(mirror.matrixWorldInverse);
  clip.set(normal.normal.x, normal.normal.y, normal.normal.z, normal.constant);
  corner.set(Math.sign(clip.x), Math.sign(clip.y), 1, 1).applyMatrix4(mirror.projectionMatrixInverse);
  // A tilted frustum may intersect the bronze but no water. In that
  // case the far corner lies outside the half-space, or on the plane.
  const extent = clip.dot(corner);
  if (extent <= 1e-7) return false;
  clip.multiplyScalar(2 / extent);
  const m = mirror.projectionMatrix.elements;
  m[2] = clip.x;
  m[6] = clip.y;
  m[10] = clip.z + 1;
  m[14] = clip.w;
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
  return true;
}

const vertexShader = /* glsl */ `
  varying vec3 site;
  void main() {
    vec4 p = modelMatrix * vec4(position, 1.);
    site = p.xyz;
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 site;
  uniform sampler2D ripples;
  uniform sampler2D courtLight;
  #include <fog_pars_fragment>
  uniform mat4 reflected;
  uniform vec4 pool;
  uniform vec3 posts[2];
  uniform vec3 hits[7];
  uniform float waterTime;

  float speck(vec2 cell) {
    vec3 p = fract(cell.xyx * .1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  // Refract into a shallow lined pool. Intersect the same two piers as
  // the surface solver. Beer absorption is applied over the wet path.
  vec3 beneath(vec3 ray, float spark, float pixel) {
    vec2 from = site.xz - pool.xy;
    float t = .29 / max(.15, -ray.y);
    vec2 slope = mix(vec2(-1.), vec2(1.), step(vec2(0.), ray.xz)) * max(abs(ray.xz), vec2(.00001));
    vec2 wall = (step(vec2(0.), slope) * pool.zw - from) / slope;
    float hit = min(wall.x, wall.y);
    vec3 base = vec3(.016, .034, .032) * (.87 + .13 * spark);
    if (hit < t) {
      t = hit;
      base = vec3(.076, .089, .083) * (.67 + .29 * exp(-4. * t));
    }
    for (int k = 0; k < 2; k++) {
      vec2 offset = site.xz - posts[k].xy;
      float radius = posts[k].z;
      float a = max(.00001, dot(ray.xz, ray.xz));
      float b = dot(ray.xz, offset);
      float delta = b * b - a * (dot(offset, offset) - radius * radius);
      float d = clamp((-b - sqrt(max(delta, 0.))) / a, 0., t);
      vec2 nearest = offset + ray.xz * clamp(-b / a, 0., t);
      float miss = length(nearest) - radius;
      base *= 1. - .63 * exp(-10. * max(.0, miss));
      // A finite cone under the refracting surface. Shadows, extinction
      // and defocus increase towards the submerged foot of each shaft.
      float spread = .0014 + .13 * d + .6 * pixel;
      float fraction = 1. - smoothstep(-spread, spread, miss);
      if (fraction > 0.) {
        vec2 n = (offset + ray.xz * d) / radius;
        float stria = sin(6. * n.x - 11. * n.y + 1.2 * sin(13. * d + n.x * 9.));
        float mottled = .69 + .21 * n.x - .14 * n.y + .28 * spark + .035 * stria;
        float sunken = max(0., -ray.y * d);
        vec3 stone = vec3(.189, .196, .149) * mottled * exp(-6.4 * sunken);
        base = mix(base, stone, fraction);
        t = mix(t, d, fraction);
      }
    }
    vec3 transmittance = exp(-t * vec3(2.4, 1.65, 1.32));
    return mix(vec3(.009, .025, .031), base, transmittance);
  }

  void main() {
    vec2 uv = (site.xz - pool.xy) / pool.zw;
    vec4 data = texture2D(ripples, uv);
    vec2 slope = (data.rg * 255. - 128.) / 760.;
    float height = (data.b * 255. - 128.) / 18000.;
    float foam = 0.;
    vec2 swell = vec2(0.);
    // The small agitated surface immediately around each impact is below
    // grid resolution. Localise it by the measured change of water height.
    for (int i = 0; i < 7; ++i) {
      vec2 d = site.xz - hits[i].xy;
      foam += hits[i].z * exp(-311. * dot(d,d));
    }
    // Concave meniscus between water and porous stone. A small slope
    // at a wetted contact has a large effect on the reflected edge.
    for (int k = 0; k < 2; k++) {
      vec2 d = site.xz - posts[k].xy;
      swell -= d / max(.01, length(d)) * .24 * exp(-max(0., length(d) - posts[k].z) * 218.);
    }
    float pixel = max(length(dFdx(site)), length(dFdy(site)));
    float micro = 1. - smoothstep(.002, .007, pixel);
    float froth = min(1., foam) * (.04 + .96 * data.a);
    slope += swell;
    // Isolated, round bubbles and broken light in the foamy patch. Below
    // the pixel footprint the same glints are integrated to a soft veil.
    vec2 scatter = vec2(0.);
    float bubbles = .0;
    if (froth > .001 && micro > .0) {
      vec2 cell = mat2(.64, -.77, .77, .64) * (site.xz * 288.) + slope * 2.;
      for (int j = 0; j < 2; j++) {
        vec2 key = floor(cell);
        vec2 perturb = vec2(speck(key), speck(key + 39.)) - .5;
        vec2 centre = fract(cell) - .5 - .55 * perturb;
        float dotSize = length(centre);
        float pulse = sin(21. * waterTime + speck(key - 8.) * 91.);
        bubbles += (1. - smoothstep(.12, .35, dotSize)) * smoothstep(-.03, .83, pulse);
        scatter += perturb * exp(-dotSize * 4.);
        cell = mat2(1.13, .93, -.93, 1.13) * cell;
      }
    }
    vec3 n = normalize(vec3(-slope.x, 1., -slope.y) + vec3(scatter.x, .0, scatter.y) * micro * froth * 1.2);
    vec3 incoming = normalize(site - cameraPosition);
    vec3 ray = refract(incoming, n, .75019);
    vec3 reflection = reflect(incoming, n);
    vec3 floorLight = beneath(ray, clamp(.47 + height * 387. + data.a, .0, 1.), pixel);
    float range = max(1.6, min(14., 4. / max(.18, reflection.y)));
    vec4 image = reflected * vec4(site + range * reflection, 1.);
    vec2 q = image.xy / max(.0001, image.w) * .5 + .5;
    float mx = max(abs(q.x - .5), abs(q.y - .5));
    vec3 light = texture2D(courtLight, clamp(q, 0., 1.)).rgb;
    light = mix(light, mix(vec3(.15, .13, .115), vec3(.67, .73, .83), max(0., reflection.y)), smoothstep(.47, .61, mx));
    // Unpolarized dielectric reflectance at the air-water interface.
    float x = max(0., -dot(incoming,n)), y = max(0., -dot(ray,n));
    float s = (x - 1.333 * y) / (x + 1.333 * y);
    float p = (y - 1.333 * x) / (y + 1.333 * x);
    float f = .5 * (s*s + p*p);
    vec3 colour = mix(floorLight, light, f);
    float fleck = mix(.13, bubbles, micro);
    colour += vec3(.7, .84, .94) * froth * (.17 + 1.3 * fleck);
    gl_FragColor = vec4(colour, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export class PoolLight {
  private court: CourtReflection | undefined;
  private readonly target: WebGLRenderTarget;
  private readonly camera = new PerspectiveCamera();
  private readonly projection = new Matrix4();
  private readonly texture: DataTexture;
  private readonly seconds = { value: 0 };
  readonly surface: Mesh<PlaneGeometry, ShaderMaterial>;

  constructor(private readonly waves: PoolWaves, hdr: boolean) {
    const { cells, rows, width, length, x0, z0 } = BASIN;
    this.texture = new DataTexture(new Uint8Array(waves.pixels.buffer), cells, rows);
    this.texture.generateMipmaps = true;
    this.texture.minFilter = LinearMipmapLinearFilter;
    this.texture.magFilter = LinearFilter;
    this.texture.anisotropy = 4;
    this.target = new WebGLRenderTarget(1024, 640, {
      type: hdr ? HalfFloatType : UnsignedByteType,
      minFilter: LinearMipmapLinearFilter, generateMipmaps: true,
    });
    this.target.texture.name = 'engelhard-court-reflection';
    const posts = [FROG_BASE, DUCK_BASE].map(p => new Vector3(p.x, p.z, p.radius - POOL_CAP_LIP));
    const hits = waves.jets.map(j => new Vector3(j.landing.x, j.landing.z, j.discharge / .000056));
    const material = new ShaderMaterial({
      name: 'engelhard-water', vertexShader, fragmentShader, uniforms: {
        waterTime: this.seconds, courtLight: { value: this.target.texture }, reflected: { value: this.projection },
        pool: { value: new Vector4(x0, z0, width, length) }, posts: { value: posts }, hits: { value: hits },
        ripples: { value: this.texture },
      },
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    });
    this.surface = new Mesh(new PlaneGeometry(width, length), material);
    this.surface.rotation.x = -Math.PI / 2;
    this.surface.position.set(x0 + width / 2, level, z0 + length / 2);
  }

  update(): void {
    this.seconds.value = this.waves.time;
    this.waves.pack();
    this.texture.needsUpdate = true;
  }

  reflect(renderer: WebGLRenderer, scene: Scene, eye: PerspectiveCamera): void {
    const target = renderer.getRenderTarget(), fog = scene.fog;
    if (!reflectedView(eye, this.camera)) return;
    this.projection.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    this.surface.visible = false;
    scene.fog = null;
    try {
      renderer.setRenderTarget(this.target);
      if (!this.court) {
        renderer.compile(scene, this.camera);
        this.court = new CourtReflection(scene);
      }
      const full = renderer.shadowMap.needsUpdate || renderer.shadowMap.autoUpdate;
      renderer.render(full ? scene : this.court.drawList(), this.camera);
    } finally {
      this.surface.visible = true;
      scene.fog = fog;
      renderer.setRenderTarget(target);
    }
  }
}
