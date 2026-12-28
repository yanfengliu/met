/** Pedestals for the individual carvings. Profiles, clipping of the corners and
 * reading angles are estimates from the court photographs. The top remains the
 * original bearing plane and all profiles stay inside the catalogue's walk box. */
import { BufferAttribute, BufferGeometry, DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RedFormat } from 'three';
import type { Material, Matrix4 } from 'three';
import { standFinish } from '../../finishes.js';
import { COURT_WATER, DUCK_BASE, FROG_BASE, POOL_CAP_LIP } from '../../roche-north/plan.js';
import { texelsOf } from '../../prepared.js';
import { textureUniform } from '../../texture-uniform.js';
import type { PlaceholderEntry, Size } from '../types.js';
import { centre, loft, turn } from './carve.js';
import { footing, SHADOW_SIDE, shadowOf } from './contact.js';
import type { Footing } from './contact.js';
import { drums, hamiltonBlock, hamiltonStone } from './hamilton-stand.js';
import { beside, inscription, isWallCard } from './inscription.js';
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
    case 10912: return { h: .608, w: 1.58, d: .847 };
    case 10909: return { h: .618, w: 2.673, d: .941 };
    case 10105: return { h: .276, w: 2.8, d: 1.60 };
    case 12004: return { h: .5842 + .14605, w: .694, d: 1.006 };
    case 11476: return { h: .610, w: .838, d: .838 };
    case 11952: return { h: .765, w: .787, d: .787 };
    case 247004: return { h: .667, w: .75, d: .735 };
    case 250556: return { h: .95, w: .51, d: .50 };
    case 247173: return { h: .66, w: .765, d: .68 };
    case 251838: return { h: .72, w: 1, d: .66 };
    case 253373: return { h: .88, w: .78, d: .694 };
    case 856959: return { h: 1.06, w: 1.05, d: 1.028 };
    case 251929: return { h: .82, w: .91, d: 1 };
    case 11951: return { h: .641, w: .813, d: .813 };
    default: return undefined;
  }
}

interface Stand { geometry: BufferGeometry; material: MeshStandardMaterial }
const stands = new Map<number, Stand>();
const materials = new WeakSet<Material>();
const footings = new Map<string, Footing>();
/** What each stand's shadow is drawn from, by the name it is asked for (../../prepared.ts). */
export const standShadows = (): ReadonlyMap<string, Footing> => footings;

