/**
 * The room and its display curve, with screen-space ambient occlusion for the uncut building. Keep the sun's shadow map and the
 * model's materials intact. Only the colour and depth drawn this frame enter the two filters.
 * The final draw is into the canvas, so screenshots, picking and the controls share a viewport.
 */
import { DepthTexture, FogExp2, HalfFloatType, Matrix3, NearestFilter, RGFormat, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderTarget } from 'three';
import type { Object3D, PerspectiveCamera, Scene, Texture, WebGLRenderer } from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { prepareTextures } from '../model/texture-uniform.js';
import { MAX_PIXELS } from './pixel-ratio.js';
import { CAP_ALPHA, CUT_COLOUR } from './section-cut.js';
import { BlendWindow, drawDistant } from './detail-blend.js';
import type { DetailBlend } from './detail-blend.js';
import { filmShader, squeezeShader } from './light/film.js';
import { skyPlace } from './light/sky-dome.js';
import { withoutWaiting } from './arrivals.js';
import { linkContactPasses } from './startup.js';

const vertexShader = /* glsl */ `
  void main() {
    gl_Position = vec4(position.xy, 0., 1.);
  }
`;

// The perspective camera's near plane changes during a zoom. Invert its actual projection
// matrix terms, keeping the minus sign of view Z out of distance and tolerance calculations.
const depth = /* glsl */ `
  uniform highp sampler2D roomDepth;
  uniform vec4 lens;
  float distanceAt(vec2 uv) {
    return lens.w / (texture(roomDepth, uv).x * 2.0 - 1.0 + lens.z);
  }
`;

const occlusion = depth + /* glsl */ `
  // Keep differences between neighbours in pixel space until the
  // last multiply. In view space, adjacent points can be metres from
  // the axis but just millimetres apart.
  vec2 size, pixel, centre, pitch;
  float z;
  vec3 offsetTo(vec2 delta) {
    float tap = distanceAt((pixel + delta) / size);
    float dz = tap - z;
    return vec3((centre * dz + delta * tap) * pitch, -dz);
  }

  // A depth break on one side should not tilt the whole surface.
  vec3 tangentAt(vec2 stepPixel) {
    vec3 a = offsetTo(stepPixel);
    vec3 b = -offsetTo(-stepPixel);
    return abs(a.z) < abs(b.z) ? a : b;
  }

  void main() {
    size = vec2(textureSize(roomDepth, 0));
    pixel = gl_FragCoord.xy * 2.0 - 0.5;
    vec2 uv = pixel / size;
    centre = pixel - size * .5;
    pitch = 2. * lens.xy / size;
    z = distanceAt(uv);
    gl_FragColor = vec4(0., z, 0., 1.);
    if (z > 105.) return;
    vec3 n = cross(tangentAt(vec2(1., 0.)), tangentAt(vec2(0., 1.)));
    if (dot(n, n) < 1.e-18) return;
    n = normalize(n);

    // A spiral on the projected disc. The radius spans about a metre at room scale,
    // tightening at close range to keep enough samples under the lip of a frame.
    float radius = min(.9, .34 * z);
    float pixels = radius * size.y / (2. * lens.y * z);
    vec3 h = fract(gl_FragCoord.xyx * vec3(.1031, .103, .0973));
    h += dot(h, h.yzx + 33.33);
    float angle = 6.2831853 * fract((h.x + h.y) * h.z);
    vec2 direction = vec2(cos(angle), sin(angle));
    float sum = 0.;
    const int count = 18;
    for (int i = 0; i < count; ++i) {
      float t = (float(i) + .5) / float(count);
      vec2 offset = round(direction * (1.5 + t * t * pixels));
      vec2 tap = pixel + offset;
      vec3 d = offsetTo(offset);
      float r2 = dot(d, d);
      float cosine = dot(n, d) * inversesqrt(max(r2, 1.e-9));
      float weight = max(0., 1. - r2 / (radius * radius));
      if (all(greaterThanEqual(tap, vec2(0.))) && all(lessThan(tap, size))) {
        sum += max(0., cosine - .065) * weight * weight;
      }
      direction = mat2(-.7373689, .6754903, -.6754903, -.7373689) * direction;
    }
    float fade = 1. - smoothstep(55., 105., z);
    gl_FragColor.r = fade * sum / float(count);
  }
`;

