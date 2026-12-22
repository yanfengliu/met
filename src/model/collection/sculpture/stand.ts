/** Pedestals for the individual carvings. Profiles, clipping of the corners and
 * reading angles are estimates from the court photographs. The top remains the
 * original bearing plane and all profiles stay inside the catalogue's walk box. */
import { BufferAttribute, BufferGeometry, CanvasTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RedFormat } from 'three';
import type { Material, Matrix4 } from 'three';
import { surfaced } from '../../finishes.js';
import { COURT_WATER, DUCK_BASE, FROG_BASE, POOL_CAP_LIP } from '../../roche-north/plan.js';
import type { PlaceholderEntry, Size } from '../types.js';
import { centre, loft, turn } from './carve.js';
import { SHADOW_SIDE, shadowOf } from './contact.js';
import { installedSize, offsetOf, standAngle } from './installation.js';
import { nydiaBase, nydiaStone } from './nydia-stand.js';
import { Out } from './out.js';
import { sculptureShadow } from './shadow-filter.js';
import { plinthScript, plinthStone, saintGaudens } from './tablet.js';
import type { V3 } from './vec.js';

/** 'Base' dimensions in the collection records. The catalogue only takes elements
 * called 'Pedestal', as a base can also be part of the object. Here the support
 * is a separate block. All measures in metres, rounded to the millimetre. */
export function courtPedestal(id: number): Size | undefined {
  switch (id) {
    case 10105: return { h: .276, w: 2.8, d: 1.60 };
    case 12004: return { h: .5842 + .14605, w: .694, d: 1.006 };
    case 11476: return { h: .610, w: .838, d: .838 };
    case 11952: return { h: .765, w: .787, d: .787 };
    case 247173: return { h: .66, w: .765, d: .68 };
    case 251838: return { h: .72, w: 1, d: .66 };
    case 253373: return { h: .88, w: .78, d: .694 };
    case 251929: return { h: .54, w: .91, d: 1 };
    case 11951: return { h: .641, w: .813, d: .813 };
    default: return undefined;
  }
}

interface Stand { geometry: BufferGeometry; material: MeshStandardMaterial }
const stands = new Map<number, Stand>();
const materials = new WeakSet<Material>();
export const isStand = (m: Material): boolean => materials.has(m);

/** A closed profile of planar mitred faces. Cutting the corners even on a rectangular
 * pedestal leaves edges for the light to follow. */