function shadowTile(name: string, on: Footing): DataTexture {
  const texture = new DataTexture(texelsOf(name, () => shadowOf(on)), SHADOW_SIDE, SHADOW_SIDE, RedFormat);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export const isStand = (m: Material): boolean => materials.has(m) || isWallCard(m);

/** A closed profile of planar mitred faces. Cutting the corners even on a rectangular
 * pedestal leaves edges for the light to follow. */
function body(out: Out, entry: PlaceholderEntry, base: Size): void {
  const { w, d, h } = base;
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
  const cut = entry.id === 11952 || entry.id === 11951 || entry.id === 11476 ? 1 - Math.SQRT1_2 : .0035;
  const profile: readonly (readonly [number, number])[] = entry.display === 'vitrine'
    ? [[0, .06], [.048, .06], [.05, .024], [h - .041, .024], [h - .038, .03], [h - .025, .03], [h - .02, 0], [h - .002, 0], [h, .002]]
    : [[0, .016], [.024, .016], [.028, 0], [.052, 0], [.066, .018], [.072, .036],
      [h - .066, .036], [h - .061, .028], [h - .053, .028], [h - .046, .012], [h - .038, 0], [h - .003, 0], [h, .004]];
  const barnard = [[0, .021], [.012, .021], [.016, .01], [h - .063, .01], [h - .06, .013],
    [h - .059, .02], [h - .052, .02], [h - .052, .003], [h - .049, 0], [h - .003, 0], [h, .003]] as const;
  // French's two wall monuments rest on simple steps with a low projecting toe.
  const memorial = [[0, .004], [.005, 0], [.106, 0], [.11, .006], [.11, .032], [.113, .034],
    [h - .005, .034], [h, .038]] as const;
  const block = [[0, .019], [.015, .019], [.022, .002], [.025, 0], [h - .003, 0], [h, .003]] as const;
  // The dark post supports a narrower, warm stone block at 03.12.17.
  // Its projecting front ledge carries the card.
  const twoStones = [[0, .012], [.012, .012], [.016, 0], [.482, 0], [.485, .003],
    [.485, .053], [.489, .05], [h - .002, .05], [h, .052]] as const;
  const outline: readonly (readonly [number, number, number?])[] = entry.id === 12004 ? saintGaudens
    : beside(entry.id) !== undefined ? memorial
    : entry.id === 247004 ? twoStones
    : entry.id === 856959 ? hamiltonBlock
    : entry.id === 11951 ? nydiaBase : entry.id === 10105 ? barnard : entry.space === 'greek-galleries' && entry.display === 'plinth' ? block : profile;
  const rings = outline.map(([level, inset, arris]) => {
    const x = w / 2 - inset, z = d / 2 - inset - (entry.id === 247004 && inset >= .05 ? .0425 : 0);
    const c = arris ?? Math.min(x, z) * 2 * cut;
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
  if (entry.id === 247004) return 0;
  if (entry.id === 253373 || entry.id === 247173) return .056;
  if (entry.id === 251929) return .061;
  if (entry.id === 251838) return .016;
  // Straight blocks are flush. Reserve the thickness of the projecting
  // tablet before shaping the front of the post and its narrow toe.
  return entry.space === 'greek-galleries' && entry.display === 'plinth' && entry.id !== 856959 ? .028 : 0;
}

/** Shallow chamfered reading plaque on the front of the pedestal, in metres. The two
 * thin edges disappear into the stone. The only face that takes ink is the inclined one. */
function plaque(out: Out, { w, h, d }: Size, entry: PlaceholderEntry): void {
  const tablet = entry.id === 12004, glass = entry.display === 'vitrine';
  const edge = cardDepth(entry), label = entry.id === 856959;
  const ledge = entry.id === 247004;
  const narrow = edge > 0 && w < .60;
  const hw = (ledge ? .105 : narrow ? .139 : label ? .111 : entry.id === 251838 ? .163 : edge ? .242 : .103) / w;
  const height = ledge ? .168 : narrow ? .106 : label ? .058 : entry.id === 251838 ? .131 : edge ? .169 : .084;
  const dx = label ? .329 / w : 0;
  const y = ledge ? .652 / h : label ? .818 / h : (h - (narrow ? .046 : edge ? .023 : tablet ? .269 : glass ? .069 : .088)) / h;
  const top = ledge ? .278 / d : label ? .330 / d : .5 - (edge ? edge - .002 : tablet ? .064 : entry.id === 10105 ? .006 : entry.id === 11951 ? .044 : glass ? .021 : .033) / d;
  const lip = label ? .441 / d : .5 - (tablet ? .043 : .002) / d, low = y - height / h;
  const back = top - .005 / d;
  const a: V3 = [dx - hw, low, lip], b: V3 = [dx + hw, low, lip], c: V3 = [dx + hw, y, top], f: V3 = [dx - hw, y, top];
  const ax: V3 = [dx - hw, low, back], bx: V3 = [dx + hw, low, back], cx: V3 = [dx + hw, y, back], fx: V3 = [dx - hw, y, back];
  out.polygon([a, b, c, f]);
  out.polygon([ax, a, f, fx]);
  out.polygon([b, bx, cx, c]);
  out.polygon([ax, fx, cx, bx]);
  out.polygon([ax, bx, b, a]);
  out.polygon([f, c, cx, fx]);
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

// Both use the same grain, lighting and shadows. The choice is constant across a draw.
const carvedStone = /* glsl */ `
  if (inscribed) {
    ${plinthStone}
  } else {
    ${nydiaStone}
  }
`;

function surface(entry: PlaceholderEntry, base: Size, form: BufferGeometry, card: boolean): MeshStandardMaterial {
  const court = entry.space === 'engelhard-court', glass = entry.display === 'vitrine';
  const pool = entry.id === DUCK_BASE.id || entry.id === FROG_BASE.id;
  const poem = entry.id === 12004, nydia = entry.id === 11951, loan = entry.id === 856959;
  const material = new MeshStandardMaterial({
    color: entry.id === 250556 ? 0x53535b : entry.id === 251929 || entry.id === 247173 ? 0x504f4b : entry.id === 253373 ? 0x878782 : court ? entry.id === 11952 ? 0xc7bba1 : entry.id === 11476 ? 0xd1c5aa : entry.id === 10105 ? 0x99968b : 0xb7b0a7 : 0xd3cfc6,
    roughness: pool ? .54 : glass ? .8 : .69,
    name: 'sculpture-stand',
  });
  standFinish(material, court && !pool ? 'granite' : 'plaster');
  if (pool) material.color.set(0xb9b6a4);
  const name = 'stand-' + String(entry.id), on = footing(form, installedSize(entry.id, entry.size), base, offsetOf(entry.id), standAngle(entry.id));
  footings.set(name, on);
  const shadow = textureUniform(material, () => shadowTile(name, on));
  const finish = material.onBeforeCompile.bind(material);
  const label = textureUniform(material, () => card ? inscription(entry) : shadow.value);
  // Nydia needs a bound sampler for the shared program, but never reads the inscription.
  const tablet = poem ? textureUniform(material, plinthScript) : nydia ? shadow : null;
  material.customProgramCacheKey = () => pool ? 'met-sculpture-pool' : tablet ? 'met-sculpture-carved-stand' : loan ? 'met-sculpture-hamilton' : 'met-sculpture-stand';
  material.onBeforeCompile = (shader, renderer) => {
    finish(shader, renderer);
    sculptureShadow(shader);
    shader.uniforms['ledgeY'] = { value: entry.id === 247004 ? .485 / base.h : -1 };
    shader.uniforms['castShadowTile'] = shadow;
    shader.uniforms['readingLabel'] = label;
    if (tablet) {
      shader.uniforms['verse'] = tablet;
      shader.uniforms['inscribed'] = { value: poem };
    }
    const vary = 'varying vec3 standPoint; varying vec2 cardAddress;\n';
    shader.vertexShader = vary + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      standPoint = position;
      cardAddress = uv;`);
    shader.fragmentShader = vary + (tablet ? 'uniform bool inscribed; uniform sampler2D verse;\n' : '') +
      'uniform float ledgeY; uniform sampler2D castShadowTile; uniform sampler2D readingLabel;\n' + shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', `
        ${pool ? poolStone : tablet ? carvedStone : loan ? hamiltonStone : ''}
        if (ledgeY > 0.) {
          float lower = 1. - smoothstep(ledgeY, ledgeY + .004, standPoint.y);
          diffuseColor.rgb *= mix(vec3(1., .93, .86), vec3(.075, .077, .087), lower);
          diffuseColor.rgb *= .6 + .4 * smoothstep(.0, .04, abs(standPoint.y - ledgeY));
        }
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
  if (entry.id === 856959) drums(out, base);
  const first = out.vertexCount;
  const card = beside(entry.id) === undefined && entry.id !== 11477 && entry.id !== 12547;
  if (card) plaque(out, base, entry);
  // The octagonal supports present a corner to the viewer. The
  // card sits on the face to its left. Keep the cap within its walk box.
  if (entry.id === 11952 || entry.id === 11951 || entry.id === 11476) {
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