const composite = depth + /* glsl */ `
  uniform sampler2D roomLight;
  uniform sampler2D contact;
  uniform vec4 patchBox;
  uniform float exposure;
  uniform bool section;
  ${squeezeShader}
  #ifndef STORE_PATCH
    // What each colour is multiplied by, so that the light the eye is used to is drawn nearly white (./light/eye.ts).
    uniform vec3 white;
    uniform sampler2D distantLight;
    uniform vec4 patchWeights;
    uniform vec4 limits[4];
    uniform sampler2D clearSky;
    uniform mat3 toWorld;
    uniform float haze;
    uniform vec3 cutColour;
    ${filmShader}
    ${skyPlace}

    // Even noise between pixels, one step of the screen's 256 either way: long gradients in the sky stay free of bands.
    float grain(vec2 p) {
      return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715))));
    }
  #endif

  float obscured(vec2 pixel, float z) {
    // Smooth the half-size estimate only between neighbours on the same surface.
    vec2 base = floor(pixel * .5);
    vec2 inv = 1. / vec2(textureSize(contact, 0));
    vec2 f = (pixel - .5) * .5 - base;
    float sum = 0.;
    float weight = .002;
    float range = 1. / max(.04, .025 * z);
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 delta = vec2(float(x), float(y));
        vec2 sampleAO = texture(contact, (base + .5 + delta) * inv).rg;
        float dz = (sampleAO.g - z) * range;
        vec2 offset = f - delta;
        float w = exp2(-.68 * dot(offset, offset) - dz * dz);
        sum += sampleAO.r * w;
        weight += w;
      }
    }
    return sum / weight;
  }

  void main() {
    vec2 pixel = gl_FragCoord.xy;
    #ifdef STORE_PATCH
      pixel += patchBox.xy;
    #endif
    vec2 uv = pixel / vec2(textureSize(roomDepth, 0));
    vec4 room = texture(roomLight, uv);
    // The cap contributes no radiance. Recover the average of just the uncovered samples
    // before the display curve, then fill the remaining area with the flat cut colour.
    float cap = section ? clamp(round(room.a * ${(4 / CAP_ALPHA).toFixed(3)}) * .25, 0., 1.) : 0.;
    vec3 scene = releaseLight(room.rgb / max(.25, 1. - cap), exposure);
    float z = distanceAt(uv);
    if (!section && z < 105.) {
      float ao = obscured(pixel, z);
      // Corners keep out the soft light alone, and the sun's beam falls where its shadow map says (./light/frame-shader.ts).
      scene *= mix(vec3(1.), max(vec3(.12), exp2(-ao * vec3(5.6, 5.8, 6.1))), room.a);
    }
    #ifdef STORE_PATCH
      gl_FragColor = vec4(scene, min(z, 65000.));
    #else
      // Blend the fully shaded light with its counterpart, before the
      // single display transform. Both include the same-frame occlusion.
      if (dot(patchWeights, vec4(1.)) > 0. && all(greaterThanEqual(pixel, patchBox.xy))
         && all(lessThan(pixel, patchBox.zw))) {
        for (int i = 0; i < 4; ++i) {
          vec4 b = limits[i];
          if (patchWeights[i] > 0. && all(greaterThanEqual(pixel, b.xy)) && all(lessThan(pixel, b.zw))) {
            vec4 also = texelFetch(distantLight, ivec2(pixel - patchBox.xy), 0);
            scene = mix(scene, also.rgb, patchWeights[i]);
            z = mix(z, also.a, patchWeights[i]);
            break;
          }
        }
      }
      // Haze is light too: the horizon's, from the side the eye looks to. The air scatters blue light more than red, so what is far turns blue before it pales.
      // The sky writes no depth and already holds its own.
      if (texture(roomDepth, uv).r < 1.) {
        vec3 ray = toWorld * vec3((uv * 2. - 1.) * lens.xy, -1.);
        vec3 extinction = z * haze * length(ray) * vec3(.62, .85, 1.);
        vec3 horizon = textureLod(clearSky, clearSkyPlace(normalize(vec3(ray.x, .008 * length(ray.xz), ray.z))), 0.).rgb;
        scene = mix(horizon, scene, exp(-extinction * extinction));
      }
      // Apply the per-channel gain in one multiply. Combining exposure and
      // white after the light can put a stationary pixel either side of a
      // rounding boundary as the driver optimises this program.
      gl_FragColor = vec4(mix(filmCurve(scene * max(exposure * white, vec3(0.))), cutColour, cap), 1.);
    #include <colorspace_fragment>
      gl_FragColor.rgb += (grain(pixel) - .5) / 255.;
    #endif
  }
`;

