# AGENTS.md — met

## What this is

A procedural three.js reconstruction of The Metropolitan Museum of Art's Fifth Avenue building in New York, outside and inside. The model is assembled from an ordered list of build steps, grouped in the chapters of the building's history, and the page shows the finished building; the owner removed the animated build replay (2026-11-11: "I don't need the animation of how the building came into being").

Non-goals: no imported meshes, scans or photo textures; no runtime network assets; no gallery-by-gallery interior (the major public spaces only). Artworks are procedural placeholders of real objects on view, built from The Met's CC0 collection data, which a script fetches by hand and never at runtime (owner, 2026-10-25); colours sampled from a public-domain object's image are data, not a photo texture.

Stack: Vite + TypeScript (strict) + Vitest + three.js, Playwright for capture and control tests. Node 24 (`.nvmrc`).

Read the section map at the top of `docs/design/spec.md` before substantial work, then the sections the work needs: it is the contract for the world frame, the build-step API and the page. Repo-specific rules: `docs/policies/local-rules.md`. Research and reference images: `docs/research/`.

<!-- FLEET-CANON:BEGIN sha=870b9c6be9bd generated from ../fleet/FLEET.md by `npm run sync-canon` — do not edit inside this block; this repo's own rules go in docs/policies/local-rules.md -->
## Fleet constitution

Shared rules for every repo under `github/`, kept in `../fleet/FLEET.md`; `../fleet/` is fleet's checkout beside this repo's primary checkout. Where a rule gives its reason, use the reason to judge cases the rule does not name; each `[Rn]`'s history is in `../fleet/docs/canon-rationale.md`. This repo's `docs/policies/local-rules.md` may add rules but cannot change these permissions or limits. [R13]

The main agent owns delivery and may implement directly. Use subagents when bounded, independent work or independent judgment materially improves speed or quality; keep small or tightly coupled work with one agent (owner directive, 2026-11-07). Also isolate noisy scans, bulk visual checks, or mechanical work in disposable subagents (smaller or lower-effort for mechanical work) to keep root context lean. [R2, R3]

The designated coordinator reads `../fleet/docs/skills/coordinator.md` before planning and after each compaction, and any agent reads that file's "Delegate" section before delegating. Before these kinds of work, read the matching section of `../fleet/docs/work-rules.md`: standing loops and unattended runs; editing skills, agent instructions or rules; handing off or stopping mid-task.

### Permissions

- Commit and push directly to `main` without asking. Force-pushing and rewriting history (they destroy history), and deploying and publishing (they reach other people), need the owner's OK. [R14]
- Ask before a major architecture or product change, a new major dependency, a change to a persistent format or a security boundary, or any other consequential action outside this machine, such as posting or sending something. [R8]
- Change fleet rules (FLEET.md, fleet skills and runbooks, agent memory) or add a rule to a repo's `docs/policies/local-rules.md` only when the owner asks, because the owner sets policy. You may add a proposal with its evidence to `../fleet/canon-candidates.md`, but not edit its entries. [R8]

### Sharing the machine

- Do all work in every repo directly on `main` in the primary checkout, including delegated work (owner directive, 2026-12-11). Do not create or use side branches or linked worktrees. Claude, Codex and Antigravity sessions share this checkout. Check the branch, index and working tree before starting or resuming. Coordinate overlapping edits and commit only your changes. Never revert, overwrite or delete changes you did not make. [R7]
- Done means verified, committed on `main` and pushed. Check the result yourself and inspect outgoing commits before pushing so you do not publish another session's unfinished work. Report where any unpublished work remains. [R14]

### Doing the work

