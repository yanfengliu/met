# Defect register

Defects the owner reported, each with the symptom as they saw it, what the investigation found, the cause, and the check that covers the defect's class from now on. An entry stays after its gate lands: this is the list of what the gates could not see, which is where the next defect comes from.

## People need to be much more realistic (2026-12-28)

The owner pointed to SF, Airport and Night City. On the steps at crowd seed 31 and step 381 a reader held the phone almost directly below her face but looked past it by 41°. Her other hand vanished in the tread. A passer-by clipped the legs of the man beside her. A walking route with a clear centre did not establish clearance for a swinging shoe or the crouched figure's forearm. Checking just the direction of the skull missed where the two pupils were pointing.

The reader now brings the phone into view. Each eye turns toward it from its own position. Both wrists follow the case when taking a picture. The free hand of a seated reader reaches the tread. Walkers leave room for a whole stride and wait their turn at the crossing.

**Check.** In `src/life/`, the tests of eyes, grip and seat contact use the posed hand and face. The tests of spacing and permission exercise the edge of a crossing during braking and after an encounter. Open `?shot=1&seed=31&life=1&step=381&cam=5.65,2.10,21.06,5.52,1.39,17.36` in a still capture. Look across the seated group for fingers cutting through the stone and a phone held below its owner's line of sight. Check the profile as well. Watch a photograph being taken from behind and in front. At conversation distance inspect the gaze and the light under the eyelids. See [the visitor checks](../work/36_first-steps-inside/reviews/18_implementation.md).

A second pass found a speaker unfolding both arms for each reply, a straight fringe and a sparkling beard. The crowd test now asks for the same stance throughout that reply. The lock tests check that tips turn in below the cheek and break at different heights. A tint test checks the darkest and lightest hair mix on the jaw. A half step held at 60 and 144 Hz must give the same drawing, including the visitor shadows. [Review 21](../work/36_first-steps-inside/reviews/21_implementation.md) records the remaining contacts to check.

A side view of the steps showed a sneaker going 103 mm into the granite as the wearer climbed. At seed 1 and step 229, look at the trailing shoe with `cam=-17.7259,0.9969,20.8837,-18.1534,0.6968,19.2094`. Check the ball of the shoe, the shadow and the height of the next step together. The shoe tests use the turned, weighted sole against the stone, including the projecting edge. A separate check of the inside of both trouser legs guards against fixing the shadow of a standing leg into a garment that moves.

The outline of an elbow can look square even though the hand reaches the right person or object. The inside of the skin turned through itself at 90°. The bare arm test checks the direction of every triangle at four bends on each side. Likewise, a gap between bones in folded arms let trench coat sleeves cross by 27 mm. The coat test checks the two weighted meshes during speech and silence. [Review 23](../work/36_first-steps-inside/reviews/23_implementation.md) records the harder bends and the remaining gaps.

The next pass found a different failure in close conversation. A change of gaze kept the old direction but could drop the old convergence in a single frame. The test now checks the eye positions through a turn, a pause and a restart. Finger contact tests cover the relaxed hand and the grip separately. A tenth item of clothing could also disappear at the last drawing slot. Check a visitor with sunglasses and hair from both sides of a change of distance. See [the close views](../work/36_first-steps-inside/reviews/19_implementation.md).

A child’s elbow passed through the shorts when two seated poses overlapped. The back kept the old lean after the arms had completed the new pose. Check `rig/clasp.test.ts` for a change from leaning on the knees to both hands in the lap. At seed 31 and step 270 on the stairs, watch the outside of the left knee. Compare with the nearby frames on each side. In `body/grip.test.ts`, follow the skin over the back of the relaxed hand a millimetre at a time. Rounding the root of a finger can expose a step between it and the palm.

A hand could miss a canvas handle by 3.1 mm. Check the arm the visitor actually wears, then both sides of the handle in `rig/handle.test.ts`. At the back of the neck the opposite failure showed up on a turn. The top edge of a raised collar came through long hair by 7 mm. In `hair/drape.test.ts` compare the two outer surfaces along the same rays at every drawing distance. A child seated on the steps could also have a sharp corner at the kneecap and reversed triangles behind it. `body/leg.test.ts` checks both sides at a bend of 135°. See [review 25](../work/36_first-steps-inside/reviews/25_implementation.md).

The owner asked for another pass on the people. In the Great Hall the light falling on the front of the face barely changed with the space between visitors. A hard cut in the shape of the chin also left a line across the throat at grazing angles. Compare `?shot=1&life=1&seed=1&step=10&cam=-1.786534,5.657509,-19.573499,-2.324974,5.715796,-19.984698` with the same visitor seen through a blink. The tests in `life/draw/shade.test.ts` check the directions of clear and obstructed light. Those in `life/body/throat.test.ts` check the continuity of both the surface and the direction it faces on each head.

## Faces still look artificial in close view (2026-12-30)

The owner's next comparison concerned the face itself. A single broad triangle could span a nostril, even though the surface used for colour and light was much more detailed. The eyelid could settle before the eyes turned to a companion. From the side the ear narrowed to a point under the wire. A smiling cheek passed through the bottom of the sunglasses.

The close head now has smaller triangles around the lids, nose and lips. The upper lid takes the final sight line. The ear has a rounded lobe and a single centre in its hollow. The frame pivots at the nose. In `src/life/`, check `body/depth.test.ts` against the continuous surface, `draw/expression.test.ts` and `draw/lids.test.ts` through a glance and a blink, `body/helix.test.ts` in profile and `wear/clearance.test.ts` on the actual head at all three distances. [Review 30](../work/36_first-steps-inside/reviews/30_implementation.md) records the visible limits.

At the second close inspection, the child on the plaza had lips only 30 mm across. The inside of the eye stood ahead of the pupil and all ten portraits had the same angle between the corners. See `?shot=1&life=1&seed=1&step=0&cam=-10.52856,1.07462,19.71618,-10.4134,1.076,19.2502`. Measure the width of the visible lip and the eye opening at each visitor's actual size. Check both sides of the globe against the mesh, and both sides of the face against the moving lids. See `body/landmarks.test.ts`, `draw/lids.test.ts` and the [measurements and their limits](../research/portraits.md).

When the walker caught a sitter's attention the pupils missed the walker's eyes by more than 16°. Both people had been treated as standing on the same level. Check a child and an adult from a different tread and follow the gaze through a pause, a single step and a reset in `draw/passing.test.ts`. During speech check a whole phrase and replay it in reverse sampling order. A blink may coincide with an accent. It must still finish at the moving lower lid.

## The street opposite the steps (2026-12-29)

At 1010 Fifth Avenue the door was 1.535 m off the centre of the canopy. The sill ran through the opening. Other windows narrowed to blank strips when seen down the side street. The two rows of cars lost their tyres from that angle. Over the park the roof above the trees at 86th Street was too low and the two towers of the San Remo reached different heights.

