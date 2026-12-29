/** A mirror should see the court's lit instances and the park beyond the
 * curtain wall without moving anything in the original display or model. */
import { Box3, BoxGeometry, Color, DynamicDrawUsage, Frustum, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshStandardMaterial, PerspectiveCamera, PointLight, Scene } from 'three';
import type { WebGLRenderer } from 'three';
import { expect, it } from 'vitest';
import { CourtReflection } from './court-reflection.js';
import { reflectedView } from './pool-light.js';

function batch(xs: readonly number[]): InstancedMesh {
  const geometry = new BoxGeometry();
  geometry.computeBoundingBox();
  const mesh = new InstancedMesh(geometry, new MeshStandardMaterial(), xs.length);
  xs.forEach((x, i) => {
    mesh.setMatrixAt(i, new Matrix4().makeTranslation(x, 6, -115));
    mesh.setColorAt(i, new Color().setRGB(.5, .25 * i, .75));
  });
  mesh.computeBoundingBox();
  return mesh;
}

it('clips separated instances, retaining live masks, colours, a light and the park', () => {
  const scene = new Scene();
  const model = new Group(), room = new Group(), trees = new Group();
  model.name = 'model';
  trees.name = 'site-park';
  const lamp = new PointLight();
  const source = batch([-80, 83, 120, 62]);
  source.receiveShadow = true;
  source.renderOrder = 6;
  const other = batch([-138, -129]);
  const tree = batch([-154]);
  trees.add(tree);
  room.add(source, lamp, other);
  scene.add(model);
  model.add(room, trees);
  const camera = new CourtReflection(scene);
  const mirror = camera.drawList();
  const result = mirror.children.find(c => c instanceof InstancedMesh);
  if (!(result instanceof InstancedMesh)) throw new Error('No reflected sculptures');
  expect(result).not.toBe(source);
  expect(result.geometry).toBe(source.geometry);
  expect(result.material).toBe(source.material);
  expect(result.receiveShadow).toBe(true);
  expect(result.renderOrder).toBe(6);
  source.layers.disable(0);
  expect(result.layers.mask).toBe(source.layers.mask);
  expect(result.count).toBe(2);
  expect(source.count).toBe(4);
  for (const [i, slot] of [1, 3].entries()) {
    const a = new Matrix4(), b = new Matrix4();
    result.getMatrixAt(i, a);
    source.getMatrixAt(slot, b);
    expect(a.elements).toEqual(b.elements);
    const rgb = new Color();
    result.getColorAt(i, rgb);
    expect(rgb.toArray()).toEqual([.5, .25 * slot, .75]);
  }
  expect(mirror.getObjectById(lamp.id)).toBe(lamp);
  expect(mirror.getObjectById(tree.id)).toBe(tree);
  expect(mirror.getObjectById(other.id)).toBeUndefined();
  expect(lamp.parent).toBe(room);
  expect(source.parent).toBe(room);
  expect(tree.parent).toBe(trees);
  expect(trees.parent).toBe(model);
});

it('keeps all shadow casters for a full refresh and gives the complete display back even on a failed draw', () => {
  const scene = new Scene(), model = new Group(), room = new Group();
  model.name = 'model';
  const close = batch([83]), far = batch([-138]), movers = new Group(), floor = new Group();
  model.add(room);
  room.add(close, far);
  scene.add(model, movers);
  const mirror = new CourtReflection(scene);
  const camera = new PerspectiveCamera();
  const full = scene.children;
  const check = (pending: boolean, fail: boolean): void => {
    let draws = 0;
    const renderer = {
      render(view: Scene) {
        draws += 1;
        expect(view === scene).toBe(!pending);
        expect(view.children).toEqual([close, movers, floor]);
        expect(close.parent).toBe(room);
        expect(movers.parent).toBe(scene);
        expect(floor.parent).toBeNull();
        if (pending) {
          expect(scene.children).toBe(full);
          expect(scene.getObjectById(far.id)).toBe(far);
        }
        if (fail) throw new Error('interrupted reflection');
      },
    } as unknown as WebGLRenderer;
    const draw = (): void => { mirror.render(renderer, camera, pending, floor); };
    if (fail) expect(draw).toThrow('interrupted reflection');
    else draw();
    expect(draws).toBe(1);
    expect(scene.children).toBe(full);
    expect(scene.children).toEqual([model, movers]);
    expect(room.children).toEqual([close, far]);
  };
  check(true, false);
  check(false, true);
  check(false, false);
  check(true, true);
});

it('holds original fold slots and follows the streamed layer through insertion and eviction', () => {
  const scene = new Scene(), model = new Group(), room = new Group();
  model.name = 'model';
  scene.add(model);
  model.add(room);
  const source = batch([-50, 76]);
  source.geometry.setAttribute('foldSlot', new InstancedBufferAttribute(new Float32Array([3, 8]), 1));
  room.add(source);
  const reflection = new CourtReflection(scene);
  const live = new Group();
  scene.add(live);
  expect(reflection.drawList().children).toContain(source);
  expect(reflection.drawList().children).toContain(live);
  expect(live.parent).toBe(scene);
  scene.remove(live);
  expect(reflection.drawList().children).not.toContain(live);
  expect(source.parent).toBe(room);
});

it('rejects only fixed Hall boxes outside the reflected lens as the eye moves and keeps every shadow caster', () => {
  const scene = new Scene(), model = new Group(), room = new Group(), moving = new Group();
  model.name = 'model';
  scene.add(model, moving);
  model.add(room);
  const piece = (x: number, y = 6, height = 1): InstancedMesh => {
    const mesh = batch([x]);
    mesh.name = 'great-hall-arches#1';
    mesh.matrixAutoUpdate = false;
    mesh.setMatrixAt(0, new Matrix4().makeScale(1, height, 1).setPosition(x, y, -115));
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    room.add(mesh);
    return mesh;
  };
  const near = piece(0), tall = piece(12, 6, 24), below = piece(0, 4.45), edge = piece(0, 4.5);
  const live = piece(12), folded = piece(12), outside = piece(12), shifted = piece(12);
  live.instanceMatrix.setUsage(DynamicDrawUsage);
  folded.geometry.setAttribute('foldSlot', new InstancedBufferAttribute(new Float32Array([3]), 1));
  outside.name = 'another-room#0';
  shifted.matrix.makeTranslation(-12, 0, 0);
  scene.updateMatrixWorld();
  const bounds = new Box3().makeEmpty().expandByObject(room).expandByScalar(1);
  const list = new CourtReflection(scene, bounds, true, true);
  const eye = new PerspectiveCamera(45, 1, 0.1, 150), mirror = new PerspectiveCamera();
  eye.position.set(0, 6.6, -100);
  expect(reflectedView(eye, mirror, 5, 0.012)).toBe(true);
  const lens = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse));
  expect(lens.intersectsObject(tall)).toBe(true);
  expect(new CourtReflection(scene, bounds).drawList(mirror).children).toContain(tall);
  const retained = [live, folded, outside, shifted, moving];
  const renderer = {
    render(view: Scene) {
      expect(view.children).toEqual([near, edge, ...retained]);
      expect(scene.getObjectById(tall.id)).toBe(tall);
      expect(scene.getObjectById(below.id)).toBe(below);
    },
  } as unknown as WebGLRenderer;
  list.render(renderer, mirror, true);
  eye.position.x = 12;
  expect(reflectedView(eye, mirror, 5, 0.012)).toBe(true);
  expect(list.drawList(mirror).children).toEqual([tall, ...retained]);
  expect(tall.parent).toBe(room);
  expect(list.drawList().children).toContain(below);
});
