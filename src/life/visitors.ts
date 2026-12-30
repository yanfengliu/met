/**
 * The visitors as the page shows them: a layer beside the building, like the avenue (src/viewer/avenue.ts), that no picking, walking or cutting touches but the cut's plane.
 * The crowd itself lives in ./crowd.ts and knows nothing of this. The page says how many steps to take and how far the picture stands past the last of them; whoever is in view is posed, given a mesh fine enough for the distance, and drawn:
 * a batch for all bodies, one for their hair and one for the soft dark under them. Their parts are made in workers while the page loads (./cast/factory.ts); until all are in, nobody shows.
 * The page's first frames are the building's. After them the crowd's start is lived through, the programs are linked and everything is sent to the graphics card, a little with each frame, so that none is held up.
 */
import { Group, Matrix4, Vector3, type Camera, type DataArrayTexture, type Material, type Object3D, type PerspectiveCamera } from 'three';
import { BAY_X, SCREEN_Z } from '../model/hunt/dims.js';
import { company, type Member } from './cast/company.js';
import { FACES } from './cast/faces.js';
import { make, type Stock } from './cast/factory.js';
import { LOOK, shoeOf, writeLook } from './cast/guise.js';
import { Crowd } from './crowd.js';
import { blank, doing } from './draw/doing.js';
import { expression, own, settleLids } from './draw/expression.js';
import { follow, writeEyes } from './draw/eyes.js';
import { Ground, Leg, type Spread } from './draw/ground.js';
import { HIDDEN, Levels, reflectedLevel } from './draw/level.js';
import { LIVE, RODS, ROW } from './draw/material.js';
import { Cloths, People } from './draw/people.js';
import { phoneLight } from './draw/phone.js';
import { girthsOf, writeNeighbours, writeShade, type Girths } from './draw/shade.js';
import { showReaches } from './draw/tickets.js';
import { Meeting } from './meeting.js';
import { museumPlan } from './plan.js';
import { Poser } from './rig/pose.js';
import type { Shoe } from './rig/gait.js';
import { B, RIGHT_LEG } from './rig/skeleton.js';
import { Rig } from './rig/skin.js';
import { F, type Person } from './sim/person.js';
import { figureOf } from './wear/figures.js';

/** What the page tells the visitors in each frame. */
export interface Moment {
  readonly camera: PerspectiveCamera;
  /** Height of the picture in pixels. */
  readonly height: number;
  /** Steps of 1/60 s to take now, and how far the picture stands past the last of them toward the next, from 0 to 1. No steps and the same share hold everyone still. */
  readonly steps: number;
  readonly share: number;
  /** While time is held, even distant people must show each single step. */
  readonly held?: boolean;
  /** Height of the section cut, or null without one. */
  readonly cut: number | null;
}

/** `window.__met.life`. */
export interface LifeFacts {
  readonly count: number;
  readonly seed: number;
  /** Steps of 1/60 s the crowd has taken since its start, and a digest of where that has brought everyone. */
  readonly step: number;
  readonly digest: string;
  /** Whether everyone's parts are made and on the graphics card. */
  readonly ready: boolean;
  /** Of the last frame: people drawn with each of the three meshes; triangles and draw calls in the picture and in the sun's shadow maps. */
  readonly drawn: readonly [number, number, number];
  readonly triangles: number;
  readonly calls: number;
  readonly shadowTriangles: number;
  readonly shadowCalls: number;
  /** Milliseconds of the page's thread a frame has taken of late, on average. */
  readonly cost: number;
}

/** Most triangles in the picture. */
const BUDGET = 330_000;
/** Frames that are the building's alone, then milliseconds of each frame that go to the crowd's start, and pictures sent to the graphics card with one. */
const ALONE = 8, SLICE = 3, SHEETS = 4;
/** Seconds in which somebody comes into being, and between the first and the last. They are the eye's seconds: people come into a museum that stands still as well. */
const COMING = 0.9, APART = 0.6;
/** Metres round a person's middle within which all of them is, and within which their shadow falls as well. */
const BODY = 1.05, SHADED = 2.7;
/** Farther away than this people are too small to matter, and the marks under them sooner. */
const FARTHEST = 420, MARKED = 95;
/** Pixels to the metre above which someone is posed for every picture: those of 21 m at 1600 by 900. Walking at 1.3 m/s they move by a pixel in a picture there. */
const NEAR = 52;
/** Nearer than this to someone's body the eye does not see them. */
const TOUCH = [0.3, 0.55] as const;