**Check.** At `?shot=1&life=0&cam=6.9122,4.1263,10.1402,0,2.1,104` look down East 82nd Street. Check the height of the rear windows against each roof, then the light under the chassis. In `src/planting/`, the tests of city entrances, panes, parked cars and the horizon cover the other entrances, grazing views, a change in the visible cars and the summits above the park. [Review 27](../work/36_first-steps-inside/reviews/27_implementation.md) gives the reference views and remaining estimates.

## Five granite stands could be drawn as plaster (2026-12-28)

Eight plaster stands and five granite stands asked for the same program with two different shaders. The one the camera or the opening requested first won. In the ordinary opening this left the base of the Milmore Memorial and the stand of *Ruth Gleaning* with almost flat faces. The stand shader now chooses the finish from the material. The indoor granite has its grain, without the joints or weathering of the front steps.

**Check.** The installation test in `src/model/collection/sculpture/` injects the actual vertex and fragment code for stands from both courts. Before the change two stands with the same program key gave different source. The test also covers the shared program for the inscribed base and Nydia. Look across Engelhard Court and check the face of Ruth's stand close up. The cards, inscriptions and floor shadows should stay in place.

## A mounted suit could stay coarse on the approach (2026-12-27)

The full model of 35739 failed to appear during a seven-second walk in the timing gate. On a busy machine an approach with the new scheduling still needed 1.76 seconds from request to receipt, longer than the previous 1.5 seconds of allowance. For large second forms `src/viewer/detail-near.ts` now looks four seconds ahead when a step heads directly towards the work. A test with the placed rider failed before the change. Turning, backing away or jumping to another view leaves the selection alone.

## The live visit sometimes stopped just inside the doors (2026-12-27)

During timing checks the recorded film arrived under the dome but the live input could reach the hall by barely half a metre. Waiting for Chrome to acknowledge every mouse coordinate also held back the keyboard, delaying E by almost four seconds. The two now use the same deadlines independently. In `scripts/visit/timing.test.ts`, a long delay on every mouse reply must leave every key on time and every coordinate and release in order. `npm run visit` checks the final depth of both walks.

## The Annenberg visit stopped at the wrong painting (2026-12-27)

After the paintings moved, regenerating the gallery cameras picked a different work. Opening 822 from a cut floor led to the wrong card and the lighting test sampled the new wall instead of the shadow below the frame. Place the eye from 436535 using the same clearance and sight requirements as the other paintings. Check the picture, link and walk from that eye and read the shadow again after a resize.

## The cut through the Hunt offices had lost its roof test (2026-12-27)

Three probes of the lead below the offices crossed the new office wall. The plaster below it also hid the loss of the lead itself. The browser now checks that the cut colour ends at the wall and clears the opening and unobstructed lead. The Hunt geometry check requires three separate patches of 5 cm lead, including the cross hall beyond the cameras.

## The reflected street stretched when the doors swung (2026-12-27)

At 51° open the glass smeared the edge of the street sideways across the upper corners of both leaves. The depth correction carried the ray outside the picture. In the full walk compare the trees and roofline around frame 164. The last row of windows should hold its width and fade as the leaf turns. The fix fades the depth correction before the mirrored continuation of the street and limits it to the far lane.

## The horse's armour flashed at twelve metres (2026-12-27)

The front of 35739 gained 35% in brightness as the simpler plates took over. The coat looked tan and the steel pink. The baked light corrected a picture of the court as if it showed the blue sky outdoors. Scaling that picture by local brightness keeps the etched plate cool. The two finishes now differ by 1.7% in front and 0.5% behind. The old patch for the leg included the floor in 149 of 960 pixels. `tests/e2e/court-tones.spec.ts` still measures that edge and also checks a full patch on the leg. The tests for 22874 and 35739 hold the shapes separately from the colour changes.

## The eye narrowly missed the hall light (2026-12-27)

After the new trace the walk reached only 89.87% of settled light at two seconds. The check for a late dip could not start. Replaying the recorded light targets at both step sizes predicted recovery with a time constant of 0.52 s in place of 0.55 s. The next `npm run visit -- --quick` got to 90% in 1.94 s and stayed above 75%. The held exposure and the run without E remain independent controls.


## A painting appeared through a window after the first frame (2026-12-27)

At 1280 by 720 a blue channel changed at pixel (97, 482) when the driver released the room programs. The opening group lacked the canvas seen through the window. With the canvas in that group the first and last buffers matched at 1280 by 720, 1600 by 900 and 390 by 844. The held-driver comparison in `tests/e2e/opening.spec.ts` catches the difference.

## Two engines made different stonework at Sardis (2026-12-27)

Chrome and Node differed by two triangles. Rounding a sine differently could flip a diagonal in a nearly flat quadrilateral, changing its normals and which vertices survived thinning. The builder now rounds the capital's sections to 0.01 nm and fixes the alternating ridge samples. The test in `src/model/galleries/sardis-precision.test.ts` replays both engines' values. A separate comparison of 16 silhouettes checked the outline.

## A second wall crossed the openings of Petrie Court (2026-12-27)

A survey of the backs of the piers measured straight stretches of wall, then laid new panels across the shafts and windows. The ceiling in 549 cut off the arches. Six door walks also climbed 8 mm onto the new paving. The survey now leaves the carved limestone visible, and the placement routine reads the eight doors directly from the court. The wall and walk checks in `src/model/roche-south/` cover both rows of openings and all eight return walks. `src/model/galleries/room-joints.test.ts` checks clearance over the crowns and the spans the hang reserves.

## A late light file could leave the page loading forever (2026-12-27)

On a browser with four logical CPUs and the first light file held until the end of the build, the page still had no viewer eight seconds after release. With no spare worker the unpack job waited for the next drain of the queue, which waited for the unpacked light. Light requests now run directly on the page when that drain is over. The same browser reached a usable frame 1.92 s after release. The helper tests cover jobs on each side of the drain.

## A gallery door opened onto a loose jamb (2026-12-27)

At an end of a partition, two openings can meet at right angles. Drawing both jambs across the full height sealed a strip 40 cm wide across the approach to the Boscoreale bedroom. An opening that runs to the end now has a cap above its head only. `src/model/galleries/rooms.test.ts` casts from both sides of three intersections and the Boscoreale group in `placement.test.ts` checks the whole approach and the view inside.

## A replay could compare a crowd to itself (2026-12-27)

The documented alternative seed was also the comparison seed, so a run with that option would fail its check for changed visitors. The comparison now switches back to the first seed for that case. `scripts/visit/checks.test.ts` checks that the two seeds differ for the documented runs and the accepted limits.

## Plates of armour and works in cases appeared as plain blocks (2026-12-27)

The original catalogue classified ten armour pieces by their mounting. When the final room dimensions admitted more of the collection, a second check found another 41 works without pictures or individual forms. The makers now read descriptions and the size of each work. `src/model/galleries/forms/coverage.test.ts` checks every placement against the drawing, shape and surface tables, checks the interior of every newly painted image and shoots rays through the four empty frames and a coiled horn. `src/model/galleries/forms/works-testing.ts` compares each near form with its dimensions and a repeat build. The checks establish coverage and fit. The likeness still needs looking at.

