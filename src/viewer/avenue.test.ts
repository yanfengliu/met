/**
 * The museum's surroundings as the page draws them (./avenue.ts), without a page: what the layer costs from the dearest places, what it leaves out for a
 * section, a floor's plan and a room without a window, and when it asks for a new picture. How it looks: the shots. Its plans: the tests in src/planting/.
 */
import { Frustum, InstancedBufferGeometry, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, Scene, ShaderLib, Sphere, Vector3 } from 'three';
import type { Material, Object3D, WebGLProgramParametersWithUniforms } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { noRenderer } from '../build/testing.js';
import { Timeline } from '../build/timeline.js';
import { CROSS_STREETS_X, CROSS_STREET_HALF_WIDTH, EAST_LINE_Z, roadY, walkEastY } from '../model/site/ground.js';
import { plaza2014Steps } from '../model/site/index.js';
import { siteMaterials } from '../model/site/materials.js';
import { parkTreesStep } from '../model/site/park.js';
import { GROVE_PLANTS } from '../model/site/plaza-trees.js';
import { FRONTS, cityPlan } from '../planting/city-plan.js';
import { grow } from '../planting/grow.js';
import type { Grown } from '../planting/grow.js';
import { avenueRoadY, avenueWalkEastY } from '../planting/land.js';
import { indoors, outlook } from '../planting/outlook.js';
import { LEAVES } from '../planting/presence.js';
import { GROVE_PLANES } from '../planting/species.js';
import { Avenue } from './avenue.js';
import { FloorMode } from './floor-mode.js';
import { FloorView } from './floor-view.js';
import { floorById } from './floors.js';
import { SectionCut } from './section-cut.js';

/** The brief for the layer: at most this much drawn from any one place. */
const MAX_TRIANGLES = 500_000;
const MAX_CALLS = 60;

let grown: Grown;
beforeAll(() => {
  grown = grow();
}, 60_000);

/** The page's camera (src/viewer/rig.ts): a walker's lens, or the orbit's from the air. */
function camera(eye: Vector3, target: Vector3, lens = 60): PerspectiveCamera {
  const c = new PerspectiveCamera(lens, 16 / 9, 0.1, 9000);
  c.position.copy(eye);
  c.lookAt(target);
  c.updateMatrixWorld();
  return c;
}

/** A walker at (x, z) looking `turn` degrees round from +X toward +Z, a little up into the trees. */
const walker = (x: number, z: number, turn: number, y = 1.7): PerspectiveCamera => {
  const a = (turn * Math.PI) / 180;
  return camera(new Vector3(x, y, z), new Vector3(x + 30 * Math.cos(a), y + 1, z + 30 * Math.sin(a)));
};

const isMesh = (o: Object3D): o is Mesh => o instanceof Mesh;

const instances = (m: Mesh): number => (m instanceof InstancedMesh ? m.count : m.geometry instanceof InstancedBufferGeometry ? m.geometry.instanceCount : 1);

/** The meshes three.js would draw for `view`, as WebGLRenderer finds them: visible, on a layer, and in the frame unless they are never culled. */
function drawn(avenue: Avenue, view: PerspectiveCamera, cut = false): Mesh[] {
  avenue.update(view.position, cut);
  avenue.look(view);
  const frustum = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse));
  const out: Mesh[] = [];
  avenue.traverseVisible((o) => {
    // What throws a shade alone has no instance to draw in the picture (src/planting/street-shade.ts).
    if (!isMesh(o) || instances(o) === 0) return;
    if (o.frustumCulled) {
      const holder = o instanceof InstancedMesh ? o : o.geometry;
      if (holder.boundingSphere === null) holder.computeBoundingSphere();
      if (!frustum.intersectsSphere(new Sphere().copy(holder.boundingSphere ?? new Sphere()).applyMatrix4(o.matrixWorld))) return;
    }
    out.push(o);
  });
  return out;
}

const trianglesOf = (m: Mesh): number => (Math.min(m.geometry.index?.count ?? m.geometry.getAttribute('position').count, m.geometry.drawRange.count) / 3) * instances(m);
const names = (list: readonly Mesh[]): string[] => list.map((m) => m.name);

