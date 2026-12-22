# Looking down the Jaharis Gallery

## Evidence

The [Met account of the 1999 reopening](https://www.metmuseum.org/de/press-releases/metropolitan-museum-opens-newly-renovated-greek-galleries-1999-news) places the 140 ft gallery between the Belfer Court and the Sardis column. It specifies a barrel vault with skylights, limestone walls and three flanking galleries to either side. See [the floor map](https://maps.metmuseum.org/) and the gallery polygons recorded in `src/model/galleries`. The room line runs from about X −45.6 to −89.3, between Z −13 and −22.1. Looking south, towards decreasing X, the east wall is on the left.

- [Gorup de Besanez, Ame02052 01, 26 May 2008](https://commons.wikimedia.org/wiki/File:Ame02052_01.jpg), CC BY-SA 4.0. Main source for placement. Nikon D70, 18 mm. The Warrior looks along the gallery with the Amazon and Diadoumenos across from each other, Eirene beyond, the Eleusis fragments on the west wall and two mixing bowls in cases at the east. The large projecting doorway has a carved hood. The one beyond it has a thin stone surround.
- [Jeff Gunn, New York City, 2013](https://commons.wikimedia.org/wiki/File:New_York_City_%288896229047%29.jpg), CC BY 2.0. Cross-check of the tall central plinth and the two side views. [PerryPlanet, 2009](https://commons.wikimedia.org/wiki/File:Newyork_metropolitanmuseumart.jpg), public domain. Eirene and adjacent display.
- [Matador Network, reverse view](https://d36tnp772eyphs.cloudfront.net/blogs/1/2020/03/Exhibition-of-Greek-Art-at-Metropolitan-Museum-of-Art.jpg) and [article](https://matadornetwork.com/read/best-museums-visit-virtually/), 2020. North colonnade, pale grey flagstones, the widths of the ribs between the laylights, reliefs standing against the walls, and warm light entering from above. [Simple Is Studio, view through the threshold](https://simpleisstudio.com/blog/metmuseum/). No open licence assumed for these images.
- [Tonglet and Trocchi, Ferrara loan, The Met, 30 July 2024](https://www.metmuseum.org/essays/volute-krater-loan) and [installation](https://cdn.sanity.io/images/cctd4ker/production/c87f66e9c3fc47376cb4c711d6c324231af9b5a6-5120x2880.jpg). The loan krater in the foreground differs from 07.286.84 in the first eastern case. A marble torso stands at the centre of a tall post. The historic Warrior remains on axis.
- [Belis, The Met, 9 May 2023, revised 5 November 2024](https://www.metmuseum.org/essays/roman-statue), [south end](https://cdn.sanity.io/images/cctd4ker/production/7266b81d6af9c858a70ecbc9d9d700b9bf439dd8-5120x2880.jpg). The Hamilton Aphrodite occupies the centreline in front of the south column pair. See [the study of the loan](aphrodite.md). The Met editorial photographs are reference only. No open licence assumed. The two dark bases, the toe of the stepped block below, a small inclined card at the right, and the statue are separately sized.

## Calibration

Work in metres with +Y up and Z −17.55 as the axis. At 1,310 × 850, fit a pinhole view to the far piers, pairs of opposed side openings and vertical and longitudinal vanishing lines. The resulting eye is (−53.4276, 5.6641, −17.4462), with viewing axis (−cos(p) cos(a), sin(p), −cos(p) sin(a)), azimuth a = −0.04331, elevation p = 0.05668, roll −0.00016 radians. Focal length is 1,176.02 pixels. The Met map fixes the horizontal scale. A 1.58 m eye height is a soft prior. Intersect floor rays with the paving at Y 4.11. The dimensions of the visible platforms, the centre of each near edge and the distances to the door jambs help to separate position from height.

| Point | Read in the photograph, px | Model, px |
| --- | --- | --- |
| Warrior pedestal | 716, 633 | 716, 635 |
| Amazon pedestal | 1076, 772 | 1077, 772 |
| Eirene pedestal | 585, 594 | 585, 594 |
| First eastern case | 359, 654 | 356, 654 |
| Second eastern case | 453, 609 | 452, 608 |
| Diadoumenos, partly outside image | 120, 841 | 137, 844 |

These errors measure a fit to the same points. The photograph constrains the near objects substantially better than the far end of the gallery. A floor error of five pixels at the far end can mean more than a metre along the axis. The diskos thrower, amphora and goddess belong in 153 but their exact cases are uncertain. Keep the Warrior visible on axis. Walk R4 round the west side of both central pedestals, and R7 on the same line to the doorway into 157. The 2008 image predates the Hamilton loan.

## Construction estimates

The 37.08 m clear barrel lies inside Wing J, with the entrance bays continuing beyond. Preserve the roof ridge footprint in the orthophoto and the existing structural seams. The two column pairs face into the hall and carry the gallery inscription. Capital height, set-back and the upper wall return follow the apparent proportions. The spring at 8.135 m and the radius of 3.94 m fit the model's 16.3 m skylight curb. The estimate is lower than the roughly 8.6 m spring recovered if the far cornice lies directly at the seam. A thin diffuser under the exterior glazing leaves room for the coffers. The barrel meets the upper slab at the sides and fills the opening at second-floor height.

The 40 by 13 grid is inferred from perspective and the visible ribs. Three groups of 10 by 3 cells transmit diffuse light. The remaining 430 cells have a recessed octagonal face, a sloping reveal and a moulded rim. Actual stone, panel, bulb and joint profiles are not surveyed. Geometric parts, lighting and grain are generated locally. No photograph, scan, or remote resource is used in the running museum.

## Through the end doorway into 160

[The Met, 26.59.1](https://www.metmuseum.org/art/collection/search/252453) places a reassembled 361 cm marble column from the Temple of Artemis at Sardis in the centre of this room. The published height excludes the modern floor support. The original order at the temple was over 58 feet high. The museum figure is our target.

In [DP144130](https://images.metmuseum.org/CRDImages/gr/original/DP144130.jpg), The Met, Open Access CC0, the upper edge is near row 505, the two ends of the central break at 2010 and 2165, the leafy torus at 2806 to 2988 and the bottom of the base at 3272 in the 3,738 × 3,790 image. At that scale the break leaves about 20 cm of smooth infill in front. It drops about 10 cm on the left. The shoulders of the two drums are quite different diameters. The scale-like leaves overlap, each with a narrow double incision along its midrib.

[Matthew G. Bisanz, 25 June 2010](https://commons.wikimedia.org/wiki/File:Column_from_Temple_of_Artemis_at_Sardis_by_Matthew_Bisanz.JPG), CC BY-SA 3.0, study only. The west oblique view shows two bands of leaves on each side of the central belt, small returns under the abacus, the truncated outer turn on the left and chamfered corners on the dark support.

The floor station, 2.09 m span and 36.5 cm height of the support, side profiles, local wear and depth of the carvings are estimates. The column is placed on the long axis, with the public route passing on its west side. The opposed volutes, bolster, palmettes, bead-and-reel moulding and flutes use separate closed sections. The lower torus and shafts use profiles in metres. The finest leaf incisions, staining and crystalline grain use the local surface coordinates. The back repeats the principal ornament with the outer turn intact, an inference where the reference does not show every break.
