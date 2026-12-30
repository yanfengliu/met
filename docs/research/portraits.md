# Visitors at conversational distance

The museum generates its visitors locally. The following studies supplied visual comparisons. No character, texture, scan or other asset from these projects is in the build.

## Nearby projects

- SF, `.cache/shots/folk/face1.jpg`. The outer corner of the eye turns into the cheek. Individual lower lashes remain visible in sun. When the lips part the upper teeth appear in a narrow band.
- Airport, `artifacts/gallery/airport-day/row26-DBYj6TpB/seat.png`. At the scale of several rows of seats, the shape of the hair and the angle of the head distinguish people before the features do.
- Night City, `renders/follow/milestones/friends.jpg`. Two people in conversation look at one another with different amounts of turn at the neck and shoulders.

## Web studies

The posts on X were inaccessible directly. For these comparisons I opened the authors' live examples. The observations are by eye.

- Ediz Mercan, [Nobody](https://lab.edizegemercan.com/play/nobody/) and [project notes](https://lab.edizegemercan.com/posts/nobody/). Watch the bright reflection in the eye during a change of gaze, the short hairs at the temple, the folds below the lid and the irregular sizes of marks on the forehead.
- [Hand Study](https://hand-lyart.vercel.app/). Look along the back of the hand to see where the knuckles project and how the nail sits in a curved fingertip.
- [Human in Motion](https://human-in-motion.ai/). In a side view the loose hand follows the arm through a change in direction. Compare the relationships of the held wrist and the swinging one.
- Disney Research, [High-Quality Capture of Eyes](https://studios.disneyresearch.com/2014/11/19/high-quality-capture-of-eyes/). The front of the cornea and the iris have different curvatures. Our shader approximates the eye with a 12 mm radius and the clearer dome in front of the iris with a 7.9 mm radius. These are modelling choices.

## Proportions

All ten heads are original designs. [Tables 6.1 and 6.2 of A guided manual method for juvenile age progression](https://researchonline.ljmu.ac.uk/id/eprint/12298/1/Manuscript%20%28Sympletic%29.pdf#page=9) give reference widths after Farkas (1994). Compare means in millimetres. Measure the ends of the coloured lip independently on each side and include the final scale of the body, head and skull. The check allows 3 mm for the small cast and the difference between a visible edge and a measured corner.

| Reference group | Across mouth | Across outer eye corners | Between inner eye corners |
| --- | ---: | ---: | ---: |
| Men aged 19–25 | 54.5 | 91.2 | 33.3 |
| Women aged 19–25 | 50.2 | 87.8 | 31.8 |
| Age 8, average of both columns | 43.85 | 80.35 | 30.85 |

For the profile I compared the head with [FAA report AM-78-14, Three-dimensional anthropometry of the adult face](https://www.faa.gov/sites/faa.gov/files/data_research/research/med_humanfacs/oamtechreports/AM78-14.pdf#page=12). The sample of 30 adults lying down is small. I averaged the left and right sides, aligned the root of the nose over the chin and compared the face with the median landmarks for each group. The height of the tip and the depth of the mouth corners relative to the eyes were useful. Exactly where to put those points on the model remains an estimate.

Set the height of one eye corner above the other in `src/life/cast/faces.ts`. The ten portraits span about 1–4.5 mm over 28.6 mm before small left and right differences. For scale compare the [photographic measurements of the angle in three groups](https://pubmed.ncbi.nlm.nih.gov/11766022/) and the [study of left and right asymmetry](https://pubmed.ncbi.nlm.nih.gov/17293281/). The same curve positions the painted lashes, the skin and both limits of a blink.

## Light and motion

- [GPU Gems 3, chapter 14](https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-14-advanced-techniques-realistic-real-time-skin), especially sections 14.3 and 14.4.7. The face uses 0.028 reflectance straight on. Red borrows more light from nearby skin than blue. One coarser sample of the normal sheet stands in for the underlying tissue. Keep highlights, beard and eyelashes in focus when softening the ridges around the lips.
- [High-speed study of spontaneous blinks](https://pubmed.ncbi.nlm.nih.gov/19157026/). The downstroke averaged about 100 ms and the return about 220 ms. [A second study](https://pubmed.ncbi.nlm.nih.gov/18565090/) found frequent partial closures. The model uses 89 ms down, a 23 ms pause and 186 ms back up, scaled by 0.91 to 1.14. The occasional shorter second blink is an artistic choice.
- [Motion analysis in vocalized surprise](https://www.isca-archive.org/interspeech_2017/ishi17_interspeech.pdf#page=4) reports a quicker brow rise than release. The model uses a rise of 236 ms and a return of 443 ms on selected accents of the silent speech. The motion is small compared with the [maximum effort recorded in 12 subjects](https://pmc.ncbi.nlm.nih.gov/articles/PMC9443831/). In the Great Hall watch the older speaker at seed 31, step 138, `cam=-18.21569,5.63025,-12.16888,-17.98469,5.64333,-11.58276`.


## Repeatable views

Set `?shot=1&life=1&seed=1&step=0` and append `&cam=` with one of these six-number views. Look at the edge of the hair and the reflection on the brow in the hall at `5.4264,6.0113,-18.4085,5.9460,5.7703,-18.2325`, then the round frames at `-1.9802,5.3630,-20.0766,-2.2291,5.5013,-20.5298`. For the stronger light on the steps use `-6.7758,3.9406,10.8154,-6.8708,3.9832,10.2240`. These are inspection cameras. The opening and walking route remain the checks at ordinary viewing distances.
