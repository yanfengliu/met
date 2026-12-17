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

## Approach

1. The bar is a comparison, not a count. Each form is read at native size beside a photograph of the same object, from about 2 m and 5 m, by the coordinator before it lands, and the renders go to the owner's gallery. What a test can hold of it, a test holds (2).
2. Tests for the class (R17), read from the geometry itself by slicing it. A form for a body with limbs is not a solid of revolution: its front and side outlines differ, and a row of its outline shows two legs, an arm either side of the trunk and a neck narrower than the head; a horse shows four legs, a neck and a head. A form names its parts, and each kind lists the parts it must have (an armour: helmet, breastplate, both pauldrons, arms, gauntlets, tassets, legs and sabatons). A surface meant to be round turns by no more than a set angle from one face to the next, the reading the statues' entry in the register still owes. And every object whose kind has a form uses it: no figure, armour or vessel falls back to a stretched primitive, counted from the catalogue so that a new object cannot pass by being left out.
3. An object that is one of a kind is one geometry, in metres, with its colour and finish (roughness and metalness) on each vertex and one material shared by all of them, so an armour of steel, gilt, cloth and leather is one draw call. It is placed by rotation and translation only, never stretched. Forms that repeat (a shape of vase, a sword, a plinth) are instanced and take their proportions from the object's record.
4. Detail by distance. A mesh is drawn whenever its step's bounds are in view, and the numbered galleries' objects are one step across the whole building, so today the frame pays for objects behind every wall. Detailed forms are grouped by where they stand, and in walk mode a group farther from the eye than its longest sightline is not drawn, by layer mask, as the door layer and the floor view already hide meshes; nothing writes a matrix after the build (AGENTS.md, Determinism contract). A test holds the triangles and meshes drawn from every budget place and every gallery's visit, so the cost of detail is known without the Mac and the plaza's frame does not pay for armour behind walls.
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
- [ ] 2. The rest of the arms and armour galleries: helmets, shields, swords and daggers, pole arms, firearms, Japanese armour, their stands, racks and cases, and the court's empty cases filled.
- [ ] 3. Sculpture on the armour's rig: standing, seated and reclining figures, busts and heads, torsos and fragments; the kouroi and Diana among them.
- [ ] 4. Vessels by shape, and whatever the census puts next.
- [ ] 5. Displays: plinths, cases, mounts and labels.

The order after step 1 follows a census of what stands in the rooms, running on 2026-12-17; this list is redrawn from it.

## Outcome

Pending. Nothing of this unit is on main yet.
