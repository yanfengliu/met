import type { FormData } from '../../../build/forms.js';

/**
 * The bytes of the detailed and mid forms of the armours the model places (./far.ts `PLACED_ARMOURS`), by their digests (src/build/forms.ts
 * `digest`), for the tests alone: ./kit.test.ts, ./mounted.test.ts and ./lochner.test.ts hold them under Node, from the kit's first build, on the page's thread's path
 * and the worker's, and tests/e2e/detail.spec.ts holds them in Chrome, on the page's thread and in the page's module worker, from the dev server's
 * modules. V8 builds the same bytes in both, though Chrome's rounds `Math.sin`, `cos`, `exp`, `atan2` and `acos` otherwise than Node's in the last
 * place of a float64 on some inputs: every test of the kit that could tip on that place, the diagonal a cell is split along and the triangles a wrap
 * drops, is made on positions rounded to float32, as the form stores them (./stored.ts, ../sculpture/out.ts `Out.pos`; review 2 of work unit 35, F0).
 * Another engine may still round otherwise (docs/design/spec.md, Build-step API: Detailed forms).
 */
export const NEAR_DIGESTS: Readonly<Record<number, string>> = { 22973: '915dd14f', 22874: 'cdf1450f', 35739: '614118b5' };
/** Their mid forms' (./form.ts `standingRecord`, ./mounted-form.ts `mountedRecord`, level 'mid'), held as the detailed forms' are. */
export const MID_DIGESTS: Readonly<Record<number, string>> = { 22973: 'd210d396', 22874: '09c4768f', 35739: '34261ccb' };

/**
 * A form's shape alone: a 32-bit FNV-1a, as src/build/forms.ts `digest`, over its positions, normals, index and pattern, and not its colour or finish.
 * The same tests hold it beside each form's digest, so that a change of colour alone, which re-pins the digests, shows by these the shape unchanged.
 */
export function shapeDigest(form: Pick<FormData, 'position' | 'normal' | 'index' | 'pattern'>): string {
  let h = 0x811c9dc5;
  for (const view of [form.position, form.normal, form.index, ...(form.pattern === undefined ? [] : [form.pattern])]) {
    for (const byte of new Uint8Array(view.buffer, view.byteOffset, view.byteLength)) h = Math.imul(h ^ byte, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}
/** The detailed, mid and far forms' shapes (`shapeDigest`). */
export const NEAR_SHAPES: Readonly<Record<number, string>> = { 22973: 'bbd8cca8', 22874: '337afc35', 35739: '3b7cc841' };
export const MID_SHAPES: Readonly<Record<number, string>> = { 22973: '667743f4', 22874: '71e0390b', 35739: 'bca5470c' };
export const FAR_SHAPES: Readonly<Record<number, string>> = { 22973: 'f889dc2f', 22874: 'fb507768', 35739: '072278a2' };