/** The scene is multisampled before the depth lookup. Keep the browser's direct path on GPUs
 * without this combination, including those with WebGL 2 but no float colour attachments. */
export function supportsContactShading(renderer: WebGLRenderer): boolean {
  if (!renderer.extensions.has('EXT_color_buffer_float')) return false;
  const gl = renderer.getContext() as WebGL2RenderingContext;
  return [gl.RGBA16F, gl.DEPTH_COMPONENT24].every((format) => {
    const counts: unknown = gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES);
    return counts instanceof Int32Array && counts.includes(4);
  });
}

const filtered = { type: HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter } as const;

export class ContactShading {
  private readonly room = new WebGLRenderTarget(1, 1, { ...filtered, samples: 4, depthTexture: new DepthTexture(1, 1) });
  private readonly contact = new WebGLRenderTarget(1, 1, { ...filtered, format: RGFormat, depthBuffer: false });
  private readonly lens = new Vector4();
  private readonly haze = { value: 0 };
  private readonly section = { value: false };
  private readonly toWorld = new Matrix3();
  /** What the scene's light is multiplied by before the display curve (./light/eye.ts). */
  readonly exposure = { value: 1 };
  readonly white = { value: new Vector3(1, 1, 1) };
  private readonly size = new Vector2();
  private readonly estimate: FullScreenQuad;
  private readonly display: FullScreenQuad;
  private readonly save: FullScreenQuad;
  private readonly mix = new BlendWindow();
  private readonly patch = new WebGLRenderTarget(1, 1, { ...filtered, depthBuffer: false });
  private primed = false;
  private linked = false;
  private readonly clearSky: { value: Texture | null } = { value: null };

  constructor() {
    // The composite curves the light itself.
    const props = { vertexShader, depthTest: false, depthWrite: false, toneMapped: false };
    const uniforms = { roomDepth: { value: this.room.depthTexture }, lens: { value: this.lens } };
    this.estimate = new FullScreenQuad(new ShaderMaterial({ ...props, uniforms, fragmentShader: occlusion }));
    const light = {
      ...uniforms, roomLight: { value: this.room.texture }, contact: { value: this.contact.texture },
      patchBox: { value: this.mix.origin }, exposure: this.exposure, white: this.white, section: this.section,
    };
    this.save = new FullScreenQuad(new ShaderMaterial({
      ...props, fragmentShader: composite, defines: { STORE_PATCH: 1 }, uniforms: light,
    }));
    this.display = new FullScreenQuad(new ShaderMaterial({
      ...props, fragmentShader: composite,
      uniforms: {
        ...light, clearSky: this.clearSky, toWorld: { value: this.toWorld }, haze: this.haze, cutColour: { value: CUT_COLOUR },
        distantLight: { value: this.patch.texture }, patchWeights: { value: this.mix.weights }, limits: { value: this.mix.boxes },
      },
    }));
  }

  /** Asks for the programs of the passes over the drawn room. They read no scene, so this can come long before there is one (./viewer.ts). */
  link(renderer: WebGLRenderer): void {
    const target = renderer.getRenderTarget();
    renderer.setRenderTarget(this.contact);
    linkContactPasses(renderer, this.estimate, this.save, this.display);
    renderer.setRenderTarget(target);
    renderer.getContext().flush();
  }

  /** The clear sky's radiance by direction (./light/sky-dome.ts), which the haze takes its colour from. */
  under(clearSky: Texture): void {
    this.clearSky.value = clearSky;
  }

  /** Keep one allocation even as the projected rectangle changes size. */
  private reserve(width: number, height: number): void {
    this.patch.setSize(Math.min(width, Math.floor(3_500_000 / height)), height);
  }

