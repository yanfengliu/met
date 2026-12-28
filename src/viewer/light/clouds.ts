/**
 * Fair-weather cumulus under a thin veil of ice, painted once at the start: a layer of flat-based heaps between 1.2 and 2.3 km, marched through on the graphics card and
 * kept as one panorama that the sky draws (./sky-dome.ts). Heaps gather in groups; young ones are firm, old ones thin and torn. They are lit by the day's own sun and
 * sky (./daylight.ts). A small picture comes first and the large one follows in slices, so that no frame waits. Limits: they stand still, as they would seem to over a
 * visit's first minute, and throw no shadow on the ground. Compared with the skies of exterior-images.md #1 and #70.
 */
import { ClampToEdgeWrapping, GLSL3, HalfFloatType, LinearFilter, MathUtils, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, RGBAFormat, RepeatWrapping, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderTarget } from 'three';
import type { Texture, WebGLRenderer } from 'three';

import { SUN_LIGHT } from './daylight.js';

const QUICK = [1024, 256] as const;
const WHOLE = [4096, 1024] as const;
/** The large picture is painted in this many upright slices, one a frame: some 50 ms in all on an RTX 4090, so a card forty times slower still draws on. */
const SLICES = 64;
/** Bring in the fine edges over these frames, starting with the last slice. */
const FADE_FRAMES = 10;
/** Where in the endless field of heaps the museum stands, in kilometres: chosen by eye among some thirty, with blue behind the front's cresting and heaps to either side. */
const SHIFT = [-30.1, -22.1] as const;