const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The six sides of what a camera sees, facing in. */
class View {
  private readonly planes = new Float64Array(24);
  private readonly m = new Matrix4();

  set(camera: Camera): void {
    const e = this.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements, { planes } = this;
    for (let k = 0; k < 6; k++) {
      const row = k >> 1, s = k % 2 === 0 ? 1 : -1, o = k * 4;
      for (let c = 0; c < 4; c++) planes[o + c] = (e[c * 4 + 3] ?? 0) + s * (e[c * 4 + row] ?? 0);
      const l = Math.hypot(planes[o] ?? 0, planes[o + 1] ?? 0, planes[o + 2] ?? 0) || 1;
      for (let c = 0; c < 4; c++) planes[o + c] = (planes[o + c] ?? 0) / l;
    }
  }

  /** Metres that a place lies inside, or the line from it down to the height `low`; negative outside. */
  inside(x: number, y: number, z: number, low = y): number {
    const { planes } = this;
    let d = Infinity;
    for (let o = 0; o < 24; o += 4) {
      const up = planes[o + 1] ?? 0;
      d = Math.min(d, (planes[o] ?? 0) * x + up * (up > 0 ? y : low) + (planes[o + 2] ?? 0) * z + (planes[o + 3] ?? 0));
    }
    return d;
  }
}

/** Whether someone on the other side of the front wall can be seen from here at all: through one of its three great openings. */
function through(ex: number, ey: number, ez: number, x: number, y: number, z: number): boolean {
  const t = (SCREEN_Z - ez) / (z - ez), ax = ex + (x - ex) * t, ay = ey + (y - ey) * t;
  return ay < 18 && BAY_X.some((b) => Math.abs(ax - b) < 5.2);
}

/** Orders everyone's parts from the workers, up to half as many as the machine has threads. A page that asks before it builds the museum has people standing there soon after it opens. */
export function order(workers = Math.min(6, Math.max(1, Math.floor((navigator.hardwareConcurrency || 4) / 2)))): Promise<Stock> {
  const stock = make([...new Set(company().members.flatMap((m) => m.guise.parts))], workers);
  // Whoever takes the parts says what went wrong with them; until then nobody listens.
  stock.catch(() => undefined);
  return stock;
}

export class Visitors {
  readonly root = new Group();
  /** What the section cut has to cut. */
  readonly materials: readonly Material[];
  private readonly members: readonly Member[];
  private readonly crowd: Crowd;
  private readonly plan = museumPlan();
  private readonly meeting = new Meeting(this.plan);
  private readonly cloths = new Cloths();
  private readonly ground: Ground;
  private readonly rigs = { man: new Rig(figureOf('man').body.figure), woman: new Rig(figureOf('woman').body.figure) };
  private readonly rigOf: readonly Rig[];
  private readonly shoes: readonly Shoe[];
  private readonly poser = new Poser();
  private readonly pose = blank();
  private readonly view = new View();
  private readonly sunView = new View();
  private readonly levels: Levels;
  /** For each person: pixels to the metre, whether in view (2) or only their shadow (1), the level the batch now shows, and how much of them is there. */
  private readonly size: Float32Array;
  private readonly seen: Uint8Array;
  /** 1: they stood in the sun when the shadows were last asked for. */
  private readonly cast: Uint8Array;
  private readonly shown: Int8Array;
  private readonly far: Float32Array;
  /** Pictures drawn so far, and in which of them each person was last posed. */
  private pictures = 0;
  private readonly posed: Int32Array;
  /** Places in the stock of each person's parts, and triangles of all of them at each level. */
  private parts: readonly (readonly number[])[] = [];
  private weight: Float64Array = new Float64Array(0);
  private stock: Stock | Error | undefined;
  private people: People | undefined;
  /** On the way to being there: frames seen, the crowd's start as far as it is not lived through, steps the page has taken without it, and whether the programs are linked. */
  private frames = 0;
  private birth: Generator<undefined, void> | null;
  private owed: number;
  private linked = false;
  private uploading = false;
  private sent = false;
  /** What the programs were linked with: three.js keeps one as long as a material that has it. */
  private readonly twins: Group[] = [];
  private age = 0;
  private lastFrame = Infinity;
  /** What the last picture stood at, and was seen from: camera, projection, height and cut. */
  private lastShare = -1;
  private wasHeld = false;
  private camera: Camera | undefined;
  private readonly last = new Float64Array(34);
  private readonly eye = new Vector3();
  private readonly on: Spread = { flat: [0, 0, 0, 0], tilt: [0, 0], over: 0 };
  private readonly legs: readonly [Leg, Leg] = [new Leg(), new Leg()];
  private readonly girths: readonly Girths[];
  private triangles = 0;
  /** What the sun's maps have cost since the last picture for the eye, and whether that has been drawn, so that the next map begins the count anew. */
  private sunTriangles = 0;
  private sunCalls = 0;
  private counted = false;
  private cost = 0;
  private readonly drawn: [number, number, number] = [0, 0, 0];

