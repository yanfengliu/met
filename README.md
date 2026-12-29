# met

A procedural three.js model of the Metropolitan Museum of Art's Fifth Avenue building in New York, outside and inside.

![The model's Fifth Avenue front, seen from across the avenue](public/preview.jpg)

Live: https://yanfengliu.github.io/met/

This is an independent project, not affiliated with or endorsed by The Metropolitan Museum of Art.

The page assembles the museum in the order its wings were built. Orbit the finished building, cut it open, pick a floor or walk through the front doors.

Code generates the architecture, exhibits, people and surroundings. The site serves all its own data. There are no imported meshes, scans or photo textures.

## What it shows

The steps fall in nine chapters, from the bare site to the 2014 plaza, and each part belongs to the era it was built in. Only parts that exist today are modelled. The Wallace Wing and its roof garden, closed in 2025, stand as they did until then, and the step text says the Tang Wing is replacing them.

The major public spaces include the Great Hall and Grand Staircase, the Temple of Dendur gallery, the American Wing’s Charles Engelhard Court, the Greek and Roman Court, the Arms and Armor Court, the Medieval Sculpture Hall, the Lehman Wing court, the Petrie Court, the Astor Court and the European Paintings galleries. You can open all three entrances on Fifth Avenue and Weston’s 1888 door in the Petrie Court. Several objects that form part of the building, including the Temple of Dendur and the choir screen from Valladolid, have their own artwork cards.

The [numbered galleries](docs/research/galleries.md) add 4,338 works in 359 rooms. Choose **View → Galleries** and select a number. Try 102 for the Tomb Chapel of Raemkai, 165 for the painted bedroom from Boscoreale, 302 for the brick crypt beneath the Grand Staircase, 601 and 602 for European paintings or 822 for Van Gogh’s *Wheat Field with Cypresses*. Click a work for its title, maker, date and a link to The Met’s record. Press **F** to walk from that view. Gallery assignments come from The Met. The forms, mounts, room finishes and positions within each gallery are approximations. Some rooms share an open space, and some corridors and stairs stop short.

The entrance, [Great Hall](docs/research/interior.md), [Temple of Dendur](docs/research/dendur.md) and selected exhibits have closer studies. Try the quartzite lion cub in 101, two carved capitals near Dendur in 131, both sides of the amphora in 157, or the brushwork in 822. The display cases carry printed labels. Many other works still use simpler forms.

## Run it

You need Node 24 (see `.nvmrc`), npm and a browser with WebGL 2.

```sh
npm ci
npm run dev
```

The dev server listens on `http://127.0.0.1:5310/`. Set `MET_PORT` to a whole number from 1024 to 65535 to use another port. The server fails instead of moving to the next port when its port is taken, so a client never reaches another worktree's server.

To try a fresh production build, stop the dev server and run `npm run build` followed by `npm run preview`. Preview serves `dist/` at the same address and respects `MET_PORT`. Both pages use relative URLs so you can host the built site under any path.

To start at the landing, visit [the entrance in walk mode](http://127.0.0.1:5310/?walk=1&spawn=0,3.63,6.45,0,5.54,-1.65). Walk forward with **W**, look at the middle doors, press **E** and continue to the flower urn. Turn around to see Fifth Avenue.

For the same starting view as the film, open [the filmed entrance](http://127.0.0.1:5310/?walk=1&noui=1&spawn=0,3.63,6.45,0,5.54,-1.65&seed=71629) at 1600 × 900. The controls are hidden and the crowd uses seed 71629. **R** restarts the museum clock. Reload the link to return the walker and doors to their starting positions.

Stop the dev or preview server first or choose a separate `MET_PORT` for the recorder. With Chrome installed, `npm run visit` builds the production site and records a 14-second walk from the front steps to the central dome. It compares the same keys and drags at 60 and 30 steps a second. Further runs leave the doors shut, hold the exposure, let the eye adjust instantly, change the crowd or keep the walker still.

Open `output/visit/index.html` for the film. See `output/visit/visit.json` for the timed inputs, frame statistics and check results. `visit-frames.json` gives the individual moving-frame intervals on either side of the doors. If a timing check fails, the recorder writes the film and results before exiting with status 1. The same folder holds full-size stills, camera poses, exposures and door angles. `npm run visit -- --seed=9509 --out=output/another-visit` exchanges the two crowds and keeps the first film.

The opening view faces the Fifth Avenue entrance. You can steer as soon as it appears. Visitors and rooms behind the front may take a few more seconds to load. If you choose a view during this time, the page shows “Preparing this view…” until the room is ready. Press **Esc** to cancel.

## Controls

The Walk button at the bottom right switches walk mode on or off (see Walk mode below). The View menu at the top right holds the gallery picker, the camera presets, the walk spawns and the section cut, and the floor picker sits at the left. The page's name stays small at the top left.

### Keyboard

The keys work in two modes. W, A, S, D, Q, E and F are physical keys, so they sit in the same place on any keyboard layout.

| Key | Orbit view | Walk mode |
|---|---|---|
| Space | Nothing | Jump |
| Arrows | Nothing | Walk forward, back, left, right |
| Page Up, Page Down | Go up, down a floor (see Floor picker) | Nothing |
| W, S | Move the camera forward, back over the ground | Walk forward, back |
| A, D | Move the camera left, right | Walk left, right |
| Q | Move the camera down | Nothing |
| E | Move the camera up | Open or close the door you look at |
| Shift, held | Move twice as fast | Run |
| F | Walk | Back to the orbit view |
| Esc | Close a menu or artwork card, or cancel a pending view | Return to orbit view |
| P | Pause or resume the museum clock | Same |
| . | Pause and advance by 1/60 s | Same |
| R | Restart the clock with the same crowd | Same |

**View → Time** has the same controls. You can still move, use the doors and watch your eyes adjust while the visitors, traffic and fountains stand still. The clock starts paused if your device requests reduced motion.

In the orbit view, W, A, S, D, Q and E move the camera and the point it orbits together. They move faster the farther the camera is from that point. A focused button keeps Space and Enter for itself, a focused slider keeps its arrow keys, Home, End, Page Up and Page Down, and a text field keeps every key.

### View menu

- **Galleries** lists the populated numbered galleries in order. Start typing a room number with the picker focused. Visiting a gallery ends the section cut and leaves walk mode. Press F or Walk to start there.

- **Exterior** and **Interior**: camera presets. The ids for `view=` are in the tables below. The page opens on `entrance`, the entrance front from across Fifth Avenue; a `view=` that names no preset is ignored.
- **Walk**: walk from the plaza, the Great Hall or the top of the Grand Staircase.
- **Section cut**: Cut switches a horizontal cut on or off, and the slider sets its height in metres, in 0.1 m steps up to just above the model's top. Moving the slider switches the cut on. Only the building is cut: everything of it above the cut is removed, shadows included, and cut walls and slabs are drawn solid in one flat colour, as in an architect's section, while everything the site builds as landscape (trees, ground, streets, paths, rocks, walls, fences, lamps, benches, fountains and the plaza's furniture) stays whole. Use it, the floor picker or an interior preset to see inside.

### Floor picker

The column of buttons at the left of the view shows one floor at a time: All at the top, then Roof (the roof garden), Second, Main and Ground. Page Up and Page Down move up and down it, with All above the top floor.

- Choosing a floor sets the section cut to just under the slab over it, so its walls show cut like a plan: Ground at 3.1 m, Main at 7.8 m, Second at 12.7 m, and the roof garden at 27.4 m, over its own tallest piece. The heights were picked by looking at the model, and `src/viewer/floors.ts` says why for each.
- Trees, lamps and the rest of the landscape that rise above the cut are hidden whole rather than cut, since the cut leaves landscape alone. The ground itself always stays.
- The camera frames the floor from above at 65°, from the side you were looking from.
- All gives back the cut you had before, on or off, and shows the landscape again. Moving the cut slider or pressing Cut by hand leaves the floor view instead, and your cut stands.
- Walk mode leaves the floor view too, and the picker hides while you walk. What you collide with never changes.
- No entry shows the map's floor-3 plates or the mezzanines. Where a wing's second floor lies higher than the Great Hall's balcony (the Fifth Avenue links, the American Wing), the Second view shows that wing's floor below.

### Camera

Drag to orbit, right-drag to pan, and use the wheel, a pinch or a middle-button drag to zoom toward the pointer. Each wheel notch moves the camera a tenth of the way to the surface under the pointer, and at least 0.25 m. Zooming in stops 0.5 m before that surface, and over open sky it keeps flying forward. Zooming out stops when the camera is 6 km from the point it orbits. The camera stays above the ground.

### Walk mode

On a phone or tablet, tap **Walk**. Hold a translucent arrow to move and drag the view with another finger to look around. Combine two arrows to move diagonally. Tap **Run** to switch speeds or **Jump** to jump. Tap **Walk** again to leave.

On a computer, press F or the Walk button, or choose a place under Walk in the View menu, to stand in the model in first person. The pointer locks to the view, and the mouse looks around as it moves, with no button held. W, A, S, D or the arrow keys walk, Shift runs and Space jumps. Esc, F or the Walk button goes back to the orbit view, with the camera where you stood. So does anything else that frees the pointer, such as switching to another window. F then walks on from the same place. A page opened with `walk=1` leaves the pointer free until you click the view. Where the browser gives no lock, drag to look.

While you walk, a crosshair marks the middle of the view. While the pointer is locked the mouse reaches no button: use Tab and Enter, or leave walk mode with Esc.

Walls, columns and closed doors stop you, and you slide along them. You climb stairs and the front steps just by walking, since you step up edges of up to 0.35 m. You can walk up slopes of up to 40°, steeper ones stop you, and you fall off ledges. You walk through water and foliage. Neither the section cut nor a floor view changes what you collide with, and entering walk mode leaves a floor view. Entering walk mode first builds the collision for the whole building, which takes under 2 seconds.

### Doors

Look at a door within 2 m while walking and the crosshair turns gold. Tap **Open** or **Close** under it, press E or click with the pointer locked to swing the door. A locked door shows **Locked**. The three doorways of the Fifth Avenue entrance open either way, and Weston's door in the Petrie Court opens into the building only. The doors of the McKim, Mead & White links and the bank door in the American Wing court stay locked. A closed door stops you, and a door never shuts on you: one that would waits until you step clear. `doors=open` in the URL opens every door that opens at load.

### Artwork cards

Look at an artwork within 6 m while walking, or click it in the orbit view, and a card gives its title, maker, date, medium, gallery and size, with any measurement the record lacks marked as estimated. It ends with a link to the object's page on metmuseum.org, which opens in a new tab, and the credit for The Met's data. While the pointer is locked, the card says "Press Esc, then click the link": Esc leaves walk mode and keeps the card. In the orbit view, Esc, a click on anything else or a camera preset hides it. The page itself asks nothing of metmuseum.org.

### Exterior presets

| `view=` | Menu label |
|---|---|
| `entrance` | Entrance, from across Fifth Avenue |
| `front` | Front, from Fifth Avenue |
| `aerial-ne` | Aerial from north-east |
| `aerial-sw` | Aerial from south-west |
| `top` | Top, north up |
| `ref-front-axis` | Photo: front on the axis |
| `ref-front-street` | Photo: front from the street |
| `ref-column-pair-north` | Photo: north column pair |
| `ref-entrance-up` | Photo: central arch from the landing |
| `ref-fountain-north` | Photo: from the north fountain |
| `ref-park-south` | Photo: south side from the park |
| `ref-park-northwest` | Photo: American Wing from the park |
| `ref-park-north` | Photo: north side from the park |
| `ref-plan-ortho` | Photo: plan from above |

`entrance` frames the Hunt entrance front from across Fifth Avenue and follows the screen's shape: on a tall screen it looks from further north, where the front still fills a good part of the height. The next four are fitted to the model's bounds. The `ref-` presets are cameras set from reference photographs, so a render can be compared with the photograph.

### Interior presets

| `view=` | Menu label |
|---|---|
| `int-great-hall-balcony-south` | Great Hall from the north balcony |
| `int-great-hall-floor-north` | Great Hall floor, looking north |
| `int-grand-stair-west` | Grand Staircase, looking west |
| `int-dendur-se` | Temple of Dendur from the south-east |
| `int-engelhard-north` | American Wing court, looking north |
| `int-greek-roman-court` | Greek and Roman court |
| `int-arms-armor-court` | Arms and Armor court |
| `int-medieval-hall-east` | Medieval Sculpture Hall, looking east |
| `int-lehman-pyramid-up` | Lehman Wing court, looking up |
| `int-petrie-court` | Petrie Court, looking west |
| `int-lehman-galleries` | Lehman Wing, a paintings room |
| `int-great-hall-balcony-west` | Great Hall balcony and its cases |
| `int-european-paintings-600` | European Paintings, gallery 600 |
| `int-greek-galleries` | Greek Art, gallery 153 |

## URL parameters

`src/viewer/query.ts` is the only reader of the page URL. A malformed value is ignored, with a console warning that names the parameter and what would be accepted; a parameter it does not know is ignored.

| Parameter | Effect |
|---|---|
| `view=<preset id>` | Open on that camera preset. |
| `view=gallery-<number>` | Visit a numbered gallery, for example `?view=gallery-822`. Add `&walk=1` to begin walking there. An explicit `spawn=` takes priority. |
| `cam=px,py,pz,tx,ty,tz` | Open with this camera position and target, in metres. |
| `cut=<metres>` | Switch the section cut on at this height. |
| `solo=<chapter id>` | Build only that chapter and `site`, without the displays that depend on the complete building. |
| `walk=1` | Start in walk mode. |
| `spawn=<id>` or `spawn=x,y,z,tx,ty,tz` | With `walk=1`, where to start walking: `plaza` (the default), `great-hall` or `second-floor`, or with your feet at (x, y, z), in metres, looking at (tx, ty, tz). |
| `doors=open` or `doors=closed` | The state every door that opens takes at load; closed is the default. Locked doors stay shut. |
| `floor=<id>` | Open on that floor of the floor picker: `ground`, `main`, `second` or `roof-garden` (`all` shows every floor). It is framed unless `view=` or `cam=` names a camera, and it is ignored with `walk=1`. |
| `noui=1` | Hide the page chrome. |
| `shot=1` | Capture a still. `window.__shotReady` becomes true after at least five frames, once the requested details, visitors and rooms have arrived. |
| `life=0` | Hide the visitors. |
| `seed=<n>` | Select a crowd with a whole number from 0 through 999999999. The default is 1. |
| `step=<n>` | With `shot=1`, advance the visitors by this many 1/60 s steps. Traffic, leaves and fountains stay at their starting positions. |
| `eye=held` or `eye=settled` | Keep the opening exposure or adapt instantly to each view. |

Coordinates are in the world frame: metres, +Y up, +X up Fifth Avenue (Manhattan north), +Z toward Fifth Avenue. The origin is at sidewalk grade on the central entrance axis, in the plane of the Hunt facade's main wall face.

`window.__met` exposes read-only facts for capture and tests, including `time`, `life`, `eye`, the last drawn camera and doors, detail, walk contact and model statistics. `perf.readyMs` measures the time from navigation to the first usable view. `window.__shotReady` waits for the rest of the model as well.

## Chapters

| # | Chapter | `solo=` id | Years |
|---|---|---|---|
| 1 | The site | `site` | before 1872 |
| 2 | The first building | `vaux-mould-1880` | 1874–1880 |
| 3 | The first wings | `weston-tuckerman-1894` | 1884–1894 |
| 4 | Hunt's Fifth Avenue front | `hunt-1902` | 1895–1902 |
| 5 | The Fifth Avenue wings | `mckim-mead-white-1926` | 1904–1956 |
| 6 | The master plan begins | `roche-steps-lehman-1975` | 1967–1975 |
| 7 | North on the park | `roche-north-1980` | 1975–1981 |
| 8 | South on the park | `roche-south-1990` | 1979–1991 |
| 9 | The plaza and renewals | `koch-plaza-2014` | 2007–2023 |

The list is in `src/build/chapters.ts`. `src/build/sequence.ts` composes each chapter from the step arrays that the area modules in `src/model/` export.

## Parts gallery

`http://127.0.0.1:5310/parts.html` shows every part of the parametric library in `src/model/lib/` on a labelled grid: arches, balustrades, domes and vaults, Egyptian parts, fittings, glazing, landscape, mouldings, orders (columns, pilasters, capitals), stairs, walls and windows.

| Parameter | Effect |
|---|---|
| `part=<id>` | Show one exhibit alone and frame it, for example `part=column-corinthian`. |
| `view=<name>` | The angle: `three-quarter` (default), `front`, `side`, `back`, `rear-quarter`, `top`, `low` or `up`. |
| `closeup=<name>` | Frame one of the exhibit's named close-up boxes. |
| `shot=1` | Capture mode, as on the main page. |
| `noui=1` | Hide the labels. |

## Checks

`npm run verify` runs unit tests, type checking, lint, the site build and Playwright on installed Chrome. `npm run budgets` enforces timing limits. `npm run shots` and `npm run sweep` capture fixed and random views. [AGENTS.md](AGENTS.md) lists the gates and reproduction settings.

To compare the museum’s daylight with an independent render of the same surfaces in Blender Cycles, run `npm run light:reference -- --out=tmp/light-reference`. This check needs Blender. Add `--blender=<exe>` to select an installation outside Program Files.

## Where things are

- `src/build/`: the build engine: step types, batching into instanced meshes, the timeline that builds the model from them, the chapter list and the composed sequence.
- `src/model/`: the model. `frame.ts` holds the world-frame constants, each with its source, `palette.ts` the shared materials, `lib/` the parametric parts, and `site`, `core`, `hunt`, `mmw`, `roche-north` and `roche-south` the six architectural areas. `collection/` holds the hand-picked catalogue and its forms. `galleries/` holds the floor map, gallery records, colour samples and generated placements. See [Galleries research](docs/research/galleries.md) for the offline generation steps.
- `src/viewer/`: renderer, camera, zoom, presets, section cut, floors and the floor view, the doors, the artwork labels, and URL parsing. `src/walk/`: the walk mode, its walker, its collision and the look target. `src/ui/`: the View menu, the Walk button, floor picker, keys and the artwork card. `src/parts/`: the gallery page.
- `src/life/` generates the visitors and simulates the crowd. `src/planting/` builds the park, city, traffic and plaza fountains.
- `scripts/visit/` defines the walk, controls and measurements. `scripts/light/` traces the light through the building offline. The [collection](docs/research/collection.md) and [gallery](docs/research/galleries.md) notes explain the catalogue and placement scripts. `tests/e2e/` exercises the real controls.
- `docs/design/spec.md`: the contract for the world frame, the build-step API, the page and the budgets.
- `docs/research/`: the research behind the model. `exterior.md` has the footprint, the blocks and the dimensions, `interior.md` the interior spaces, `history.md` the chronology and the chapter list, `collection.md` how the artworks' catalogue is made, and `exterior-images.md` and `interior-images.md` the reference photographs.
- `docs/work/` holds plans and reviews. `docs/learning/` records defects, lessons and test evidence. `docs/policies/local-rules.md` lists local rules.

## Reference photographs

The model is checked against photographs of the real building, but the photographs are not in this repository and are never committed. `docs/research/exterior-images.md` and `docs/research/interior-images.md` list each one with its URL, author, licence, what it shows and where the camera stood. Local copies, renders and captures live only under ignored paths: `.shots/`, `output/`, `tmp/` and `research/cache/`. The one exception is `public/preview.jpg`, the render at the top of this file, which is also the picture a shared link to the page shows.

## Credits

The backdrop across Fifth Avenue uses NYC Office of Technology and Innovation Building Footprints (5zhs-2jue, November 2026) and NYC Department of City Planning PLUTO (64uk-42ks). See [the frontage table and simplifications](docs/research/surroundings.md). The buildings are drawn procedurally.

- Building outline, Fifth Avenue, the plaza's fountains, beds and trees, and the park paths and benches: map data © OpenStreetMap contributors, available under the Open Database Licence (ODbL).
- NYC Open Data: Building Footprints (dataset 5zhs-2jue, BIN 1083810) for the photogrammetric outline, and the NYC Planimetric Database: Curbs (dataset 5xvt-8cbk) for the curb lines and the Manhattan grid's bearing.
- Ground levels: the USGS 3DEP 1 m bare-earth DEM (project NY_CMPG_2013, NAVD88), read through the Elevation Point Query Service.
- NYC orthophotos of 2018, from the NYC Office of Technology and Innovation map service, viewed to check plans. No imagery is stored here.
- The Met’s [Living Map](https://maps.metmuseum.org/) supplied the outlines for rooms, walls, columns, stairs and voids. The [floor map notes](docs/research/galleries.md) describe how the project converts the tiles into room polygons, walls and door lines. The generated geometry is in `src/model/galleries/floormap-*.ts`. The raw tiles stay local.
- Dimensions and dates also come from published sources named in `docs/research/`, among them the NYC Landmarks Preservation Commission designation reports and Morrison H. Heckscher, "The Metropolitan Museum of Art: An Architectural History" (Metropolitan Museum of Art Bulletin, Summer 1995).
- The Met’s [Open Access collection](https://www.metmuseum.org/hubs/open-access) supplies CC0 records through its API and [CSV release](https://github.com/metmuseum/openaccess). The procedural works use colour samples from eligible public-domain images. Where no eligible image is available, the materials, shapes and painted marks are interpretations.
- The [Hamilton Aphrodite in Gallery 153](docs/research/aphrodite.md) is a loan from the Xike Jiulu Collection. Its record comes from [The Met’s object page](https://www.metmuseum.org/art/collection/search/856959).
- The [motion credits](src/life/motions/CREDITS.md) identify the CC0 clips by Quaternius, retargeted by PolyFork. Code here builds the bodies and clothes.
- Photographs: authors and licences are listed per image in `docs/research/`, mostly Wikimedia Commons under Creative Commons licences, with some Mapillary and public-domain images.
- [three.js](https://threejs.org/) renders the museum. Garrett Johnson’s [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) handles spatial queries for walking and zooming.

## Licence

The code is under the MIT licence (see `LICENSE`). The data sources above keep their own terms.