## The light trace missed the skyline (2026-12-27)

The light builder reserved space for every museum face, wrote the houses at the far end, then shortened the array at the wrong end when it filtered out leaves. The tree contained none of the 4,390 triangles of the houses. From the landing all 810 test rays toward the avenue saw sky. Packing the buildings first restored all their walls and roofs. In the same test 380 rays now hit a building and 430 see sky. `scripts/light/scene.test.ts` counts the actual faces passed to the tree against the street plan. The buildings remain simple boxes and this test does not establish the brightness of the hall.

## The doorway between galleries 544 and 545 flickered (2026-12-27)

Rooms and partitions finished some of the same jambs, walls and ceilings twice. At 545 the green and pale finishes competed for the left edge. Measuring the finished faces found 1,009 overlapping pairs. Each plane is now divided among the rooms, keeping the edges with door trim first. `src/model/galleries/room-joints.test.ts` checks the built surfaces, the jamb, floor coverage, cut edges and trim codes. The separate survey found no loss of covered or lit area. The old, pre-finish elevation in the Sardis test also missed the new floor by 8 mm. It checks the finished level now.

## Dendur’s posts stood in air and the rear chamber was open (2026-12-27)

The original discs reached Z −85.55 when the dais ended at −82.04. The rear wall covered just the lower middle of the room. In the return view the unlit side of an exact shader boundary dotted the backs of the porch stones. The posts now end on the coping, the stone courses reach the side walls and ceiling, and the light includes both sides of the boundary by 1 mm. In `dendur-fit.test.ts` the previous build failed all three checks for support, the rear wall and the screens along the gate.

## The case in gallery 373 printed catalogue tags (2026-12-27)

The card on the page stripped the italic tags off Spangenhelm. The printed label inside the museum kept them. Case labels, picture labels, sculpture inscriptions and the page now share one plain text function. The deck check reads both helmets and checks every case for tags.

## A room generator blocked the way to Engelhard Court and moved fixed works (2026-12-27)

The first combined walk stopped at X 54.44, Z −64.70 m from the hall and X 68.95, Z −89.95 m from the court. A threshold had become a solid wall and the generator extended another partition across the passage behind it. The 12 mm floor finish also broke the 10 mm walking tolerance at the Petrie and Lehman crossings. The generator now keeps the threshold and the passage clear, R6 follows the gap shown on the map and the finish is 8 mm. `src/model/hunt/routes.test.ts` walks both directions on the same level.

Regenerating the medieval rooms displaced the San Gemini doorway, six objects vanished from 303 and seven more moved off their raised decks. The Tabernacle of Cherves intersected the building in 304. Full runs now keep the hand placement of every room with a fitted medieval work. `src/model/galleries/placement.test.ts` checks that all such works are present, that the shelves and tables still support their contents and that the cases clear the building.

The first picture also missed the room surfaces behind the windows at all five aspect ratios. The missing share from the plaza was 0.00196 against 0.001. `src/viewer/opening.ts` now includes the room finish up front. `opening.test.ts` still checks the same rays.

## Node and Chrome counted the arch differently (2026-12-27)

The first combined front gave Chrome two fewer triangles in each of three arches than Node. The vertex positions matched at drawing precision. A different last bit from `Math.asin` left the ends of an arc just off the vertical sides before triangulation. In Node a corner at X 0.98 arrived at 0.9800000000000005. The new test in `src/model/hunt/hunt.test.ts` failed there. Solve the intersection at the mullion's own X on all three lights. The isolated tympanum now gives 716 nonempty triangles and matching position and index checksums on the main thread and a worker in both engines.

## An early visit showed holes in the building (2026-12-27)

Choosing the Temple of Dendur just after the opening picture exposed chairs upstairs and a black void for a floor. On a loaded machine the room's walls came in after two seconds and the temple later still. The opening view saw all its materials but the menu could jump to a room whose programs had yet to link. The page now keeps the current picture while a new destination prepares. `opening.spec.ts` withholds the programs and drives the menu and Esc. `first-choice.test.ts` checks replacement, relative floor steps, walk entry and release. `walk-mode.test.ts` checks placement while rooms are loading.

## The first Section cut stopped the page (2026-12-27)

On an RTX 4090 at 1600 × 900, clicking Section after loading requested 111 more programs and stopped drawing for 108.68 s. The normal view lit the room in linear space, but a section drew to the canvas with fog and the display curve built into each material. It now uses the same room programs and depth buffer, drawing the section's coverage last and adding its flat colour after the display curve. The same production run took 92 ms through two animation frames and a pixel read, with one new program. `links.spec.ts` counts the new programs across three toggles. `cap-pass.test.ts` checks the plane, layers and depth bias when changing targets. `floors.spec.ts` checks the colour on the flights and its absence from roofs below the cut.

## Serial work delayed the first usable frame and the mesh check (2026-12-22)

From a cold launch on the local RTX 4090 the entrance took 8.17 s in development. The driver waited on program status inside the first draw, 4.82 s across 48 programs in the instrumented run. Submitting the material family before drawing in the same fog-free, linear target let the driver work on the programs together. The two production entrance canvases matched byte for byte at 1280 × 720. The model alone still took about 1.4 s. The atlas decoder now looks up the four possible colours for each channel pair, preserving integer rounding. All 1,330 reference tiles matched before integration. Check the complete launch against 4 s with `layout.spec.ts` and the release budgets.

The cross-thread comparison also exhausted 30 s twice at local load. Its trace showed the worker's first request 15.4 s into the second run, after the last of 22 main-thread builds. The two builds now run together, digesting each mesh on receipt and yielding between page builds. The identical 22 records and pinned digests passed in 17 s. Every production carving also writes packed finish values directly to preallocated arrays.

## The grain, sash and hair changed in one frame approaching Ruth (2026-12-22)

The moving study at 30 Hz showed a jump between frames 46 and 47. At the original threshold two eyes 0.12 mm apart saw an average absolute difference of 10.84 grey levels and a 95th percentile of 44.58 in a 119 × 298 rectangle. The cheap and close figures alternate on the boundary of a single box. Their open shapes agree well, but a single switch exposes the kernels and the sharp sides of the folds together.

Combine the two opaque views over the outer fifth of the reach up to 0.8 m, using their own current depth and contact shading. Prime the small pass at startup. The first version linked it in the walk, with one 24.9 ms interval among 218 moving frames. In two warmed trials every measured interval stayed below 8.6 ms.

`tests/e2e/sculpture-light.spec.ts` checks that the layer actually switches across the boundary, reads both drawing buffers and holds the mean absolute difference below .8 grey level and the 95th percentile below 3. With the new transition these were .06 and 0 after rounding each pixel. `detail-blend.test.ts` covers the weight curve, clearing weights on a cut, projected bounds and restoration on a failed draw.

## Cut ends at the hip and a high shoulder on the wounded warrior (2026-12-22)

