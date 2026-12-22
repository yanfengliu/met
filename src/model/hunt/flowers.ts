/**
 * The Great Hall's central urn and four pier arrangements (docs/research/interior-images.md #P1). The photograph shows spreading branches with pale flowers.
 * The season, petal colours and individual stems are illustrative. Each arrangement shares one material across its wood, foliage and blossoms.
 */
import { Color, Float32BufferAttribute, Vector3, type BufferGeometry } from 'three';

import { MeshBuilder, planeAxes } from '../lib/builder.js';
import { seededRandom, tubeInto } from '../lib/organic.js';

const BARK = new Color('#51382c');
const TWIG = new Color('#6c4c38');
const FOLIAGE = [new Color('#304632'), new Color('#52663b'), new Color('#839052')] as const;
const BLOSSOM = [new Color('#fff1dc'), new Color('#ffded3'), new Color('#f7b8bd'), new Color('#d57588')] as const;
const SPRAY = [new Color('#fff7da'), new Color('#fffdf2'), new Color('#ffcfa6'), new Color('#ffecdd')] as const;
const BUD = new Color('#ba546e');
const POLLEN = new Color('#d99b3c');
const UP = new Vector3(0, 1, 0);
const TURN = Math.PI * (3 - Math.sqrt(5));

function radial(angle: number, radius: number, y: number): Vector3 {
  return new Vector3(radius * Math.cos(angle), y, radius * Math.sin(angle));
}

