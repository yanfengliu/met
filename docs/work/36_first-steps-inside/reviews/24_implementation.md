# Review 24 of the implementation

## Target

The complete museum at `6be3f63cde2a7b9162a6e66102523e54ea61fbec`. The release includes the visitors in review 23, the three repairs after the last unit run and the baked light for Gallery 127. The references include [the 2019 entrance](../../../research/exterior-images.md) and [the Great Hall](../../../research/interior-images.md). The view checks used Chrome on the RTX 4090.

## Findings

1. The arm position suited wide hems but the elbow moved out by up to 91 mm over narrower trousers. At `6c66933`, opening the elbow depends on the garment. The first sweep covered four builds, five animation phases and three foot positions (`tmp/delivery/rest136.log`).
2. The restored length of object 548338 changed the viewing position in Gallery 127. The position shifted south along X from 113.6835 to 113.125. Only that queue out of 377 changed, to 169,542 triangles in 32 calls. The view check at `774d8f1` used the original limits. The commit message has the direction wrong.
3. The gallery works used 101 meshes for a limit of 100. The Boscoreale grille and floor borders are the same box and have the same roughness as the panels. At `6be3f63` their 29 boxes share the panel finish. The roughness stays at 0.92. The tints, tags and matrices agree. The display still has 15,349 pieces and the same 252,832 triangles. Every face and its light inputs matched after sorting (`panels136.log`), so this change did not invalidate the light bake.

## Verification

The complete `npm run verify` at `6be3f63` passed on 29 December. All 1,987 tests in 309 files, type checking, lint, the production build and 187 browser checks completed in one run (`verify93.log`). The opening image matched after the remaining rooms arrived. All four checks that timed out in the previous complete run passed.

The first usable picture on the development server took 4.918 s, including 2.508 s to build the model. The longest Great Hall door swing frame took 38.8 ms. With the GPU synchronised the walking view took 13.13 ms on the plaza, 11.83 ms on the steps, 18.33 ms in the Great Hall and 10.12 ms on the second floor. Running in the Dendur hall took 23.89 ms, with a median frame interval of 25 ms. The steel and cubiculum checks crossed the 10 s warning line. These times came from a shared machine. The owner approved a push after functional verification while timing work continues.


## Delivery

The [Pages run](https://github.com/yanfengliu/met/actions/runs/52520837643) deployed this revision. The served JavaScript, opening page and preview image matched the local build. The 57 standard views of the building cover 39,851 pieces in 168 steps. At full assembly there are 857 instanced meshes and 2,791,891 triangles before the separate moving scenery. Three reviewers read the full set at native resolution. The private gallery reached version 37. I checked the index after the update. The local copies of the pictures were inspected in full, but I did not compare the remote pixels.

One park view showed a spray of leaves separate from the wood. In a follow-up on six park trees and shrubs, 6,170 of 7,980 sprays missed a drawn twig by over 0.1 mm at rest. Of those, 459 missed by over a metre. Some shoots had been dropped from the twig mesh and other leaves had moved out to catch the light. At `322d039`, the base of each spray goes on the closest segment that survived thinning. The geometry used by the light bake and the number of triangles stayed the same. The near view and single steps of the wind improved. The switch at 30 m can still drop a tree's fine branches in one frame.
