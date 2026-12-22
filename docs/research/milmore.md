# The Angel of Death and the Sculptor from the Milmore Memorial

## The Met's marble

[The Met, object 10909](https://www.metmuseum.org/art/collection/search/10909) identifies Daniel Chester French's 1889–93 design and the Piccirilli Brothers Marble Carving Studio's 1921–26 marble. This is accession 26.120 in the American Wing. The catalogue gives a height of 237.5 cm, a width of 255.3 cm and a depth of 82.6 cm. These dimensions include the arched stone and its inscribed foot. The separate museum support lies below it.

[The Smithsonian's Inventory of American Sculpture, IAS 76006056](https://www.si.edu/object/angel-death-and-sculptor-milmore-memorial-sculpture%3Asiris_ari_16907) confirms the material, dates, ownership and accession. It locates the memorial title on the lower front and the signature and dates in three lines on the right side of the base. The word BRONZE and the date 1892 are part of the inscription on the marble. Its final line dates the marble to 1926. The position, scale and letterforms on the right are estimates. The front lettering follows the photograph.

## Photographs examined

1. [DT96 at Wikimedia Commons](https://commons.wikimedia.org/wiki/File:The_Angel_of_Death_and_the_Sculptor_from_the_Milmore_Memorial_MET_DT96.jpg), The Metropolitan Museum of Art. Viewed. The file description lists CC0 1.0. The Met's Collection API currently supplies no image for 10909. The licence here refers to this specific photograph. The nearly frontal image shows both ends of the arch, the station of each foot, the two folded wings, the loose mantle, the interrupted gesture against the unfinished sphinx, the drooping poppies and the front inscription.
2. [Douglas Yeo's photographs of the marble](https://www.yeodoug.com/resources/dc_french/angel_of_death/dcfrench_angel_of_death.html), October 2001. Viewed. Copyright Douglas Yeo, all rights reserved. His sculptor and angel close-ups show the profiles and the underside of the hood. His [hand detail](https://www.yeodoug.com/resources/dc_french/angel_of_death/angel_04.jpg) shows the position of the sculptor's extended thumb, the fingers curled around the chisel and the angel's palm behind them. The [left view](https://www.yeodoug.com/resources/dc_french/angel_of_death/angel_05.jpg) shows the projecting wing and hood. The [right view](https://www.yeodoug.com/resources/dc_french/angel_of_death/angel_06.jpg) shows how the sculptor's back turns, the deep folds below the angel's raised arm and the nearly hidden mallet.
3. [Yeo's American Wing view](https://www.yeodoug.com/resources/dc_french/angel_of_death/dcfrench_american_wing_01.jpg), October 2009. Viewed. Copyright Douglas Yeo, all rights reserved. This locates the marble in relation to French's other works and shows its separate support.

The photographs were used for visual study. All surfaces, letters, vertex colours and finishes are generated locally. No image appears in the sculpture or is requested by the viewer.

## Projection and modelling

The 1270 × 1016 study uses coordinates from DT96 at one third of the original dimensions, measured from the top left. The back spans about 1014 pixels and the projecting front step 1091. The midpoint moves from column 624 to 649.5 and the base from row 958 to 981. The sculptor and the angel stand well out from the shallow sphinx. The helper in `milmore-stone.ts` interpolates the scale and the two offsets at each section's depth, then converts the points into metres. Depth 0 is the rear plane and 340 the leading edge.

I checked the assembled geometry in a perspective view from (−0.845, 0.763, 11.291) m looking along −Z with a 12.48° vertical field of view and a view offset of (347, −147) pixels. These are estimated camera settings, chosen to line up the base and arch. The table gives the nearest projected vertex of the named part, rounded to pixels. These points constrain the pose. They do not measure the fidelity of the complete surface.

| Feature | DT96 study | Close model | Distant model |
| --- | --- | --- | --- |
| Peak of leading wing | 392, 47 | 391, 48 | 391, 48 |
| Lowest feather on the left | 209, 930 | 209, 930 | 209, 932 |
| Lowest feather on the right | 737, 856 | 737, 858 | 737, 858 |
| Crown of hood | 507, 88 | 506, 89 | 506, 89 |
| Hanging sleeve | 644, 511 | 646, 513 | 648, 513 |
| Poppy | 510, 586 | 511, 586 | 513, 585 |
| Angel's nose | 555, 185 | 555, 182 | 556, 182 |
| Sculptor's nose | 1021, 225 | 1021, 225 | 1020, 226 |
| Sculptor's raised armhole | 988, 330 | 987, 330 | 988, 329 |
| Left shirt tail | 895, 570 | 894, 570 | 894, 570 |
| Right shirt tail | 1058, 546 | 1058, 547 | 1057, 547 |
| Cloth below the bent knee | 925, 811 | 925, 811 | 925, 811 |
| Head of chisel | 865, 98 | 864, 99 | 864, 99 |
| Raised shoe | 1018, 844 | 1018, 844 | 1017, 843 |
| Heel at base | 1100, 935 | 1100, 935 | 1098, 935 |

Both levels use the same hand-drawn body sections and profile lines. The hood turns down from a double arch to the angel's left shoulder in the image. The gathered edge of the upper garment lifts over the long fold at her hip. A shorter set of creases appears between this edge and the skirt. At the right, the raised armhole and the two shoulder blades follow the twist of the sculptor's shirt down to the sash. Each side of the bent shin follows a separate curve in DT96. Rotating the cross sections between those curves brings the heel and the underside of his raised shoe towards us. One fold of the rolled cloth falls in front of the shin and another hangs behind the ankle.

I estimated the two horizontal bearing surfaces at 95 and 643 mm above the bottom of the marble from DT96. The lower one supports the sculptor's standing foot and the upper one his bent knee. At both resolutions, tests cast rays up at the toe, heel and knee, check the joins at the waist and shoulders and verify that the chisel meets the sphinx and both hands. The fingers follow an arc about the chisel's inclined axis.

The narrow shirt tail turns behind the sculptor's hip. Its seam must spread slightly at the sash to keep the folded edge from crossing the lining. A vertical seam there produced a 2.46 mm inverted pocket in a walking query. The test checks the four original crossing lines on the installed relief and the shirt alone on grids of 64 and 208 lines per side at each resolution.

The close version adds the smaller coverts, pins, carved lettering and finer folds, with a curved return at the hood and sleeve hems. The lettering uses narrow V-shaped channels whose lips sit slightly above the field. A common warm off-white stone colour keeps both figures in the same marble. It is a visual estimate under the simulated court lighting. The assembled relief uses closed, overlapping surfaces. Some visible joins remain at the hair, sleeve and knee. The widths and hidden backs of the folds, the projection of the limbs, the unfinished surface of the sphinx, the rear of the stone and the individual feather and hair patterns remain estimates from the available angles.