  /** Links the programs of `object`'s materials as the room pass draws them, into its target with the fog off; resolves when they are linked (./viewer.ts `compile`). */
  compile(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, object: Object3D): Promise<unknown> {
    const fog = scene.fog;
    const target = renderer.getRenderTarget();
    scene.fog = null;
    try {
      if (this.room.width > 1 && this.room.height > 1) {
        this.reserve(this.room.width, this.room.height);
        renderer.initRenderTarget(this.patch);
      }
      renderer.setRenderTarget(this.room);
      return renderer.compileAsync(object, camera, scene);
    } finally {
      scene.fog = fog;
      renderer.setRenderTarget(target);
    }
  }

  /** Returns false if the viewer must draw the scene and caps directly on the canvas. */
  render(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, changes: readonly DetailBlend[] = [], caps?: Scene): boolean {
    const { x: width, y: height } = renderer.getDrawingBufferSize(this.size);
    const fog = scene.fog;
    if (width * height > MAX_PIXELS || !(fog instanceof FogExp2)) {
      this.room.setSize(1, 1);
      this.contact.setSize(1, 1);
      this.patch.setSize(1, 1);
      return false;
    }
    this.room.setSize(width, height);
    this.contact.setSize(Math.ceil(width / 2), Math.ceil(height / 2));
    const p = camera.projectionMatrix.elements;
    this.lens.set(1 / p[0], 1 / p[5], p[10], p[14]);
    this.haze.value = fog.density;
    this.toWorld.setFromMatrix4(camera.matrixWorld);
    this.section.value = caps !== undefined;
    scene.fog = null;
    const room = (): void => {
      renderer.setRenderTarget(this.room);
      // Submit every room program before the first draw asks the driver
      // whether an individual link has finished. Use the actual scene,
      // lights, fog state and linear target, including a first cropped view.
      if (!this.linked) {
        const materials = renderer.compile(withoutWaiting(scene), camera, scene);
        renderer.getContext().flush();
        prepareTextures(materials);
        this.linked = true;
      }
      renderer.render(scene, camera);
      if (caps) return;
      renderer.setRenderTarget(this.contact);
      this.estimate.render(renderer);
    };
    try {
      const held = changes.filter(f => f.far === 1);
      const area = this.mix.project(changes.filter(f => f.far < 1), camera, width, height);
      const draw = (): void => {
        if (area) {
          // Reserve at most 28 MB on top of the room. Reuse the buffer
          // across frames even as the projected rectangle changes size.
          const span = area.right - area.left, rows = area.top - area.bottom;
          this.reserve(width, height);
          if (span <= this.patch.width) {
            // The half resolution filter takes eighteen depth taps within
            // a disc of radius .34 times the eye distance at most. Leave
            // these taps and the upsampling kernel inside the first draw.
            const rim = Math.ceil(.17 * height / this.lens.y) + 8;
            this.room.scissor.set(area.left - rim, area.bottom - rim, span + 2 * rim, rows + 2 * rim);
            this.contact.scissor.set(Math.floor(area.left / 2) - 3, Math.floor(area.bottom / 2) - 3,
              Math.ceil(span / 2) + 6, Math.ceil(rows / 2) + 6);
            this.room.scissorTest = this.contact.scissorTest = true;
            try {
              drawDistant(area.forms, room);
            } finally {
              this.room.scissorTest = this.contact.scissorTest = false;
            }
            this.patch.viewport.set(0, 0, span, rows);
            renderer.setRenderTarget(this.patch);
            this.save.render(renderer);
          } else this.mix.weights.set(0, 0, 0, 0);
        }
        room();
      };
      if (caps) {
        // Resolve the multisampled target once. A second render into it could lose the first draw's samples.
        this.mix.weights.set(0, 0, 0, 0);
        scene.add(caps);
        room();
      } else if (held.length) drawDistant(held, draw);
      else draw();
      // Link and exercise this short pass with the other compositing
      // programs at startup, while the target still holds one texel.
      // Its first draw mid-walk previously occupied a whole frame.
      if (!this.primed) {
        this.primed = true;
        this.patch.viewport.set(0, 0, 1, 1);
        renderer.setRenderTarget(this.patch);
        if (!area) this.save.render(renderer);
      }
    } finally {
      if (caps) scene.remove(caps);
      scene.fog = fog;
      renderer.setRenderTarget(null);
    }
    this.display.render(renderer);
    return true;
  }
}