describe('Fifth Avenue seen from the entrance', () => {
  it('keeps the measured row: 82nd Street open between its corners, 1009 at 27.4 m and 1010 at 51 m', () => {
    const { houses } = cityPlan();
    const wrong: string[] = [];
    for (const [address, x0, x1, back, roof, , , , cornice] of FRONTS) {
      // A house is many boxes, which all name the plot they stand on.
      const parts = houses.filter(({ host: [x, z, top] }) => top === roof && x > x0 && x < x1 && z > EAST_LINE_Z && z < back);
      const walls = parts.filter((h) => h.open > 0 && h.y < 12);
      const reaches = (y: number, off: number): boolean => parts.some((h) => Math.abs(h.y + h.h - y) <= off);
      const say = (what: string, right: boolean): void => { if (!right) wrong.push(`${String(address)}: ${what}`); };
      say('its walls run from one side of its plot to the other', Math.abs(Math.min(...walls.map((h) => h.x0)) - x0) < 0.6 && Math.max(...walls.map((h) => h.x1)) > x1 - 1e-6);
      say('it is as deep as its plot', Math.max(...parts.map((h) => h.z1)) > back - 1e-6);
      say('no wall stands on the sidewalk', walls.every((h) => h.z0 > EAST_LINE_Z));
      say('its front ends at the cornice', reaches(cornice, 1e-6));
      // The footprint file's height is that of the highest roof: a penthouse's, a lift's or a chimney's.
      say('something on it stands at the measured height', reaches(roof, 0.65));
    }
    expect(wrong).toEqual([]);
    const roof = (address: number): number | undefined => FRONTS.find(([a]) => a === address)?.[4];
    expect([roof(1009), roof(1010)]).toEqual([27.4, 51]);
    // Nothing of the city stands in any of the five streets the museum faces.
    for (const c of CROSS_STREETS_X) {
      for (const h of houses) {
        if (h.z0 < 180) expect(h.x1 < c - CROSS_STREET_HALF_WIDTH || h.x0 > c + CROSS_STREET_HALF_WIDTH, `x ${String(h.x0)}..${String(h.x1)}, z ${String(h.z0)}`).toBe(true);
      }
    }
  });

  it('carries the site’s street levels on past its east edge without a step', () => {
    for (const x of [-190, -81, -40, 0, 63, 162]) {
      expect(avenueRoadY(x, EAST_LINE_Z)).toBeCloseTo(roadY(x, EAST_LINE_Z), 9);
      expect(avenueWalkEastY(x, EAST_LINE_Z)).toBeCloseTo(walkEastY(x, EAST_LINE_Z), 9);
    }
  });
});