const fragmentShader = /* glsl */ `
  precision highp float;
  precision highp int;
  uniform vec2 size;
  uniform vec3 toSun;
  uniform vec3 sunlight;
  uniform vec2 shift;
  // Four, told only when it runs: a compiler that knows how often a small loop turns writes it out, and takes twice as long.
  uniform int four;
  out vec4 painted;

  // Kilometres.
  const float BASE = 1.2;
  const float DEEP = 1.05;
  const float CELL = 1.55;
  const float THICK = 52.;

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
  // The same on a plane, two values at once.
  vec2 flatNoise(vec2 p, int salt) {
    vec2 c = floor(p), f = p - c;
    f = f * f * f * (f * (f * 6. - 15.) + 10.);
    vec2 sum = vec2(0.);
    for (int k = 0; k < four; k++) {
      ivec2 o = ivec2(k & 1, k >> 1);
      uint n = mixed(uvec3(ivec3(ivec2(c) + o, salt) + 4096));
      vec2 share = mix(1. - f, f, vec2(o));
      sum += share.x * share.y * vec2(n & 65535u, n >> 16);
    }
    return sum / 65535.;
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

  // The skin's own small folds and rags, down to some six metres: 0 to 1.
  float folds(vec3 p) {
    float sum = 0., part = .5;
    for (int o = 0; o < four; o++) {
      sum += part * abs(2. * smoothNoise(p) - 1.);
      p = p.zxy * 2.23 + vec3(3.7, 11.3, 7.9);
      part *= .62;
    }
    return sum / 1.122;
  }

  // How high the heap over this place reaches above the base (x; under 0 there is none), and how old it is (y): a young one is firm, an old one frays.
  vec2 heap(vec2 p) {
    p += shift;
    float old = smoothstep(.34, .72, flatNoise(p * .43, 61).x);
    vec2 under = p - toSun.xz / toSun.y * (BASE + .4) - shift;
    // Outlines bent at two scales.
    p += .5 * (flatNoise(p, 3) - .5) + .2 * (flatNoise(p * 2.9, 13) - .5);
    ivec2 cell = ivec2(floor(p / CELL));
    float top = -1.;
    for (int k = 0; k < 9; k++) {
      ivec2 at = cell + ivec2(k % 3, k / 3) - 1;
      // Heaps gather in groups, with wide gaps between.
      float crowd = flatNoise(vec2(at) * .37, 41).x;
      uint n = mixed(uvec3(ivec3(at, 11) + 4096)), m = mixed(uvec3(ivec3(at, 5) + 4096));
      if (float(n & 1023u) / 1023. > mix(.12, .95, smoothstep(.3, .75, crowd))) continue;
      vec2 middle = (vec2(at) + .18 + .64 * vec2((n >> 10) & 1023u, n >> 22) / 1023.) * CELL;
      float wide = mix(.2, .95, pow(float(m & 1023u) / 1023., 1.7)) * mix(.75, 1.12, crowd);
      float turn = 6.2832 * float(m >> 22) / 1023.;
      vec2 off = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * (p - middle);
      float here = (.05 + .68 * wide) * (1. - dot(off * vec2(.72, 1.25), off * vec2(.72, 1.25)) / (wide * wide));
      // Neighbours grow into one another.
      float join = max(.14 - abs(top - here), 0.) / .14;
      top = max(top, here) + join * join * .035;
    }
    // The sun stands clear.
    return vec2(top - 2.5 * exp(-dot(under, under) * .55), old);
  }

  // The heap's height at the last place asked for.
  float reached;

  // How thick the cloud is here, from 0 to 1, its skin softened over at least that many kilometres. The folds are drawn where the eye looks and next to it.
  float density(vec3 q, int octaves, float skin, bool fine) {
    reached = -1.;
    float up = q.y - BASE;
    if (up < 0. || up > DEEP) return 0.;
    vec2 lump = heap(q.xz);
    reached = lump.x;
    if (lump.x < -.3) return 0.;
    // The base is level, but not a plate.
    up -= .1 * flatNoise(q.xz * 3.1, 23).x + .06 * flatNoise(q.xz * 8.3, 29).x;
    if (up < 0.) return 0.;
    float n = billows(q * vec3(2.6, 3., 2.6), octaves);
    // The billows shape the outline at the base too, only less: the air there is still.
    float s = lump.x + (n - .62) * mix(.4, .8, smoothstep(0., .25, up)) - up;
    // Firm at a young heap's crown; thin and torn at its foot, and all over an old one.
    float frayed = max(lump.y, .7 * (1. - smoothstep(.05, .35, up)));
    float soft = max(skin, mix(.1, .34, frayed));
    float d = clamp(s / soft, 0., 1.) * smoothstep(0., .4 * soft, up);
    if (d <= 0.) return 0.;
    float torn = fine ? folds(q * vec3(6.5, 8.5, 6.5) + .5 * n) : .36;
    float bite = mix(.75, 1.15, frayed) * torn;
    return clamp((d - bite) / max(1. - bite, .2), 0., 1.) * mix(1., .5, lump.y);
  }

  // A thin veil of ice far above, combed by the wind: how much of the blue it hides.
  float veil(vec3 d) {
    vec2 p = mat2(.82, .57, -.57, .82) * d.xz / max(d.y, .08) * 8.;
    p += 4.5 * flatNoise(p * .07, 71) + .35 * flatNoise(p * .5, 73);
    vec2 k = p * vec2(.11, .42);
    float strands = 0., part = .5;
    for (int o = 0; o < 6; o++) {
      strands += part * flatNoise(k, 83 + o).x;
      k = k * vec2(1.95, 2.3) + 7.7;
      part *= .56;
    }
    return smoothstep(.35, .85, flatNoise(p * .06, 79).x) * smoothstep(.42, 1., strands) * smoothstep(.06, .35, d.y);
  }

  void main() {
    vec2 at = gl_FragCoord.xy / size;
    float a = (at.x > .5 ? at.x - 1. : at.x) * 6.2831853;
    float y = max(at.y * at.y, .0004);
    float side = sqrt(1. - y * y);
    vec3 d = vec3(cos(a) * side, y, sin(a) * side);
    float toward = dot(d, toSun);
    float rim = .82 + .5 * pow(max(toward, 0.), 6.) + .16 * toward * toward;
    // The layer curves away with the earth, so a level view leaves it at some seventy kilometres and not at the end of the world.
    float reach = 75.;
    float t = min(BASE / y, reach), end = min((BASE + DEEP) / y, reach);
    float through = 1.;
    vec3 light = vec3(0.);
    float seen = 0., weigh = 0.;
    bool inside = false;
    // One loop walks along the view and, from each place inside a cloud, eight steps toward the sun: two loops would cost the shader's compiler twice the time.
    int lit = -1;
    float here = 0., depth = 0., from = 0., to = 0.;
    for (int i = 0; i < 2400; i++) {
      float fine = .011 + .003 * t;
      if (lit < 0) {
        if (t > end || through < .012) break;
        here = density(d * t, 4, 0., true);
        if (here <= 0.) {
          inside = false;
          t += reached > -.4 ? fine * 1.4 : fine * 5.;
        } else if (!inside) {
          // Step back to meet the skin of the heap finely.
          inside = true;
          t -= fine * .8;
        } else {
          lit = 0;
          depth = 0.;
          from = 0.;
          to = .03;
        }
        continue;
      }
      if (lit < 8) {
        // Each sample stands for a longer way than the last, so it is softened over a longer one: sharp ones would show as steps.
        depth += density(d * t + toSun * mix(from, to, .5), lit < 2 ? 3 : lit < 4 ? 2 : 1, 1.6 * (to - from), lit < 1) * (to - from);
        from = to;
        to = to * 1.55 + .025;
        lit++;
        continue;
      }
      lit = -1;
      depth *= THICK;
      float up = clamp((d.y * t - BASE) / .6, 0., 1.);
      // Light scatters many times in a cloud: the deeper parts still glow, softly.
      vec3 sun = sunlight * .31831 * rim * (.6 * exp(-.7 * depth) + .3 * exp(-.14 * depth) + .15 * exp(-.03 * depth));
      vec3 soft = mix(vec3(.46, .5, .58), vec3(.5, .66, .95), up) * mix(.86, 1.05, up);
      float taken = 1. - exp(-here * THICK * fine);
      light += through * taken * (sun + soft);
      weigh += through * taken;
      seen += through * taken * t;
      through *= 1. - taken;
      t += fine;
    }
    // Far heaps sink into the haze: what is behind them is the clear sky, which already has its colour.
    painted = vec4(light, 1. - through) * (weigh > 0. ? exp(-seen / weigh / 26.) : 1.);
    // The veil stands behind the heaps; sunlight goes through it, so it is brightest toward the sun.
    float ice = .24 * veil(d) * (1. - painted.a);
    painted += vec4(sunlight * .31831 * (.62 + .5 * pow(max(toward, 0.), 5.)) + vec3(.1, .13, .19), 1.) * ice;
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
  private fade = 0;

  constructor(toSun: Vector3) {
    this.material = new ShaderMaterial({
      name: 'clouds', glslVersion: GLSL3, depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false,
      uniforms: { size: { value: new Vector2() }, toSun: { value: toSun.clone().normalize() }, sunlight: { value: new Vector3(...SUN_LIGHT) }, shift: { value: new Vector2(...SHIFT) }, four: { value: 4 } },
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader,
    });
    const sheet = new Mesh(new PlaneGeometry(2, 2), this.material);
    sheet.frustumCulled = false;
    this.scene.add(sheet);
  }

  get done(): boolean { return this.fade === FADE_FRAMES; }
  get share(): number { return MathUtils.smoothstep(this.fade, 0, FADE_FRAMES); }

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

  /** Paints one slice, then returns the complete picture each frame its share changes. A still picture finishes both at once. */
  next(renderer: WebGLRenderer, all = false): Texture | null {
    if (this.done) return null;
    if (this.slice < SLICES) {
      const last = all ? SLICES : this.slice + 1;
      const [width] = WHOLE;
      this.paint(renderer, this.whole, Math.floor((this.slice * width) / SLICES), Math.floor((last * width) / SLICES));
      this.slice = last;
      if (last < SLICES) return null;
      this.material.dispose();
    }
    this.fade = all ? FADE_FRAMES : this.fade + 1;
    if (this.fade === FADE_FRAMES) this.quick.dispose();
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
