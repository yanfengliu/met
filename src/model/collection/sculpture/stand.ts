/** Pedestals for the individual carvings. Profiles, clipping of the corners and
 * reading angles are estimates from the court photographs. The top remains the
 * original bearing plane and all profiles stay inside the catalogue's walk box. */
import { BufferAttribute, BufferGeometry, CanvasTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RedFormat } from 'three';
import type { Material, Matrix4 } from 'three';
import { surfaced } from '../../finishes.js';
import type { PlaceholderEntry, Size } from '../types.js';
import { SHADOW_SIDE, shadowOf } from './contact.js';
import { Out } from './out.js';
import type { V3 } from './vec.js';

interface Stand { geometry: BufferGeometry; material: MeshStandardMaterial }
const stands = new Map<number, Stand>();
const materials = new WeakSet<Material>();
export const isStand = (m: Material): boolean => materials.has(m);

/** A closed profile of planar mitred faces. Cutting the corners even on a rectangular
 * pedestal leaves edges for the light to follow. */
function body(out: Out, entry: PlaceholderEntry, base: Size): void {
  const { w, d, h } = base;
  const cut = entry.id === 11952 ? .28 : entry.id === 11951 ? .11 : .0035;
  const profile: readonly (readonly [number, number])[] = entry.display === 'vitrine'
    ? [[0, .06], [.048, .06], [.05, .024], [h - .041, .024], [h - .038, .03], [h - .025, .03], [h - .02, 0], [h - .002, 0], [h, .002]]
    : [[0, .016], [.024, .016], [.028, 0], [.052, 0], [.066, .018], [.072, .036],
      [h - .066, .036], [h - .061, .028], [h - .053, .028], [h - .046, .012], [h - .038, 0], [h - .003, 0], [h, .004]];
  const rings = profile.map(([level, inset]) => {
    const x = w / 2 - inset, z = d / 2 - inset, c = Math.min(x, z) * 2 * cut;
    return [[x - c, z], [x, z - c], [x, -z + c], [x - c, -z],
      [-x + c, -z], [-x, -z + c], [-x, z - c], [-x + c, z]].map(([a = 0, b = 0]): V3 => [a / w, level / h, b / d]);
  });
  const end = rings.length - 1;
  out.polygon([...(rings[0] ?? [])].reverse());
  rings.forEach((ring, j) => {
    if (j === end) out.polygon(ring);
    else ring.forEach((a, i) => {
      const k = (i + 1) % ring.length;
      const b = ring[k], c = rings[j + 1]?.[k], d = rings[j + 1]?.[i];
      if (b && c && d) out.polygon([a, b, c, d]);
    });
  });
}

/** Shallow chamfered reading plaque on the front of the pedestal, in metres. The two
 * thin edges disappear into the stone. The only face that takes ink is the inclined one. */
function plaque(out: Out, { w, h, d }: Size, glass: boolean): void {
  const hw = .103 / w, height = .084;
  const y = (h - (glass ? .069 : .088)) / h;
  const top = .5 - (glass ? .021 : .033) / d;
  const lip = .5 - .002 / d, low = y - height / h;
  const back = top - .005 / d;
  const a: V3 = [-hw, low, lip], b: V3 = [hw, low, lip], c: V3 = [hw, y, top], f: V3 = [-hw, y, top];
  const ax: V3 = [-hw, low, back], bx: V3 = [hw, low, back], cx: V3 = [hw, y, back], fx: V3 = [-hw, y, back];
  out.polygon([a, b, c, f]);
  out.polygon([ax, a, f, fx]);
  out.polygon([b, bx, cx, c]);
  out.polygon([ax, fx, cx, bx]);
  out.polygon([ax, bx, b, a]);
  out.polygon([f, c, cx, fx]);
}