/** Local origin at the gathered stems' cut ends. Width, height and depth bound the outermost petal or leaf in metres. */
export function bouquet(place: 'niche' | 'desk', width: number, height: number, depth: number): BufferGeometry {
  const desk = place === 'desk';
  const random = seededRandom(desk ? 1970 : 1902);
  const b = new MeshBuilder();
  const colours: number[] = [];
  function colour(c: Color): void {
    while (colours.length < b.vertexCount * 3) colours.push(c.r, c.g, c.b);
  }

  // Each folded leaf or petal has a ridge on either face. The two halves meet along the edges, closing the solid for the section cut.
  function blade(base: Vector3, tip: Vector3, face: Vector3, halfWidth: number, thickness: number, pigment: Color): void {
    const axis = tip.clone().sub(base).normalize();
    const side = face.clone().cross(axis).normalize();
    const normal = axis.clone().cross(side);
    const centre = base.clone().lerp(tip, 0.6);
    const left = centre.clone().addScaledVector(side, -halfWidth);
    const right = centre.clone().addScaledVector(side, halfWidth);
    for (const sign of [1, -1]) {
      const n = normal.clone().multiplyScalar(sign);
      const ridge = b.vertexAt(centre.clone().addScaledVector(n, thickness), n);
      const a = b.vertexAt(base, n.clone().addScaledVector(axis, -0.4));
      const c = b.vertexAt(tip, n.clone().addScaledVector(axis, 0.6));
      const l = b.vertexAt(left, n.clone().addScaledVector(side, -0.7));
      const r = b.vertexAt(right, n.clone().addScaledVector(side, 0.7));
      const near = sign > 0 ? l : r;
      const far = sign > 0 ? r : l;
      b.triangle(a, near, ridge);
      b.triangle(near, c, ridge);
      b.triangle(c, far, ridge);
      b.triangle(far, a, ridge);
    }
    colour(pigment);
  }

  function leaf(base: Vector3, angle: number, length: number, rise: number): void {
    const tip = base.clone().add(radial(angle, length, rise));
    const tint = FOLIAGE[Math.floor(random() * FOLIAGE.length)] ?? FOLIAGE[0];
    blade(base, tip, UP, length * 0.28, length * 0.065, tint);
  }

  function bloom(base: Vector3, angle: number, radius: number, tint: Color): void {
    // Tilt the flowers away from their branch so the cupped rim and the heart show from the floor and the balconies.
    const face = radial(angle, 1, random() - 0.25).normalize();
    const { u, v } = planeAxes(face);
    const phase = random() * 2 * Math.PI;
    for (let i = 0; i < 5; i++) {
      const a = phase + (2 * Math.PI * i) / 5;
      const tip = base.clone().addScaledVector(u, radius * Math.cos(a)).addScaledVector(v, radius * Math.sin(a));
      tip.addScaledVector(face, radius * (0.35 + 0.45 * random()));
      blade(base, tip, face, 0.54 * radius, 0.19 * radius, tint);
    }
    blade(base, base.clone().addScaledVector(face, 0.48 * radius), u, 0.25 * radius, 0.24 * radius, POLLEN);
  }

  const stems = desk ? 15 : 9;
  const forks = desk ? 6 : 4;
  for (let i = 0; i < stems; i++) {
    // Tall leaders in the middle, progressively shorter sprays reaching out around the urn.
    const angle = TURN * i + 0.35 * random();
    const spread = (i + 1) / stems;
    const reach = width * (0.06 + 0.33 * spread);
    const rise = height * (0.96 - (desk ? 0.59 : 0.44) * spread ** 2 - 0.12 * random());
    const root = radial(angle, 0.06 * spread, 0);
    const neck = radial(angle, 0.11 * spread, desk ? 0.27 : 0.22);
    const elbow = radial(angle + 0.6 * random() - 0.3, reach * 0.76, rise * 0.61);
    const tip = radial(angle, reach, rise);
    tubeInto(b, [root, neck, elbow, tip], desk ? [.016, .013, .009, .004] : [.019, .016, .012, .006], 4);
    colour(BARK);

    // A loose collar of larger leaves just above the rim, then smaller leaves and buds on the flowering wood.
    for (let j = 0; j < 3; j++) {
      const base = neck.clone().lerp(elbow, 0.08 * j);
      leaf(base, angle + 0.9 * j - 0.9, 0.22 + 0.12 * random(), 0.03 + 0.21 * random());
    }
    const petals = desk ? SPRAY : BLOSSOM;
    const tint = petals[Math.floor(random() * petals.length)] ?? petals[0];
    const size = desk ? 0.070 : 0.072;
    bloom(tip, angle, size * 0.8, tint);
    for (let j = 0; j < forks; j++) {
      const t = (j + 0.35 + 0.4 * random()) / forks;
      const start = t < 0.5 ? neck.clone().lerp(elbow, 2 * t) : elbow.clone().lerp(tip, 2 * t - 1);
      const direction = angle + j * TURN + random();
      const end = start.clone().add(radial(direction, 0.1 + 0.11 * random(), height * (0.04 + 0.11 * random())));
      tubeInto(b, [start, end], [0.009, 0.005], 3);
      colour(TWIG);
      leaf(start, direction + 0.8, 0.12 + 0.09 * random(), random() * 0.18);
      leaf(start.clone().lerp(end, 0.45), direction - 1.1, 0.1 + 0.08 * random(), random() * 0.14);
      if (desk) {
        // Clusters along the flowering twig. Fold seven small buds in the same
        // triangle allowance as a single five-petal flower, heart and large bud.
        for (let k = 0; k < 7; k++) {
          const bud = start.clone().lerp(end, .31 + .115 * k);
          const out = radial(direction + k * TURN, .026 + .039 * random(), .027 + .042 * random());
          blade(bud, bud.clone().add(out), UP, .024, .019, k % 2 ? tint : SPRAY[1]);
        }
      } else {
        const bud = start.clone().lerp(end, 0.72);
        blade(bud, bud.clone().add(radial(direction + 1.8, 0.05, 0.07)), UP, 0.028, 0.022, BUD);
        bloom(end, direction, size * (0.7 + 0.45 * random()), tint);
      }
    }
  }

  const geometry = b.build();
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
  // Fit about the urn axis, leaving the mouth centred and the flattened sprays clear of the back of each shallow recess.
  const box = geometry.boundingBox;
  if (box === null) throw new Error('The flower arrangement has no bounds.');
  geometry.scale(width / (2 * Math.max(-box.min.x, box.max.x)), height / box.max.y, depth / (2 * Math.max(-box.min.z, box.max.z)));
  return geometry;
}