describe('what the layer draws', () => {
  it(`stays within ${String(MAX_TRIANGLES)} triangles and ${String(MAX_CALLS)} calls from the dearest places, as the traffic runs`, () => {
    // The ones that cost most of either, of every 4 m of the plaza and the avenue sixteen ways round, every 2 m near those, and the air round the site.
    const views = [
      ...([[142, 24, 157.5], [146, 24, 157.5], [132, 24, 157.5], [148, 28, 157.5], [140, 27, 180], [124, 20, 157.5], [-40, 3, 135], [-34, 3, 135], [-36, 4, 157.5], [-32, 8, 180], [-32, 12, 180], [32, 12, 337.5], [-104, 16, 22.5]] as const).map(([x, z, turn]) => walker(x, z, turn)),
      ...Array.from({ length: 8 }, (_, k) => camera(new Vector3(420 * Math.cos((k * Math.PI) / 4), 330, 420 * Math.sin((k * Math.PI) / 4)), new Vector3(0, 0, -60), 45)),
      camera(new Vector3(-9, 545, -105), new Vector3(-9, 0, -106), 45),
      // The plaza as a visitor finds it, and the grove's middle.
      camera(new Vector3(0, 1.7, 25), new Vector3(0, 6, 0)), camera(new Vector3(66, 1.7, 20), new Vector3(57, 2.2, 11)),
    ];
    const avenue = new Avenue(new SectionCut(), grown);
    const over: string[] = [];
    let [most, calls] = [0, 0];
    for (const seconds of [0, 21, 28, 77, 126]) {
      avenue.animate(seconds);
      views.forEach((view, k) => {
        const list = drawn(avenue, view);
        const triangles = list.reduce((sum, m) => sum + trianglesOf(m), 0);
        [most, calls] = [Math.max(most, triangles), Math.max(calls, list.length)];
        if (triangles > MAX_TRIANGLES || list.length > MAX_CALLS) over.push(`view ${String(k)} at ${String(seconds)} s: ${String(Math.round(triangles))} triangles, ${String(list.length)} calls`);
      });
    }
    expect(over).toEqual([]);
    // The places above are still the dear ones.
    expect(most).toBeGreaterThan(0.85 * MAX_TRIANGLES);
    expect(calls).toBeGreaterThan(0.85 * MAX_CALLS);
  });

  it('is nothing at all in a room without a window, and at a window only what that window faces', () => {
    const avenue = new Avenue(new SectionCut(), grown);
    // The main floor behind the Great Hall's west wall, and the balcony's middle window over the doors.
    const [room, window] = [walker(-60, -60, 0, 5.7), walker(0, -4.5, 90, 12.6)];
    expect(indoors(-60, 5.7, -60) && outlook(-60, 5.7, -60) === 0).toBe(true);
    expect(drawn(avenue, room)).toEqual([]);
    expect(avenue.animate(3)).toBe(false);
    expect(names(drawn(avenue, window))).toContain('houses');
    expect(avenue.animate(4)).toBe(true);
    // Turned round, the same visitor sees the hall alone.
    expect(drawn(avenue, walker(0, -4.5, 270, 12.6)).filter((m) => m.name.startsWith('grove') || m.name.startsWith('allee') || m.name.startsWith('cars-') && m.name !== 'cars-shade')).toEqual([]);
  });

  it('leaves the ground and the model’s own trees in a section, without the city, the street and the trees outside the model', () => {
    const cut = new SectionCut();
    const avenue = new Avenue(cut, grown);
    const park = new Timeline([parkTreesStep]);
    new Scene().add(park.root, avenue);
    const floors = new FloorMode(cut, () => new FloorView(park.steps, (i) => park.restingPieces(i)));
    const view = camera(new Vector3(-9, 200, 60), new Vector3(-9, 0, -20), 45);
    // Link once, as the page does. Updating LEAVES alone cannot bring back a crown whose shader took a constant.
    expect(park.materials.has(siteMaterials.crownPark)).toBe(true);
    const shader = { ...ShaderLib.standard, uniforms: {} } as WebGLProgramParametersWithUniforms;
    siteMaterials.crownPark.onBeforeCompile(shader, noRenderer);
    const massFar = shader.uniforms['massFar'];
    expect(massFar).toBe(LEAVES.parkFar);
    expect(shader.uniforms['leavesShown']).toBe(LEAVES.shown);
    const whole = names(drawn(avenue, view, cut.enabled));
    expect(massFar?.value).toBe(0);
    for (const name of ['land', 'houses', 'far-trees', 'cars-shade']) expect(whole).toContain(name);
    cut.set(true, 24);
    const left = drawn(avenue, view, cut.enabled);
    // Where the cards fade out, the model's own park trees need their crowns back.
    expect(massFar?.value).toBe(1);
    expect(LEAVES.shown.value).toBe(1);
    expect(names(left)).toContain('land');
    expect(names(left).filter((n) => /^(houses|water-tanks|far-|cars-|signal|street-stems|ring-stems|lawn)/.test(n))).toEqual([]);
    GROVE_PLANES.forEach((_, k) => {
      const crowns = left.filter((m) => m.name.startsWith(`grove-planes-${String(k)}#`)).reduce((sum, m) => sum + instances(m), 0);
      expect(crowns, `planes of shape ${String(k)}`).toBeGreaterThan(0);
      expect(crowns, `planes of shape ${String(k)}`).toBeLessThanOrEqual(GROVE_PLANTS.filter((p) => p.shape === k).length);
    });
    cut.set(false, 24);
    drawn(avenue, view, cut.enabled);
    expect(massFar?.value).toBe(0);

    // The roof garden's cut clears every park crown. All restores the far trees and the uncut view.
    const roof = floorById('roof-garden');
    if (!roof) throw new Error('Missing roof garden floor');
    floors.show(roof);
    expect(floors.hidden).toBe(0);
    expect(names(drawn(avenue, view, cut.enabled))).not.toContain('far-trees');
    expect(massFar?.value).toBe(1);
    floors.show(null);
    expect(names(drawn(avenue, view, cut.enabled))).toContain('far-trees');
    expect(massFar?.value).toBe(0);
  });

  it('clips the Cantor leaves with the roof without trimming the plaza trees', () => {
    const cut = new SectionCut();
    const avenue = new Avenue(cut, grown);
    const roof = new Set<Material>(), plaza = new Set<Material>();
    avenue.traverse((o) => {
      if (!isMesh(o)) return;
      const bucket = o.name.startsWith('cantor-trees-') ? roof : o.name.startsWith('grove-planes-') ? plaza : null;
      if (bucket) for (const m of Array.isArray(o.material) ? o.material : [o.material]) bucket.add(m);
    });
    expect(roof.size).toBe(1);
    expect(plaza.size).toBe(1);
    cut.set(true, 24);
    for (const m of roof) {
      expect(m.clippingPlanes?.[0]).toBe(cut.plane);
      expect(m.clippingPlanes?.[0]?.constant).toBe(24);
      expect(m.clipShadows).toBe(true);
    }
    for (const m of plaza) expect(m.clippingPlanes).toBeNull();
    cut.set(false, 24);
    for (const m of roof) expect(m.clippingPlanes?.[0]?.constant).toBeGreaterThan(1000);
  });

  it('throws the far curb’s shade wherever the visitor is, and draws none of it in the picture', () => {
    // The sun's maps are drawn once: from the scene as it is then, even if the visit starts in a room without a window.
    const avenue = new Avenue(new SectionCut(), grown);
    const casting = (cut: boolean): Mesh[] => {
      drawn(avenue, walker(-60, -60, 0, 5.7), cut);
      const out: Mesh[] = [];
      avenue.traverseVisible((o) => {
        if (isMesh(o) && o.castShadow) out.push(o);
      });
      return out;
    };
    const casters = casting(false);
    expect(names(casters).sort()).toEqual(['far-curb-shade', 'needle-shade', ...GROVE_PLANES.map((_, k) => `street-crowns-${String(k)}-shade`), 'street-stems-shade']);
    for (const mesh of casters) {
      expect(instances(mesh), mesh.name).toBe(0);
      (mesh.onBeforeShadow as () => void)();
      expect(instances(mesh), mesh.name).toBeGreaterThan(0);
      expect(trianglesOf(mesh), mesh.name).toBeGreaterThan(0);
      (mesh.onAfterShadow as () => void)();
      expect(instances(mesh), mesh.name).toBe(0);
    }
    expect(casting(true)).toEqual([]);
  });

  it('takes a crown’s leaves off with the model’s own crown, as a floor’s plan does', () => {
    const [avenue, scene, model] = [new Avenue(new SectionCut(), grown), new Scene(), new Timeline(plaza2014Steps)];
    scene.add(model.root, avenue);
    const view = camera(new Vector3(-9, 200, 60), new Vector3(-9, 0, -20), 45);
    const planes = (): string[] => names(drawn(avenue, view, true)).filter((n) => n.startsWith('grove-planes-0'));
    expect(planes().length).toBeGreaterThan(0);
    let taken = 0;
    model.root.traverse((o) => {
      if (!isMesh(o) || o.geometry !== GROVE_PLANES[0]?.mass) return;
      o.layers.mask = 0;
      taken += 1;
    });
    expect(taken).toBe(1);
    expect(planes()).toEqual([]);
    expect(names(drawn(avenue, view, true)).some((n) => n.startsWith('grove-planes-1'))).toBe(true);
  });
});