function inscription(entry: PlaceholderEntry): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 418;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable for sculpture label');
  ctx.fillStyle = '#eee6d3';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#2c2924';
  ctx.font = '40px Arial, sans-serif';
  ctx.fillText(entry.maker, 48, 66, 928);
  ctx.font = 'bold 48px Georgia, serif';
  let y = 137, line = '';
  const write = (): void => { ctx.fillText(line, 48, y, 928); y += 51; };
  for (const word of entry.title.split(/\s+/u)) {
    if (line && ctx.measureText(line + ' ' + word).width > 920 && y <= 188) {
      write();
      line = '';
    }
    line = line ? line + ' ' + word : word;
  }
  write();
  ctx.font = '38px Arial, sans-serif';
  ctx.fillText(entry.date, 48, y + 2, 928);
  ctx.fillText(entry.medium, 48, y + 48, 928);
  ctx.font = '34px Arial, sans-serif';
  ctx.fillText(entry.accession, 48, 385, 928);
  const t = new CanvasTexture(canvas);
  t.anisotropy = 8;
  return t;
}

function surface(entry: PlaceholderEntry, base: Size, form: BufferGeometry, card: boolean): MeshStandardMaterial {
  const court = entry.space === 'engelhard-court', glass = entry.display === 'vitrine';
  const material = surfaced(new MeshStandardMaterial({
    color: court ? entry.id === 11952 ? 0xc2afa4 : 0xb7b0a7 : 0xd3cfc6,
    roughness: glass ? .8 : .69,
    name: 'sculpture-stand',
  }), court ? 'granite' : 'plaster');
  const texture = new DataTexture(shadowOf(form, entry.size, base), SHADOW_SIDE, SHADOW_SIDE, RedFormat);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  const finish = material.onBeforeCompile.bind(material);
  let label: CanvasTexture | undefined;
  material.customProgramCacheKey = () => 'met-sculpture-stand';
  material.onBeforeCompile = (shader, renderer) => {
    finish(shader, renderer);
    shader.uniforms['castShadowTile'] = { value: texture };
    shader.uniforms['readingLabel'] = { value: card ? (label ??= inscription(entry)) : texture };
    const vary = 'varying vec3 standPoint; varying vec2 cardAddress;\n';
    shader.vertexShader = vary + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      standPoint = position;
      cardAddress = uv;`);
    shader.fragmentShader = vary + 'uniform sampler2D castShadowTile; uniform sampler2D readingLabel;\n' + shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', `
        if (standPoint.y > .99999 && vBuildingNormal.y > .99) {
          diffuseColor.rgb *= texture(castShadowTile, standPoint.xz + .5).r;
        } else if (cardAddress.x >= .9999) {
          vec3 printed = texture(readingLabel, cardAddress - vec2(1., 0.)).rgb;
          diffuseColor.rgb = printed * printed;
        } else {
          diffuseColor.rgb *= (.71 + .29 * standPoint.y) * mix(.53, 1., smoothstep(.02, .091, standPoint.y));
        }
        #include <roughnessmap_fragment>`);
  };
  materials.add(material);
  return material;
}

export function standOf(entry: PlaceholderEntry, form: BufferGeometry, m: Matrix4): Stand {
  const found = stands.get(entry.id);
  if (found) return found;
  const size = (i: number): number => Math.hypot(...m.elements.slice(i, i + 3));
  const base = { w: size(0), h: size(4), d: size(8) };
  const out = new Out('stone');
  body(out, entry, base);
  const first = out.vertexCount;
  const card = entry.id !== 11477 && entry.id !== 12547;
  if (card) plaque(out, base, entry.display === 'vitrine');
  const uv = new Float32Array(out.vertexCount * 2);
  if (card) uv.set([1, 0, 2, 0, 2, 1, 1, 1], first * 2);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(Float32Array.from(out.pos), 3));
  g.setAttribute('normal', new BufferAttribute(Float32Array.from(out.nor), 3));
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  g.setIndex(out.idx);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  const stand = { geometry: g, material: surface(entry, base, form, card) };
  stands.set(entry.id, stand);
  return stand;
}
