# AGENTS.md — met

## What this is

A procedural three.js reconstruction of The Metropolitan Museum of Art's Fifth Avenue building in New York, outside and inside. The model is assembled from an ordered list of build steps, grouped in the chapters of the building's history, and the page shows the finished building; the owner removed the animated build replay (2026-11-11: "I don't need the animation of how the building came into being").

Non-goals: no imported meshes, scans or photo textures; no runtime network assets; no gallery-by-gallery interior (the major public spaces only). Artworks are procedural placeholders of real objects on view, built from The Met's CC0 collection data, which a script fetches by hand and never at runtime (owner, 2026-10-25); colours sampled from a public-domain object's image are data, not a photo texture.

Stack: Vite + TypeScript (strict) + Vitest + three.js, Playwright for capture and control tests. Node 24 (`.nvmrc`).

Read the section map at the top of `docs/design/spec.md` before substantial work, then the sections the work needs: it is the contract for the world frame, the build-step API and the page. Repo-specific rules: `docs/policies/local-rules.md`. Research and reference images: `docs/research/`.

<!-- FLEET-CANON:BEGIN sha=8b44e3e9b42d generated from ../fleet/FLEET.md by `npm run sync-canon` — do not edit inside this block; this repo's own rules go in docs/policies/local-rules.md -->
## Fleet constitution

Local rules cannot weaken `../fleet/FLEET.md`. [R13]

- Main agent owns delivery. Use subagents for independent work when they save main-thread tokens or improve speed or quality. Summarize bulky results. Keep small or tightly coupled tasks local. [R2, R3]
- `main` in primary checkout only. No side branches or linked worktrees. Check status first. Commit only your paths. Never revert or overwrite others' work. [R7]
- Push small coherent commits directly to `main`. Ask before force-pushing, history rewrites, deploying/publishing, major architecture/dependency/format/security changes, external actions or rule edits (propose in `../fleet/canon-candidates.md`). [R8, R14]
- Pass fast checks on intermediate commits. Pass full gates and inspect outgoing commits before push. Follow CI to completion. [R14, R15]
- Batch independent reads. Script routine work or lower effort. Back off after empty polls. At milestones trim stale context, keep evidence. [R5, R6]
- For substantial or high-risk changes, use independent review when available. Review the exact revision against the task's criteria; `../fleet/docs/skills/multi-cli-review.md` provides the review mechanics. [R10]
- Desktop only unless specified. Verify visuals headlessly at full resolution. Stop after 5 failed attempts per root cause. [R11, R16]
- Test or lint invariants and owner defects. Log owner defects in `docs/learning/defect-register.md`. Gitignore raw output. No binaries >512 KiB, files >1 MiB or `docs/devlog/`. Keep multi-session plans/reviews in `docs/work/`. [R9, R17, R23, R24]
- Node 24 baseline; plain words, one line per paragraph. Reviewers never hardcode CLI versions or model IDs; use the latest flagship model at highest thinking effort with fallback per `../fleet/docs/skills/multi-cli-review.md`. [R25, R28, R29]
<!-- FLEET-CANON:END -->

## Gates

npm, Vite, strict TypeScript, Vitest, ESLint and Playwright on the installed system Chrome (no browser download).

Each gate below is one line; read more when the work reaches it: its bounds and reproducing inputs in its test file's header, its red proofs there or in `docs/learning/gate-proofs.md`, the behaviour it holds in `docs/design/spec.md`, its findings in its work unit's reviews (`docs/work/`).

`npm run verify` is the gate for a tree that is handed back or lands: the five commands below, in this order, each timed and printed with no budget asserted, which `npm run budgets` does.

- `npm test`: Vitest over `src/**/*.test.ts` and `scripts/**/*.test.ts` (including `src/repo-conventions.test.ts` and `src/cited-images.test.ts`), with a 60 s per-test timeout (`vitest.config.ts`) and headroom checks (`scripts/test-headroom.ts`).
- `npm run typecheck`: `tsc --noEmit`, strict plus `noUncheckedIndexedAccess`, over `src/`, `scripts/`, `tests/` and the root configs.
- `npm run lint`: ESLint with typescript-eslint strict type-checked rules, `--max-warnings 0`.
- `npm run build`: `tsc --noEmit && vite build`, the two-page site (`index.html`, `parts.html`) into `dist/`.
- `npm run test:e2e`: Playwright (`tests/e2e/`) against a dev server it starts through real input. On Windows its workers connect to a Chrome in a separate, non-interactive window station, where its pointer lock cannot confine or move the owner's cursor (`tests/e2e/global-setup.ts`, `scripts/window-station.ts`); a headed run (`--headed`), `PWDEBUG`, or `MET_E2E_DESKTOP=1` (needs owner agreement and fails `cursor.spec`) keeps it on the desktop. On Windows the setup first checks `port-pool.ts` and stops if uncollected closed sockets hold over half its local ports.