  /**
   * `still`: the step a still picture shows, counted from the start, or null for a crowd that lives. `parts`: what `order` promised.
   * `link`: links the programs of what it is given a function for, off the page's thread (src/viewer/viewer.ts `compile`); without it the first frame with people does.
   */
  constructor(private readonly seed: number, private readonly still: number | null, parts = order(), private link?: (make: () => Object3D) => Promise<unknown>, private readonly upload?: (picture: DataArrayTexture) => void) {
    const { members, parties } = company(), n = members.length;
    this.members = members;
    this.rigOf = members.map((m) => this.rigs[FACES[m.guise.face].figure]);
    this.shoes = members.map((m) => shoeOf(m.guise));
    this.girths = members.map((m) => girthsOf(m.guise));
    this.crowd = new Crowd(this.plan, parties);
    this.birth = this.crowd.begin(seed);
    this.owed = still ?? 0;
    this.size = new Float32Array(n);
    this.seen = new Uint8Array(n);
    this.cast = new Uint8Array(n);
    this.shown = new Int8Array(n).fill(HIDDEN);
    this.far = new Float32Array(n);
    this.posed = new Int32Array(n).fill(-9);
    this.linked = link === undefined;
    this.levels = new Levels(n, (i, l) => this.weight[i * 3 + l] ?? 0, BUDGET);
    this.ground = new Ground(n);
    this.root.name = 'visitors';
    this.materials = [this.cloths.body, this.cloths.hair, this.ground.mesh.material];
    parts.then((stock) => { this.stock = stock; }, (error: unknown) => {
      this.stock = error instanceof Error ? error : new Error(String(error));
      if (still === null) console.error(this.stock);
    });
  }

  /** A still must wait for the frame after upload. That frame poses the crowd and draws the doors it has opened. */
  get settled(): boolean {
    return this.sent && this.pictures > 0;
  }

  /** Puts the crowd back to its start. The same steps from there bring it to the same places again; whoever could be seen stays to be seen. */
  restart(): void {
    if (this.sent) this.crowd.reset(this.seed);
    else {
      this.birth = this.crowd.begin(this.seed);
      this.owed = 0;
    }
    this.meeting.restart();
    this.lastShare = -1;
    this.pictures = 0;
    this.posed.fill(-9);
    this.levels.level.fill(HIDDEN);
  }