From the aisle, near the warrior’s left hand, the raised ridges on the mantle ended in blocks. At the shoulder their ends projected as spikes and the silhouette rose 41 to 49 pixels too far up the 4000 pixel plate. Surface details had been laid on as separate volumes across a sweeping fold.

Cut the grooves and vary the height of each lip on the mantle itself. Round each crest through the thickness of the cloth at the low end. In `src/model/collection/sculpture/warrior.test.ts` the entire mantle must be a single welded part at both distances, all triangles must face out along their vertex normals and the crest must follow the plate in eleven columns. The original blocks and shoulder fail the first and last checks respectively.

## A two-pixel pattern across the marble in raking light (2026-12-22)

The gallery review found a faint square pattern on the Amazon’s forearm and shin. The normal perturbation came from screen derivatives of the pit height. Neighbouring fragments in a two-by-two group shared the same slope. Over 120 × 172 pixels of the arm at 1600 × 900 the mean horizontal differences across even and odd edges were 2.108 and 4.720 grey levels. Vertical differences were 2.204 and 5.081. The difference between the two populations divided by their sum was 0.389.

Use centred differences in the periodic stone field before minification and filter the slopes in the object's frame. A first sample removed the pattern but made the skin too rough in side light. With heights reduced, the same measurements were 2.963 and 2.932 horizontally, 3.208 and 3.182 vertically. The combined bias fell to 0.005.

`tests/e2e/sculpture-light.spec.ts` samples the drawing buffer directly, holds both axes below 0.09 bias, and bounds the differences and mean to reject either a blank or an excessively rough surface.

## The Amazon's bent knee broke through the back of the short hem (2026-12-22)

The installed view from behind the pier showed vertical islands of skin in the hanging folds. In a fan of 31 rays cast 790 mm above the bottom of the sculpture, eleven met the leg before the cloth. The largest protrusion was 18.89 mm. The front and oblique collection views did not show it.

The continuation of the shin inside the skirt still widened at its top while the folded stone narrowed. Tapering the hidden end and carrying the skirt round the back kept the visible knee at the measured position. A rounded underside removed a second defect, bands of flat facets visible at a low angle.

`src/model/collection/sculpture/amazon.test.ts` checks both knees at three heights each from 31 directions in both meshes. Every ray must meet the leg and must first cross the skirt. The same test file constrains the outer silhouette, openings and supports.

## Frame rate changed the distance walked between the same two key events (2026-12-22)

In the scripted visit to Ruth on the earlier production build, the eye positions at 30 and 60 Hz diverged by up to 36.4 mm. After 2.3 seconds holding W at 30 Hz a flat-floor reproduction travelled 4.616667 m instead of 4.6 m. With the key held throughout, the original constant-interval test hid this extra tick.

Subtracting successive millisecond timestamps can leave an elapsed interval fractionally below a whole number of 120 Hz steps. One tick of movement then used the next key state. The walker now supplies a tolerance of 0.1 nanoseconds to the existing stepper. This covers rounding after a day of wall time. The quarter-second clamp, fractional carry and 30-step cap stay in place.

**Check** in `src/walk/walker.test.ts` starts and stops the walk at the same times after accumulating millisecond timestamps at 30, 60 and 120 Hz. All three must coast to 4.6 m within half a micrometre. The test failed on the original update at 30 Hz and passed with the tolerance.

## The armour's steel near-black from above, missed by floor-level tone cameras (2026-12-19)

The coordinator found it refreshing the owner's render gallery after the court-colour pass (work unit 35): 22973 seen from above at close range, the gallery's near1 view with the walker 1.2 m before it on the parade platform looking 38 degrees down, read near-black gunmetal, the mean over its steel fallen from 102 to 52 of 255, against photograph #91's bright grey etched steel. `tests/e2e/court-tones.spec.ts` passed throughout.

From above the breastplate mirrors the floor before it. The steel room it mirrored (`src/viewer/steel-environment.ts`) had a floor of 0.04, far darker than the tan floor the page draws, which reads 0.18 in the rendered court, and the court-colour pass's darker steel left nothing to lift it. court-tones' cameras stood at the floor's height, where the plates mirror the walls: a floor four times too dark moved their steel readings under 15%. Its one reading of a plate that looks down, 35739's haute-piece, was held near black as right, 0.013 of the wall where DP272451 shows 0.187, put down to the dark floor it looks into. The steel room pass (`e553678` to `35306f5`) made the room the court as the page draws it and the steel polished steel at its own reflectance, at a gain of 1; near1 reads 89 of 255.

**Check:** `tests/e2e/court-tones.spec.ts`'s third test (`2aded1c`) reads 22973's breastplate from above, the gallery's near1 view as an orbit camera, against the wall, held at 0.158 within 15%.

**Gate proof:** red with the old steel room (0.059), with the court-colour pass's steel (0.054), and with the floor alone at 0.04 (0.092), when court-tones' floor-level steel readings all stayed within 15% (`docs/learning/gate-proofs.md`).

**What it says about other checks:** a tone camera reads only what its plates mirror from where it stands, so a reflection needs cameras whose plates mirror each part of the room: the floor from above, the walls from the floor's height. And a reading the photographs contradict is a defect to explain before it is held, not a value to hold.

## The armor looks like shit (2026-12-17)

The owner sent main's render of the Arms and Armor Court (`preset-int-arms-armor-court` at `34153be`) with "This kind of detail is unacceptable. The armor looks like shit", and then "I want high quality artifacts and exhibits". The riders in the picture are each about 25 spheres and cylinders, five copies of one figure (`src/model/mmw/armor-figures.ts` `mountedArmour`); the armours along the walls are the turned form with two cones for limbs that stands in for every figure (`src/model/collection/kinds.ts` `standingFigure`), stretched to each object's size; the glazed cases are empty.

It is the third report of one class, after the paintings and the statues below. The cause is the same each time: an object was given the least geometry that would mark its place, about 150 triangles each across some 4,100 objects, and nothing held what a visitor sees against the object itself. Work unit 34 kept forms by kind as its M5 and had not started it. The coordinator had read this very render the day before and reported the riders as "expected rather than a regression": a known gap passed on as a status, which is the judgment the owner corrected.

