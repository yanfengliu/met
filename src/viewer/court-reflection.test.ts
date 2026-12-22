/** A mirror should see the court's lit instances and the park beyond the
 * curtain wall without moving anything in the original display or model. */
import { BoxGeometry, Color, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshStandardMaterial, PointLight, Scene } from 'three';
import { expect, it } from 'vitest';
import { CourtReflection } from './court-reflection.js';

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
