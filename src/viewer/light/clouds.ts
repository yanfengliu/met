/**
 * Fair-weather cumulus, painted once at the start: a layer of flat-based heaps between 1.2 and 2.4 km, marched through on the graphics card and kept as one panorama
 * that the sky draws (./sky-dome.ts). They are lit by the day's own sun and sky (./daylight.ts). A small picture comes first and the large one follows in slices,
 * so that no frame waits. Limits: they stand still, as they would seem to over a visit's first minute, and throw no shadow on the ground.
 */
import { ClampToEdgeWrapping, GLSL3, HalfFloatType, LinearFilter, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, RGBAFormat, RepeatWrapping, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderTarget } from 'three';
import type { Texture, WebGLRenderer } from 'three';

import { SUN_LIGHT } from './daylight.js';

const QUICK = [1024, 256] as const;
const WHOLE = [4096, 1024] as const;
/** The large picture is painted in this many upright slices, one a frame: some 25 ms in all on an RTX 4090, so a card fifty times slower still draws on. */
const SLICES = 48;
/** Where in the endless field of heaps the museum stands, in kilometres: chosen by eye, so that a few stand over the front. */
const SHIFT = [0.3, 5.8] as const;

const fragmentShader = /* glsl */ `
  precision highp float;
  precision highp int;
  uniform vec2 size;
  uniform vec3 toSun;
  uniform vec3 sunlight;
  uniform vec2 shift;
  out vec4 painted;

  // Kilometres.
  const float BASE = 1.2;
  const float DEEP = .95;
  const float CELL = 1.55;
  const float THICK = 48.;
  // How far inward from its skin a heap reaches its full thickness.
  const float SKIN = .05;

  uint mixed(uvec3 q) {
    q *= uvec3(1597334673u, 3812015801u, 2798796415u);
    uint n = q.x ^ q.y ^ q.z;
    n = (n ^ (n >> 15)) * 2246822519u;
    return n ^ (n >> 13);
  }
  float chance(ivec3 p) { return float(mixed(uvec3(p + 4096))) * 2.3283064e-10; }

  float smoothNoise(vec3 p) {
    vec3 c = floor(p), f = p - c;
    f = f * f * f * (f * (f * 6. - 15.) + 10.);
    ivec3 i = ivec3(c);
    vec4 low = vec4(chance(i), chance(i + ivec3(1, 0, 0)), chance(i + ivec3(0, 1, 0)), chance(i + ivec3(1, 1, 0)));
    vec4 high = vec4(chance(i + ivec3(0, 0, 1)), chance(i + ivec3(1, 0, 1)), chance(i + ivec3(0, 1, 1)), chance(i + ivec3(1, 1, 1)));
    vec4 v = mix(low, high, f.z);
    vec2 w = mix(v.xz, v.yw, f.x);
    return mix(w.x, w.y, f.y);
  }

  // Round billows packed side by side, large ones carrying smaller ones: 1 at a billow's heart, near 0 in the creases between them.
  float billows(vec3 p, int octaves) {
    float sum = 0., part = .58, all = 0.;
    for (int o = 0; o < octaves; o++) {
      vec3 cell = floor(p);
      float near = 1.;
      for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        ivec3 at = ivec3(cell) + ivec3(i, j, k);
        uint n = mixed(uvec3(at + 4096));
        vec3 off = vec3(at) + vec3(n & 1023u, (n >> 10) & 1023u, (n >> 20) & 1023u) / 1023. - p;
        near = min(near, dot(off, off));
      }
      sum += part * (1. - near);
      all += part;
      p = p * 2.27 + vec3(17.1, 5.3, 9.7);
      part *= .46;
    }
    return sum / all;
  }

  // How high the heap over this place reaches above the base; under 0 there is none.
  float heap(vec2 p) {
    p += shift;
    // Bent outlines; bent more, they would fold over themselves.
    p += .42 * vec2(smoothNoise(vec3(p, 3.)) - .5, smoothNoise(vec3(p, 7.)) - .5);
    vec2 cell = floor(p / CELL);
    float top = -1.;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        ivec2 at = ivec2(cell) + ivec2(i, j);
        float there = chance(ivec3(at, 11));
        if (there > .55) continue;
        vec2 middle = (vec2(at) + .18 + .64 * vec2(chance(ivec3(at, 1)), chance(ivec3(at, 2)))) * CELL;
        float wide = mix(.26, .86, pow(chance(ivec3(at, 5)), 1.4));
        float turn = 6.2832 * chance(ivec3(at, 8));
        vec2 off = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * (p - middle);
        float away = length(off * vec2(.78, 1.2)) / wide;
        top = max(top, (.06 + .66 * wide) * (1. - away * away));
      }
    }
    // The sun stands clear.
    vec2 under = toSun.xz / toSun.y * (BASE + .4) + shift;
    return top - 2.5 * exp(-dot(p - under, p - under) * .55);
  }

  // How thick the cloud is here, from 0 to 1, its skin softened over that many kilometres.
  float density(vec3 q, int octaves, float skin) {
    float up = q.y - BASE;
    if (up < 0. || up > DEEP) return 0.;
    float top = heap(q.xz);
    if (top < -.3) return 0.;
    // The base is level, but not a plate.
    up -= .1 * smoothNoise(vec3(q.xz * 3.1, 23.)) + .06 * smoothNoise(vec3(q.xz * 8.3, 29.));
    if (up < 0.) return 0.;
    float n = billows(q * vec3(2.6, 3., 2.6), octaves);
    // The billows shape the outline at the base too, only less: the air there is still.
    float s = top + (n - .62) * mix(.42, .95, smoothstep(0., .25, up)) - up;
    return clamp(s / skin, 0., 1.) * smoothstep(0., skin, up);
  }

  float shade(vec3 q) {
    // Each sample stands for a longer way than the last, so it is softened over a longer one: sharp ones would show as steps.
    float sum = 0., from = 0., to = .03;
    for (int i = 0; i < 8; i++) {
      sum += density(q + toSun * mix(from, to, .5), i < 2 ? 3 : i < 4 ? 2 : 1, max(SKIN, 1.6 * (to - from))) * (to - from);
      from = to;
      to = to * 1.55 + .025;
    }
    return sum * THICK;
  }

  void main() {
    vec2 at = gl_FragCoord.xy / size;
    float a = (at.x > .5 ? at.x - 1. : at.x) * 6.2831853;
    float y = max(at.y * at.y, .0004);
    float side = sqrt(1. - y * y);
    vec3 d = vec3(cos(a) * side, y, sin(a) * side);
    // The layer curves away with the earth, so a level view leaves it at some seventy kilometres and not at the end of the world.
    float reach = 75.;
    float t = min(BASE / y, reach), end = min((BASE + DEEP) / y, reach);
    float through = 1.;
    vec3 light = vec3(0.);
    float seen = 0., weigh = 0.;
    float toward = dot(d, toSun);
    float rim = .82 + .5 * pow(max(toward, 0.), 6.) + .16 * toward * toward;
    bool inside = false;
    for (int i = 0; i < 360; i++) {
      if (t > end || through < .012) break;
      vec3 q = d * t;
      float fine = .011 + .003 * t;
      float here = density(q, 4, SKIN);
      if (here <= 0.) {
        inside = false;
        t += heap(q.xz) > -.4 ? fine * 1.4 : fine * 5.;
        continue;
      }
      if (!inside) {
        // Step back to meet the skin of the heap finely.
        inside = true;
        t -= fine * .8;
        continue;
      }
      float depth = shade(q);
      float up = clamp((q.y - BASE) / .6, 0., 1.);
      // Light scatters many times in a cloud: the deeper parts still glow, softly.
      vec3 sun = sunlight * .31831 * rim * (.6 * exp(-.7 * depth) + .3 * exp(-.14 * depth) + .15 * exp(-.03 * depth));
      vec3 soft = mix(vec3(.46, .5, .58), vec3(.5, .66, .95), up) * mix(.72, 1.05, up);
      float taken = 1. - exp(-here * THICK * fine);
      light += through * taken * (sun + soft);
      weigh += through * taken;
      seen += through * taken * t;
      through *= 1. - taken;
      t += fine;
    }
    float cover = 1. - through;
    // Far heaps sink into the haze: what is behind them is the clear sky, which already has its colour.
    float haze = weigh > 0. ? exp(-seen / weigh / 26.) : 1.;
    painted = vec4(light, cover) * haze;
  }
`;

