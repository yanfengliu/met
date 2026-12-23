# Galleries research

Where each numbered gallery is, for placing The Met's real objects in their real rooms (work unit 34). Generated data: `src/model/galleries/floormap-{g,1,1m,2}.ts`, by `npm run met-floormap` (`scripts/met-floormap.ts`), run by hand.

## Source

The Met's floor map, https://maps.metmuseum.org/ (Living Map platform), the same source `interior.md` reads (Plan source). Its vector tiles, `https://prod.cdn.livingmap.com/tiles/the_met/{z}/{x}/{y}.pbf`, carry every floor in one layer, `indoor`, each feature tagged with its `floor_name` (`Floor G`, `Floor 1`, `Floor 1M`, `Floor 2` to `Floor 5`), `category`, `class` and `type`, and a `uid` that is the same in every tile that carries a piece of it.

What the script keeps, on the floors the model builds (G, 1, 1M, 2):
- Polygons: every room and area. A gallery is `type` `gallery`, its `name` the gallery's number ("549") and its `popup_header` the map's heading ("French and Italian Portrait Busts, 1600–1800"). Other types: `corridor`, `back_of_house`, `toilet`, `shop`, `restaurant`, `cafe`, `stairs`, `lift`, `steps`, `column` (`object`), `section` (`area`: a department's area, named after it), `vista`, `floor`, `structure`, `water_feature` and a few more.
- Lines: `wall`, `partition`, `door` (an opening in a wall), `threshold`, `stairs` and `steps` treads.
- Left out: points (labels, icons, amenities), the site boundary (`living_map`) and the walking route (`route`).

On 2026-12-09 the floors held 4 (G), 200 (1), 10 (1M) and 207 (2) numbered galleries, 421 in all, and 2 more named rooms on floor 1 ("746 North", "746 South").

## Tiles

Zoom 16: the two tiles x 19303, y 24623 and 24624 cover the building (the building straddles their seam at zoom 15 and 16 alike). A tile's 4096 pixels span about 460 m, about 11 cm a pixel, inside the map's own ±1 m (`interior.md`). A tile carries its features clipped to its square plus a buffer the next tile also carries; the script clips each piece to its own tile's square, so nothing is counted twice, and joins a feature's pieces by `uid`. The seam runs at a slant to the grid, so a room it crosses may keep a small triangle of its corner as a part of its own (galleries 719, 725, 752, 769).

## Transform

A tile pixel goes to WGS84 by Web Mercator, then to the world frame by `surroundings.md` [T1] (`exterior.md` [F1], [F2]). No further shift: gallery 549 comes out at X −66.19..−61.47, Z −126.35..−64.80, where `interior.md` measured X −66.16..−61.42 and Z −123.25..−61.71 in its own frame, −126.35..−64.81 less its 3.1 m (`src/model/galleries/floormap.test.ts`).

## Checks

`src/model/galleries/floormap.test.ts` holds the generated data: each floor keeps 90% of the galleries above; each gallery has at least 4 m² of outline, inside the building's outline within 2 m; 549 sits where measured; every gallery the catalogue names is on the map; no two galleries of a floor overlap. `scripts/met-floormap.test.ts` holds the decoder, the transform, the clips and the join on tiles it encodes by hand.

Read by eye on 2026-12-09: floors 1 and 2 drawn from the data, galleries numbered, against the map's own plans; the rooms, walls, doors and partitions lie where the map draws them, the Great Hall on the axis at the front, the Lehman Wing at the back.

## Terms

The map is The Met's. As `interior.md` already does for the spaces it measured, the model keeps derived geometry (outlines in metres in its own frame, gallery numbers and headings), not the tiles: they stay in the ignored cache, `research/cache/floormap/`.

## Objects

Which real objects go in each gallery: `npm run met-galleries` (`scripts/met-galleries.ts`, rules in `scripts/met-galleries-rules.ts`), run by hand, writes `src/model/galleries/objects-*.ts` and `objects.ts` all at once or nothing.

- Source: The Met's Open Access CSV, https://media.githubusercontent.com/media/metmuseum/openaccess/master/MetObjects.csv (CC0; 341 MB on 2026-12-10), fetched once into the ignored `research/cache/openaccess/`. Its `Gallery Number` column places an object in a gallery; its `Is Highlight`, `Is Timeline Work`, `Is Public Domain` and `Dimensions` columns rank it.
- Galleries asked for: every numbered gallery of the floor map but those the collection's hand-built spaces fit out (`src/model/collection/picks.ts`, 19 galleries).
- Ranking (owner, 2026-12-09: "up to ~15 per gallery, biggest and most notable first"): highlights, then timeline works, then public domain, then the largest dimension the CSV's text gives, then the lowest object ID; at most 30 candidates a gallery.
- Confirmation: each candidate's Collection API record, one request a second through the catalogue's cache (`research/cache/met-api/`), must place it in that gallery (`GalleryNumber`) and give it a size by the catalogue's rules (`scripts/met-catalogue-rules.ts`, `docs/research/collection.md`); the first 15 that do are kept. A record with no height but length, width and depth lies along its length (a sarcophagus), and one measured by a diameter alone stands on edge (a shield) (`noHeightAxes`, `scripts/met-catalogue-size.test.ts`). A public-domain image is sampled for colour as the catalogue's are.
- Run of 2026-12-11: 4,626 objects in 357 galleries, 11 shards; the CSV places no object in 45 of the 402 galleries asked for, and 120 galleries hold fewer than 15 because fewer of their candidates' records confirm them there with a size. An object the catalogue already holds is never placed again (the Laurelton Hall loggia, 133). The first full run, on 2026-12-10, left 220 galleries empty when the sampler's page gave out after about 1,500 images and every later sample threw; the script now opens the page again once and stops on a second failure.
- Trial of 2026-12-09 on galleries 133, 304, 374, 521, 609 and 822: 82 objects, 170 requests; 822 holds Van Gogh's Wheat Field with Cypresses and Monet's Water Lilies, 374 Henry II's armour and shield. Known gap: an armour whose record measures one of its parts first takes that part's size (24671, Henry II's armour, 0.36 m), to be ruled in work unit 34's forms milestone.

## Bringing the records into the model

After changing the floor or object data, run `npm run met-paintings` and then `npm run met-place` with Node 24. The first command uses only the images cached by `met-galleries` and the installed Chrome. The second works from the model without a browser. Both are manual generation steps. The page uses the committed TypeScript data and makes no requests to The Met.

The sampler matches the public-domain flag, ID, image dimensions and source digest. The 1,096 paintings, 129 eligible mounted works on paper and textiles, and 105 reliefs and panels each use a 128 × 128 grid of mean sRGB colours. For reliefs and panels the sampler skips gallery photographs identified by filename and images smaller than 128 pixels on either side. A centred crop preserves proportions on the raised face. Some sources show a detail or the background of the mount. A block of 4 × 4 cells uses two RGB565 endpoints and a two-bit interpolation index per cell. The atlas is decoded on the first draw. The generator reuses grids with a matching ID and source digest. Use `npm run met-paintings -- --resample` after changing the sampling algorithm. The original 8 × 8 painting grids give an independent check of colour and orientation.

A ray from the roof can hit the wrong storey. The generator samples the actual finished floors near the architectural levels in `levels.ts`, including the American Wing’s own second level. It votes on the best supported floor within each gallery, checks floor support at nine points per display, rejects a display inside a solid or intersecting one, and fits wide frames and large standing objects first. Where a wall is missing, short hanging partitions sit just inside suitable map edges. Compare the gilt frames and wall colours in [interior photographs 30 and 42](interior-images.md) and the pedestal arrangements in P5 and P6. The full floor plan, the specific walls used and the display order within a room are reconstructions.

The December 11 layout adds 4,026 objects in 355 galleries, including 944 sampled paintings, 102 sampled works on paper and textiles, and 101 sampled reliefs and panels. The installation uses 440 hanging partitions. The remaining 600 records stay in the data with no display. Gallery 302 lies in the solid volume below the Grand Staircase. Gallery 705 has no supporting slab on its mapped storey. The 184 displayed frames without eligible samples have a plain surface. The forms of many objects remain simplified.

## Object references

### The Lion Cub and labels below the glass

[The Met's record for 66.99.2](https://www.metmuseum.org/art/collection/search/544077) places the early Egyptian Lion Cub in Gallery 101. It is 23.4 cm long, 12.5 cm wide and 12 cm high. The museum describes the folded tail and the lack of a base. Both public domain photographs were inspected for this reconstruction. [DP244929](https://images.metmuseum.org/CRDImages/eg/web-large/DP244929.jpg) shows the shallow brow, damaged ear at the left of the photograph, cloudy quartzite, rusty seam and chin meeting the front paws. [DT8837](https://images.metmuseum.org/CRDImages/eg/web-large/DT8837.jpg) shows the long low back, swollen haunch, rounded muzzle and ears. The stone is one closed surface drawn through a field of blended volumes in millimetres. The curl, far side and buried contact surfaces are estimates.

The Met's [Divine Egypt installation views](https://www.metmuseum.org/exhibitions/divine-egypt/inside-the-exhibition) show case labels inclined toward the reader, close to the seam below the deck. In [the first view](https://cdn.sanity.io/images/cctd4ker/production/643c79b367ffc5bf29f9f5e6f5fa8c80bccbb48d-5120x2881.tif?auto=format&fit=clip&q=75&w=1200) the board casts a shadow over the pedestal. [The second](https://cdn.sanity.io/images/cctd4ker/production/b3066842f6273ab10bdf0f26abaeb2992b93e938-5120x2880.tif?auto=format&fit=clip&q=75&w=1200) shows the inset ends. Both were viewed for reference only, copyright The Metropolitan Museum of Art. The model adapts the installation detail across the numbered galleries with its own typography and the actual title, date, medium and accession of the work inside. Where the text exceeds a line the printed caption is shortened. The digital card retains the full text.

The photographs below are The Met’s public-domain collection images, viewed at the source resolution in the local cache. Only procedural representations are used on the page.

- [Gallery 165, Boscoreale cubiculum, 247017](https://www.metmuseum.org/art/collection/search/247017). Photograph DP143704 shows the painted architecture in four bays, shallow barrel vault, two ribs, gridded light and double border to the mosaic. The record gives the overall dimensions. The pigment drawings, internal profiles and spacing are inferred.
- [Gallery 100, Mastaba Tomb of Perneb, 543937](https://www.metmuseum.org/art/collection/search/543937). [DP108489](https://images.metmuseum.org/CRDImages/eg/web-large/DP108489.jpg) shows the tomb as set up in 2003, behind a wall that breaks down in steps to an opening. Both walls are read from it and from the record's older picture ([131 and 132](interior-images.md)), course by course. Of the rooms behind its door only the first is built, bare; the underground chamber is left out.
- [Gallery 157, Berlin Painter’s amphora, 254896](https://www.metmuseum.org/art/collection/search/254896). See the [profile, musician and judge](berlin-painter.md) and their source photographs.

The glazed hoods take their exposed green edge, slim base channel and clear frontal view from [P7](interior-images.md), especially the standing armour crop. Their 5 mm edge and 14 mm track are estimates. The deck under a work has a narrow dark rebate and a soft contact shadow estimated from the bottom 3% of the object. This concentrates the shadow under the foot of a vessel while leaving its handles in the light.

The Egyptian galleries' works without samples are drawn as the kind of thing each is, on the record's mean colour: facsimiles, square coffins, stelae and carved blocks, papyri and a painted shroud (`src/model/egypt/tomb-painting.ts`). Their signs and figures are invented, and no papyrus shows its own text. The spot on every work falls with the room's light where a room is dimmer than most (`src/model/galleries/work-light.ts`): in the draft light most Egyptian galleries have a tenth to a fifth of the light of the others.

## Close studies

The six sources below are The Met's CC0 Open Access images at the URLs in the catalogue. The files served on 2026-12-22 have different bytes from the original cached files. They have the same dimensions and subject. The sampler pins each new digest independently, checks its dimensions, and records the catalogue digest beside it. The test compares the interior of the new field to the earlier catalogue's 8 × 8 means. To reproduce the data, save the six files by numeric object ID with a .jpg extension under an ignored directory and run `node scripts/met-studies.ts <directory>`. It uses the installed headless Chrome and writes only after all six inputs pass.

- [436535, Van Gogh](https://images.metmuseum.org/CRDImages/ep/web-large/DP-42549-001.jpg), [437397, Rembrandt](https://images.metmuseum.org/CRDImages/ep/web-large/DP-16323-001.jpg) and [437881, Vermeer](https://images.metmuseum.org/CRDImages/ep/web-large/DP353257.jpg) show the outer edge of the stretcher or the dark backing. The sampling rectangles begin just inside those edges.
- [437394, Rembrandt](https://images.metmuseum.org/CRDImages/ep/web-large/DP-30758-001.jpg) and [456949, Great Indian Fruit Bat](https://images.metmuseum.org/CRDImages/is/web-large/DP167067.jpg) use the full field. [439405, Madame Elisabeth](https://images.metmuseum.org/CRDImages/ep/web-large/DP161657.jpg) shows the oval edge of the pastel against a black backdrop. The mount covers the backing with an oval opening and a narrow gilt line.
- [Gallery 102, Tomb Chapel of Raemkai, 590874](https://www.metmuseum.org/art/collection/search/590874). [Gallery_102_3623](https://images.metmuseum.org/CRDImages/eg/web-large/Gallery_102_3623.jpg) shows the recesses of the false door, the walls returning at the sides and figures in horizontal registers. The model draws the registers in its material: rows of offering bearers and bands of signs, cut in low relief on the slabs and on the jambs ([139](interior-images.md)).
- For the raised faces, compare [the relief in 127](https://images.metmuseum.org/CRDImages/eg/web-large/DT555-detail.jpg) (548338, detail), [the geometric limestone panel in 456](https://images.metmuseum.org/CRDImages/is/web-large/DP271450.jpg) (457717) and [the brocaded silk panel in 513](https://images.metmuseum.org/CRDImages/es/web-large/DP-14675-034.jpg) (228814). These show the limits of the sample grids for fine detail.