Open: work unit 35 (`docs/work/35_artifacts-and-exhibits/plan.md`) rebuilds the armour first, each object as itself from its photographs, and owes the class its checks: that a body with limbs is not a solid of revolution, that a form has the parts its kind has, that a round surface is drawn finely enough (the reading the statues' entry below still owes), and that no object of a kind with a form falls back to a stretched primitive. This entry names them when they land.

Landed for the first armour, the Italian armour for field and tilt (22973), 2026-12-17: `src/model/collection/armour/kit.test.ts` holds its form against its own front photograph (its widths within 2 cm at 20 heights, its helmet's within 8 mm at 10), that it has every part of its kind with the pairs mirrored, that each limb's steel cuts in a ring of 12 joints or more turning at most 30° a joint (a body with limbs drawn round, not as a solid of revolution or a box of a few sides), and that each plate's surface turns over 25° between neighbouring triangles no more often than stated per part, a ratchet that may only fall (a round surface drawn finely enough); its bytes are held by their digest. Red proofs: `docs/learning/gate-proofs.md`, the armour kit. Still owed: the count from the catalogue that no object of a kind with a form falls back to a stretched primitive, which comes with the second family; the other five standing armours and the riders keep their placeholders until each passes beside its photographs.

Landed for the horse the mounted armours stand on, the sculpture kit's first body, 2026-12-17: `src/model/collection/sculpture/horse/horse.test.ts` reads it as a horse by slicing its geometry in each pose the mounted armours stand in and standing square: four legs, one in each quarter of its plan, at three heights; one barrel; a neck over the back and nothing behind the barrel's middle there; one head at its front; and front and side outlines that differ at four levels in five (a body with limbs is not a solid of revolution). The parade's generic rider it replaces fails it. Red proofs: `docs/learning/gate-proofs.md`, the horse body.

## Walking on a phone required a keyboard (2026-12-12)

The owner pointed out that a visitor on a phone could not walk with WASD. A finger could turn the camera, but the walker read movement only from physical keys and the door prompt required E or a locked mouse. The narrow viewport tests still used a keyboard. A browser with no pointer lock API could also have taps discarded because the missing property was treated as a lock.

Translucent controls now drive the same walker and door actions on touch screens. `tests/e2e/touch-walk.spec.ts` sends real Chrome touch points, including two fingers at once, interruption and release away from a button. It checks movement, looking, jumping, doors, rotation and a browser with no pointer lock API. The standard phone captures enable touch as well.

## The paintings are way too low res (2026-11-11)

The owner, looking at the live page, wrote "The paintings are way too low res". Each painting was an 8 × 8 grid of colour means, blended smoothly: a blur. That morning the owner had chosen 16 × 16 from a list of numbers; a sheet of three paintings at 8, 16, 32, 64 and 128 cells beside their photographs showed that 16 is still a blur and that the composition reads from 64 and the painting from 128.

The cause was a choice, not a fault: the catalogue kept as little of a public-domain image as would colour a canvas, under the rule against photo textures. The owner chose 128 × 128, to work unit 34's session on 2026-12-09 and again to this one on 2026-12-16.

`scripts/met-paintings.ts` now packs 128 × 128 samples of each public-domain painting and relief (work unit 34, M6). `src/model/collection/samples.test.ts` holds the side at 128 and checks the material bound to each hand-picked work against its record; `src/model/galleries/samples.test.ts` holds the numbered galleries' samples.

## Statues are also way too low poly (2026-11-11)

The owner wrote this of the same page: every standing sculpture was one of nine turned forms with eight-sided parts, the same shape at different sizes.

For Engelhard Court and Gallery 153 the owner asked on 2026-12-22 for each sculpture to resemble the original. In the starting views the goddess had no recognisable face or tenon, the Greek figures shared one posture and the court's bow was separate from its archer. Work unit 35 uses the original view of each installed piece as a reference. Its sculpture tests check individual landmarks as well as the catalogue dimensions and the bytes drawn in Chrome. The first new face also looked suspended over the shelf. A test now checks the dark contact at its foot and the direction of the projected shadow.

Work unit 29's landing B answered it on the old Windows machine (48 and then 50 forms, round parts of 16 sides, each drawn in its object's proportions) and was reviewed there, but it was never pushed; its last state is the local branch `worktree-agent-a419a2463f2a69209` at `49f3df8` on that machine. Work unit 34 redid the figures of the Petrie and Greek and Roman courts (`src/model/collection/sculptures.ts`, held by `sculptures.test.ts` for size, closure and silhouette) and keeps the rest, forms by kind, as its M5.

Open: no test yet says that a surface meant to be round is drawn finely enough and shades smooth, so the old eight sides could come back unseen in any form M5 adds. The check of landing B's repair round asked for that reading on 2026-11-11 (its finding F30, sent to the worker and recorded nowhere else, since the round never landed); M5 owes it.

## The browser tests move the owner's mouse (2026-11-04)

**Reported symptom:** The owner asked "What keeps moving my mouse? It is teleporting my mouse.", then said "It is definitely something claude is doing".

**Investigation:** At 19:07 one session's worktree was running `routes.spec.ts` and `walk.spec.ts`, and its Playwright-launched `chrome.exe --headless` was the only automated browser on the machine. In Chromium's source for Windows, `DesktopWindowTreeHostWin::LockMouse` confines the cursor with `::ClipCursor` to the page's screen rectangle inset 5 px, `MoveCursorToCenter` moves it with `::SetCursorPos`, and the unlock frees it and moves it again. Headless Chrome on Windows still makes a real window, only cloaked (`hwnd_message_handler_headless.cc`), and none of these calls has a headless exception. A probe of 6 locks in the headless system Chrome, run under the gate lock with a cursor watch outside the browser, saw 12 clip changes to the hidden 1280×720 window's rectangle and 12 jumps. Each lock jumped the cursor to the box's centre and each unlock to (18, 65) at 150% display scale, where the first snapshot had found the owner's cursor, (27, 97) in physical pixels. A hidden desktop in the interactive window station stopped the jumps but not the confinement (12 clip changes, 0 jumps); a separate, unnamed window station stopped both, every lock still granted and the GPU still the RTX 4090 (work unit 20's plan).

**Cause:** Walk mode takes the real pointer lock, and on Windows Chrome holds it on the one system cursor whether or not its window shows. So every e2e run of a spec that walks with the lock, every `npm run verify` and every direct `npx playwright test` of one, confined and moved the owner's cursor while the owner worked. No gate looked outside the browser.

**Check:** `tests/e2e/cursor.spec.ts` takes the real lock in the e2e browser and reads the system cursor's clip from its worker on the desktop, which must be the whole screen; it is red with the setup starting no server (`docs/learning/gate-proofs.md`). It bounds the class, an e2e browser on the owner's desktop. It skips a headed run, which shows its browser on purpose, and fails a run with `MET_E2E_DESKTOP=1` or `PWDEBUG`'s inspector, which put it on the desktop; it does not see a script outside the e2e suite that launches its own browser and takes the lock, as capture does not.

## AGENTS.md outgrows what Codex reads (2026-10-29)

**Reported symptom:** The owner asked why so much is kept in AGENTS.md and directed: "There are other documents that can be used. You should also follow progressive disclosure." At `8a6a0c2` the file held 69,223 bytes, and Codex reads only the first 32 KiB of a project doc, so its reviews of met saw less than half of it.

**Investigation:** By section the file held the preamble's 1,126 bytes, the generated canon's 14,419, Gates' 52,793 (76%), Invariants' 801 and Conventions' 84. The Gates section's 80 sentences carried each gate's whole evidence: bounds, red proofs with commit hashes, measurements and finding numbers. A check of its 327 clauses by their facts found 156 already held by the tests' headers, the spec, this register or the work units' reviews (work unit 12).

**Cause:** Every work unit and review round wrote its gates' detail into AGENTS.md, the one file every session reads, and nothing bounded the file's size.

**Check:** `src/repo-conventions.test.ts` fails an AGENTS.md over 30,000 bytes counted with CRLF line endings, so any checkout of a passing file is under Codex's 32 KiB (red with `8a6a0c2`'s, 69,357 bytes; `docs/learning/gate-proofs.md`). It bounds the class, AGENTS.md outgrowing what its readers read; what belongs in the file is `../fleet/FLEET.md`'s "Repo file shape" and review's to judge.

## Parts face in (2026-10-28)

**Reported symptom:** The owner asked to "fix them here" for work unit 6's two open findings, with a check that every closed part faces out: the Arms and Armor Court's gables were wound inside out, so a section cut through them showed their lit inner faces, and the Hunt arches' and Great Hall arches' coffered soffits held coffers deeper than their shells, each standing 4 cm out of its vault as a pocket whose faces looked in.

**Investigation:** A probe read every closed part of the pieces the walk and the cut read at t = N by its volume through its faces, signed by its piece's matrix (870 shapes, 4,726 parts), and every line of the closure gate for stretches where more faces look down than up above them (56,792 lines). It found the gables (2 parts of 30.4 m³) and both soffits (58 lines), and two more: two Dendur temple rolls whose matrices mirrored them, of all 27,043 pieces the only ones, and a 1.7 mm pocket in a Hunt pilaster capital, which dense grids of lines through one capital at each detail traced to the medium-detail acanthus leaves' tips (42 and 44 of 67,600 lines). Review 0 found two more: Diana's bow in the Engelhard Court, an open tube whose two open ends line up along a vertical line, so that the closure check read it closed and the air beside it as inside; and that no reading saw an upright face wound in (with `prism`'s side walls reversed, every closure test passed).

