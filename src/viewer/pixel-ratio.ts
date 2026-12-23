/**
 * How finely the canvas is drawn. The room is drawn into colour and depth of four samples a pixel (./contact-shading.ts), about 61 bytes for each pixel of the
 * canvas, so there is a most it may hold.
 */
/** The largest canvas the page draws a whole picture for, about 512 MiB of buffers. */
export const MAX_PIXELS = 3840 * 2160;
const MAX_PIXEL_RATIO = 2;

/**
 * Canvas pixels to a CSS pixel for a view of `area` CSS pixels on a screen of `device` pixels to one: the screen's own up to two, and on a view too large for that,
 * a 5K screen's, as many as it may hold, stretched over it by the browser rather than drawn without its corner shade, haze and white.
 */
export function pixelRatio(device: number, area: number): number {
  const wanted = device > 0 && Number.isFinite(device) ? Math.min(device, MAX_PIXEL_RATIO) : 1;
  return Math.min(wanted, Math.sqrt(MAX_PIXELS / Math.max(1, area)));
}
