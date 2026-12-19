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
