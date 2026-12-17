# Review 0: implementation

## Target

- Reviewed revision: `4aceea8c5aaba8810ba1c28cffe6a715baa180e4` (met)
- Scope: diff against `2847818`: the detail layer's engine (Approach 4b), `0da68c4`..`4aceea8`
- Question: does the landing do what Approach 4b and the spec's Page: Detail layer say, without side effects or regressions, and are its gates real?

## Reviewers and coverage

- Tree mutation audit: PASS in both runs (git status and git diff HEAD unchanged)
- **claude** (ABSTAIN): `opus[1m]` at max effort. The standalone CLI's login has expired (`authentication_failed`), so no model ran.
- **codex** (ABSTAIN): run 1 tried `gpt-6.3-astra` (the CLI's configured default, which Codex refuses for this ChatGPT account), `gpt-6.2-sol`, `gpt-6.1-terra` (usage limit reached) and the CLI default, and wrote no report; run 2, on `gpt-6.1-terra` alone, met the usage limit.

## Reports

None: neither lane ran a model to its end.

## Findings and disposition

No lane reported a finding. The driver, who is not independent of the work, read the paths where a defect would reach today's page and found none:

- With no object declaring a form, `DetailLayer.frame` returns at once and `settled` is true at once (`src/viewer/detail-layer.ts`), so readiness and the 4 s clock are as before; `Timeline.fold` returns no objects and gives no mesh slots (`src/build/timeline.ts`); `GeometryBvhs.get` resolves a geometry that stands in for nothing to itself (`src/walk/bvh-cache.ts`).
- An evicted form's geometry is disposed (`detail-layer.ts` `evict`), and a broken worker answers every waiting and in-flight form with an error, so readiness cannot wait for ever (`src/viewer/detail-builds.ts`).
- Minor, not blocking: the pool sets no `onmessageerror`. The worker sends plain typed arrays, which always clone; noted for the first consumer's landing.

## Verification

- `npm run verify` on `4aceea8`, logged after the last commit: 114 files and 914 unit tests, typecheck, lint, build (emitting the worker's own chunk) and 126 e2e tests passed.
- `npm run budgets` on `4aceea8`: every budget held; ready 1,819 ms after navigation, the plaza's work median 6.20 ms.
- 75 planted faults, each red (docs/learning/gate-proofs.md, the detail layer).

## Round outcome

No independent lane could run. Landed on the gates' evidence, as AGENTS.md allows when review is unavailable; a Codex lane over `2847818..4aceea8` is owed when Codex's usage limit returns, and any finding it makes is fixed on main.
