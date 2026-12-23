# Motion clips

`clips.ts` holds twelve short looping motions: walk, walk-formal, walk-carrying, idle, talking, arms-folded, phone-call, leaning-on-rail, sitting, sitting-talking, agree and head-shake.

The motions are by Quaternius, retargeted by PolyFork, and are public domain under CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/). They came from the sibling project 3d-maker (`src/animation/motions/*.clip.gz`). No mesh, texture or skeleton file was copied.

`scripts/life-motions.ts` thinned them to 20 frames a second and packed each joint's turn into four bytes. The visitors use them for the back, the arms and the head; feet and knees are placed by the crowd's own steps (`../rig/pose.ts`, `../rig/gait.ts`).