  /** Brings the crowd up to this frame. Says whether the picture has to be drawn again, and whether the moving things' shadows have to. */
  frame(m: Moment): 'none' | 'seen' | 'shadows' {
    const from = performance.now(), { crowd, people } = this, { steps, share } = m;
    if (people === undefined || !this.sent) return this.prepare(steps, from);
    for (let i = 0; i < steps; i++) crowd.step(this.meeting.who);
    if (this.still === null) this.meeting.look(crowd.ticks, m.camera.position);
    const coming = this.still === null && this.age < COMING + APART;
    if (coming) this.age += Math.min(0.05, Math.max(0, from - this.lastFrame) / 1000);
    this.lastFrame = from;
    const moved = steps > 0 || coming || share !== this.lastShare || (m.held === true && !this.wasHeld);
    this.wasHeld = m.held === true;
    this.lastShare = share;
    if (!this.turned(m) && !moved) return 'none';
    showReaches(crowd.people, share);
    const had = this.drawn.some((v) => v > 0), any = this.look(m, share), { level } = this.levels;
    this.triangles = this.levels.choose(this.size);
    this.drawn.fill(0);
    this.ground.clear();
    for (let i = 0; any && i < crowd.people.length; i++) {
      const l = level[i] ?? HIDDEN;
      if (l >= 0) this.drawn[l as 0 | 1 | 2]++;
      const p = crowd.people[i];
      if (p === undefined || (this.seen[i] ?? 0) === 0) continue;
      // Far off a step of 1/60 s moves nobody by a pixel: those people are posed anew in every second picture or every third, some in one and some in the next.
      const every = this.still !== null || coming || !moved || this.wasHeld ? 1 : (this.size[i] ?? 0) > NEAR ? 1 : (this.size[i] ?? 0) > NEAR / 2 ? 2 : 3, ago = this.pictures - (this.posed[i] ?? -9);
      if (ago < every && (this.pictures + i) % every !== 0) this.ground.again(i);
      else {
        this.posed[i] = this.pictures;
        this.place(people, p, i, share);
      }
    }
    // The speaker may have been posed before the listener. Finish close looks only after both sets of joints are known.
    for (let i = 0; any && i < crowd.people.length; i++) {
      if (this.posed[i] !== this.pictures) continue;
      const p = crowd.people[i];
      if (p && (this.size[i] ?? 0) >= NEAR) follow(people.bones, p, this.rigOf, this.seen, share);
      settleLids(people.bones, i * ROW + LIVE * 4, i);
    }
    this.pictures++;
    this.ground.update();
    if (any) people.update();
    this.cloths.tables.tick.value = (this.cloths.tables.tick.value + 1) % 64;
    this.counted = true;
    this.sunTriangles = this.sunCalls = 0;
    this.cost += (performance.now() - from - this.cost) * 0.05;
    // The last to leave the view have to be seen gone; and while time is held, someone may come into view who was not there when the shadows were drawn.
    if (!(moved && (any || had)) && !this.seen.some((v, i) => v > 0 && this.cast[i] === 0 && this.there(people, i))) return 'none';
    for (let i = 0; i < this.cast.length; i++) this.cast[i] = (this.seen[i] ?? 0) > 0 && this.there(people, i) ? 1 : 0;
    return 'shadows';
  }

  /** Has the doors stand as those who pass them need them (./sim/gates.ts). Says whether one began to move. */
  hold(doors: { attend(id: string, way: number): boolean }): boolean {
    let moved = false;
    if (this.sent) this.plan.gates.forEach((g, k) => { moved = doors.attend(g.id, this.crowd.gates.open[k] ?? 0) || moved; });
    return moved;
  }

