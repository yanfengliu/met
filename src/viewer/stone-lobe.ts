/**
 * A mirrored room as ground stone shows it. The mirror's picture is drawn from under a level floor; this filter asks, for each of its pixels, what the stone where
 * that line of sight crosses the floor sends to the eye: 32 of the facets the eye sees there (the distribution of visible normals of the materials' own GGX), each
 * reading the picture where its turned ray meets the room. So a foot stays sharp where it stands, what is farther off softens and is drawn out toward the eye, and a
 * ray turned under the horizon, which would meet the floor again, is left out. One filtered picture for a fine grind and one for a coarse.
 */
import { HalfFloatType, LinearFilter, Matrix4, NoBlending, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderTarget } from 'three';
import type { PerspectiveCamera, Texture, WebGLRenderer } from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

/** The roughnesses filtered for; a floor between them mixes the two pictures. */
export const FINE = 0.3;
export const COARSE = 0.5;
const FACETS = 32;

const fragmentShader = /* glsl */ `
  uniform sampler2D room;
  uniform highp sampler2D roomDepth;
  uniform highp mat4 clip;
  uniform highp mat4 back;
  uniform vec3 under;
  uniform float level;
  uniform float horizon;
  uniform vec2 lens;
  uniform float rough;
  varying vec2 at;

  vec2 address(vec3 p) {
    vec4 q = clip * vec4(p, 1.);
    return .5 + .5 * q.xy / max(q.w, 1e-4);
  }

  // How far from the floor point p the thing the picture shows at uv is.
  float offFloor(vec2 uv, vec3 p) {
    vec4 hit = back * vec4(vec3(uv, texture(roomDepth, uv).r) * 2. - 1., 1.);
    return hit.w > 1e-6 ? min(distance(hit.xyz / hit.w, p), 70.) : 70.;
  }

  void main() {
    vec2 size = vec2(textureSize(room, 0));
    // The picture's near plane is the floor, and under its horizon it holds only the plain light of the walls' feet (./floor-mirror.ts).
    float rim = horizon + 1. / size.y;
    vec2 here = vec2(at.x, max(at.y, rim));
    vec4 foot = back * vec4(here * 2. - 1., -1., 1.);
    vec3 ray = normalize(foot.xyz / foot.w - under);
    vec2 ahead = normalize(ray.xz);
    float slope = max(ray.y, (level - under.y) / 90.);
    ray = vec3(ahead * sqrt(1. - slope * slope), slope).xzy;
    float gap = (level - under.y) / slope;
    vec3 p = under + ray * gap;
    float off = offFloor(here, p);

    // The eye in the stone's own frame: x toward it, y across, z up.
    vec3 eye = vec3(sqrt(1. - slope * slope), 0., slope);
    float a = rough * rough;
    vec3 stretched = normalize(vec3(a * eye.x, 0., eye.z));
    float bend = sqrt(a * a + (1. - a * a) * slope * slope);
    float shown = 2. * slope / (slope + bend);
    vec4 sum = vec4(0.);
    float weight = 0.;
    for (int i = 0; i < ${String(FACETS)}; i++) {
      float turn = 2.3999632 * float(i) + .4;
      float z = 1. - (float(i) + .5) / ${FACETS.toFixed(1)} * (1. + stretched.z);
      float round = sqrt(max(1. - z * z, 0.));
      vec3 facet = vec3(round * cos(turn), round * sin(turn), z) + stretched;
      facet = normalize(vec3(a * facet.x, a * facet.y, facet.z));
      vec3 turned = reflect(-eye, facet);
      if (turned.z <= .001) continue;
      vec3 to = vec3(-ahead * turned.x + vec2(-ahead.y, ahead.x) * turned.y, turned.z).xzy;
      vec2 uv = address(p + to * off);
      float met = offFloor(vec2(clamp(uv.x, 0., 1.), clamp(uv.y, rim, 1.)), p);
      uv = address(p + to * met);
      // The share of the lobe this facet stands for, as an area of the picture, picks how fine to read it.
      float d = facet.z * facet.z * (a * a - 1.) + 1.;
      float chance = shown * a * a / (3.14159265 * d * d) / (4. * slope);
      float seen = met / (gap + met);
      float cosine = inversesqrt(1. + dot((uv - .5) / lens, (uv - .5) / lens));
      float pixels = seen * seen / (${FACETS.toFixed(1)} * chance) * size.x * size.y * lens.x * lens.y / (cosine * cosine * cosine);
      float blur = clamp(.5 * log2(max(pixels, 1e-6)) + .5, 0., 6.);
      uv.y = max(uv.y, rim);
      float keeps = 2. * turned.z / (turned.z + sqrt(a * a + (1. - a * a) * turned.z * turned.z));
      sum += keeps * vec4(textureLod(room, uv, blur).rgb, seen);
      weight += keeps;
    }
    gl_FragColor = sum / max(weight, 1e-4);
  }
`;

export class StoneLobe {
  private readonly targets: readonly { readonly rough: number; readonly target: WebGLRenderTarget }[];
  private readonly uniforms = {
    room: { value: null as Texture | null },
    roomDepth: { value: null as Texture | null },
    clip: { value: new Matrix4() },
    back: { value: new Matrix4() },
    under: { value: new Vector3() },
    level: { value: 0 },
    horizon: { value: 0 },
    lens: { value: new Vector2() },
    rough: { value: FINE },
  };
  private readonly quad: FullScreenQuad;
  private readonly ahead = new Vector3();
  private readonly far = new Vector4();

  constructor(width: number, height: number) {
    this.targets = [FINE, COARSE].map((rough) => {
      const target = new WebGLRenderTarget(width, height, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
      target.texture.name = `stone-${String(rough)}`;
      return { rough, target };
    });
    this.quad = new FullScreenQuad(new ShaderMaterial({
      name: 'stone-lobe', uniforms: this.uniforms, fragmentShader, blending: NoBlending, depthTest: false, depthWrite: false, toneMapped: false, fog: false,
      vertexShader: 'varying vec2 at;\nvoid main() {\n  at = uv;\n  gl_Position = vec4(position.xy, 0., 1.);\n}',
    }));
  }

  /** The room's light as the fine and the coarse grind send it on, with how much of the way to the thing seen lies past the floor (0 to 1) in the fourth channel. */
  get fine(): Texture | null { return this.targets[0]?.target.texture ?? null; }
  get coarse(): Texture | null { return this.targets[1]?.target.texture ?? null; }

  /** Filters `picture`, drawn by `camera` (upright, its near plane laid on the floor) from below a floor at `level`. */
  filter(renderer: WebGLRenderer, picture: WebGLRenderTarget, camera: PerspectiveCamera, level: number): void {
    const { uniforms } = this;
    uniforms.room.value = picture.texture;
    uniforms.roomDepth.value = picture.depthTexture;
    const clip = uniforms.clip.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    uniforms.back.value.copy(clip).invert();
    uniforms.under.value.copy(camera.position);
    uniforms.level.value = level;
    const { elements } = camera.projectionMatrix;
    uniforms.lens.value.set(elements[0] / 2, elements[5] / 2);
    camera.getWorldDirection(this.ahead).setY(0).normalize();
    const flat = this.far.set(this.ahead.x, 0, this.ahead.z, 0).applyMatrix4(clip);
    uniforms.horizon.value = flat.w > 1e-3 ? Math.min(1, Math.max(0, 0.5 + (0.5 * flat.y) / flat.w)) : 0;
    for (const { rough, target } of this.targets) {
      uniforms.rough.value = rough;
      renderer.setRenderTarget(target);
      this.quad.render(renderer);
    }
  }
}
