# Review 27: implementation

## Target

Main from `b8cf2a0951617f81112370eb0bb766fc07c2cb28` through `ebb7af9a43d268c88acc97af9e3932ece4381370`. Follow the findings from [the second comparison with photographs](26_integration.md). Check the people up close, the moving water and the city seen from the steps and the roof.

## Reviewers and coverage

Two independent local readers checked consecutive ranges. Review170 took the crowd, clothes and fountain. Review171 took the street, skyline, light on visitors, neck and banner. The external review client is still outside the permitted scope. I ran the browser checks separately. The individual trials used their own builds at the specified camera and step. They are local evidence, not new blind votes.

## Reports

### Review170

No material defects found in `b8cf2a0..8f581fd`. The seed-1 desk simulation served three parties in sequence and resumed after a blocked counter cleared. `git diff --check` passed.

The geometry and shader changes agree with the committed tests. Actual GPU cost, motion artifacts and close-up appearance remain unverified in this read-only review. No files changed.

### Review171

Reviewed `8f581fdb48379265e37e26fc46245fb6db29d2e7..ebb7af9a43d268c88acc97af9e3932ece4381370` read-only. No blocker found.

1. **Low impact, new** — `src/life/draw/cornea.ts:9–19` widens the eyelash root and its shadow with pixel size without reducing their strength. For an open eye at `u=0`, `lid=5.25`, `place.y=-18` and `pixel=.044`, the shader adds at least 24.6% hair colour and removes 12.3% ambient light on the cheek. Fade both terms as the mipmapped face texture takes over.
2. **Coverage gap** — `src/planting/city-pane.test.ts:42–48` reconstructs the recess from constants. Disconnecting `RECESS` in `city-walls.ts:282` would leave this test green. A rendered oblique view would catch that failure.

In-memory checks found 17 clear entrances, all 25 west-row centres matched, unchanged frontage and landmark random streams, and uninterrupted tyre contact on both profiles. Jaw normals changed by at most 5.21° across 247 columns and ten faces. I also traced hall lighting and banner folds. Existing test limits stayed intact. Distant cars rose from 56 to 86 triangles each. I did not measure frame times or inspect rendered pixels. Pre-existing collection edits were excluded.

## Findings and disposition

- F13. Keep the varied resting arms, lids that follow the gaze, the turn of the hair over the collar, the cheeks that lift through a reply and the directional light at eye height. The shader estimates obstruction from neighbours within three metres. It adds one texel per visitor to the pose data. Short dark stubble and the shape below the eyes are still weak compared with close portraits.
- F14. Keep the staggered parties at the desk. In 20 starts the mean number of people near the ticket machines went from 3.7 to 10.9. Three people now occupy the narrow strip on the statue axis at seed 1, down from seven. Check the whole party at the desk when people in front leave.
- F15. Keep the wider choice of treads and move the seated visitor along the tread until both feet can reach. The previous reach left one shoe 10.95 mm above the stone. The regression covers the choices of seat and build. It cannot establish contact in every walking pose.
- F16. Keep the earlier separation of the low jets, distinct beads and rings at impact. Compared 721 samples along each low arc and inspected the pool in motion, including pause and replay. The splash is still an approximation.
- F17. Keep the two ridges through the capitals. The upper one now crosses the lettering at about 1.53 m from the foot of the cloth. The former ridge cleared it at 1.60 m. The angled views under the print show a single stroke. The arched window still reads as blue in the view up from the doors.
- F18. The southern passage has people crossing it at other times. The wall display in the older reference belongs to another installation. Keep the present wall. The arch light still misses the original target.
- F19 from Review171. Limit the line at the upper lid to its share of a pixel, with the tint sheet taking over at a distance. See the separate repair check.
- F20 from Review171. Keep the numerical check of the oblique window. Also check the rendered image. The calculation alone cannot establish that the wall shader used the result.

## Verification

For F20 use `?shot=1&life=0&cam=3.4328,5.0644,8.0972,3.3816,5.1212,8.6449`. The first light on the side of 1010 Fifth measures 4.13 pixels wide from this angle at 1600 × 900. Allowing 2.50 pixels of reveal still leaves 1.63 for glass. Compare the near corner and the rows towards the trees. Check the door facing the canopy at `cam=26.685,1.84,41,26.685,2.27,52` and the tyre tracks at `cam=-1.1,1.6,42.1,-2.8,1.9,108`. For the views over the park see [the roof references](../../../research/surroundings.md).

SF’s street and face studies, Airport’s seated passengers and Night City’s talking groups supplied comparisons for the depth of windows and blinds, the tilt of the head and the colour under the eyes. X would not play the linked clips in this browser. On 29 December I ran [Ediz Mercan’s portrait](https://lab.edizegemercan.com/play/nobody/) and [the hand study](https://hand-lyart.vercel.app/) on their own sites. Check the way the lower rim of the eye catches light through a turn, the colour at the tear duct and the unbroken outline of a finger over the knuckle. No reference asset is included.

Focused tests, type checking, lint and production builds passed in the individual trials. I checked the front and both sides of the banner, six neck views, thirteen portraits, seven hall views, the row opposite the steps, the two directions down the side streets and the roofs across Central Park. The geometry and light of a parked car in the foreground still need a closer pass. The model is a reconstruction of the museum with a surrounding street scene. It does not reproduce every building in Manhattan.

## Round outcome

Keep the changes through `ebb7af9` with the eyelash repair. Check the combined build and timings before judging the next revision.
