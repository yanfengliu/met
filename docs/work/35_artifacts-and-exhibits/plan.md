# High-quality artifacts and exhibits, the armour first

Status: active
Owner: Claude on main, from the Windows machine (coordinator)
Created: 2026-12-17
Updated: 2026-12-17

## Problem and outcome

The owner, 2026-12-17, of main's render of the Arms and Armor Court (`preset-int-arms-armor-court` at `34153be`): "This kind of detail is unacceptable. The armor looks like shit", and then "I want high quality artifacts and exhibits". It is the third report of one class, after "The paintings are way too low res" and "Statues are also way too low poly" on 2026-11-11 (`docs/learning/defect-register.md`).

What main shows: the court's five riders are about 25 spheres and cylinders each, five copies of one figure (`src/model/mmw/armor-figures.ts` `mountedArmour`); every standing armour and almost every statue in the building is one turned form with two cones for limbs, stretched to the object's size (`src/model/collection/kinds.ts` `standingFigure`); the court's glazed cases are empty. About 4,100 objects stand in the rooms on about 600,000 triangles, some 150 each, in about ten forms. Work unit 34 gave the paintings their 128 × 128 samples and 17 court sculptures a pose; its forms milestone (M5, "armour and arms first") was not started.

Outcome: an object in a room reads, at walking distance and at native size, as the object its card names: its kind, its parts and its proportions, on a mount or in a case a museum would use. The armour first, then each family in the order of how much of the building it fills.

## Scope