  /** Gets everyone there, a little with each frame; a still picture waits for them and needs no such care. */
  private prepare(steps: number, from: number): 'none' | 'seen' {
    const { crowd, people, root } = this, still = this.still !== null, time = (): boolean => still || performance.now() - from < SLICE;
    if (this.stock instanceof Error) {
      if (still) throw this.stock;
      return 'none';
    }
    // They live from the page's first frame on, whether or not there is anything yet to draw them with: what the page has stepped they catch up with.
    this.owed += steps;
    if (!still && this.frames++ < ALONE) return 'none';
    if (this.link !== undefined) {
      void this.linkWith(this.link);
      this.link = undefined;
    }
    while (this.birth !== null && time()) if (this.birth.next().done === true) this.birth = null;
    if (this.birth !== null) return 'none';
    for (; this.owed > 0 && time(); this.owed--) crowd.step();
    if (people === undefined) {
      if (this.stock === undefined || !this.linked || this.owed > 0) return 'none';
      this.enter(this.stock);
      this.stock = undefined;
    } else {
      // Start one frame before the first upload. Even the final two batches can reach the card in separate frames before anyone is shown.
      const fitted = people.fit();
      if (this.uploading) this.sent = people.send(still ? Infinity : SHEETS, people.body.parent === null ? this.upload : undefined) && fitted && this.owed === 0;
      this.uploading = true;
      if (fitted && people.body.parent === null) root.add(people.body);
      else if (fitted && people.hair.parent === null) root.add(people.hair, this.ground.mesh);
    }
    return 'seen';
  }

  private async linkWith(link: (make: () => Object3D) => Promise<unknown>): Promise<void> {
    try {
      // New materials for each way the page draws, since three.js waits for a material's latest program alone.
      await link(() => {
        const twin = new Group();
        twin.add(...new Cloths().samples(), new Ground(1).mesh);
        this.twins.push(twin);
        return twin;
      });
    } catch (error) {
      console.warn('The visitors\' programs were not linked ahead, so the first frame with people may link them.', error);
    }
    this.linked = true;
  }

  /** Whether the eye, the picture or the cut is another than in the last frame. */
  private turned({ camera, height, cut }: Moment): boolean {
    const { last } = this;
    camera.updateMatrixWorld();
    let other = false;
    const note = (k: number, v: number): void => {
      if (last[k] !== v) other = true;
      last[k] = v;
    };
    camera.matrixWorld.elements.forEach((v, k) => { note(k, v); });
    camera.projectionMatrix.elements.forEach((v, k) => { note(16 + k, v); });
    note(32, height);
    note(33, cut ?? Infinity);
    return other;
  }

  get facts(): LifeFacts {
    const { crowd, seed, drawn, triangles, sunTriangles, sunCalls } = this, some = this.sent && drawn.some((v) => v > 0);
    return {
      count: crowd.people.length, seed, step: crowd.ticks, digest: crowd.digest(), ready: this.sent, drawn: [...drawn],
      triangles: some ? triangles + this.ground.marks * 2 : 0, calls: some ? (this.ground.marks > 0 ? 3 : 2) : 0, shadowTriangles: sunTriangles, shadowCalls: sunCalls, cost: this.cost,
    };
  }

  /** Everyone's parts are there: the batches are made, and nobody shown yet. */
  private enter(stock: Stock): void {
    const at = new Map(stock.names.map((n, i) => [n, i])), { members } = this;
    this.parts = members.map((m) => m.guise.parts.map((p) => at.get(p) ?? 0));
    this.weight = new Float64Array(members.length * 3);
    this.parts.forEach((list, i) => {
      for (const part of list) for (let l = 0; l < 3; l++) this.weight[i * 3 + l] = (this.weight[i * 3 + l] ?? 0) + (stock.meshes[part * 3 + l]?.index.length ?? 0) / 3;
    });
    const hairy = stock.names.flatMap((n) => Array<boolean>(3).fill(n.startsWith('hair.')));
    // Facing and tint each take a run of uploads. A still, or a viewer without direct texture uploads, makes both batches at once.
    const uploads = this.still === null && this.upload ? 2 * Math.ceil(stock.pictures.length / SHEETS) : 0;
    const people = this.people = new People(members.length, stock.meshes, hairy, stock.pictures, this.cloths, uploads);
    members.forEach((m, i) => { writeLook(m.guise, people.looks, i * LOOK * 4); });
    // Either batch may come first in a pass; the second finds everything turned already.
    people.body.before = (sun, view, h) => { this.turn(people, sun, true, view, h); };
    people.hair.before = (sun, view, h) => { this.turn(people, sun, false, view, h); };
    if (!uploads) this.root.add(people.body);
  }

