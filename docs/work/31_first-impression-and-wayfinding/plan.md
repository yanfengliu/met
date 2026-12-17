# The page's first impression and wayfinding

Status: active
Owner: Claude on main, from the Windows machine (coordinator)
Created: 2026-11-11
Updated: 2026-12-17

## Problem and outcome

Items 2 and 3 of the improvement list (`docs/work/27_improvement-list/plan.md`). They waited for work unit 26's milestone B, which is on main at `196612d`.

Item 2, the first impression. The page opens on `aerial-ne`, a fit of the whole site (415 by 320 m) from the north-east, with no name and no sentence saying what it is. At 390 by 844 the model fills about a fifth of the screen's height.

Item 3, wayfinding. The View menu lists 27 cameras in two groups, nine of them "Photo: ..." cameras that exist for checking renders against photographs. Walking starts from three places. No room is named, on a floor's plan or while walking. The Astor Court and the roof garden are built and have no camera and no walking start.

Outcome: a visitor who opens the page knows within a few seconds what it is and what to do, on a desktop and on a phone, and can get to any modelled space by its name, to look at it or to walk in it.

## Scope

In: `src/ui/**`; `src/viewer/presets.ts`; `src/walk/spawns.ts`; a new table of named places; `src/main.ts`'s wiring; `src/viewer/floors.ts` and `floor-view.ts` where the plan's names need them; the query contract if a new parameter is needed; the e2e specs that hold the page (`layout`, `menus`, `camera`, `walk`, `walk-screen`, `floors`); `src/model/reach.test.ts`; `scripts/capture.ts`'s standard set; the spec's Page and Query sections; the README's usage; AGENTS.md where a gate's meaning changes.

Out: the model's geometry (if the reach gate shows a doorway missing on the way to the Astor Court, stop and report: that is item 11's kind of work); the render path, materials and lights (work unit 28 is in them); `src/model/collection/**` (work unit 29); touch walking, a loading indicator and a quality profile (item 6, its own unit); a minimap while walking.

Limits: every existing `view=` and `spawn=` id keeps working, since links to them exist. The page still fetches nothing. `?shot=1` still draws a requested state with no animation.

## Approach

Read again on 2026-12-16 against main at `f820e3a`, by a planner that read the page's code and tests and ran nothing. The design of 2026-11-11 is replaced by this one; what it was is in git.

What the page has now, from work unit 34: a View menu of 34 controls (Exterior, 13 rows, nine of them "Photo: ..."; Galleries, a native select of 355 "number · heading" options; Interior, 14 rows; Walk, 3; the cut), scrolling inside the screen; a visit to each of 355 numbered galleries, and Walk starting in the room of the visit in view; touch controls for walking. It still opens on `aerial-ne`, the whole site fitted, and nothing on screen names the page or the place. The select finds a number by typing on a desktop and never a name, and lacks the 19 hand-fitted rooms (131, 600 and 700 among them), which have presets and no visit. The map's headings name today's displays: gallery 305 reads "Christmas Tree and Neapolitan Baroque Crèche".

Decisions, the coordinator's, open to the owner's veto:
- One rule for where a walk starts: at the place in view, a gallery visit's or a named place's, and on the plaza from an exterior view. Today Walk from an interior preset starts on the plaza, which `tests/e2e/labels.spec.ts` pins; that test and the spec's sentence change with it.
- A row's name leads with the gallery's number and its department; about 20 major places carry a short name of their own, written by hand, over the map's heading.
- The finder covers the galleries that have a destination (374 of 421); the rest are a listed exception in its test.
- Phones: the page keeps working at 390 by 844 as its layout tests hold it, and the opening view is fitted for a tall screen too, since that was the item; a soft keyboard is not tested here.
- A name on a floor's plan, pressed, shows that place's view. It starts no walk.
- Unit 34's gallery select, its 355 visits, `view=gallery-N`, the three walk-spawn rows and the touch controls stay as they are and their tests untouched; a preset stays the first thing Tab reaches in the panel, so the finder's field does not come first.

Landing 1, the opening view and the line: a fitted exterior preset on the Fifth Avenue front, chosen by the screen's shape (the tall screen needs an oblique or nearer camera, picked from renders), in `src/viewer/presets.ts`; a title block, `src/ui/intro.ts`, with the name, one sentence that says what this is and that it is unofficial, and what to do, leaving at the first move of the camera; the page's name small after it. Held by a unit test that measures the projected front at both shapes in Node, the layout and camera specs taking the default from `DEFAULT_PRESET`, and the block's show, leave and overlap rules at both sizes.

