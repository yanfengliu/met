# The museum's surroundings and the sun

Status: active
Owner: Claude on main, from the Windows machine (coordinator)
Created: 2026-11-11
Updated: 2026-12-16

## Problem and outcome

Item 8 of the improvement list (`docs/work/27_improvement-list/plan.md`). The model's world ends at the site's edge (415 by 320 m): nothing stands across Fifth Avenue, the roof garden looks out on no skyline, Central Park is a flat plate beyond the site, and the sun is fixed at azimuth 140 degrees, elevation 46 degrees.

The owner decided on 2026-11-11 that the surroundings are environment: drawn like the sky and the workspace ground, outside the model, its mesh and triangle budgets, the section cut and the floor views.

Outcome: from the steps the avenue has its other side; from the air the museum sits in its blocks and its park; from the roof garden the canopy runs to the skyline; and the sun stands where a date and a time put it. The research is `docs/research/surroundings.md` (2026-11-11), whose numbered findings this plan cites.

## Scope

In: a generator script and its tests under `scripts/`; a generated data module and its decoder under `src/viewer/surroundings/`; the environment's drawing (`src/viewer/environment.ts` and new files beside it); `src/viewer/sun.ts`; a control for the sun in the page's menu; the query contract for the sun; the standard shots; the README's credits; the spec; `docs/research/surroundings.md` where a run adds to it.

Out: the model's steps, pieces, budgets and collision (the surroundings are never walked on, picked, cut or counted; the walker is only stopped at the site's edge, step 10); the Obelisk, which stands inside the site and is the site chapter's ([V13]); New Jersey; night.

Limits:
- The page fetches nothing at runtime from any other host. The generator runs by hand, never in a test and never in CI, at about one request a second a host, under a generic client name, with no token and no personal details; `network.spec` stays green.
- No OpenStreetMap data goes into the generated file, so that it carries no share-alike terms ([P4]). The city's open data, the Forest Service's canopy and the Geological Survey's ground are enough ([D3], [K1], [G5]).
- The generated module stays under 400 KiB of binary (about 534 KiB as text), and under the repository's 1 MiB limit for any file.
- The walking frame budgets hold with the surroundings drawn (`npm run budgets`).

## Approach

Read again on 2026-12-16 against main at `56a9783`, by a planner that read the code and ran nothing. The design of 2026-11-11 is amended in place below; what it was is in git. It is the coordinator's, from the research, and open to the owner's veto.

What changed since: work unit 28, which landing B was to follow, never landed. Work unit 34 added contact shading, which draws every uncut frame with fog off and adds tone mapping and haze by depth (`src/viewer/contact-shading.ts`), changed the fill and the reflections in `src/viewer/environment.ts`, and lights the galleries by the unshadowed fill, the reflections and each exhibit's own light (`src/model/collection/exhibit-light.ts`). The model stands at 887 meshes and 2.56 million triangles of the spec's 3,000,000 a frame, and about 20 MB of gallery data loads statically. The world outside the museum is as it was: the sky and the sun's disc, the haze, one fixed sun with a 4096 shadow map fitted to the model, and a 30 km workspace plane; the park, the avenue and the far sidewalk are model steps that stop at Z 50.

Landing A, the data (the page does not import it, so no budget moves):
1. `npm run surroundings` regenerates `src/viewer/surroundings/data.ts`, all or nothing, as `npm run met-catalogue` does the catalogue: the buildings from NYC Open Data's Building Footprints by the queries of [D4], counted by centroid; the transform of section 2, [T1], which `scripts/met-floormap-rules.ts` already holds. Thinner than first planned, so that the far city costs less: within 1 km each footprint as its outline simplified at 0.25 m, to 2 km each building as its smallest enclosing rectangle, beyond that only buildings over 30 m, out to the research's bands, ordered so that each drawing tier of landing B is a prefix of the data. Feature codes 1003, 1005, 1006 and 2110 and the museum's own footprint are left out, and a rule keeps everything east of the site's edge at Z 50, which 1025 Fifth Avenue's footprint crosses (it reaches 43.3). The canopy as the 30 m cells with 20% cover or more ([K3]); the ground as a 100 m grid ([G4]); the park's water as outlines with their levels ([G3]). The cached rasters are GeoTIFFs, which the research read with Python, so the script needs a small reader of its own. Integers as [N7] gives them, in one little-endian binary held as base64, with the sources, their versions and the day of the run in clear; about 220 KiB by the planner's arithmetic.
2. A decoder beside it gives the page typed arrays and plain records, and is tested on the committed data: counts by ring, every building's ground and roof finite and in range, the Fifth Avenue row of [V2] found by place with each roof within 0.1 m of the table, nothing west of Z 50 and nothing inside the site's bounds but what the site lacks.
3. A hand-written table of massing for the landmarks whose single prism would read wrong ([D5], [N9]): the twin-towered buildings of Central Park West and the slim towers of 57th Street, each as a few boxes, from photographs #68 to #71 of `exterior-images.md` and published heights, each number sourced or marked an estimate.
4. The script's rules are tested with recorders in place of the network and the disk, on small committed fixtures of real records, with a closed list of hosts that fails on any OpenStreetMap name. It reads nothing from `src/model/site`, whose street lines and trees are OpenStreetMap's, and never the cache's `osm-*` and `ohsome` files.