`npm run budgets` is the gate for the timing budgets (`scripts/budgets.ts`): with `MET_BUDGETS=1` it runs `npm test` (headroom enforced) and `npm run test:e2e -- --grep @budget` (each budget in `docs/design/spec.md`, Budgets). It refuses `MET_CPU_THROTTLE` over 1. Run it through the gate lock, with nothing else heavy running, before landing a change that can alter frame, build, or test cost; a landing that cannot says so in its record.

Capture (not in `verify`; run before a visual handoff and read every image at native resolution): `MET_PORT=<port> npm run shots` writes the standard set to `.shots/shots/` and prints the revision, dirty flag, GPU and times; `npm run sweep -- [--count 12] [--seed <n>] [--solo <chapter>]` writes seeded random cameras to `.shots/sweep-<seed>/` and prints the seed. Both start and stop their own Vite server on `MET_PORT` and drive the system Chrome.

Catalogue (not in `verify` or CI; run by hand when the picks change): `npm run met-catalogue` regenerates `src/model/collection/catalogue.ts` from `picks.ts` through The Met's Collection API, all or nothing, and with `-- --fit-out` the fit-out pieces' records alone, keeping every placeholder's entry as committed (how it fetches, caches, samples and exits: `docs/research/collection.md`). `npm run met-floormap` regenerates `src/model/galleries/floormap-*.ts` from The Met's floor map, and `npm run met-galleries` the galleries' objects from its Open Access CSV and Collection API, each all or nothing (`docs/research/galleries.md`).

Deploy (not in `verify`): every push to `main` runs `.github/workflows/pages.yml`: the unit tests, typecheck, lint and build, then `dist/` to GitHub Pages; e2e stays local.

Audit gate: `npm run audit:runtime` (`--omit=dev`) and `npm run audit:full` must both report 0 vulnerabilities at `--audit-level=high`; rerun both on dependency changes. Runtime dependencies: `three` and `three-mesh-bvh`, the latter pinned exactly (0.9.15) for the walk collision and the zoom's pick.

Load: `MET_CPU_THROTTLE=<n>` slows the page's CPU n times once loaded (`tests/e2e/helpers.ts` `throttle`); `routes.spec` and `walk.spec` must pass three runs in a row at 4× and at 1×.

Each session sets its own `MET_PORT` (default 5310) for `npm run dev` and `npm run test:e2e`, never another session's server; a taken port fails the run. The server on a port keeps its Vite cache in `node_modules/.vite-met/<port>` (`scripts/met-port.ts`); a tool that starts Vite with a config of its own sets its own `cacheDir`, since Vite's default folder is shared by the whole checkout and replaced whole.

## Invariants & boundaries

- Reference photos are never committed. `docs/research/` records each one's URL, licence and what it shows; local copies, renders and captures live only under ignored paths (`.shots/`, `output/`, `tmp/`, `research/cache/`). One render is the exception (owner, 2026-11-11): `public/preview.jpg`, the README's picture and the page's link-preview image, a 1200×630 JPEG under 300 KiB, retaken by hand when the look changes (docs/design/spec.md, First load: Head).
- Screenshot contract: `?shot=1` renders the requested state with no animation and sets `window.__shotReady` after at least 5 frames; the renderer keeps `preserveDrawingBuffer: true`; capture reads state only from the read-only `window.__met`.
- Determinism contract: building the steps gives the same meshes (instance matrices, counts, visibility, fold slots) and lights byte for byte every time (`src/build/timeline.test.ts`); the page builds them once, and nothing it does afterwards writes them but layer masks (the door layer's, the floor view's and the sight filter's); the detail layer folds by a texture of its own.

## Conventions

- Files under 500 lines (`src/repo-conventions.test.ts`).