function target([width, height]: readonly [number, number]): WebGLRenderTarget {
  const made = new WebGLRenderTarget(width, height, { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: ClampToEdgeWrapping, depthBuffer: false });
  made.texture.name = 'clouds';
  return made;
}

export class Clouds {
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly material: ShaderMaterial;
  private readonly quick = target(QUICK);
  private readonly whole = target(WHOLE);
  private slice = 0;

  constructor(toSun: Vector3) {
    this.material = new ShaderMaterial({
      name: 'clouds', glslVersion: GLSL3, depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false,
      uniforms: { size: { value: new Vector2() }, toSun: { value: toSun.clone().normalize() }, sunlight: { value: new Vector3(...SUN_LIGHT) }, shift: { value: new Vector2(...SHIFT) } },
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader,
    });
    const sheet = new Mesh(new PlaneGeometry(2, 2), this.material);
    sheet.frustumCulled = false;
    this.scene.add(sheet);
  }

  get done(): boolean { return this.slice >= SLICES; }

  /** Has the graphics card start linking the painter's program, the page's slowest, for the target bound now (../startup.ts). */
  link(renderer: Pick<WebGLRenderer, 'compile'>): void {
    renderer.compile(this.scene, this.camera);
  }

  dispose(): void {
    this.material.dispose();
    this.quick.dispose();
    this.whole.dispose();
  }

  /** The small picture, whole. */
  first(renderer: WebGLRenderer): Texture {
    this.paint(renderer, this.quick, 0, QUICK[0]);
    return this.quick.texture;
  }

  /** Paints the next slice of the large picture, or all that is left; returns the picture once it is whole, and null until then. */
  next(renderer: WebGLRenderer, all = false): Texture | null {
    if (this.done) return null;
    const last = all ? SLICES : this.slice + 1;
    const [width] = WHOLE;
    this.paint(renderer, this.whole, Math.floor((this.slice * width) / SLICES), Math.floor((last * width) / SLICES));
    this.slice = last;
    if (last < SLICES) return null;
    this.material.dispose();
    this.quick.dispose();
    return this.whole.texture;
  }

  private paint(renderer: WebGLRenderer, to: WebGLRenderTarget, from: number, until: number): void {
    (this.material.uniforms['size']?.value as Vector2).set(to.width, to.height);
    const before = renderer.getRenderTarget();
    const { autoClear } = renderer;
    to.scissorTest = true;
    to.scissor.set(from, 0, until - from, to.height);
    renderer.autoClear = false;
    try {
      renderer.setRenderTarget(to);
      renderer.render(this.scene, this.camera);
    } finally {
      renderer.autoClear = autoClear;
      renderer.setRenderTarget(before);
    }
  }
}