Landing 2, places and a finder: `src/viewer/places.ts` (about 20 named places, each a view id the page already takes, the reference photographs gathered as one closed group) and `src/viewer/find.ts`, both pure; one field in the menu that searches places and gallery visits together, so "131", "Dendur" and "822" each give a row. Cameras for the Astor Court and the roof garden if the reach gate takes them; if not, they are dropped and said so. Held by unit tests (every preset and spawn id on main still answers; every preset is in a place or the reference group; every visit's number finds itself) and one spec that types into the field at both sizes.

Landing 3, names: `src/viewer/whereabouts.ts`, pure, from a point and a level to a gallery, a department area or a place, read from the map's outlines and areas, loaded after the first frame since they add about 485 KB of source; a caption of its own while walking; names on a floor's plan as department areas and the named places, thinned where they would collide. Held by unit tests (every visit's eye resolves to its own number; every label's point lies in its outline; the thinning rule), two crossings by real keys, names per floor in `floors.spec.ts`, and `npm run budgets`.

Each landing is small commits on `main`, `npm run verify` green on the pushed tree, the standard shots of the page read at native size, and one bounded review of the landing where it changes what the page does.

## Acceptance criteria

- [x] Landing 1: at 1280 by 720 the building's front spans at least 80% of the canvas's width in the opening view; at 390 by 844 the front fills at least a third of the canvas's height; a resize across the two shapes fits it again; the title block shows on a first load without `view=` or `walk=1`, leaves at the first camera move, is still under `shot=1`, and covers no control at either size.
- [ ] Landing 2: every named place and every gallery with a destination is reached from the finder by its number or a word of its name, by real typing, in at most three actions; every `view=` and `spawn=` id on main still answers; Walk starts at the place in view.
- [ ] Landing 3: walking from one place into the next shows the next one's name once; each floor's view names its department areas and places, inside the viewport, over no control and over no other name; `npm run budgets` holds.
- [ ] Every landing: `npm run verify` green on the pushed tree; the spec's Page and Query sections and AGENTS.md's gate lines say what the page does; unit 34's gallery visits and touch tests untouched and green.

## Implementation steps

- [x] Landing 1, the opening view and the line, by a worker on 2026-12-17: `09e137d` the `entrance` preset, a new `box` kind; `79c1344` the browser tests take the opening view from `DEFAULT_PRESET`; `9f40ca9` the page opens on `entrance`; `49fb6d0` the title block and the page's name; `89ad385` and `ee4e007` the red proofs' record; `5bd575f` the standard shots of the opening view.
- [ ] Landing 2. With it, review 0's note: `scripts/capture.test.ts` holds each added shot's file name together with its query and viewport.
- [ ] Landing 3.

## Outcome

Landing 1, 2026-12-17, pushed at `92f504e` and live. The page opens on `entrance`, a new kind of preset, `box`, that frames Hunt's central pavilion from across Fifth Avenue for the canvas's shape: at 16:9 from 25° north of the entrance axis and 6° under the front's middle, the front across 81% of the width, where `aerial-ne` gave it 5%; at 390 by 844 from 60° and at 0.9 of the closest fit, the front over 45% of the height; between the two shapes a blend by the logarithm of the aspect, so a resize turns the view without a jump. "The front" is read as the pavilion's base outline, 61 m by 28 m (`HUNT_PAVILION_HALF_WIDTH_BASE`); the 47 m of the brief is the front steps' width.

The cameras were chosen from 28 candidate renders at both sizes (`.shots/wayfinding-candidates/`, ignored): north of the axis the sun from the south-east models the column pairs; under the front's middle the Great Hall skylight's frame stays hidden behind the cresting, which a higher camera shows; the sky at the top left takes the title block; a tall screen's camera stays within 60 m east of the front, beyond which the frame shows the site's end.

The title block (`src/ui/intro.ts`) greets a load that names no place and leaves at the user's first move or choice, or Esc; the page's name then stays small at the top left. `npm run shots` adds the opening view without the chrome and with the name at both sizes.

Gates on `99ae93f`, this landing's last code commit `5bd575f` under a docs-only commit of another session: `npm run verify` green, 822 unit tests and 126 browser tests (12.1 min), printing two slow frames of Weston's door's swing as over its budget, not asserted; `npm run budgets` green at its first run, the 7 tests tagged `@budget` and the unit tests' headroom; `npm run shots`, 57 images, the page's at both sizes read at native size. A record correction: `9f40ca9`'s message puts the orbit keys at about 150 m a second from `aerial-ne`; on a site-sized box its fit stands about 600 m from its target, so about 300.

Reviewed on 2026-12-17 (`reviews/0_implementation.md`): one lane approved with two notes and nothing to repair, the other could not run. Not done here: landings 2 and 3.

Landing 1 on the page: the Pages run for `92f504e` deployed, and the live bundle carries the title block's sentence and the `entrance` preset. The render gallery was updated from the shots of `99ae93f`. Against the last set, beyond 2 of 255: the two opening-view shots, as meant, and the four plain floor views, which keep the camera's bearing (`src/viewer/floors.ts`) and so are now framed from 25° north of the entrance axis, not from the north-east; they read larger. The other 46 shots are unchanged.