  /** Finds out who is in view, and how large. */
  private look({ camera, height, cut }: Moment, share: number): boolean {
    const { crowd, view, size, seen, far } = this, { x: ex, y: ey, z: ez } = camera.position, focal = (height / 2) * camera.projectionMatrix.elements[5];
    // The hall is seen from the hall and the rooms round it, and from outside through the great openings; the front likewise.
    const indoors = ez < SCREEN_Z, near = indoors && ez > -80 && Math.abs(ex) < 60 && ey > 3 && ey < 26;
    let any = false;
    this.camera = camera;
    view.set(camera);
    this.eye.copy(camera.position);
    for (let i = 0; i < size.length; i++) {
      size[i] = seen[i] = 0;
      const p = crowd.people[i];
      if (p === undefined) continue;
      const { was, now } = p, at = (f: number): number => (was[f] ?? 0) + ((now[f] ?? 0) - (was[f] ?? 0)) * share;
      const x = at(F.x), y = at(F.y), z = at(F.z), mid = y + p.height * 0.5;
      if (cut === null) {
        if (z < SCREEN_Z ? !near && (indoors || !through(ex, ey, ez, x, mid, z)) : indoors && (!near || !through(ex, ey, ez, x, mid, z))) continue;
      } else if (y > cut) continue;
      // The hall's floor is polished: whoever stands just past the picture's upper edge may still show in it.
      const inside = view.inside(x, mid, z, z < SCREEN_Z ? 2 * y - mid : mid);
      if (inside < -SHADED) continue;
      const d = Math.hypot(x - ex, mid - ey, z - ez);
      if (d > FARTHEST) continue;
      far[i] = d;
      seen[i] = inside > -BODY ? 2 : 1;
      size[i] = seen[i] === 2 ? focal / Math.max(0.3, d) : 0;
      any = true;
    }
    return any;
  }

  /** Poses one person and lays the dark under them. */
  private place(people: People, p: Person, i: number, share: number): void {
    const member = this.members[i], rig = this.rigOf[i], shoe = this.shoes[i], girths = this.girths[i], { poser, pose, eye, ground, on } = this;
    if (member === undefined || rig === undefined || shoe === undefined || girths === undefined) return;
    ground.of(i);
    const { build, manner } = member.guise, d = doing(p, share, pose), row = i * ROW, live = row + LIVE * 4, { bones } = people;
    poser.pose(rig, build, shoe, manner, d);
    rig.pose(poser.local, poser.root[0] ?? 0, poser.root[1] ?? 0, poser.root[2] ?? 0, build, bones, row, shoe);
    writeNeighbours(this.crowd.people, p, share, bones, live + 8);
    writeShade(rig, member.guise, girths, bones, row + RODS * 4);
    // The brim direction uses only xyz. writeShade clears its spare w for every pose.
    if (member.wearing.held === 'phone') bones[row + ROW - 1] = phoneLight(d);
    const time = (this.crowd.ticks + share) / 60;
    bones[live + 4] = writeEyes(bones, live, bones, row, d, rig.figure.name, time, i, member.wearing.held);
    expression(bones, live, FACES[member.guise.face].face, rig.figure.name, d, i, time);
    const gap = Math.hypot(eye.x - d.x, eye.y - Math.min(d.y + p.height, Math.max(d.y, eye.y)), eye.z - d.z);
    const here = this.still === null ? smooth(TOUCH[0], TOUCH[1], gap) * smooth(0, 1, (this.age - own(i, 3) * APART) / COMING) : gap < TOUCH[1] ? 0 : 1;
    bones[live + 3] = here;
    if ((this.far[i] ?? 0) > MARKED) return;
    const floor = this.crowd.walkers.floorOf(p), size = build.size, { legs } = this, heights = [0, 0];
    for (const k of [0, 1] as const) {
      const a = d.ankles[k], leg = legs[k], knee = (B.shin + k * RIGHT_LEG) * 3;
      leg.place(a, shoe);
      leg.kneeX = rig.p[knee] ?? 0;
      leg.kneeY = rig.p[knee + 1] ?? 0;
      leg.kneeZ = rig.p[knee + 2] ?? 0;
      heights[k] = floor.height(leg.baseX, leg.baseZ);
    }
    const [y0 = 0, y1 = 0] = heights, thick = girths.shin;
    const spread = (x: number, z: number, reach: number): Spread => {
      floor.flat(x, z, reach, on.flat);
      floor.tilt(x, z, on.tilt);
      on.over = floor.over(x, z, reach);
      return on;
    };
    if (Math.abs(y0 - y1) < 0.05) {
      const x = (legs[0].baseX + legs[1].baseX) / 2, z = (legs[0].baseZ + legs[1].baseZ) / 2;
      ground.feet(x, floor.height(x, z), z, legs, thick, size, here, spread(x, z, 1.2));
    } else for (const k of [0, 1] as const) {
      const { baseX: x, baseZ: z } = legs[k];
      ground.feet(x, heights[k] ?? 0, z, legs, thick, size, here, spread(x, z, 1.2));
    }
    if (d.sit < 1) ground.stands(d.x, floor.height(d.x, d.z), d.z, 0.16 * build.wide * size, size, here * (1 - d.sit), spread(d.x, d.z, 1.5));
    if (d.z < SCREEN_Z) ground.domes(d.x, floor.height(d.x, d.z), d.z, legs, build.wide, size, here * (1 - d.sit), spread(d.x, d.z, 2.2));
    if (d.low > 0) ground.sits(legs[1].kneeX, floor.height(legs[1].kneeX, legs[1].kneeZ), legs[1].kneeZ, d.yaw, 0.07 * size, here * d.low, spread(legs[1].kneeX, legs[1].kneeZ, 0.8));
    if (d.sit > 0) ground.sits(p.rest.x, d.seat, p.rest.z, d.yaw, 0.17 * build.wide * size, here * d.sit, spread(p.rest.x, p.rest.z, 0.8));
  }

