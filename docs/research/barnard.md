# The Struggle of the Two Natures in Man

## Gallery 700

[The Met, object 10105](https://www.metmuseum.org/art/collection/search/10105) dates George Grey Barnard’s design to 1888 and the carving to 1892–94. Barnard finished the group from a single block of marble, exhibited it in Paris in 1894 as *Je sens deux hommes en moi* and saw it enter The Met in 1896 as Alfred Corning Clark’s gift. The accession number is 96.11. The work measures 256.5 cm high by 259.1 cm wide by 121.9 cm deep. The [catalogue record](https://collectionapi.metmuseum.org/public/collection/v1/objects/10105) gives no separate measurement for the gallery pedestal.

The [Smithsonian’s Inventory of American Sculpture](https://siris-artinventories.si.edu/ipac20/ipac.jsp?profile=ariall&uri=full%3D3100001~%2121067~%212) clarifies an important crossing. The standing man braces his right arm on his own raised left knee and extends his other hand towards the recumbent man. The latter bears weight on his right elbow. The Met identifies the small creature on his left arm as batlike and leaves the larger allegory open to interpretation.

## Photographs examined

1. [DT216452](https://commons.wikimedia.org/wiki/File:The_Struggle_of_the_Two_Natures_in_Man_MET_DT216452.jpg), The Metropolitan Museum of Art, 2978 × 3722. Viewed. The Commons file description lists CC0 1.0. The colour view shows the parted lips and flecks of dark stone on the standing man’s cheek, the bent fingers of the hanging hand, grey bands across the shins, two raised soles, the creature on the arm and a pointed stone base with a broken front edge.
2. [11260](https://commons.wikimedia.org/wiki/File:The_Struggle_of_the_Two_Natures_in_Man_MET_11260.jpg), The Metropolitan Museum of Art, 2060 × 3144. Viewed. The Commons file description lists CC0 1.0. The monochrome view separates the descending index finger from the lower forehead and shows the strongly arched back, supporting elbow and raised shoulder of the recumbent figure.
3. [11261](https://commons.wikimedia.org/wiki/File:The_Struggle_of_the_Two_Natures_in_Man_MET_11261.jpg), The Metropolitan Museum of Art, 960 × 1465 preview. Viewed. The Commons file description lists CC0 1.0. The oblique photograph shows light beneath three fingers extending past the raised knee, the twist of the upper man’s rib cage and the recumbent man’s face disappearing behind the shin. The tall moulded pedestal and metal plaque are from an earlier installation.
4. [Postdlf’s view of the group](https://commons.wikimedia.org/wiki/File:Struggle_of_the_Two_Natures_in_Man_01.jpg), 500 × 667 preview. Viewed. The Commons file description lists [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) and GFDL 1.2 or later. This angle shows the outer heel projecting clear of the marble, the second sole beyond it, the separation between fingers and knee and the foot meeting the lower arm.
5. [Catherine Mackay’s detail photograph](https://www.functionalstone.com/readings/A_babys_unconsciousness_in_scu.pdf#page=10) in Emily Burns’s article in *Sculpture Journal* 27.1 (2018), p. 98, fig. 7. Viewed. Copyrighted photograph. This close view shows the creature’s two deeply drilled eyes, smaller nostrils, fangs, fluted ears and the roughly cut passage into the elbow and ankle.
6. [Wally Gobetz’s installation view](https://www.flickr.com/photos/wallyg/52495256748), 11 November 2022. Viewed. Flickr lists [CC BY-NC-ND 2.0](https://creativecommons.org/licenses/by-nc-nd/2.0/). The close angle from the side of the straight leg shows the tilt of the head, the overlap of hands and leg and the small part of the foot emerging over the forearm. The court café, glazed wall and gallery above it give scale and orientation.

The Commons licences describe the individual photographs. The Met’s current collection page restricts enlargement and download of its illustrations. The model uses hand-drawn sections, positions and surface relief. No photograph, scan or imported mesh is in the model.

## Pose and surface

I marked 88 features in four views and fitted perspective cameras and approximate positions by least squares, using the catalogue dimensions, the underside of the rough stone and estimated anatomical lengths as constraints. Both bodies use continuous subdivision surfaces through the shoulders, wrists, webs of the fingers, hips and toes. The standing man’s left foot merges with the rough marble around the bat. The large toe with its square nail is the one distinct toe visible on top of the lower arm in DT216452. The remainder of that foot is an estimate. The faces, creature, exposed toe and integral stone meet their neighbours as intersecting closed volumes. Fine tool marks and veins use local variation in relief, normal and colour.

The pose test in `barnard.test.ts` projects 34 marks into each of the four views before the final catalogue fit. For each mark it measures the distance in pixels to the nearest projected vertex of the named part. The table gives the largest such distance across the 31 figure and creature marks and, separately, the three stone corners. Yaw is relative to DT216452. The four cameras are estimates, and several points partly hidden by the figures required interpolation. The test constrains pose and overall placement. It cannot verify visibility of individual marks, anatomy between them or the exact carving on the hidden side.

| Photograph | Working pixels | Yaw | Figures close / distant | Stone close / distant |
| --- | --- | --- | --- | --- |
| DT216452 | 960 × 1200 | 0° | 2.9 / 7.0 | 8.3 / 8.3 |
| 11260 | 786 × 1200 | +4.3° | 2.5 / 5.1 | 4.1 / 4.2 |
| 11261 | 960 × 1465 | −27.0° | 2.4 / 5.0 | 3.7 / 10.8 |
| Postdlf | 500 × 667 | −28.7° | 3.3 / 4.1 | 6.7 / 7.2 |

The separate speckled grey pedestal is an installation estimate. The exposed corners of the cap in DT216452 put the front edge at about 2.8 m long, turned about 5° to the group. The support appears to be granite with an approximately 50 mm cap above a narrow recess. I estimated 1.6 m depth and 0.25–0.35 m height from the visible margins, the camera height and nearby furnishings. The floor is partly obscured. The court uses 0.276 m and places the pedestal centre about 0.10 m towards the elbow from the centre of the work. The rough marble above it, about 0.21 m thick, is included in the sculpture’s dimensions.
