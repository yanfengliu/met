/**
 * Boot (docs/design/spec.md, Modules): query, sequence, the finished model, viewer, walk mode, UI, frame loop and the read-only `window.__met`.
 * Frames render on demand: when the camera, the cut, the doors, the sight filter's masks, the detail layer's forms or the size changed, and for the
 * first 5 frames, after which `window.__shotReady` is set once every detailed form the eye wants is drawn, and all that came after the first picture is there.
 */
import { grown, helper, helpersHere } from './viewer/head-start.js';

import { Ray, Vector3 } from 'three';

import { chapterRanges, selectSteps } from './build/select.js';
import { SEQUENCE } from './build/sequence.js';
import { ON_VIEW } from './model/collection/on-view.js';
import { displayOf } from './model/galleries/display.js';
import { GALLERY_OBJECTS } from './model/galleries/objects.js';
import { DOORS } from './model/doors.js';
import { doorLeavesOf } from './model/lib/window.js';
import { help } from './viewer/help.js';
import { Helpers } from './viewer/helpers.js';
import { cardContent } from './ui/art-card.js';
import type { ArtCardContent } from './ui/art-card.js';
import { Visitors, order } from './life/visitors.js';
import { showError } from './ui/error-panel.js';
import { Loading } from './ui/loading.js';
import { installStyles } from './ui/styles.js';
import { createUi } from './ui/ui.js';
import type { UiState, WalkStatus } from './ui/ui.js';
import { GeometryBvhs } from './walk/bvh-cache.js';
import { SPAWNS, startOf } from './walk/spawns.js';
import type { Spawn } from './walk/spawns.js';
import { WalkMode } from './walk/walk-mode.js';
import { ARTWORK_QUERY, ArtLabel } from './viewer/art-label.js';
import { artworkPiecesIn } from './viewer/art-pieces.js';
import { bindClick } from './viewer/click.js';
import { WorkerPool } from './viewer/detail-builds.js';
import { DetailLayer } from './viewer/detail-layer.js';
import { DoorLayer } from './viewer/doors.js';
import type { DoorDrawn } from './viewer/doors.js';
import { publishFacts, snapshot } from './viewer/facts.js';
import { FloorMode } from './viewer/floor-mode.js';
import { FloorView } from './viewer/floor-view.js';
import { Living, courtWater } from './viewer/living.js';
import { ALL_FLOORS, FLOORS, floorById, floorPose, startFloor } from './viewer/floors.js';
import { FirstChoice } from './viewer/first-choice.js';
import { pageModel } from './viewer/page-model.js';
import { galleryById, galleryOptions, gallerySpawn } from './viewer/gallery-views.js';
import { galleryScreens, nearRadius } from './viewer/gallery-screens.js';
import { orbitKeyMove, orbitKeys } from './viewer/orbit-keys.js';
import { ModelPicker } from './viewer/pick.js';
import { DEFAULT_FOV, DEFAULT_PRESET, PRESETS, presetById, resolvePreset } from './viewer/presets.js';
import type { CameraPose } from './viewer/presets.js';
import { readQuery } from './viewer/query.js';
import { castShadows } from './viewer/light/glazing.js';
import { loadField, openAir } from './viewer/light/light-field.js';
import { capsMesh } from './viewer/section-cut.js';
import { SightView } from './viewer/sight-view.js';
import { Viewer, type Boot } from './viewer/viewer.js';
import { pointerRay } from './viewer/zoom.js';

const READY_FRAMES = 5;
/** Longest wall-time step one frame may advance the walker or a door's swing, so a stalled tab does not jump them. */
const MAX_FRAME_SECONDS = 0.1;

const vec = (v: Vector3): [number, number, number] => [v.x, v.y, v.z];