function body(out: Out, entry: PlaceholderEntry, base: Size): void {
  const { w, d, h } = base;
  if (entry.id === 11476) {
    const r = w / 2;
    const profile = [[0, .018], [.029, .018], [.041, .002], [.063, 0], [.069, .003], [.077, .021],
      [h - .058, .021], [h - .052, .018], [h - .046, .017], [h - .043, .003], [h - .04, 0], [h - .004, 0], [h, .004]] as const;
    loft(out, profile.map(([y, cut]) => [0, y / h, 0, (r - cut) / w, (r - cut) / d]), [64, 64], undefined, undefined, 1);
    return;
  }
  if (entry.id === 12547 || entry.id === 11477) {
    // DSC06728. A projecting cap with a narrow shadow between the two
    // stones. The water and the transmitted light see the narrower shaft.
    const r = entry.id === FROG_BASE.id ? FROG_BASE.radius : DUCK_BASE.radius;
    const shaft = r - POOL_CAP_LIP;
    const steps = [[0, shaft], [h - .051, shaft], [h - .048, shaft - .003], [h - .046, shaft - .003],
      [h - .045, r - .003], [h - .042, r], [h - .005, r], [h - .001, r - .002], [h, r - .004]] as const;
    loft(out, steps.map(([y, radius]) => [0, y / h, 0, radius / w, radius / d]), [56, 56], undefined, undefined, 1);
    return;
  }
  const cut = entry.id === 11952 || entry.id === 11951 ? 1 - Math.SQRT1_2 : .0035;
  const profile: readonly (readonly [number, number])[] = entry.display === 'vitrine'
    ? [[0, .06], [.048, .06], [.05, .024], [h - .041, .024], [h - .038, .03], [h - .025, .03], [h - .02, 0], [h - .002, 0], [h, .002]]
    : [[0, .016], [.024, .016], [.028, 0], [.052, 0], [.066, .018], [.072, .036],
      [h - .066, .036], [h - .061, .028], [h - .053, .028], [h - .046, .012], [h - .038, 0], [h - .003, 0], [h, .004]];
  const barnard = [[0, .021], [.012, .021], [.016, .01], [h - .063, .01], [h - .06, .013],
    [h - .059, .02], [h - .052, .02], [h - .052, .003], [h - .049, 0], [h - .003, 0], [h, .003]] as const;
  const block = [[0, .019], [.015, .019], [.022, .002], [.025, 0], [h - .003, 0], [h, .003]] as const;
  const outline: readonly (readonly [number, number, number?])[] = entry.id === 12004 ? saintGaudens
    : entry.id === 11951 ? nydiaBase : entry.id === 10105 ? barnard : entry.space === 'greek-galleries' && entry.display === 'plinth' ? block : profile;
  const rings = outline.map(([level, inset, arris]) => {
    const x = w / 2 - inset, z = d / 2 - inset, c = arris ?? Math.min(x, z) * 2 * cut;
    const front = z - cardDepth(entry);
    return [[x - c, front], [x, front - c], [x, -z + c], [x - c, -z],
      [-x + c, -z], [-x, -z + c], [-x, front - c], [-x + c, front]].map(([a = 0, b = 0]): V3 => [a / w, level / h, b / d]);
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

/** The forward projection of the angled labels in the Greek gallery, within the walk box. */
function cardDepth(entry: PlaceholderEntry): number {
  return entry.id === 253373 || entry.id === 247173 ? .056 : entry.id === 251929 ? .061 : entry.id === 251838 ? .016 : 0;
}

/** Shallow chamfered reading plaque on the front of the pedestal, in metres. The two
 * thin edges disappear into the stone. The only face that takes ink is the inclined one. */
function plaque(out: Out, { w, h, d }: Size, entry: PlaceholderEntry): void {
  const tablet = entry.id === 12004, round = entry.id === 11476, glass = entry.display === 'vitrine';
  const edge = cardDepth(entry);
  const hw = (entry.id === 251838 ? .163 : edge ? .242 : .103) / w;
  const height = entry.id === 251838 ? .131 : edge ? .169 : .084;
  const y = (h - (edge ? .023 : tablet ? .269 : glass ? .069 : .088)) / h;
  const top = .5 - (edge ? edge - .002 : tablet ? .064 : entry.id === 10105 ? .006 : entry.id === 11951 ? .044 : glass ? .021 : round ? .016 : .033) / d;
  const lip = .5 - (tablet ? .043 : .002) / d, low = y - height / h;
  const back = top - (round ? .023 : .005) / d;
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

// Porous pale stone darkens above the water. A broad greenish band
// at the wet edge, broken by fine vertical traces below the overhang.
const poolStone = /* glsl */ `
  vec2 path = vec2(vBuildingPosition.x + vBuildingPosition.z, vBuildingPosition.y);
  vec4 dampGrain = texture(finishGrain, path * vec2(1.82, .25));
  float waterline = vBuildingPosition.y - ${COURT_WATER.toFixed(3)};
  float dry = smoothstep(.002, .066, waterline - .027 * (dampGrain.r - .5));
  float underCap = smoothstep(.88, .916, standPoint.y) * (1. - smoothstep(.917, .927, standPoint.y));
  diffuseColor.rgb *= mix(vec3(.52, .57, .52), vec3(1.), dry);
  diffuseColor.rgb *= (1. + .18 * (dampGrain.g - .5)) * (1. - .53 * underCap);
`;

function surface(entry: PlaceholderEntry, base: Size, form: BufferGeometry, card: boolean): MeshStandardMaterial {
  const court = entry.space === 'engelhard-court', glass = entry.display === 'vitrine';
  const pool = entry.id === DUCK_BASE.id || entry.id === FROG_BASE.id;
  const material = surfaced(new MeshStandardMaterial({
    color: entry.id === 251929 || entry.id === 247173 ? 0x504f4b : entry.id === 253373 ? 0x878782 : court ? entry.id === 11952 ? 0xc2afa4 : entry.id === 10105 ? 0x99968b : 0xb7b0a7 : 0xd3cfc6,
    roughness: pool ? .54 : glass ? .8 : .69,
    name: 'sculpture-stand',
  }), pool ? 'plaster' : court ? 'granite' : 'plaster');
  if (pool) material.color.set(0xb9b6a4);
  const footprint = shadowOf(form, installedSize(entry.id, entry.size), base, offsetOf(entry.id), standAngle(entry.id));
  const texture = new DataTexture(footprint, SHADOW_SIDE, SHADOW_SIDE, RedFormat);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  const finish = material.onBeforeCompile.bind(material);
  let label: CanvasTexture | undefined;
  let tablet: CanvasTexture | undefined;
  const poem = entry.id === 12004, nydia = entry.id === 11951;
  material.customProgramCacheKey = () => pool ? 'met-sculpture-pool' : poem ? 'met-sculpture-tablet' : nydia ? 'met-sculpture-nydia' : 'met-sculpture-stand';
  material.onBeforeCompile = (shader, renderer) => {
    finish(shader, renderer);
    sculptureShadow(shader);
    shader.uniforms['castShadowTile'] = { value: texture };
    shader.uniforms['readingLabel'] = { value: card ? (label ??= inscription(entry)) : texture };
    if (poem) shader.uniforms['verse'] = { value: tablet ??= plinthScript() };
    const vary = 'varying vec3 standPoint; varying vec2 cardAddress;\n';
    shader.vertexShader = vary + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      standPoint = position;
      cardAddress = uv;`);
    shader.fragmentShader = vary + (poem ? 'uniform sampler2D verse;\n' : '') +
      'uniform sampler2D castShadowTile; uniform sampler2D readingLabel;\n' + shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', `
        ${pool ? poolStone : poem ? plinthStone : nydia ? nydiaStone : ''}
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
  if (card) plaque(out, base, entry);
  // The octagonal supports present a corner to the viewer. The
  // card sits on the face to its left. Keep the cap within its walk box.
  if (entry.id === 11952 || entry.id === 11951) {
    out.transform(0, turn(-22.5), centre);
    const c = Math.cos(Math.PI / 8);
    for (let i = 0; i < out.pos.length; i += 3) {
      out.pos[i] = (out.pos[i] ?? 0) * c;
      out.pos[i + 2] = (out.pos[i + 2] ?? 0) * c;
      const x = out.nor[i] ?? 0, y = c * (out.nor[i + 1] ?? 0), z = out.nor[i + 2] ?? 0;
      const length = Math.hypot(x, y, z);
      out.nor[i] = x / length;
      out.nor[i + 1] = y / length;
      out.nor[i + 2] = z / length;
    }
  }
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
