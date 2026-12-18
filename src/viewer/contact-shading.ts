/**
 * Screen-space ambient occlusion for the uncut building. Keep the sun's shadow map and the
 * model's materials intact. Only the colour and depth drawn this frame enter the two filters.
 * The final draw is into the canvas, so screenshots, picking and the controls share a viewport.
 */
import { DepthTexture, FogExp2, HalfFloatType, NearestFilter, RGFormat, ShaderMaterial, Vector2, Vector4, WebGLRenderTarget } from 'three';
import type { Object3D, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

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
  vec3 point(vec2 uv) {
    return vec3((uv * 2.0 - 1.0) * lens.xy, -1.) * distanceAt(uv);
  }

  // Use the nearer depth difference on each axis. A strong depth discontinuity should
  // not bend the estimated surface towards a column just passing in front of it.
  vec3 tangentAt(vec2 uv, vec3 p, vec2 stepUV) {
    vec3 a = point(uv + stepUV) - p;
    vec3 b = p - point(uv - stepUV);
    return abs(a.z) < abs(b.z) ? a : b;
  }

  void main() {
    vec2 size = vec2(textureSize(roomDepth, 0));
    vec2 pixel = gl_FragCoord.xy * 2.0 - 0.5;
    vec2 uv = pixel / size;
    vec3 p = point(uv);
    float z = -p.z;
    gl_FragColor = vec4(0., z, 0., 1.);
    if (z > 105.) return;
    vec3 n = cross(tangentAt(uv, p, vec2(1., 0.) / size), tangentAt(uv, p, vec2(0., 1.) / size));
    if (dot(n, n) < 1.e-18) return;
    n = normalize(n);

    // A spiral on the projected disc. The radius spans about a metre at room scale,
    // tightening at close range to keep enough samples under the lip of a frame.
    float radius = min(1.45, 0.34 * z);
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
      vec2 tap = (pixel + offset) / size;
      vec3 d = point(tap) - p;
      float r2 = dot(d, d);
      float cosine = dot(n, d) * inversesqrt(max(r2, 1.e-9));
      float weight = max(0., 1. - r2 / (radius * radius));
      if (all(greaterThanEqual(tap, vec2(0.))) && all(lessThan(tap, vec2(1.)))) {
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
  uniform vec4 haze;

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
    vec2 uv = pixel / vec2(textureSize(roomDepth, 0));
    vec3 scene = texture(roomLight, uv).rgb;
    float z = distanceAt(uv);
    if (z < 105.) {
      float ao = obscured(pixel, z);
      scene *= max(vec3(.25), exp2(-ao * vec3(4.4, 4.6, 4.85)));
    }
    gl_FragColor = vec4(scene, 1.);
    // The sky dome does not write depth and, like the direct path, skips ACES.
    bool surface = texture(roomDepth, uv).r < 1.;
    if (surface) {
      #include <tonemapping_fragment>
    }
    #include <colorspace_fragment>
    // Match the direct renderer's fog_fragment, which runs in the output colour space.
    // At the edge of the ground the haze and untonemapped sky must have the same colour.
    if (surface) {
      float extinction = z * haze.w;
      vec3 horizon = linearToOutputTexel(vec4(haze.rgb, 1.)).rgb;
      gl_FragColor.rgb = mix(horizon, gl_FragColor.rgb, exp(-extinction * extinction));
    }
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
// Four colour and depth samples, their resolve and one half-size texture take about
// 61 bytes per drawing-buffer pixel. Keep this below 512 MiB even on a Retina display.
export const MAX_PIXELS = 3840 * 2160;

export class ContactShading {
  private readonly room = new WebGLRenderTarget(1, 1, { ...filtered, samples: 4, depthTexture: new DepthTexture(1, 1) });
  private readonly contact = new WebGLRenderTarget(1, 1, { ...filtered, format: RGFormat, depthBuffer: false });
  private readonly lens = new Vector4();
  private readonly haze = new Vector4();
  private readonly size = new Vector2();
  private readonly estimate: FullScreenQuad;
  private readonly display: FullScreenQuad;

  constructor() {
    const props = { vertexShader, depthTest: false, depthWrite: false };
    const uniforms = { roomDepth: { value: this.room.depthTexture }, lens: { value: this.lens } };
    this.estimate = new FullScreenQuad(new ShaderMaterial({ ...props, uniforms, fragmentShader: occlusion }));
    this.display = new FullScreenQuad(new ShaderMaterial({
      ...props, fragmentShader: composite,
      uniforms: { ...uniforms, haze: { value: this.haze }, roomLight: { value: this.room.texture }, contact: { value: this.contact.texture } },
    }));
  }

  /** Links the programs of `object`'s materials as the room pass draws them, into its target with the fog off; resolves when they are linked (./viewer.ts `compile`). */
  compile(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, object: Object3D): Promise<unknown> {
    const fog = scene.fog;
    const target = renderer.getRenderTarget();
    scene.fog = null;
    renderer.setRenderTarget(this.room);
    try {
      return renderer.compileAsync(object, camera, scene);
    } finally {
      scene.fog = fog;
      renderer.setRenderTarget(target);
    }
  }

  render(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera): void {
    const { x: width, y: height } = renderer.getDrawingBufferSize(this.size);
    const fog = scene.fog;
    if (width * height > MAX_PIXELS || !(fog instanceof FogExp2)) {
      this.room.setSize(1, 1);
      this.contact.setSize(1, 1);
      renderer.render(scene, camera);
      return;
    }
    this.room.setSize(width, height);
    this.contact.setSize(Math.ceil(width / 2), Math.ceil(height / 2));
    const p = camera.projectionMatrix.elements;
    this.lens.set(1 / p[0], 1 / p[5], p[10], p[14]);
    this.haze.set(fog.color.r, fog.color.g, fog.color.b, fog.density);
    scene.fog = null;
    try {
      renderer.setRenderTarget(this.room);
      renderer.render(scene, camera);
      renderer.setRenderTarget(this.contact);
      this.estimate.render(renderer);
    } finally {
      scene.fog = fog;
      renderer.setRenderTarget(null);
    }
    this.display.render(renderer);
  }
}