describe('the layer’s clock', () => {
  /** Where every car and lamp stands. */
  const standing = (avenue: Avenue): number[] => {
    const list = drawn(avenue, walker(0, 47, 180));
    return list.filter((m) => m.name.startsWith('cars-')).flatMap((m) => [instances(m), ...(m instanceof InstancedMesh ? Array.from(m.instanceMatrix.array.slice(0, 16 * m.count)) : [])]);
  };

  it('asks for a new picture only when its time changes and what moves could be in sight', () => {
    const avenue = new Avenue(new SectionCut(), grown);
    drawn(avenue, walker(0, 47, 200));
    expect(avenue.animate(0)).toBe(false);
    expect(avenue.animate(0.5)).toBe(true);
    // A held clock.
    expect(avenue.animate(0.5)).toBe(false);
    // High over the park, looking away from the museum: nothing out there moves enough to show.
    drawn(avenue, camera(new Vector3(0, 300, -260), new Vector3(0, 0, -800), 45));
    expect(avenue.animate(1)).toBe(false);
  });

  it('shows the same at the same second however it got there, and begins again at 0', () => {
    const [straight, steps] = [new Avenue(new SectionCut(), grown), new Avenue(new SectionCut(), grown)];
    const first = standing(straight);
    expect(first.length).toBeGreaterThan(16 * 10);
    straight.animate(21.3);
    for (let k = 1; k <= 21.3 * 60; k += 1) steps.animate(k / 60);
    steps.animate(21.3);
    const later = standing(straight);
    expect(later).not.toEqual(first);
    expect(standing(steps)).toEqual(later);
    straight.animate(0);
    expect(standing(straight)).toEqual(first);
    straight.animate(21.3);
    expect(standing(straight)).toEqual(later);
  });
});