  /** Has the batches show what the eye sees, or what throws a shadow into a map of the sun's. `count`: takes note of what the sun's maps cost. */
  private turn(people: People, sun: Camera | undefined, count: boolean, view?: Camera, height?: number): void {
    const { shown, seen, far, crowd, sunView } = this, { level } = this.levels;
    if (sun === undefined) this.counted = true;
    else {
      if (this.counted) this.sunTriangles = this.sunCalls = 0;
      this.counted = false;
      sunView.set(sun);
      this.sunCalls++;
    }
    // The map round the eye shows a centimetre and a half; the wide one shows six, where the coarsest mesh is fine enough.
    const fine = sun !== undefined && 2 / Math.abs(sun.projectionMatrix.elements[0]) < 80;
    // A polished floor draws from below, at the resolution of its own smaller target.
    const focal = view !== undefined && view !== this.camera && height !== undefined ? Math.abs(view.projectionMatrix.elements[5]) * height / 2 : 0;
    for (let i = 0; i < shown.length; i++) {
      let want = sun === undefined ? ((seen[i] ?? 0) === 2 ? (level[i] ?? HIDDEN) : HIDDEN) : HIDDEN;
      if (focal > 0 && view !== undefined && want < 2 && want !== HIDDEN) {
        const p = crowd.people[i], eye = view.position;
        if (p !== undefined) want = reflectedLevel(want, focal / Math.max(0.3, Math.hypot(p.x - eye.x, p.y + p.height * 0.5 - eye.y, p.z - eye.z)));
      }
      if (sun !== undefined && (seen[i] ?? 0) > 0 && this.there(people, i)) {
        const p = crowd.people[i];
        if (p !== undefined && sunView.inside(p.x, p.y + p.height * 0.5, p.z) > -BODY) want = fine && (far[i] ?? 0) < 8 ? 1 : 2;
        if (want >= 0 && count) this.sunTriangles += this.weight[i * 3 + want] ?? 0;
      }
      if (want === shown[i]) continue;
      shown[i] = want;
      const parts = this.parts[i];
      if (parts) people.show(i, parts, want);
    }
  }

  private there(people: People, i: number): boolean {
    return (people.bones[i * ROW + LIVE * 4 + 3] ?? 0) > 0;
  }
}
