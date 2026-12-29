# Review 28: implementation

## Target

Check F19 from [Review 27](27_implementation.md). The final shader changes are in `7791393f43e821bd512c944b94777f69a62cdad3` on main, in `src/life/draw/cornea.ts` and `surface-shader.ts`. The first trial and its probe are retained under `tmp/delivery/lids172/` and `tmp/delivery/lashTest172.mjs` on the code at `ebb7af9`.

## Reviewers and coverage

Review171 checked both trials against the code and the second against the log of the WebGL probe. The local check took the place of the unavailable external client.

## Reports

### Review171 on the first trial

F19 resolves the cheek spill. The proposed and timed shader copies match. `surface-shader.ts:144–155` computes derivatives before discard and divergent eye or strand branches. The lid filter now samples the original sheet before expression adjustments.

One residual risk in `cornea.ts:20–21` is that the narrow Gaussian lash survives at every distance. It can still flicker when a pixel lands directly on the lid. `lashTest172.mjs:48–60` checks the widened edge and cheek spill but misses this peak. At 80 mm, inspect maximum red near `place.y=5.35` and consider fading that term too. Source review only.

### Review171 on the second trial

F19 is resolved in `blink172`. Both shader files match the timed copies. The Gaussian lash now fades with the root, and the fold and lid shading attenuate with distance. The probe log shows peak lash tint dropped from 118/255 to zero at every sampled footprint from 6–80 mm. Results at 0.3–0.8 mm were unchanged. The probe isolates an open eye, so blink motion and full-face rendering remain outside its coverage. No new blocker found.

## Findings and disposition

F19. Use the second version. Check both the peak and the reach of a fine dark line. Leaving the narrow peak at full strength would still favour one precise alignment with the pixel grid.

## Verification

I ran the old and new lash fragments in Chrome on an open eye at 18 pixel sizes. At 44 mm per pixel the sample 18 mm below the eye went from 63/255 hair colour and 31/255 shade to zero of each. The scripts and log are `tmp/delivery/blinkTest172.mjs` and `blinkTest172.log`. I also inspected the floor, balcony, a child and adult talking, one open and one closing eye, and a speaker at the desk. The final trial passed the focused tests, type checking, lint and production build.

## Round outcome

Keep the filtered edge and the falloff of the peak. A moving check in the whole scene is still needed.
