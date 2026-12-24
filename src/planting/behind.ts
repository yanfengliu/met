/**
 * What the fountains' water shows of all that stands about it. `BEHIND` is the page's own frame as far as it is drawn when the water comes up: every solid thing
 * in it, and how far off each is, for the pool to mirror; then the pool too, for the water in the air to bend. The room pass (src/viewer/contact-shading.ts)
 * draws into a target with four samples to a pixel and lets them run together at its end; here they run together early, into the same picture, and that is made
 * smaller. `ROUND` is what a fountain stands in, in all directions, taken once (src/viewer/plaza-round.ts), for whatever the frame does not hold. With neither
 * of them (in a section, on a card without such targets) the water works out for itself what it sees (./clear-water.ts `plazaRound`).
 */
import { HalfFloatType, LinearFilter, LinearMipmapLinearFilter, WebGLRenderTarget } from 'three';
import type { CubeTexture, Texture, WebGLRenderer } from 'three';

export const BEHIND = { picture: { value: null as Texture | null }, depth: { value: null as Texture | null }, shown: { value: 0 } };

export const ROUND = { picture: { value: null as CubeTexture | null }, shown: { value: 0 } };
/** How high over a fountain's y = 0 that picture is taken, metres. */
export const ROUND_UP = 0.4;

/** The framebuffers three.js keeps for a target (WebGLTextures.js): one, and one more where it has several samples. */
interface Buffers {
  readonly __webglMultisampledFramebuffer?: WebGLFramebuffer;
  readonly __webglFramebuffer?: WebGLFramebuffer;
}

let half: WebGLRenderTarget | null = null;
let taken = -1;
let under = false;

/**
 * Takes the frame for the render call under way: call before the first of the pools is drawn, with `air` false, and before the first of the water over them, with
 * `air` true.
 */
export function lookBehind(renderer: WebGLRenderer, air: boolean): void {
  const { frame } = renderer.info.render;
  if (frame === taken && (!air || !under)) return;
  taken = frame;
  under = !air;
  BEHIND.shown.value = 0;
  BEHIND.picture.value = BEHIND.depth.value = null;
  const target = renderer.getRenderTarget();
  // A mirror's picture is drawn with the exposure at 0 (src/viewer/light/frame-shader.ts).
  if (target === null || target.samples === 0 || renderer.toneMappingExposure === 0) return;
  const { properties, state } = renderer;
  const { __webglMultisampledFramebuffer: samples, __webglFramebuffer: whole } = properties.get(target) as Buffers;
  if (samples === undefined || whole === undefined) return;
  const { width, height } = target;
  half ??= new WebGLRenderTarget(1, 1, { type: HalfFloatType, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, depthBuffer: false });
  half.texture.name = 'behind-water';
  const [w, h] = [Math.ceil(width / 2), Math.ceil(height / 2)];
  half.setSize(w, h);
  renderer.initRenderTarget(half);
  const small = (properties.get(half) as Buffers).__webglFramebuffer;
  if (small === undefined) return;
  const gl = renderer.getContext() as WebGL2RenderingContext;
  // A pass that draws only a part of the frame (src/viewer/detail-blend.ts) would cut the smaller picture by the numbers of the large one.
  state.setScissorTest(false);
  state.bindFramebuffer(gl.READ_FRAMEBUFFER, samples);
  state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, whole);
  gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, air ? gl.COLOR_BUFFER_BIT : gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
  state.bindFramebuffer(gl.READ_FRAMEBUFFER, whole);
  state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, small);
  gl.blitFramebuffer(0, 0, width, height, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.LINEAR);
  state.setScissorTest(target.scissorTest);
  state.bindTexture(gl.TEXTURE_2D, (properties.get(half.texture) as { __webglTexture: WebGLTexture }).__webglTexture);
  gl.generateMipmap(gl.TEXTURE_2D);
  state.unbindTexture();
  state.bindFramebuffer(gl.FRAMEBUFFER, samples);
  BEHIND.picture.value = half.texture;
  BEHIND.depth.value = target.depthTexture;
  BEHIND.shown.value = 1;
}
