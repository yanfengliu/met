# Sculpture in the Charles Engelhard Court and Gallery 153

The Met's [Open Access collection](https://www.metmuseum.org/about-the-met/policies-and-documents/open-access) supplies the records and object heights. Images linked below were inspected for shape, wear, colour and display. No pixels or scans of these sculptures enter the meshes, stone, bronze or shadow textures. The model is a reconstruction from photographs. Its sections and the unseen sides are estimates, especially where a catalogue record gives only height.

## Charles Engelhard Court

### 99.7.1, Randolph Rogers, Ruth Gleaning

[The Met](https://www.metmuseum.org/art/collection/search/11952) dates the design to 1850 and this marble to 1855 or 1856. The work measures 116.2 × 60.3 × 61 cm. The separate [Base element](https://collectionapi.metmuseum.org/public/collection/v1/objects/11952) gives 76.52 × 78.74 × 78.74 cm. The circular field is part of the work. The octagon beneath it is a separate museum support. The distance between opposite corners, the mouldings, border, present stone colour and the position of the reading card are inferred.

The Met’s [front plate](https://images.metmuseum.org/CRDImages/ad/original/99.7.1.jpg), public domain, resolves the parted lips and brows, the waves covering the tops of the ears, the rolled diagonal edge crossing the bodice, ears of grain cut blunt across their awns, the leading toes and the leaves curling over the lip of a rough field. Postdlf’s [first view](https://commons.wikimedia.org/wiki/File:Ruth_Gleaning_01.jpg) and [profile](https://commons.wikimedia.org/wiki/File:Ruth_Gleaning_02.jpg) on Wikimedia Commons, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), inform the pitch of the head, projection of the raised knee, droop of the loose hand and cloth behind the shoulders. These photographs are for study only. Details on the back, the number of grains, edges hidden in shadow and the precise winding of the cloth are estimates.

Fitting the foot, rim, knee, shoulder and fingers to the front view alone led to an over-tilted chin at 32°. A second camera looking across the profile put it nearer 24°. I used a 21° upward tilt, 18° turn and 14° sideways inclination after comparing both eyes and the view from below. The raised knee and the folds over the shin follow the same surface. The ears of wheat open into a fan over the fingers. The rosettes fold down over the earth, with separate roots to avoid overlapping their ends.

In the front plate scaled to 352 × 624, the crown is near (166, 30), the hanging index finger near (45, 414), the outer edge of the grain near (289, 328), the big toe near (216, 538) and the front rim near (171, 598). A weak perspective fit on the sculptor’s metre coordinates before the final bounding box adjustment is u = 174 + 446x − 32z and v = 555 − 451y + 149z. The test measures the distance to the nearest vertex of each named part at 29 points. This checks the overall reach of each part. It cannot establish the exact outline, which point is visible, the likeness of the face or true depth. Separate surface intersection and ray tests check the contact of knee, hand, wheat, toes and ground.

### Other works

The measured bases, inscriptions, figures, reference plates and limits of the reconstructions are documented separately for [Bacchante and Infant Faun](bacchante.md), [the two fountains](pool-figures.md) and [the Milmore Memorial](milmore.md).

## Gallery 153

### 10.142.1, marble head of a goddess

[Object 248268](https://www.metmuseum.org/art/collection/search/248268) and [front photograph gr10.124.1.R](https://images.metmuseum.org/CRDImages/gr/original/gr10.124.1.R.jpg), The Met, public domain. Height 55.25 cm, rounded to 553 mm by the catalogue. The record describes a separate head with a convex tenon. Three holes probably held a hair knot.

In the 446 × 624 study the top, eyes, parted lips, chin and foot are near rows 15, 199, 299, 382 and 612. The coils span roughly 280 pixels. The model uses 267 mm across and an estimated 318 mm depth. The 1600 × 900 front view looks from (−74.5, 5.305, −15.255) to (−74.5, 5.287, −14.45). The same five points are near rows 51, 301, 433, 546 and 876. Dividing by each visible height puts the respective centres of the eyes at .308 and .303, the lips at .476 and .463 and the chin at .615 and .600. Remaining differences include perspective, worn features and the visible height of a dark support. The location and depth of the holes, cross sections of the neck and exact shape of the support are inferred.

The central part breaks into seven winding crests each side, irregular where the stone has worn back. The locks, lids, nose and lips share the surface of the skull. The fracture is higher behind the neck. Pale cream stone, stronger staining on the right shoulder of the tenon and a small shadow under its curved foot follow the photograph. The thickness of the sloping card and the metal seat are artistic choices.

### Size evidence for neighbouring works

The [Eirene](https://www.metmuseum.org/art/collection/search/247173) (DT11659), [wounded warrior](https://www.metmuseum.org/art/collection/search/251929) (DP-39853-001), [wounded Amazon](https://www.metmuseum.org/art/collection/search/253373) (DP277772), [Diadoumenos](https://www.metmuseum.org/art/collection/search/251838) (DT11982), [Eleusinian relief](https://www.metmuseum.org/art/collection/search/248899) (DT203390) and [bronze diskos thrower](https://www.metmuseum.org/art/collection/search/247967) (CT16055_001) have public-domain object photographs at The Met. For each frontal view I scaled the extreme points to its height with an allowance for perspective. Plinth edges and side views inform the depth. Each specific estimate is in `src/model/collection/picks.ts`, retaining the height and its source in the original record. The derived sizes are for the complete installed forms.

## Modelling and light

The hand-drawn sections of a figure are in millimetres, with +Y up and +Z forward. Sharp joins use independent face normals at identical positions. Closed sweeps taper through the joints. Two meshes share the same pose. The layer draws the finer one when available near the visitor. Both are fitted to the catalogue box by scaling their points and applying the corresponding inverse transpose to their normals. The larger pieces stay in fixed contact as the eye moves. Fine details may first be visible on approach.

A spiral of 28 depth projections approximates diffuse self-shadow in a close carving. Its coarser model uses ten. Directions near an overhead display lamp count more, with a short falloff for occluders far from a surface. The lamp is 53° above horizontal, forward and left of the work. Its strength and the presence of a lamp at each object are estimates. A separate pair of projections casts contact and directional shadows on the bearing plane. Their soft edges are filtered independently of camera motion. Neither the shadow nor the collision shape changes when a worker finishes a sculpture. Mineral grain, weathering, pits and patina use the same local coordinates at both distances. The gallery's indirect light and the warm fill use the standard physical shader. Stone translucency and mutual shadows between separate objects are approximate.

Case and plinth labels use the catalogue's title, maker or culture, date, medium and accession number, set in local fonts. The popup card retains the full record. Support profiles are estimates inside the existing collision clearances.