- Commit early and often in small, coherent, single-purpose units (owner directives, 2026-11-25 and 2026-12-14), after each step that works and at every stopping point, never batching multiple steps or features into one commit, so every commit is easy to review and bisect and work is not lost if a session ends without warning. Every code commit on `main` must keep the tree working and pass fast relevant checks (say in the message which heavy gates were skipped); the repo's full gates must pass on the tree you push or deliver. Docs-only changes need content checks and any gate the repo names for docs, not runtime tests or CI waits. [R14]
- Prefer deterministic verification over code review (owner directive, 2026-11-27): encode invariants in automated tests, types, round-trips and real-runtime gates so bad code cannot pass, rather than relying on reviewers to catch it by eye. Key checks on what is required so an empty or hand-maintained list cannot pass silently, and derive full commit SHAs with `git rev-parse`, never from memory. Check the thing that should have changed (the file, the page, the number), not just the exit code or a tool's report: both can pass over a defect. Retest a blocker you inherit before repeating it. Never weaken a test or hide a failure to get green. [R9]
- Support desktop only unless the owner or product requirements specify another platform. Inspect visual and interactive work at full resolution through real controls, from fixed and random views, because passing tests say nothing about pixels; inspect bulk captures in a disposable subagent or before compacting so raw images stay out of main context. Run headless unless a visible window is needed. [R16]
- Slowness or contention timeouts on the critical path (CPU rendering on a GPU host, oversubscribed test workers) are defects to fix once, not work around. [R22]
- After pushing code, follow CI to the end; read a failed job's steps before blaming the code, since a billing limit fails jobs before any step runs. [R15]
- If a fix fails twice for one reason, rethink it. After five real repair attempts at one distinct root-cause defect, whatever the approach and counting earlier sessions, stop and report, unless the owner set another limit (docs-only record corrections do not count against the cap); for a problem that keeps winning, run the search in `../fleet/docs/skills/hard-problem.md`. Stop when the task's criteria are met; do not invent follow-up work. [R11]
- For substantial or high-risk changes, use independent review when available. Keep reviews bounded (owner directive, 2026-12-06): check whether the change solves its intended problem without side effects, catch architecture, risk and gate gaps, and ship when it does; never expand into unbounded review rounds. High-risk includes persistence and migrations, security and auth, concurrency, money, supply chain, and code changes in another repo. Review the exact revision against the task's criteria, and report if unavailable. Fix material findings, add a deterministic test for any real missed defect class, and check those fixes once without widening scope; note minor ones instead of another round. `../fleet/docs/skills/multi-cli-review.md` provides the review mechanics. [R10]
- A defect the owner reports gets a test for its whole class and an entry in `docs/learning/defect-register.md`, because a fix without a check tends to come back. [R17]
- Sessions run long: take new requests in the same session, and never hand off to a new session to shed context. Split work expected to need more than about 200k tokens of context into milestones, each landed as small commits on `main`. Keep working context lean rather than riding to the compaction ceiling: isolate bounded milestones in fresh subagents or compact between unrelated milestones when supported, and query large files, logs, diffs, and minified data by search, slice, or script instead of dumping whole files unless full content is needed. [R6]

### Records, sized to the work

- Read `docs/learning/lessons.md` at session start; it lists this repo's known traps, and its header says how to add one. [R18]
- No devlog (`docs/devlog/`; delete retired devlogs rather than keeping stale ones on disk, since Git retains their history); write outcome-first commit messages on main so `git log --first-parent` is the history (owner directive, 2026-11-28). Put local why in tests and code comments; keep cross-cutting architectural choices and tried dead ends in a live-edited section of `docs/design/` (edited or deleted in place when superseded, never append-only). Work spanning sessions, multiple writers, or independent review keeps its plan and reviews in `docs/work/` (`../fleet/docs/work-docs.md`); other work needs none. [R24]
- Raw output (logs, captures, screenshots) stays in ignored folders. Never commit a binary over 512 KiB or any file over 1 MiB; LFS needs the owner's OK. [R23]

### Style and environment

- Plain words; one line per paragraph, no hard wrapping. A report says what changed, how it was checked (including any check skipped or failed) and what is not done. [R25]
- Node 24 is the baseline. Products pin the model IDs they call in their own repo, and nowhere else. Reviewers never hardcode CLI versions or model IDs; use the latest flagship model at highest thinking effort with fallback per `../fleet/docs/skills/multi-cli-review.md` (owner directive, 2026-11-27). Runtime model calls are allowed and paid for; make per-item calls one-shot, not agent sessions. [R28, R29]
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