async function boot({ mount, drawn, surrounded, linked, later }: Boot, helpers: Helpers, loading: Loading): Promise<void> {
  const query = readQuery();
  if (query.noui) loading.done();
  const warnings = [...query.warnings];
  let steps = selectSteps(SEQUENCE, query.solo);
  if (steps === null) {
    warnings.push(`Query parameter solo="${String(query.solo)}" names no chapter; use one of ${chapterRanges(SEQUENCE).map((r) => r.chapter.id).join(', ')}. It is ignored.`);
    steps = SEQUENCE;
  }

  // The visitors' parts are made by workers meanwhile, so that people stand there soon after the building does. They keep out of a chapter shown by itself.
  const parts = query.life && steps === SEQUENCE ? order() : null;

  const available = steps.length === SEQUENCE.length;
  if (available) surrounded();

  // The traced light comes beside the model. It was traced for the whole museum, so chapters on their own stand in open air instead.
  const light = steps === SEQUENCE ? loadField((field) => helpers.duringBuild('field', field)) : Promise.resolve(openAir());

  const { timeline, buildMs, opening } = await pageModel(steps, query, helpers, drawn, loading);

  installStyles();
  const app = document.createElement('div');
  app.className = query.noui ? 'met-app met-noui' : 'met-app';
  const viewport = document.createElement('div');
  viewport.className = 'met-viewport';
  app.appendChild(viewport);
  // Until the first picture there is nothing to steer.
  app.style.visibility = 'hidden';
  document.body.appendChild(app);

  // The section cut's cap pass leaves out transparent meshes, those whose material the cut does not clip and sheets (src/viewer/section-cut.ts
  // `capsMesh`); of the others, every one closed along vertical lines, it draws the pieces the cut passes through (src/viewer/cap-pass.ts).
  const meshes = timeline.steps.flatMap((s) => s.meshes);
  const capped = meshes.filter(capsMesh);
  // The door layer (src/viewer/doors.ts): stand-ins turned about their hinges draw the leaves of each door that opens in place of the timeline's
  // closed ones, which it hides by their layer mask; the cap pass and the picker take the stand-ins too.
  const doors = new DoorLayer(timeline.steps, (i) => timeline.restingPieces(i), DOORS, doorLeavesOf, query.doors ?? 'closed');
  capped.push(...doors.meshes.filter((m) => !Array.isArray(m.material) && capsMesh(m)));
  // The sight filter (src/viewer/sight-view.ts): walking, a mesh whose material carries a sight distance is hidden, by its layer mask, while the eye
  // is farther from it than that. It refuses here a material that may not carry one, before anything is drawn.
  const sight = new SightView(timeline.steps);
  const viewer = mount(viewport, { light: await light, root: timeline.root, bounds: timeline.bounds, casterBounds: timeline.casterBounds,
    fountains: steps.some(step => step.id === 'collection-engelhard-court'),
    materials: timeline.materials, capped, showAvenue: available, grown: available ? await grown : undefined });
  viewer.env.shadows.movers.add(doors.root);
  castShadows([...meshes, ...doors.meshes]);
  const arrivals = opening ? later(timeline.steps) : null;
  const choice = new FirstChoice(arrivals);
  // The detail layer (src/viewer/detail-layer.ts): near the eye, an object with a detailed form is drawn in it, built in a worker, its cheap form
  // folded out of the frame. With no object declaring one it starts no worker and draws nothing. Its programs are linked when its first form arrives,
  // for each way a frame draws, and no form enters before: a program linked in a walking frame stalled it 167 to 183 ms (work unit 35).
  const detail = new DetailLayer(timeline.details, new WorkerPool(), { screened: galleryScreens(timeline), compile: (make) => viewer.compile(make) });
  viewer.scene.add(detail.root);
  viewer.attach(detail.materials);
  // The visitors (src/life/visitors.ts): a crowd of its own beside the finished building.
  const life = parts === null ? null : new Visitors(query.seed, query.shot ? (query.step ?? 0) : null, parts, (make) => viewer.compile(make), (picture) => { viewer.renderer.initTexture(picture); });
  if (life !== null) {
    viewer.env.shadows.movers.add(life.root);
    viewer.attach(life.materials);
  }
  const rig = viewer.rig;
  // One BVH per geometry serves the zoom's pick, the hit query and the walk's collision (src/walk/bvh-cache.ts).
  const bvhs = new GeometryBvhs();
  const picker = new ModelPicker(meshes, bvhs, viewer.env.groundY, viewer.cut, rig.camera.layers, (mesh, instance) => timeline.tagOf(mesh, instance));
  rig.pick = (ray) => picker.distance(ray);
  // The stand-ins, and for the hit query alone the closed doors' doorways, which no camera draws, so the eye's ray finds a door between its leaves (Doors: Use).
  doors.registerWith(picker);
  // The walking eye's look target runs the hit query (src/walk/look.ts); an orbit-view pointer can run the same query on its own ray.
  // The doors that open are solid where the door layer stands them, and swing in the walker's physics steps while walking (src/walk/door-world.ts).
  const walk = new WalkMode({ canvas: viewer.renderer.domElement, rig, steps: timeline.steps, floorY: viewer.env.groundY, bvhs, hit: (ray, query) => picker.hit(ray, query), doors }, (message) => { console.warn(message); });
  // The artworks' cards (docs/design/spec.md, Collection: Labels): the look target's artwork while walking, the one a click meets in the orbit view.
  const records = new Map(GALLERY_OBJECTS.map((e) => [String(e.id), e]));
  const cards = new Map<string, ArtCardContent>(ON_VIEW.map((entry) => [String(entry.id), cardContent(entry)]));
  const cardFor = (id: string): ArtCardContent | null => {
    const existing = cards.get(id);
    if (existing) return existing;
    const entry = records.get(id);
    if (!entry) return null;
    const card = cardContent(displayOf(entry).entry);
    cards.set(id, card);
    return card;
  };
  // A click's card keeps to what the camera draws of its artwork, every piece of it (src/viewer/art-label.ts), in whichever steps build them: the
  // Temple of Dendur and its gate are one artwork in two steps (src/viewer/art-pieces.ts).
  const artLabel = new ArtLabel(artworkPiecesIn(timeline.steps));
  /** What the camera draws, for the card's check: the section cut (a floor view's included) and the camera's layers. */
  const drawnView = { cut: viewer.cut, layers: rig.camera.layers };
  /** The card the last frame showed, for the chrome and `window.__met.label`. */
  let shownArt: ArtCardContent | null = null;
  // Walking, walk mode's one look-target hook tells the card each new target, and null on entering and leaving (src/walk/walk-mode.ts `onLookTarget`).
  walk.onLookTarget((target) => { artLabel.look(target); });
  bindClick(viewer.renderer.domElement, (x, y) => {
    const canvas = viewer.renderer.domElement;
    artLabel.click(picker.hit(new Ray(rig.camera.position.clone(), pointerRay(canvas, rig.camera, x, y)), ARTWORK_QUERY));
  }, () => !walk.active);
  // Esc hides the orbit view's card, but not a held Esc's repeats, which would hide the card that leaving walk mode keeps (review 0, F4).
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !event.repeat) { artLabel.dismiss(); choice.cancel(); }
  });
  /** The door the walking eye looks at within reach, as the look target last changed (`onLookTarget`), for the prompt under the crosshair. */
  let doorInView: string | null = null;
  walk.onLookTarget((target) => { doorInView = target?.kind === 'door' ? target.id : null; });
  const presetPose = (id: string): CameraPose | null => {
    const visit = available ? galleryById.get(id) : undefined;
    if (visit) return { position: new Vector3(...visit.eye), target: new Vector3(...visit.target), fov: 55 };
    const preset = presetById(id);
    return preset === undefined ? null : resolvePreset(preset, timeline.bounds, rig.camera.aspect);
  };
  // A view= that names no preset is ignored, as if absent: the default preset.
  const namedView = query.view !== null && (presetById(query.view) !== undefined || (available && galleryById.has(query.view))) ? query.view : null;
  if (query.view !== null && namedView === null) {
    warnings.push(`Query parameter view="${query.view}" names no preset; use one of ${PRESETS.map((p) => p.id).join(', ')}. It is ignored.`);
  }
  const floorAtLoad = startFloor(query.floor, query.walk);
  if (floorAtLoad.warning !== null) warnings.push(floorAtLoad.warning);
  let view: string | null = query.cam !== null ? null : (namedView ?? DEFAULT_PRESET);
  /** Whether the camera stands where the preset in view puts it, so a resize fits that preset again; false once the user moves it. */
  let atPreset = view !== null;

  const top = timeline.bounds.isEmpty() ? 20 : timeline.bounds.max.y;
  const cutMax = Math.ceil(top + 1);
  const defaultCut = Math.round(Math.max(1, top * 0.35) * 2) / 2;
  viewer.cut.set(query.cut !== null, query.cut ?? defaultCut);
  // The floor view (src/viewer/floor-mode.ts): a floor's cut, and the landscape over it hidden, a view filter like the cut.
  const floors = new FloorMode(viewer.cut, () => new FloorView(timeline.steps, (i) => timeline.restingPieces(i)));
  /** Whether the camera stands where the floor view framed it, so a resize frames the floor again; false once the user moves it. */
  let atFloor = false;

  if (query.spawn !== null && !query.walk) warnings.push(`Query parameter spawn="${query.spawn}" takes effect only with walk=1. It is ignored.`);
  // The title block greets a load that names no place to start from: no view=, cam=, floor= or walk=1 that takes effect, a spawn= taking effect only
  // with walk=1 (docs/design/spec.md, First load: Title block).
  const greet = namedView === null && query.cam === null && floorAtLoad.floor === null && !query.walk;

  // What moves by itself follows the museum's own clock, which a system set to less motion holds until the user lets it go (docs/design/spec.md, Life).
  const living: Living = new Living([
    courtWater(viewer.water),
    (m) => viewer.animate(m.seconds),
    (m) => {
      if (m.again) life?.restart();
      return life?.frame({ ...m, held: living.clock.held, height: viewer.renderer.domElement.height }) ?? 'none';
    },
  ]);
  // The setting is read once and then heard, never asked again each frame: Chrome sends no change for one that a script has already read.
  const lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let calm = lessMotion.matches;
  living.clock.held = calm;
  lessMotion.addEventListener('change', (event) => { living.clock.held = calm = event.matches; });

  let needsRender = true;
  const ranges = chapterRanges(steps);
  const walkStatus = (): WalkStatus => (!walk.active ? 'off' : walk.preparing ? 'preparing' : walk.pointerLocked ? 'locked' : 'free');
  const state = (): UiState => ({
    preset: view,
    cutEnabled: viewer.cut.enabled,
    cutHeight: viewer.cut.height,
    walking: walk.active,
    walkStatus: walkStatus(),
    walkHint: walk.hint,
    walkTarget: walk.lastTarget?.kind ?? null,
    walkPrompt: doorInView === null ? null : doors.prompt(doorInView),
    floor: floors.id,
    artCard: shownArt,
    timeHeld: living.clock.held,
    timeNote: living.clock.held && !calm,
    ...choice.selection,
  });
  /** E, or a click while the pointer is locked: opens or closes the door the walking eye looks at now, away from the walker (Doors). */
  const useDoor = (): void => {
    const target = walk.target();
    if (target?.kind === 'door' && doors.use(target.id, rig.camera.position)) needsRender = true;
  };
  viewer.renderer.domElement.addEventListener('pointerdown', (event) => {
    if (walk.active && walk.pointerLocked && event.pointerType === 'mouse' && event.button === 0) useDoor();
  });
  /** The cut or the landscape changed: shadows are drawn again on the next frame. */
  const cutChanged = (): void => {
    viewer.markShadowsDirty();
    needsRender = true;
  };
  /** Frames the floor in view from above, from the side the camera looks from now. */
  const frameFloor = (): void => {
    const floor = floors.floor;
    if (floor === null) return;
    rig.setPose(floorPose(floor, rig.pose(), rig.camera.aspect));
    view = null;
    atPreset = false;
    atFloor = true;
    needsRender = true;
  };
  /** The picker's choice `id` (`all` or a floor), in the orbit view only: a floor is framed, even when chosen again; All leaves the camera where it is. */
  const chooseFloor = (id: string): void => {
    if (walk.active) return;
    const next = id === ALL_FLOORS ? null : (floorById(id) ?? null);
    if (next === null && id !== ALL_FLOORS) return;
    if (floors.show(next)) cutChanged();
    if (next === null) atFloor = false;
    else frameFloor();
  };
  /** Into walk mode (at `spawn`, a spawn's id or a place, or as walk-mode.ts decides): the floor view ends as with All, and the preset in view goes off, as for a move by the user. */
  const enterWalk = (spawn: string | Spawn | null, atLoad = false): void => {
    if (floors.show(null)) cutChanged();
    atFloor = false;
    view = null;
    atPreset = false;
    walk.enter(spawn, atLoad);
    needsRender = true;
  };
  const ui = createUi(
    app,
    {
      presets: PRESETS,
      galleries: available ? galleryOptions : [],
      spawns: SPAWNS.map((spawn) => ({ id: spawn.id, label: spawn.label })),
      cutMax,
      floors: [{ id: ALL_FLOORS, label: 'All', name: 'All floors' }, ...[...FLOORS].reverse().map((f) => ({ id: f.id, label: f.label, name: f.name }))],
      greets: greet,
    },
    choice.actions({
      applyPreset: (id: string) => {
        const pose = presetPose(id);
        if (pose === null) return;
        // A preset is a new view: the card of an artwork clicked in the last one goes with it (docs/design/spec.md, Collection: Labels).
        if (galleryById.has(id)) {
          floors.leaveForCut();
          viewer.cut.set(false, viewer.cut.height);
          cutChanged();
        }
        artLabel.dismiss();
        rig.setPose(pose);
        view = id;
        atPreset = true;
        atFloor = false;
        needsRender = true;
      },
      // The cut set by hand (the slider or the toggle) ends a floor view and stands as the user's own.
      setCut: (enabled: boolean, height: number) => {
        if (floors.leaveForCut()) atFloor = false;
        viewer.cut.set(enabled, height);
        cutChanged();
      },
      chooseFloor,
      toggleWalk: () => {
        if (walk.active) walk.exit();
        else enterWalk(gallerySpawn(view));
        needsRender = true;
      },
      walkFrom: (spawn: string) => { enterWalk(spawn); },
      jump: () => { walk.jump(); },
      act: () => { useDoor(); },
      holdTime: () => { living.clock.toggle(); },
      stepTime: () => { living.clock.single(); },
      restartTime: () => { living.clock.restart(); },
    }, () => floors.id, () => walk.active),
    state(),
    // The keys route by the mode now, not the mode the last frame drew: F and then Space in one frame jump rather than leave Space to the page.
    () => walk.active,
  );
  if (query.cam !== null) {
    const [px, py, pz, tx, ty, tz] = query.cam;
    rig.setPose({ position: new Vector3(px, py, pz), target: new Vector3(tx, ty, tz), fov: DEFAULT_FOV });
  } else {
    const pose = presetPose(view ?? DEFAULT_PRESET);
    if (pose !== null) rig.setPose(pose);
  }
  // floor= at load shows that floor, framed unless the query names a camera (view= or cam=), so captures can show a floor from any camera.
  if (floorAtLoad.floor !== null) {
    if (floors.show(floorAtLoad.floor)) cutChanged();
    if (query.cam === null && namedView === null) frameFloor();
  }
  // The doors stand at their state before the walker is placed, at once: so with shot=1 from the first frame (Doors). Marked for the order's check.
  doors.sync(0, true);
  performance.mark('met:doors-set');
  if (query.walk) {
    // A spawn's id, or a place of the query's own (src/walk/spawns.ts `startOf`).
    const start = startOf(query.spawn);
    if (start.warning !== null) warnings.push(start.warning);
    enterWalk(query.spawn === null ? gallerySpawn(view) : start.spawn, true);
    // Capture mode shows the walker's view from its first frame.
    if (query.shot) walk.prepareNow();
    if (query.shot) performance.mark('met:walk-placed');
  }
  rig.onUserMove = () => {
    choice.cancel();
    view = null;
    atPreset = false;
    atFloor = false;
    needsRender = true;
    ui.leaveIntro();
  };
  /** A fit or box preset depends on the shape of the view, so the preset in view is fitted again (a look preset comes back unchanged); so is a floor's framing. */
  const refit = (): void => {
    if (atPreset && view !== null) {
      const pose = presetPose(view);
      if (pose !== null) rig.setPose(pose);
    }
    if (atFloor) frameFloor();
  };
  const resized = new ResizeObserver(() => {
    viewer.resize();
    refit();
    needsRender = true;
  });
  resized.observe(viewport);

  viewer.prepareCanvas();
  let frames = 0;
  /** The camera position the last drawn frame was rendered from, and its doors as the meshes drew them (`perf.lastDrawn`). */
  const drawnFrom = new Vector3();
  const forward = new Vector3();
  let drawnDoors: readonly DoorDrawn[] = [];
  let readyMs: number | null = null;
  let last = performance.now();
  const frame = (now: number): void => {
    const work = performance.now();
    choice.frame();
    const seconds = Math.min(MAX_FRAME_SECONDS, Math.max(0, (now - last) / 1000));
    last = now;
    // The doors swing (Doors): every frame of a swing draws again, and redraws the shadows when what moved casts one. While walking they swing in the
    // walker's physics steps instead, against the walker (Doors: Walking).
    const doorChange = doors.sync(query.shot || walk.active ? 0 : seconds, query.shot);
    if (doorChange !== 'none') {
      if (doorChange === 'shadows') viewer.markMoved();
      needsRender = true;
    }
    if (walk.active) {
      if (walk.frame(query.shot ? 0 : seconds, ui.held, choice.ready)) needsRender = true;
    } else {
      // The orbit view's movement keys move the camera and its target together, like a pan.
      const up = new Vector3(0, 1, 0).applyQuaternion(rig.camera.quaternion);
      const move = orbitKeyMove(rig.camera.position, rig.controls.target, up, orbitKeys(ui.held), seconds);
      if (move.lengthSq() > 0 && rig.translate(move)) rig.onUserMove?.();
    }
    const swung = doors.takeChange();
    if (swung !== 'none') {
      if (swung === 'shadows') viewer.markMoved();
      needsRender = true;
    }
    if (rig.update()) needsRender = true;
    if (readyMs !== null && arrivals?.frame(rig.camera.position, now) === true) needsRender = true;
    // The camera stands where this frame is drawn from, the walker's eye while walking: the sight filter's masks are set for it before the card's
    // check and the render read them, so walk mode entered or left, a spawn and each step show in the frame that draws them.
    if (sight.frame(walk, rig.camera.position)) needsRender = true;
    // The detail layer for the same camera and cut: forms enter and leave before the frame is drawn, all at once when still (Detail layer).
    forward.set(0, 0, -1).applyQuaternion(rig.camera.quaternion);
    if (detail.frame(rig.camera.position, viewer.cut.enabled ? viewer.cut.height : null, query.shot, forward, nearRadius(rig.camera))) needsRender = true;
    const lived = living.frame(query.shot || readyMs === null ? 0 : seconds, rig.camera, viewer.cut.enabled ? viewer.cut.height : null);
    if (lived === 'shadows') viewer.markMoved();
    if (lived !== 'none') needsRender = true;
    // The doors that the crowd goes through begin to swing now and are drawn so with the next frame. A still picture whose doors were asked for keeps them.
    if (!(query.shot && query.doors !== null) && life?.hold(doors) === true) needsRender = true;
    if (viewer.env.paintClouds(query.shot)) needsRender = true;
    // The visitor's eye settles to the light it meets; a still picture shows it settled.
    if (viewer.look(query.shot ? 0 : seconds, query.shot || frames < READY_FRAMES || query.eye === 'settled', doorChange !== 'none' || swung !== 'none')) needsRender = true;
    artLabel.frame(walk.active, drawnView);
    shownArt = artLabel.id === null ? null : cardFor(artLabel.id);
    ui.sync(state());
    if (needsRender || frames < READY_FRAMES) {
      needsRender = viewer.render(detail.blends);
      frames += 1;
      if (frames === 1) {
        loading.done();
        app.style.visibility = '';
      }
      drawnFrom.copy(rig.camera.position);
      drawnDoors = doors.drawn();
    }
    walk.noteFrame(performance.now() - work);
    if (readyMs === null && frames >= READY_FRAMES && detail.settled && !(query.shot && life?.settled === false)) {
      performance.mark('met:ready');
      readyMs = performance.now();
      viewer.eye.held = query.eye === 'held';
    }
    if (readyMs !== null && window.__shotReady !== true && (arrivals?.left ?? 0) === 0) {
      performance.mark('met:whole');
      window.__shotReady = true;
    }
    requestAnimationFrame(frame);
  };

  for (const warning of warnings) console.warn(warning);
  const b = timeline.bounds;
  publishFacts({
    // Detached, deeply frozen snapshots, so no write to them reaches the page.
    steps: snapshot(steps.map((s, i) => {
      const sb = timeline.steps[i]?.bounds ?? b;
      return { id: s.id, title: s.title, chapter: s.chapter, year: s.year ?? null, detail: s.detail ?? null, bounds: { min: vec(sb.min), max: vec(sb.max) } };
    })),
    chapters: snapshot(ranges.map((r) => ({ id: r.chapter.id, title: r.chapter.title, years: r.chapter.years, summary: r.chapter.summary, first: r.first, count: r.count }))),
    presets: snapshot(PRESETS.map((p) => ({ id: p.id, label: p.label, group: p.group }))),
    floors: snapshot(FLOORS.map((f) => ({ id: f.id, label: f.label, name: f.name, level: f.level, cut: f.cut }))),
    bounds: snapshot({ min: vec(b.min), max: vec(b.max) }),
    stats: snapshot(timeline.stats()),
    warnings: snapshot([...warnings]),
    gpu: viewer.gpu(),
    get cut() { return snapshot({ enabled: viewer.cut.enabled, height: viewer.cut.height }); },
    get floor() { return snapshot({ id: floors.id, hidden: floors.hidden, ownCut: floors.ownCut }); },
    get view() { return view; },
    get camera() {
      const c = rig.camera;
      return snapshot({ position: vec(c.position), target: vec(rig.controls.target), near: c.near, far: c.far, fov: c.fov, aspect: c.aspect });
    },
    get walk() { return snapshot(walk.facts()); },
    get label() { return shownArt === null ? null : snapshot({ id: shownArt.id, title: shownArt.title }); },
    get doors() { return snapshot(doors.facts()); },
    get detail() { return snapshot(detail.facts); },
    get featured() { return snapshot(detail.featuredFacts); },
    get water() { return snapshot(viewer.water?.facts ?? null); },
    get time() { return snapshot(living.facts); },
    get life() { return life === null ? null : snapshot(life.facts); },
    get steel() { return snapshot(viewer.steelFacts([...timeline.materials, ...detail.materials])); },
    get eye() { return snapshot({ stops: viewer.eye.stops, target: viewer.eye.target, light: viewer.eye.light, white: viewer.eye.white, still: viewer.eye.still }); },
    get sky() { return snapshot({ whole: viewer.env.skyWhole() }); },
    perf: Object.freeze({
      buildMs,
      get readyMs() { return readyMs; },
      get framesRendered() { return frames; },
      get lastDrawn() { return snapshot({ frame: frames, camera: vec(drawnFrom), doors: drawnDoors }); },
    }),
    benchmark: (count: number) => viewer.benchmark(count),
  });
  // Everything is asked for by now, and the pictures the first frame needs are among it.
  await helpers.finish();
  helpers.dismiss();
  await linked((share) => { loading.linked(share); });
  requestAnimationFrame(frame);
}

// The workers are loading already, and take their first questions while WebGL starts.
const helpers = new Helpers(helpersHere, helper, help);
const loading = new Loading();
Viewer.start((stage) => boot(stage, helpers, loading)).catch((error: unknown) => {
  loading.done();
  showError(error);
});
