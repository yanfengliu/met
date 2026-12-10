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