**Cause:** `extrudeOutline` (`src/model/mmw/facade-parts.ts`) took `gableInto`'s clockwise outline as given and wound the sides in. `barrelVault` set coffers 0.1 and 0.12 m deep in shells 0.06 and 0.08 m thick. The rolls ran from the rear cornice's top, 5.722 m, down to the pronaos wall's top, 5.202 m, so their height scale was negative, and an instanced mesh turns no instance's faces back. The leaves' tips curl down past level over three rows, and a quad split along one diagonal folded at the tip's edge. The bow was a `TorusGeometry` arc, which has no end caps. Closure along vertical lines says nothing of which way faces look, and the gate's lines sample 24 faces a shape.

**Correction:** `extrudeOutline` takes an outline either way round; the soffits' shells are 0.14 and 0.16 m, the Hunt one set 1 cm behind the wall's face; the rolls run up; the leaves split each quad along the diagonal that folds it least (`MeshBuilder.grid`'s `flattest`), with no change in triangles; the bow's two ends are capped.

**Check:** `src/model/closure.test.ts` reads each closed part's facing as drawn (`partVolumes`, `src/model/lib/facing.ts`), each upright face's inside behind it, the pockets on its lines, on a grid of 64 lines a side over each shape and each door's leaves and on two lines beside each of their open edges (`inwardAlong`), and every piece's matrix. `barrelVault` refuses coffers whose openings' or floors' corners would stand out of its outer face, naming a thickness that passes, and a depth where one would help (`src/model/lib/dome.test.ts`), and the capitals are read on a grid of their own at every detail (`src/model/lib/column.test.ts`). The class is "a closed part, or a pocket of one, whose faces look in as drawn", within the readings' bounds: a pocket narrower than a grid cell that no open edge borders, or narrower than 0.1 mm beside one, can be missed, as can lined-up open ends that wind to an inside between them; and of the parts that close only together, one wound in among outward ones can pass.

**Gate proof:** Each defect put back went red: the gables' outline as given (2 parts facing in, 48 lines, and `mmw.test.ts`), the rolls reversed (2 pieces mirrored), the soffits' old shells with the vault's refusal off (58 lines; with it on, the build refuses them), the leaves split along one diagonal (2 lines, and 29 and 40 in the capital test), the bow left open (9 lines, 0.74 m) and `prism`'s side walls reversed (upright faces in 22 shapes).

**What it says about other checks:** A check that a solid is closed reads nothing of which way its faces look, so facing needs its own reading; and a check that samples a few faces a shape misses what is small, so the pockets are read on a grid too. Parity reads two open ends that line up as one closed rim, which only a reading of the winding sees.

## The Pages build times out a unit test (2026-10-28)

**Reported symptom:** Relayed at the owner's request by the session closing work unit 4: "main's CI is red: one test in src/model/closure.test.ts times out on the GitHub runner, so Pages is not deploying." The test, "stand every upright face of a solid by its inside: a part with no top and no bottom has none and reads as outside", failed with "Test timed out in 5000ms" on `1413777` (run 40726497630) and `bfb7699` (run 40746772742), and the deploy job was skipped.

**Investigation:** The job logs of the three Pages runs since the test landed list every test over 300 ms. The test took 3157 ms at `a4af999`, which passed, 5631 ms at `1413777` and 6391 ms at `bfb7699`. Two runs of the whole suite on the local machine took 2265 and 2784 ms for it. So the runner ran it up to 2.8 times slower than the local machine, and the crossing query and the Dendur pool walk up to 2.3 times (3256 against 1427 ms, 3956 against 1752 ms). The runner's own speed varied about twice over between runs: 3157 to 6391 ms for this test, and 22.4 to 41.5 s for `src/model/reach.test.ts`. On the runs that failed, the pool walk took up to 79% of the 5 s default and the crossing query up to 65%.

**Cause:** Every unit test but the repo conventions' reads (30 s) ran on Vitest's 5 s default, and nothing compared a test's time with its timeout on the local machine. The upright-face test came in with work unit 6 (`dc1a7dc`) and took under half the default here, so `npm run verify` passed. The Pages run at `a4af999` passed at 3.2 s, and `1413777` changed docs only, so its run was not waited on (R9); that run was the first to fail.

**Correction:** Every test now has 60 s (`vitest.config.ts`), the repo conventions' reads included. The runner's slowest test, 6.4 s, has nine times that.

**Check:** `scripts/test-headroom.ts`, a Vitest reporter that `vitest.config.ts` adds off GitHub's runner (`CI` not `true`), and wherever `MET_BUDGETS=1` asserts the timing budgets. A passed test that takes over a sixth of its timeout fails the run only under `npm run budgets`, which sets that switch: `npm run verify` prints it and goes on, since a test's time depends on what else the machine is doing (work unit 30). A passed test whose time or timeout Vitest does not give fails the run under either. It names each test with its time, its timeout and a timeout that would pass it. A sixth leaves room for both measurements: a test within it here takes under half its timeout on the slowest run measured there. It covers the class "a unit test passes here and times out on GitHub's runner" within its bound: each test's own time, measured where it runs, against the ratio measured on 2026-10-28. It reads no hook's or module collection's time: `src/model/reach.test.ts` fills in a `beforeAll` under its own 300 s, and the file took up to 41.5 s there. `scripts/test-headroom.test.ts` holds the rule.

**Gate proof:** With Vitest's 5 s default back (no `testTimeout`, the conventions' 30 s kept), `npx vitest run` exited 1 and named 6 of 650 tests: the upright faces (2784 ms), the Dendur pool walk (1863), the crossing query (1609), random history 11 (1335), the Grand Staircase built under a walker (1053) and the window parts (853). With `CI=true` the same run exited 0 with no report. With the 60 s timeout it exits 0.

