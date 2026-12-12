# Review 1: implementation

## Target

The staged implementation in `met` on `0abd8976810596fa46054ed445df82a931b67efe`, tree `dfc71f46ca2b31236fbf27513df70813b7b3a62c`. The work covers the numbered gallery displays, artwork labels, viewer controls, sampling and placement tools, and their tests. The [first review with a verdict](1_implementation.md) includes the exact inputs that differ from the committed repair.

### Reproducing the initial review

The initial review covered code. For exact recovery start with the files of `6df073c416751d88e41209fe1c37454bba898eab`. These are the only earlier source lines needed. The Node snippet returns two maps of paths to exact file contents without writing the checkout. `repaired` covers [round 2](2_implementation.md) and `inputs` covers the first two rounds. With `inputs`, regenerate `src/model/galleries/placements.ts` with `npm run met-place`. Its initial SHA-256 is `2a67ee7fc4580ce88ee0d1587df3922a9ac6fe567df8a7dde3eaf4ed9e4e2fd7`. All other files match the committed repair.

```js
// Exact sources of the review run before F0. Read the named code revision and apply these edits
// from the end of each file. Return the original inputs in memory instead of changing the checkout.
import { execFileSync } from 'node:child_process';
const revision = 'db49cfc6bc9899485b2c1608ea5c6f190dde73bb';
const sources = new Map();
function restore(path, line, remove, ...original) {
  const lines = sources.get(path) ?? execFileSync('git', ['show', revision + ':' + path], { encoding: 'utf8' }).split('\n');
  lines.splice(line - 1, remove, ...original);
  sources.set(path, lines);
}
restore('docs/design/spec.md', 92, 1, "- **Galleries** is the first control inside View on the complete model. `gallery-picker` lists the numbered gallery visits by number and map heading (department when missing). Choosing one closes View, leaves walk mode, clears any section cut or floor filter, dismisses the previous card and sets the orbit camera. F or Walk from that named view starts the walk at the same eye and direction. Moving the camera clears the selection. A chapter alone lacks the complete building and offers no visits.");
restore('src/ui/menus.ts', 84, 2);
restore('src/ui/menus.ts', 82, 0, "      panel.appendChild(this.gallery);");
restore('src/ui/menus.ts', 74, 0, "      panel.appendChild(el('h2', { text: 'Galleries' }));");
restore('vite.config.ts', 40, 2, "            name: (id) => /\\/model\\/galleries\\/(objects-\\d+|samples-(?:wall-)?\\d+|placements)\\.ts$/.exec(id)?.[1] ?? null,");
restore('vite.config.ts', 18, 9);
restore('vite.config.ts', 14, 1);
export const repaired = new Map([...sources].map(([path, lines]) => [path, lines.join('\n')]));
restore('README.md', 145, 1, '| `solo=<chapter id>` | Build only that chapter, plus `site`. |');
restore('docs/design/spec.md', 183, 1, '| `solo=<chapter id>` | Build only that chapter (plus `site`), for fast isolated checks |');
restore('docs/design/spec.md', 57, 1);
restore('scripts/met-place-run.ts', 63, 1, '    views.push(JSON.stringify(galleryView(g, entries, exhibits, world, picker)));');
restore('scripts/met-place-run.ts', 39, 1, "      lines.push('  ' + got.placements.map((p) => JSON.stringify(p) + ',').join(' '));");
restore('scripts/met-place-run.ts', 13, 7);
restore('scripts/met-place-run.ts', 6, 1, "import type { GalleryPlacement } from '../src/model/galleries/display.js';");
restore('src/build/select.ts', 19, 1, '  return sequence.filter((step) => step.chapter === solo || step.chapter === SITE_CHAPTER);');
restore('src/build/select.ts', 15, 1, '/** Steps to build: every step, or with `solo` that chapter\'s steps plus the site chapter\'s. Returns null for an unknown chapter id. */');
restore('src/build/sequence.test.ts', 103, 2,
  '      expect(steps.length).toBe(SEQUENCE.filter((s) => s.chapter === chapter.id || s.chapter === SITE_CHAPTER).length);',
  '      expect(steps.every((s) => s.chapter === chapter.id || s.chapter === SITE_CHAPTER)).toBe(true);');
restore('src/build/sequence.test.ts', 99, 2, "  it('builds solo selections that keep only that chapter and the site', () => {");
restore('src/build/types.ts', 56, 2);
restore('src/model/galleries/steps.ts', 65, 1);
restore('tests/e2e/gallery.spec.ts', 58, 10);
restore('vite.config.ts', 26, 8);
export const inputs = new Map([...sources].map(([path, lines]) => [path, lines.join('\n')]));
```

## Reviewers and coverage

- Tree mutation audit: PASS (git status and git diff HEAD unchanged)
- **codex** (KEEP): model `gpt-6.2-sol` · effort=max

## Reports

### codex (KEEP)

**Changes requested.** The complete model’s placement, picking, and cards fit the existing architecture. The new gallery step breaks chapter-isolated captures. [Placement and walk coverage](../../../../src/model/galleries/placement.test.ts#L85)

Open `/?solo=koch-plaza-2014&shot=1` and check `window.__met.steps` for `galleries-objects-on-view`. Chapter isolation omits the older building chapters, yet the gallery step emits all 4,026 exhibits at their full-model coordinates. Displays float where their supporting floors and walls were omitted. Keep the gallery step out of chapter-isolated builds and add a regression check for this URL. The new browser tests cover the complete model only. [Chapter selection](../../../../src/build/select.ts#L16) · [Step registration](../../../../src/build/sequence.ts#L27) · [Gallery build](../../../../src/model/galleries/steps.ts#L68) · [Browser coverage](../../../../tests/e2e/gallery.spec.ts#L7)

## Findings and disposition

| ID | Finding | Disposition and reason | Repair or follow-up |
|---|---|---|---|
| F0 | The final chapter alone draws unsupported gallery exhibits. | Accepted. The display step needs the complete building. | Skip this step for every chapter in isolation. Check the step list and the reported URL in [round 2](2_implementation.md). |

## Verification

The staged unit tests and typecheck passed. The subsequent new regression test failed against the old selector with 23 steps instead of 22. ESLint independently flagged 13 decimal literals in the generated coordinates. The first production probe put 19.1 MB in one JavaScript file. The review reports use repository-relative links.

## Round outcome

One material finding, F0, required a repair. The focused check is in [round 2](2_implementation.md).
