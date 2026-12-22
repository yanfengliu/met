# The two fountains in Charles Engelhard Court

Gallery 700 contains two related garden bronzes. The young Janet Scudder had worked with Frederick William MacMonnies. The Met identifies his *Boy and Duck* as an influence on her *Frog Fountain*. Their animals, gestures and supporting bases differ substantially.

## Boy and Duck

[The Met, 22.61](https://www.metmuseum.org/art/collection/search/11477), Frederick William MacMonnies, modelled 1895–96, cast 1901, bronze, Rogers Fund, 1922. The recorded dimensions in height, width and depth are 75.6 × 59.7 × 34.9 cm. The Met describes water issuing from both the adult and the young birds.

[American Sculpture in The Metropolitan Museum of Art, vol. 1](https://www.metmuseum.org/met-publications/american-sculpture-in-the-metropolitan-museum-of-art-vol-1-a-catalogue-of-works-by-artists-born-be), no. 197, pp. 440–442, distinguishes the figure dimensions from the 16¼-inch Sienna marble drum. The entry identifies three ducklings and describes the modelling in small pieces of clay, the brown patina, green highlights and ornamental bands. The two heights give a combined 116.875 cm above the separate pale pool pedestal.

The Met photographs [DP348520](https://commons.wikimedia.org/wiki/File:Boy_and_Duck_MET_DP348520.jpg) and [22.61](https://commons.wikimedia.org/wiki/File:Boy_and_Duck_MET_22.61.jpg) show the thrown-back head, the high and low grips, the difference between the extended and folded wings, the webbed feet and the turtle under the right foot. A second angle shows green oxidation at the ankle of the foot resting on its heel. The sharply modelled feathers and rough breast catch much more broken light than the arms. On the drum the birds alternate with flower buds and stems between upper egg-and-dart and lower leaf and bead-and-reel mouldings.

The upper thumb presses against the short feathers at the base of the neck. The lower fingers turn under the breast. The model joins the bronze at ten points across these two grips and continues the shadow of the fingers into the plumage. The turtle and the opposite heel share the top plane. The upper bill curves over the opening and ends in a rounded hook.

The top plate and lower step radii of 148 and 177 mm are estimates from the photographs. The spacing on the visible part of the drum suggests about 18 eggs above, 20 curled leaves below and 16 long beads separated by groups of three reels. The reconstruction repeats these patterns around the unseen side. Three folded buds sit across each loop of stem.

The axis of the drum is about 39 mm left of and 19 mm behind the fitted bronze's centre. The three lower outlets point outwards at +60°, −60° and 180° about this axis. The upper bird points approximately +61°. `DUCK_SPOUTS` gives positions in metres relative to the bottom centre of the drum, with the upper bird last.

## Frog Fountain

[The Met, 06.967](https://www.metmuseum.org/art/collection/search/12547), Janet Scudder, modelled 1901, cast by E. Gruet in 1906, bronze, Rogers Fund, 1906. The height, width and depth of 95.3 × 66 × 48.3 cm include the low stepped bronze disc and three open-mouthed frogs.

[American Sculpture in The Metropolitan Museum of Art, vol. 2](https://www.metmuseum.org/met-publications/american-sculpture-in-the-metropolitan-museum-of-art-vol-2-a-catalogue-of-works-by-artists-born-be), no. 234, pp. 526–527, and [The Met photograph DT5103](https://commons.wikimedia.org/wiki/File:Frog_Fountain_MET_DT5103.jpg) show the raised foot and bent knee, asymmetric arms and splayed fingers, lowered smiling face, bound hair, slim trailing stems and the decoration between the frogs. The early plate [A Frog Fountain in Clara Erskine Clement’s Women in the Fine Arts](https://commons.wikimedia.org/wiki/File:Women_in_the_Fine_Arts_-_A_Frog_Fountain.png) gives another angle on the weight-bearing leg and arm. This plate predates the Museum's cast and serves only as a check on the pose.

The side view in DSC06728 below shows daylight beneath the supporting heel. The toes of that foot press into the disc. The model lifts the heel about 6 cm above the disc and bends the forefoot to bring all five toes down to the bronze. The turned wrists and curled outer fingers follow DT5103. The stepped rim rises behind the frogs' forelegs, with small grooved forms between the widely spread hind feet.

The disc lies slightly behind and left of the centre of the fitted bronze. `FROG_SPOUTS` gives outlet positions above the support in fitted object coordinates, in metres. The front, right and left frogs face 0°, +120° and −120° respectively. For both works 0° is local +Z and positive bearings turn towards +X.

## Installation, limits and image rights

[Happy Traveler's May 2017 view of The Met](https://www.happytraveler.jp/2017/05/the-metropolitan-museum-of-art-2.html), photograph DSC06728, shows the two pale cylindrical pedestals and actual streams from the frogs and ducklings in the court pool. The top bird is outside the frame. [The Met's survey of its water features](https://www.metmuseum.org/perspectives/water-features-at-the-met-fifth-avenue) supplies further context for the installation.

The nearest frog stream in DSC06728 appears to rise about a fifth of the bronze's height, roughly 16–19 cm allowing for perspective. The mouth centres, bearings, water pressure and trajectory are estimates. The photograph gives little information about the bores inside the jaws and bills.

The model allows a two-to-one initial rise to run at all seven mouths. At each level of detail, `pool-figures.test.ts` checks a stream radius of 3 mm for each frog and duckling and 4 mm for the adult duck. The test looks back towards each opening from 55 mm along the stream, tracing one ray down the centre and 32 around the rim. Each ray must reach the matching outlet clear of the lip, jaw and bill. These dimensions describe the model's clearance.

[The Met’s account of the 2009 installation](https://www.metmuseum.org/press-releases/new-american-wing-galleries-2009-exhibitions) confirms that the pool was rebuilt for the two working bronzes. DSC06728 and [Douglas Yeo’s photograph](https://www.yeodoug.com/resources/dc_french/angel_of_death/dcfrench_american_wing_01.jpg) (© Douglas Yeo, 2009, viewed for study) place the low figure east of the duck. French’s Milmore marble stands immediately west of the Tiffany arcade on the south wall, facing the water. The placement before the study showed the backs of both bronzes and left the memorial on the opposite wall.

Projecting two circular caps of 486 and 464 mm diameter from about (66.2, 5.39, −111.24) fits their four marked heights in DSC06728 within 10 pixels in the 700 × 468 source. The ellipse centres, arm span and three frogs suggest northward bearings of about 78° for Scudder’s bronze and 90° for MacMonnies’s, measured from positive Z. The diameters, height of 550 mm, 45 mm cap and 14 mm overhang are estimates. Neither water pressure nor the shallow lip profile is documented.

## Water model

The nominal rises above the mouths are 164–178 mm for the frogs, 153–169 mm for the smaller birds and 135 mm for the upper bird. The last one is an interpretation. The flow leaves a circular section with a 2 to 1 ratio of vertical to horizontal speed. The area times the speed stays constant in the thread. Ballistic fall uses 9.80665 m/s². Each seeded drop accounts for the flow between consecutive releases. The breakup length and sideways velocity, fraction of momentum entering the surface, scattered splash and splash colour are estimated. The model omits pump noise, evaporation, wind and air drag.

At 120 steps per second the strikes excite a damped wave equation on a 194 × 436 grid. The side walls and immersed cylindrical stones reflect the waves. A single propagation speed represents short rings, with no dispersive or viscous flow below the surface. The eye reflected across the water plane draws the visible court clipped at that plane. Surface slopes disturb that reflection. The transmitted ray intersects a model of the walls, supports and bottom. This approach cannot reproduce all internal reflections or light focused onto the lining.

The clock starts with two seconds of preceding disturbance. A still capture, reduced motion preference, hidden tab or view away from the pool stops advancement. A cut suppresses the layer. The dry sculptures and pool stay in the permanent geometry for sectioning and picking.

The depth of hidden sections, back of the figures, hair, individual feathers and fine relief are interpretations. The casts' inscriptions and foundry marks are too small to reconstruct reliably from these views.

The three studio photographs are available as CC0 files on Wikimedia Commons. The current Met object pages restrict image downloads. The early book plate is public domain. The Met publications and Happy Traveler installation photograph were consulted for reference with no licence to redistribute assumed. Research copies stay outside version control. All geometry, colour variation and surface relief in the scene are procedural.
