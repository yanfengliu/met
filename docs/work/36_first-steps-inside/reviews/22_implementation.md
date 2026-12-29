# Review 22: implementation

## Target

The Gallery 127 relief before `ab92a7fcf4bdf86dc19f81c45c9e9afc088dd7c5` and the entrance lighting change in `05eb785434e020bc27f837dd03a81b3e012d7a91`. The display review used the two proposed blobs, `023575efe46f` in contact-shading and `3ba14b49cded` in frame-shader, on the Gallery 127 code. The intervening commits concerned the review record and visitors.

## Reviewers and coverage

Two independent local readers checked the geometry, pictures and shader trials. The relief reader saw trial 122 and the first version of the card. The display reader had one entrance camera and one GPU. External source review was unavailable under the earlier permission decision.

## Reports

### stone124

Gallery 127 version 122 clears visual and geometry review. Across all four 1600×900 pairs, adjacent-pixel variation on fractured sides fell from 13.9–17.9 to 0.5–1.1 levels out of 255. The sampled carved faces stayed byte-identical. One card issue remains. `displayOf` should update `sizeFrom` for 548338 so the measured width is no longer labeled as estimated. I sent the fix and documentation notes to the parent. No files changed.

### display124

No actionable findings in the two shader edits. Their logic matches the successful probe. All seven captures and 98 redraws retained identical displayed pixels. Up to 11 intermediate texels still varied. Coverage was limited to the recorded entrance view and GPU.

## Findings and disposition

- F22a (stone124) accepted. The object card now gives the source of the measured width. Check the card alongside the measured bounds and placement of the fragments in `ab92a7f`.
- F22b (display124) recorded as a limit. The user sees the final display. Intermediate half-float values can differ. Repeat the entrance test on the assembled site with all rooms loading.

## Verification

The gallery trial in `tmp/delivery/limestone124.log` passed 30 checks, type checking, lint and a build. The automatic placement left one piece out. The manual wall arrangement keeps it on the wall. Four paired details and three other views show the stone faces and the spaces between pieces. See [the gallery sources](../../../research/galleries.md).

The entrance check at `4dc28e8` found seven changed pixels and a separate probe found 69. The depth was unchanged. The contact pass now measures the difference between samples from their separation in pixels, and the lighting pass rounds the share of indirect light to a multiple of 1/2048. The last pass multiplies the exposure and white balance together. No redraw or pixel check was skipped.

In `tmp/delivery/confirm125.log` the proposed shaders passed 41 focused tests, lint, a production build and six new trials at 1600 by 900 on an RTX 4090. Each first picture, cancelled transition and late picture matched on screen, including the eight redraws at each hold. In `open125.log` both opening tests passed three times. The next full run includes the later changes to the people and baked light.

## Round outcome

Keep the stone and lighting changes. Recheck the opening on the final light field.
