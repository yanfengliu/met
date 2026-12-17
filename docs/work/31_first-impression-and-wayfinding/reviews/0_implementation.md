# Review 0: implementation

## Target

- Reviewed revision: `7ec0e3b7ddd82d0f8eb6dfae8495adae263de537` (met)
- Scope: diff against `248eb36`

## Reviewers and coverage

- Tree mutation audit: PASS (git status and git diff HEAD unchanged)
- **claude** (ABSTAIN): effort=max · cost=$0.0000 · notes: result is_error=true (success); expected 1 model in modelUsage, got 0 (none)
- **codex** (KEEP): model `gpt-6.1-terra` · effort=max

## Reports

### claude (ABSTAIN)

Abstained: result is_error=true (success); expected 1 model in modelUsage, got 0 (none).

### codex (KEEP)

**Approve with findings.** Neither finding blocks shipping.

- **Note — framing test:** [presets.test.ts:74](C:/Users/38909/Documents/github/met/src/viewer/presets.test.ts:74) measures a projected bounding box, not the visible front. It can remain green if the front is obscured or its geometry shrinks while the frame constants stay unchanged. The saved captures support the current framing.
- **Note — capture test:** [capture.test.ts:138](C:/Users/38909/Documents/github/met/scripts/capture.test.ts:138) checks filenames and named-view URLs separately, without tying each screenshot to its URL and viewport. A `-noui` screenshot taken without `noui=1` could pass. The current [capture code](C:/Users/38909/Documents/github/met/scripts/capture.ts:224) uses the correct queries.

The existing preset poses are unchanged. The longer orbit-key hold is justified: [orbit-keys.ts:32](C:/Users/38909/Documents/github/met/src/viewer/orbit-keys.ts:32) sets speed to half the camera’s target distance per second; from the new view’s roughly 52 m distance, 400 ms gives about 10 m against the unchanged 5 m assertion.

I inspected the saved captures and calculated the test’s projected shares in memory: 81.0% wide and 45.3% tall. `AGENTS.md` is 27,814 bytes. The permitted Vitest run failed before collecting tests because the read-only environment denied creation of its temporary directory; the plan records an earlier green gate. No browser test, build, or server was run.

## Findings and disposition

- Framing test (codex, note): accepted as a note, nothing changed. The test holds the share of the canvas the front's box takes, and the box is three constants of `src/model/frame.ts`; it cannot see whether the built front is hidden or has moved off those constants. That is read from the captures at each visual handoff (AGENTS.md, Capture), as it was here.
- Capture test (codex, note): accepted, and owed with landing 2 (the plan's step says so): the test is to hold each added shot's file name together with its query and viewport. Not changed in this round, so that the tree pushed is the tree the full gate ran on.
- The Claude lane abstained: the standalone `claude` CLI's login had expired ("OAuth session expired and could not be refreshed"). Not run again; one lane read the change.

## Verification

Pre/post `git --no-optional-locks status --porcelain` and `git diff HEAD` matched with zero mutations.

The coordinator checked the report's four citations against the files (`src/viewer/presets.test.ts:74`, `scripts/capture.test.ts:138`, `scripts/capture.ts:224` and, outside the diff, `src/viewer/orbit-keys.ts:32`) and AGENTS.md's size (27,814 bytes); read the diff of `src/viewer/presets.ts`, `src/ui/intro.ts`, `src/ui/ui.ts`, `src/ui/styles.ts`, `src/main.ts` and the edited browser tests; and read the six UI shots and the walking shot at native size. The gates are the plan's: `npm run verify` and `npm run budgets` green on `99ae93f`, after which only documents changed.

## Round outcome

Approved by the one lane that ran, with two notes and nothing to repair; landing 1 ships.