In: the forms of the objects on view (armour and arms, sculpture, vessels, furniture, reliefs and the rest, by family), their surfaces, their mounts, plinths and cases and what stands in the cases; how they are drawn, so that detail costs frame time only near the camera; the tests that hold the bar; the fit-out pieces a render shows as crude (Diana, the kouroi, the blank box beside the Temple of Dendur, the court's empty cases).

Out: imported meshes, scans and photo textures (AGENTS.md); the rooms themselves (unit 34's M3) and the visitors (its M8); the building's own fidelity leftovers (unit 27, item 11); which objects stand where (unit 34's data and placement), except where a form needs its mount moved.

Ownership: this unit takes unit 34's M5 (forms by kind), recorded there on 2026-12-17. Unit 34's session (Codex, on the Apple M5) last pushed on 2026-12-12; if it resumes, this paragraph is the line between the two. All work is on `main` in the primary checkout, one writer at a time. Forms are modelled first in a studio under ignored `tmp/<name>-dev/`, with previews under `.shots/`, so several can be modelled at once and each lands on its own.

Depends on: The Met's CC0 records and public-domain photographs, read by the repo's scripts by hand and looked at by the worker who models an object (never committed; `docs/research/` records each one); and the walking frame budget, whose binding machine is the Apple M5 (owner, 2026-12-09), which this session cannot measure.

### What stands in the rooms

Counted on 2026-12-17 from the records and placements on main at `248eb36`, by a read-only script that repeats the build's routing (no gate runs it; the coordinator ran it again and got the same totals). 4,119 placed objects: 4,025 in the numbered galleries and 94 hand-picked.

- As built: 1,502 in a vitrine, 1,435 on a wall, 945 on a plinth, 237 on the floor.
- By the form drawn: canvas 1,248; block 1,077; the turned standing figure 504, beside 17 posed court figures; jars, dishes and the eight ceramic shapes 453; slab 274; the eight furniture shapes 239; bust 128; figure group 98; recumbent figure 79.
- What the block stands for: 146 vessels, 84 architectural pieces (a 6.3 m palm column among them), 64 musical instruments, 62 lights, 57 coffins, 53 folios, 48 pieces of jewellery, 48 tools, 43 textiles, 41 mirrors, 39 boxes, 29 clocks, 25 facsimiles of tomb paintings, 23 helmets, and the swords, firearms, bows and pole arms.
- What the standing figure stands for: 95 statuettes, 83 Buddhist and Hindu figures, 42 figures of 0.6 to 1.2 m, 39 Oceanic, African and American figures, 31 life-size statues, 28 Christian figures, 27 animals, 25 groups, 16 seated and 10 kneeling figures, 15 plate armours, 10 Japanese armours, 13 torsos.
- Families by size: easel paintings 1,032; vessels 592 in eight families (116 Greek vases, 45 of them blocks); figures of every kind about 750 with heads and busts (140) and animals (66); furniture 306; reliefs, stelae and panels 244; architectural pieces 138; works on paper 134; hung textiles 117; arms and armour 127 (22 plate armours, 10 Japanese armours, 27 helmets, 21 shields, 10 armour parts, 13 equestrian pieces, 12 swords, 4 each of bows, firearms and pole arms).
- Samples: 1,167 objects carry a 128 × 128 sample, 912 of them paintings. 3,725 objects are public domain with an image; about 320 flat works among them have no sample only because the rule that routes one (`src/model/galleries/wall-work.ts` `sampledPanel`) does not reach them: 121 reliefs, 66 textiles, 51 folios, 27 panels, 25 facsimiles. No three-dimensional form shows a sample.
- Sizes: a record's size can be a part's. The armour of Henry II stands 0.36 m tall, from its greaves' measurement.
- Displays are boxes: a pedestal of four boxes (890 plinths and 1,483 vitrine bases), one transparent box as each vitrine and one vitrine to each object (a ring has a case of its own), 440 bare partitions behind hung works, and one frame of four gilt bars for paintings, prints, scrolls and carpets alike. There are no mounts, stands, racks, cradles or labels, and the court's eight glazed cases are empty.
- Budgets as they stand: the model at 887 of 900 meshes and 2,560,545 of 3,000,000 triangles; the galleries' one step at about 136 of 155 meshes and 886,000 of 1,000,000 triangles, 274,752 of them the standing figure's and 113,904 the pedestals'; the hand-picked steps at 43 of 110 meshes and 76,000 of 600,000 triangles; the MMW wing at 493,565 of 500,000 triangles. A 3,000-triangle figure for the 534 figures alone would add 1.6 million.
- Not known: why no Ancient Near Eastern object is placed; how 1,500 overlapping glass boxes sort on screen. Five objects fit no family.

## Approach

1. The bar is a comparison, not a count. Each form is read at native size beside a photograph of the same object, from about 2 m and 5 m, by the coordinator before it lands, and the renders go to the owner's gallery. What a test can hold of it, a test holds (2).
2. Tests for the class (R17), read from the geometry itself by slicing it. A form for a body with limbs is not a solid of revolution: its front and side outlines differ, and a row of its outline shows two legs, an arm either side of the trunk and a neck narrower than the head; a horse shows four legs, a neck and a head. A form names its parts, and each kind lists the parts it must have (an armour: helmet, breastplate, both pauldrons, arms, gauntlets, tassets, legs and sabatons). A surface meant to be round turns by no more than a set angle from one face to the next, the reading the statues' entry in the register still owes. And every object whose kind has a form uses it: no figure, armour or vessel falls back to a stretched primitive, counted from the catalogue so that a new object cannot pass by being left out.
3. An object that is one of a kind is one geometry, in metres, with its colour and finish (roughness and metalness) on each vertex and one material shared by all of them, so an armour of steel, gilt, cloth and leather is one draw call. It is placed by rotation and translation only, never stretched. Forms that repeat (a shape of vase, a sword, a plinth) are instanced and take their proportions from the object's record.
4. Detail by distance. A mesh is drawn whenever its step's bounds are in view, and the numbered galleries' objects are one step across the whole building, so every frame pays for every object behind every wall. Two mechanisms, the first enough for an object that is one of a kind, the second for forms that hundreds of objects share.
   - 4a, with the armour. A one-of-a-kind object is a mesh of its own in its step, and its material carries a sight distance. In walk mode the page hides the mesh, by layer mask as the floor view hides landscape, while the eye is farther from it than that distance (about 90 m for the court's armours); the orbit view draws it always. Nothing writes a matrix after the build (AGENTS.md, Determinism contract). The filter and its tests land on their own first, by a worker on 2026-12-17, so that the armour's landing only sets the flag.
   - 4b, before any form that many objects share lands. A detail layer outside the timeline, as the door layer is. Each object keeps its cheap form in the timeline: the far form, and what the walk, reach and label tests read. The layer decides each frame which objects are near (a distance in proportion to the object's size, nearest first, under a budget of triangles and draw calls a frame) and draws their detailed forms: a geometry of its own for an object that is one of a kind, instanced for a form many share. A detailed form is a pure function of the object's record, built when the object comes near and not at load, off the main thread and cached with a bound, since 4,100 of them fit neither the 4 s build nor memory. The cheap form of an object drawn in detail folds away in its vertex shader, by a per-instance index set at build time and a small state texture the layer writes, so each object is drawn once and nothing the timeline built is written. Under the cut the detailed forms are clipped as everything is, without caps. Under `shot=1` the page is ready when every near object's detail is drawn.
   - Why not a split of the galleries' step by area, which would need layer masks alone: measured on 2026-12-17, the step is 13,272 pieces, 886,130 triangles and 136 meshes; cut into 60 m cells it is 1,048 meshes, and what lies within 80 m of a cell takes a median of 239 draw calls (419 at most) for about 230,000 triangles. It buys triangles with draw calls, and draw calls are the likelier limit of the frame.
   - 4b is designed and not built. A studio under `tmp/detail-dev/` (ignored), started on 2026-12-17, measures what a draw call and a million triangles cost on this machine and proves each point on the real model before any of it goes under `src/`; the design is redrawn if its numbers say otherwise.
   - A test holds the triangles and draw calls that detail adds from every budget place and every gallery's visit, so its cost is known without the Mac and the plaza's frame pays nothing for objects behind walls. The 900-mesh cap, 13 short of full, then counts what a frame draws from a walking place, not what the model holds.
5. Where an object's own image can supply shape or surface as data, it does: a vessel's profile traced from its public-domain photograph, a 128 × 128 sample on a relief, a textile or a painted vase, as the paintings have (AGENTS.md: sampled colours are data, not a photo texture). Put to the owner on 2026-12-17 as this unit's reading of that rule; no vessel lands on it before they have seen it.
6. Displays are part of the exhibit: plinths with a base and a cap, stands and mounts for armour and arms, cases with glass, a deck and what they hold, labels.
7. Budgets. The caps rise as the work needs (owner, 2026-12-09), each rise recorded in the spec with the number measured; the walking frame budget is never raised. Each landing runs `npm run verify` and `npm run budgets` on this machine, and its record says whether the Apple M5 has run the budgets on it.

## Acceptance criteria

- [ ] The Arms and Armor Court: each standing armour and each armour for man and horse is built as itself from photographs of that object, reads as plate armour on a stand or a horse at 2 m and 5 m beside its photograph (renders read at native size, recorded here), and has its card.
- [ ] The class tests of Approach 2 are in `npm test`, each proved red on the form it replaces (`docs/learning/gate-proofs.md`), and the defect register's entry names them.
- [ ] No object of a kind this unit has built a form for is drawn as a stretched primitive; a test counts them from the catalogue.
- [ ] A test holds the triangles and meshes drawn from each budget place and each gallery's visit, and at the plaza they are no more than at `34153be`.
- [ ] Each family under Implementation steps passes the same reading beside its photographs before it lands.
- [ ] `npm run verify` and `npm run budgets` pass on each landing's tree on this machine, and each landing's record says whether the Apple M5 has run the budgets on it.
- [ ] The owner's render gallery shows each landing.

## Implementation steps

- [ ] 1. Armour: a kit of plates and a rig for a man and a horse; the court's standing armours and its armours for man and horse, each as itself. Modelling began on 2026-12-17 in `tmp/armour-dev/` (worker "armour-1") against photographs of the objects. It lands when unit 31's opening-view landing has left the checkout. With it: the class tests, the shared material, detail by distance for the court, the cards of the mounted armours, and the wing's caps as measured.
- [ ] 2. The detail layer (Approach 4b) with its measurements and its test over places; nothing after step 3 lands before it. Beside it, modelled in a studio on the armour's kit: the rest of the arms and armour galleries (about 120 objects: helmets, shields, swords and daggers, pole arms, firearms, armour parts, ten Japanese armours, their stands and racks) and the court's eight empty cases filled. Few objects, but they are what the owner's report was about.
- [ ] 3. What the data already holds and the page does not show, with no new form: the 128 × 128 samples of about 320 flat works the routing rule misses (reliefs, textiles, folios, panels, facsimiles), and each object's size taken from the whole object, never from a part.
- [ ] 4. Figures on the armour's rig, about 750 objects: standing (by canon: striding with a back pillar, contrapposto, a frontal Buddha, a Gothic sway), seated and kneeling, groups on one base, heads and busts, statuettes at lower detail, animals on the horse's rig; the kouroi and Diana among them.
- [ ] 5. Frames and mounts, about 1,300 objects: moulded frame profiles by period, mats for works on paper, scroll and screen mounts, cradles for books.
- [ ] 6. Vessels by shape, 592 objects: a profile with handles, feet, lids and spouts; its profile and its surface from the object's own image if the owner agrees (Approach 5).
- [ ] 7. Displays, which touch all 4,119: cases with a frame, a deck and a base, small objects sharing a case, plinths, the partitions behind hung works, labels. Where this moves an object it is agreed with unit 34's placement first.
- [ ] 8. The rest by count: furniture (306), architectural pieces (138), hung textiles (117), coffins (68), instruments (69), lights (65), mirrors, clocks and the small objects.

The order follows the census above: after the owner's own subject, the families that fill the most rooms, and first of all the two things that cost least for what they show (step 2's engine and step 3's data).

## Outcome

Pending. Nothing of this unit is on main yet.