**What it says about other checks:** A bound that only the slower machine enforces fails after every local gate has passed, so a check of time on the local machine needs headroom measured on the slower one. A docs-only push is not waited on (R9), yet its run tests the code again: `1413777`'s red run stood unseen until the next push failed the same way.

## The Weston door's head is round (2026-10-28)

**Reported symptom:** "the 1888 Weston entrance door into the Petrie Court may have the wrong head shape": the model built it arched, with a voussoir ring and a fanlight, and work unit 2's doors worker had noted that photograph #33 shows it square-headed.

**Investigation:** Every source in `docs/research/` that shows the door, each read at its native size (`docs/research/interior.md`, Weston's 1888 door): the court photographs #33 (6000 × 4000) and #35 and Heckscher's fig. 110 (1995); Weston's 1883 study, his 1888 plan, his approved elevation of 1885 and the porch's drawing of April 1888 (Heckscher figs. 26 to 29); the King's Handbook engraving of 1891; and, too oblique to read the head, Heckscher's fig. 35 (about 1895) and the Detroit Publishing photograph of about 1900. Every one that shows the head shows it square, in a moulded architrave, with no fanlight. The 1888 drawing, at a quarter inch to the foot, gives the opening 3.29 × 4.91 m under capitals 5.81 m up.

**Cause:** The core's first modelling (`20e9547`, 2026-10-11) gave the door a round head, 2.6 × 5.0 m, an estimate no source supports. The research index still listed #33, which the facade's code cites, as "Not viewed", so nothing recorded what it shows of the door. M2b's doors worker read #33 at full size and noted the discrepancy in the spec and the code, but left the head as it was, outside that milestone.

**Correction:** The hole, the frame and the leaves are square-headed (`doorUnit` rect, no fanlight), in a 0.19 m stone architrave (`surround`) under a plain stone frieze up to the porch's entablature, in place of the voussoir ring. The reveals and the head's soffit are lined in stone over a stone threshold, as #33 and fig. 110 show them. The opening is the 1888 drawing's scaled with the model's smaller porch: 2.83 × 4.23 m. The hole option `facets`, added for the arched frame, is gone (`src/model/core/weston-facade.ts`, `arches.ts`).

**Check:** No automated gate tells a modelled form from the one its photograph shows. The check is the visual audit the local rules ask of every modelling change: the shots read at native resolution beside the photographs they cite, here `doors-weston` and `preset-int-petrie-court` against #33 and fig. 110. A recorded reading would have caught this sooner: every image a model source cites marked viewed in `docs/research/`, with what it shows. Since work unit 4 (2026-10-28) that is a gate: `src/cited-images.test.ts` fails when a file under `src/model/` cites an entry of `interior-images.md` or `exterior-images.md` that is not marked viewed, the citations now in one form, `interior-images.md #33`. It went red with #33 put back to "Not viewed" (`docs/learning/gate-proofs.md`). A photograph cited without its index's name is outside it. The door's fit keeps its own gate: `src/model/door-fit.test.ts` goes red with the stone lining's opening 2 cm narrower or lower than the frame, and with the 528/529 wall left in the doorway.

**What it says about other checks:** A discrepancy a reviewer or worker notes but leaves out of scope needs a follow-up task with an owner, or it stays in the model as a note beside the code. The cited-but-unviewed images were where the next one of these was likeliest. Viewing them for the gate found one: the choir screen's tiers and cresting against #29 (work unit 4).

## The wheel stops zooming (2026-10-15)

**Reported symptom:** "scroll wheel doesn't always work so well. Sometimes it stops zooming at all, like it's hard capped on something."

**Investigation:** Real wheel notches (deltaY −100) driven by Playwright from four presets at t = N, with the camera-to-target distance logged after each notch (probe on `a3d077d`; controls `minDistance` 0.3 m, `maxDistance` 6000 m, `zoomToCursor` on, `zoomSpeed` 1; the rig's only clamp, the camera floor 0.4 m above the workspace ground, never fired):

- `aerial-ne`: 596 m to the target; each notch moved the camera 5.0 % of that distance (29.8 m, then 28.3 m, ...); by notch 100 a notch moved 0.19 m, by notch 140 it moved 2.4 cm, and at notch 150 it stopped dead at 0.300 m from the target. The camera stood at (−7.5, 15.0, −105.0), inside the building, below the core's roof: it had zoomed straight through the roof.
- `front`: the same decay, dead at notch 141, 0.300 m from the target, at (−7.5, 14.8, −104.7), again inside the building.
- `int-great-hall-floor-north`: 25 m to the target; dead at notch 88.
- `int-grand-stair-west`: 35 m to the target; dead at notch 94 at Z −64.8, 2 m short of the cross hall's back wall, which was still in plain view.
- From each stall, zooming out moved 1.6 cm per notch (5 % of 0.3 m), so the camera seemed stuck both ways.

**Cause:** OrbitControls' dolly scales the camera-to-target distance by 0.95 per notch and, with `zoomToCursor`, puts the target back in front of the camera at the new distance. The step is therefore 5 % of the distance to an invisible point that the camera carries along, not to anything under the pointer: it shrinks geometrically whatever is in view, ends at `minDistance` (0.3 m) wherever that point happens to be, passes through walls and roofs on the way, and starts the zoom out from 0.3 m. Neither the presets, the damping, the fit framing nor the camera floor was involved.

**Correction:** The controls' own zoom is off (`src/viewer/camera-rig.ts`). The wheel, a pinch and a middle-button drag step through `dollyStep` (`src/viewer/zoom.ts`) toward the surface under the pointer, found by `src/viewer/pick.ts` (the first drawn piece through per-geometry BVHs, or the workspace ground). Zooming in moves a tenth of the distance to that surface, at least 0.25 m, and stops 0.5 m before it; over open sky it flies on as if a surface stood 10 m ahead. Zooming out moves a tenth of the distance to the target, at least 0.25 m, until the target is 6 km away. Each step puts the target on the view axis at the depth it heads for.

**A second cause (2026-10-22, review of work unit 1, finding U8):** On 2026-10-15 one full e2e run found the after-W camera "notch 51 in moved the camera 0.029 m off the ray under the pointer", under load (its zoom tests ran about half again as long as usual), and no rerun showed it. Watching every wheel event and every frame from inside the page (`window.__met.camera` only) in 40 more runs, at 4× CPU throttle and with every CPU busy, the camera never moved between notches and each step lay on the ray within 1e-7 rad; a sweep of the W hold from 150 to 1600 ms then reproduced it at 500 and 700 ms. A W move that long carries the front preset's ray over the roofs and past the site, onto the workspace ground about 500 m away. Along that 9° ray the stop 0.5 m before the ground lies 8 cm over it, under the camera floor 0.4 m over it, so at notch 51 the floor lifted the camera 2.9 cm off the ray; from then on each notch slid it 0.25 m along the floor with the ground still 2.5 m ahead, and the zoom never reached a bound. In the failing run the 400 ms hold must have run long under that load. The zoom in now heads for the camera floor where its ray comes down to it before the stop (`zoomHit`, `src/viewer/zoom.ts`), and stops there on the ray.

**A third (2026-10-22, review of work unit 1, finding U11):** That floor bound let both bounds hold at once. Zoomed out to the far bound looking down, then held down by Q until the camera stood on the camera floor, the zoom in stopped at the floor and the zoom out at the far bound, so no notch moved the camera either way. And at the floor looking up, a zoom out backed down the ray and was lifted straight up again (`src/viewer/camera-rig.ts`): it moved only the step times the cosine of the ray's angle up (0.177 m at 45° for a target 1 m away), nothing looking straight up, and off the ray. Now a zoom out backing down a ray stops on the camera floor, on the ray, and where the far bound holds while the zoom in is at its near bound, a notch out first brings the target onto the view axis at the near bound's depth, so it moves (`zoomStep`).

**A fourth (2026-10-22, review 4, finding U12):** With the floor a bound of the zoom, nothing lifted a camera that a pan had taken under the floor before a notch, and the next frame lifted the camera alone, which turned the view toward its target: 96° after a right-drag and a notch in one frame with a surface just over the camera, 3° after the pan alone (that one older). Now every floor correction lifts the camera and its target together, and a zoom makes it before it takes its ray (`src/viewer/camera-rig.ts`). Its target stays on the view axis, so looking down from the floor it lies under the floor, which no longer turns anything.

**A fifth (2026-10-25, review 5, finding U13):** The floor correction undid itself. After the lift the rig ran the controls' update, which spent more of the pan a drag still owed and took the camera back under the floor before the frame rendered: 0.664 m under it (y −0.264 against 0.4) after the first frame of a 100-pixel pan up from the floor. The controls now take the lift through an update that spends nothing (damping at a factor of 0), so the lift is the last move before each render; the next frame spends what is owed and is lifted again (`src/viewer/camera-rig.ts`).

**Check:** `tests/e2e/zoom.spec.ts` covers the class "camera input stops responding at a limit". From `aerial-ne`, `front`, `int-grand-stair-west`, after a move by the W key and from over the park looking down toward the workspace ground beyond the site, it drives up to 120 real wheel notches in at the middle of the view (whole pixels). It finds the surface under the pointer apart from the page: the pointer's ray rebuilt from the published camera and the canvas as the page's projection casts it, then cast triangle by triangle through the finished model built in the test's own process, both faces counting, plus the workspace ground (`tests/e2e/surface.ts`; no BVH, no `src/viewer/pick.ts`, no orbit target). Every notch must keep the camera on that ray within 1 cm, never take it past the stop, 0.5 m before that surface or where the ray comes down to the camera floor if sooner, and move it at least min(0.25 m, what is left to the stop) − 1 mm until it is there. There a notch in must move nothing, and each of 8 notches out must move at least 0.25 m. From `aerial-ne` it also drives the wheel out to the 6 km bound, where a notch in must move again; from there Q held lowers the camera onto the camera floor, where a notch in must move nothing and a notch out must move, and the zoom in and out must hold as above. Looking up and lowered onto the floor by Q, a notch out must move nothing, a notch in must move at least 0.25 m along the ray, and the next notch out must come back onto the floor on the ray. Under a footing on the floor, a right-drag that pans the camera under the floor and a notch sent at once must leave the view as it was. `src/viewer/zoom.test.ts` checks the same step rules on numbers, and `src/viewer/camera-floor.test.ts` the drag and the notch in one frame through the rig's handlers, and that at every frame while a drag's damping runs out (a pan, a pan with W held, an orbit) the camera the frame renders from stands on or over the floor, a pan's view unturned. Until 2026-10-15 the gate read what was left to the stop from the camera-to-target distance, which the zoom itself sets, so a picker returning only that distance passed while the aerial camera stopped 21.6 m beyond the first surface (review of work unit 1, finding U5). On 2026-10-15 the gate briefly took its line from the first notch's move, within 2 mrad of the rebuilt ray, to pass the after-W miss; that passed a ray biased 1.5 mrad down, whose stop from `front` is 43 cm short (finding U8), and the rebuilt ray is the oracle again.

**Gate proof:** With OrbitControls' zoom put back (`enableZoom`, `zoomToCursor`, `minDistance` 0.3, the new zoom input off), `zoom.spec.ts` went red on 5 of its 6 tests. For example, `aerial-ne`: "notch 95 in moved 0.2402 m with 4.303 m left to the bound". The far-bound test failed too. The sixth test, a preset chosen after zooming, passes either way. With the fix, all 6 pass. Against the independent surface (2026-10-15), a picker that returns the camera-to-target distance turns 4 of the 6 tests red: from `aerial-ne` "notch 32 in put the camera 1.648 m past its stop, 0.5 m before the first surface 574.754 m along the ray under the pointer", from `front` 7.661 m past it at notch 14, and from `int-grand-stair-west` and after W the zoom stalls 1.706 m and 63.405 m short of the stop; the far-bound and preset tests pass either way, and with the scene pick all 6 pass. With the camera floor as a bound (2026-10-22), 7 tests: without `zoomHit` the case toward the workspace ground goes red, "notch 43 in moved the camera 0.022 m off the ray under the pointer"; the camera-to-target picker turns 5 red (as above, and the ground case stalls 267.730 m short); a ray biased 1.5 mrad down turns 5 red at notch 1 or 2, from 1.0 cm (`int-grand-stair-west`) to 8.6 cm (`aerial-ne`) off the ray; with all three restored all 7 pass. The two Q-held cases (2026-10-22), against the zoom of `8a5f651`: from the far bound on the floor "a notch out from both bounds at once" moved 0 m; looking up, "a notch out on the floor" moved 1.110 m, lifted off the ray; with `zoomStep` all 9 tests pass. The drag and notch under a footing (U12) turned the view 7.0° at `29c93d3`; `src/viewer/camera-floor.test.ts` turns 95.8° and 3.0° there; with the floor correction all pass. With the rig of `0fd3607` (U13), its three per-frame cases go red: the pan leaves the camera under the floor in 84 frames, at most 0.204 m, with W held in 59 (0.145 m), the orbit in 13 (1.116 m); with the lift taken without spending, all pass, and spending all of it at the floor instead, which stops the drag there, puts the camera 5.03 m off the drag's path in the first frame.

**What it says about other checks:** Before this, no e2e test drove the wheel more than a few notches, and none checked that an input keeps working near a limit. A camera input with a clamp or a multiplicative step can reach that limit after enough use, so any new input (keys, touch) needs a gate that drives it to its bound and back.