Landing B, the drawing (after landing A, and after the landings of unit 31 that share `src/main.ts`, `src/ui/menus.ts` and `src/viewer/query.ts`; one writer at a time, and work unit 34 holds `environment.ts` and `viewer.ts`):
5. The data is imported statically and drawn from the first frame. A load after ready would race the tests that read the canvas at ready (`tests/e2e/layout.spec.ts`); `network.spec` is unchanged.
6. One plain, lit, depth-writing material of its own, not a finish in unit 34's shared program (`src/model/finishes.ts`), so that the contact pass's haze by depth falls on it. No shadow cast into the model's map, and never cut.
7. Two tiers by mode, each capped by a test in Node: walking, about 55,000 triangles (outlines to 500 m, then only tall buildings); the orbit view, about 230,000. The canopy is one low dome a cell. The workspace plane stays the only ground, tinted for the park and the water, since a terrain mesh would put the camera floor, the zoom's pick and the walker's floor under what is drawn. The model's meshes and `window.__met.stats` are untouched.
8. The surroundings never stand between the camera and the museum: what stands between the camera and the model's bounds (`timeline.bounds`) is not drawn. It is a cutaway, the coordinator's choice over towers in front of the building, keyed on the bounds and not on preset names, and it is needed for `front` ([V8]), for `aerial-ne`, for the README picture's camera and for unit 31's opening view.
9. Hidden in a floor's view through the landscape filter (`src/main.ts`), so `floor.hidden` stays what it is; an off switch in the query, for comparison.
10. The walker is stopped at the site's edge: its world is the site's solids and then the plane (`src/walk/collision.ts`), so it would walk through the row at Z 50.

Landing C, the sun:
11. `sun.ts` gives the sun's direction for a date and a time at the museum by NOAA's equations ([S2]), tested against [S5]'s two worked examples to 0.5 degrees.
12. A control in the menu sets the time of day and one of a few dates; `sun=` in the query sets both for links and shots. The default stays today's fixed sun ([S6]: 30 March, about 11:14) and is never the clock, so that `shot=1` stays repeatable.
13. Only the sun's light, the sky's disc and the shadows follow the sun. The fill, the reflections, the haze and the horizon stay as unit 34 set them, since the galleries are lit by them and a fill that followed the sun would dim every room. The shadows are drawn again only when the sun moves.

Open before landing B, for the owner or unit 34's session:
- Which machine binds the walking frame budget. Unit 34's review 5 gives the Mac's longest GPU-synchronised mean on a walk as 16.49 ms, on the plaza, of 16.7; the Windows machine read 6.7 ms in gallery 600 on 2026-12-16. The walking tier needs a measurement on the Mac.
- Whether the thinner far city is acceptable: about 230,000 triangles in the orbit view against the 490,000 first planned, which leaves room under 3,000,000 for unit 34's open milestones.
- From inside, glass is see-through and three.js culls by mesh, not by walls, so every room pays for the walking tier in its view.
- The row's shadows: under today's sun 1001 Fifth Avenue's would climb about 17 m up the entrance. The plan keeps none.
- A moving sun may show roof gaps that the fixed one hides; unit 28's leak test was lost with it.

## Acceptance criteria

Landing A:
- [ ] `npm run surroundings` writes the module from the services, all or nothing, at its pace, and a second run from its cache makes no request; its rules pass their tests on committed fixtures.
- [ ] The committed module: under 400 KiB of binary; its header names each source, its version and the run's day; the decoder's tests pass on it.
- [ ] The README credits each source used, with the version and the changes made, as [D3] and "What the README would credit" set out.
- [ ] No request to The Met's Collection API or to OpenStreetMap is made by the script, and a test fails on any OpenStreetMap host or file among its inputs.

Landing B:
- [ ] The standard shots, read at native size by the worker and again by the coordinator: the front from the steps with the row across the avenue, the aerial views with the blocks and the park, the roof garden's view against photographs #68 to #70.
- [ ] By a test in Node on the real cameras: from each exterior preset, the README picture's camera and unit 31's opening view, nothing kept stands between the camera and the model's bounds; each tier's triangle cap holds. In the browser: cells inside the model's outline are equal with the switch on and off, and cells outside differ; in a floor's view none is drawn; the model's stats are what they were.
- [ ] `npm run budgets` passes with the surroundings drawn, the walking frame is measured on the machine that binds it, and the cost of a frame with and without them is recorded here.

Landing C:
- [ ] The sun's direction matches [S5] to 0.5 degrees, and `sun=` and the control each move the light, the shadows and the sky's disc, through real input; the shadow map fits the model at every offered hour, with one shadow pass a change.
- [ ] A capture at four times of one day, read at native size; the galleries' light is what it was.

Every landing:
- [ ] `npm run verify` is green on the pushed tree through `tmp/gate.sh`; no test is weakened.
- [ ] The spec and `docs/research/surroundings.md` say what was built and from what.
- [ ] One bounded independent review of the landing's exact revision has no finding left that matters.
- [ ] The gallery republished where a render changed, and `public/preview.jpg` retaken after landing B.

## Implementation steps

- [ ] Landing A.
- [ ] Landing B.
- [ ] Landing C.

## Outcome

Pending. The first build of landing A, of 2026-11-11, was lost with its worktree (`docs/work/27_improvement-list/plan.md`); the research and its cache stand.
