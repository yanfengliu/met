/**
 * What the detail layer's patterned material adds to its plain one (docs/design/spec.md, Page: Detail layer), for the forms of a patterned kind, whose
 * vertices carry a pattern (src/build/forms.ts `FormShape.pattern`). Each part was judged in the armour studio beside photographs of the objects at
 * native size (work unit 35).
 * - Etched bands: the pattern's along and across place a fragment in the ornament tile (src/model/collection/armour/ornament.ts), which code draws when
 *   the page loads. Steel is left bright on the figure and bitten darker on the ground, its tone laid over the light the plate gives back, so it reads
 *   in a bright reflection as in a dark one; gilt is gold on a darker gold. The bitten ground is rougher. As a pixel comes to span the ornament's
 *   strokes (`BAND_FADE`), the band fades to its ornament's means (src/model/collection/armour/roles.ts `BAND_MEAN`), the tone and bitten ground the
 *   far form draws a band in: a band too far for its strokes reads as their mean, never as specks of them, which the tile's own mipmaps leave while a
 *   pixel spans no more than a texel or two of them.
 * - Gilt figures strewn between the bands (tone 3), mail (tone 2) and flutes (tone 4 and up: ridges raised in the shading normal, hollows darker),
 *   each fading to its mean as it nears a pixel.
 * - Polished steel's reflection: the plate's share of the room weighed by where the mirrored ray points, and the light it gives back held under a
 *   shoulder, so that a bright reflection lights the steel without burning out the etching.
 * The tile's texture is made with the layer over an object of a patterned kind (./detail-layer.ts), empty: its bytes are drawn once, by the form
 * worker as the page starts (src/build/form-kinds.ts `PATTERN_TILE`), never on the page's thread, and `fillTile` gives them to it.
 */
import { ClampToEdgeWrapping, DataTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RedFormat, RepeatWrapping, UnsignedByteType } from 'three';

import { FIELD_BLOCK, ORNAMENT_ACROSS, ORNAMENT_ALONG, ORNAMENT_KINDS, SCALE_ARCH, SCALE_ETCHED, SCALE_LINE, SCALE_TONES } from '../model/collection/armour/ornament.js';
import { finishingLight, surroundingsLight } from '../model/collection/armour/metal-light.js';
import { BAND_FADES, BAND_MEAN, FIRST_KINDS } from '../model/collection/armour/roles.js';

/** The attribute a patterned form's pattern is drawn from: four floats a vertex. */
export const FORM_PATTERN = 'detailPattern';

export { SURROUNDINGS } from '../model/collection/armour/metal-light.js';

/**
 * How much of a band's width a pixel spans, along or across it, where a running ornament (kinds 0 to 3) begins to fade and where it is gone: its
 * strokes are 0.09 to 0.18 of a band width, the vine's scroll and the rosette's petals to its leaves (src/model/collection/armour/ornament.ts), so it
 * fades as a pixel comes to span them. Each kind fades by its own (src/model/collection/armour/roles.ts `BAND_FADES`), the running kinds by this.
 */
export const BAND_FADE = { from: 0.09, to: 0.18 } as const;

/** A value for each of the tile's kinds, as GLSL: its sum over two vec4s, the first for kinds 0 to 3, the second for 4 to 7, of which the tile holds six. */
const byKind = (values: readonly number[]): string => {
  if (values.length !== ORNAMENT_KINDS || BAND_FADES.length !== ORNAMENT_KINDS) throw new Error(`${String(values.length)} values for the tile's ${String(ORNAMENT_KINDS)} kinds.`);
  const four = (from: number): string => `vec4(${[0, 1, 2, 3].map((k) => (values[from + k] ?? 0).toFixed(3)).join(', ')})`;
  return `(dot(ofKind, ${four(0)}) + dot(ofKind2, ${four(4)}))`;
};
const meanOf = (of: (mean: (typeof BAND_MEAN)[number]) => number): string => byKind(BAND_MEAN.map(of));

/** The ornament tile's bytes, one a texel: ORNAMENT_ALONG wide and ORNAMENT_ACROSS tall for each of its kinds. */
export const TILE_BYTES = ORNAMENT_ALONG * ORNAMENT_KINDS * ORNAMENT_ACROSS;

/**
 * The ornament tile's texture, mipmapped and filtered anisotropically (8 at most; three.js holds it to the renderer's maximum), its bytes still to
 * come: until `fillTile` gives them, three.js uploads nothing of it, and the layer draws no form that samples it.
 */
export function patternTile(): DataTexture {
  const tile = new DataTexture(new Uint8Array(TILE_BYTES), ORNAMENT_ALONG, ORNAMENT_KINDS * ORNAMENT_ACROSS, RedFormat, UnsignedByteType);
  tile.name = 'detail-pattern-ornament';
  tile.wrapS = RepeatWrapping;
  tile.wrapT = ClampToEdgeWrapping;
  tile.magFilter = LinearFilter;
  tile.minFilter = LinearMipmapLinearFilter;
  tile.generateMipmaps = true;
  tile.anisotropy = 8;
  tile.colorSpace = NoColorSpace;
  tile.unpackAlignment = 1;
  return tile;
}

/** Gives the tile's texture its bytes, as the worker drew them, to upload when it is next drawn; refuses bytes of another size. */
export function fillTile(tile: DataTexture, bytes: Uint8Array): void {
  if (bytes.length !== TILE_BYTES) throw new Error(`the tile came with ${String(bytes.length)} bytes, not the ${String(TILE_BYTES)} its texture holds`);
  tile.image.data = bytes;
  tile.needsUpdate = true;
}

/** The vertex shader's additions: the pattern and the place in the form's own frame, in metres, which the strewn figures and the mail are drawn on. */
export const PATTERN_VERTEX_HEAD = /* glsl */ `attribute vec4 ${FORM_PATTERN};
varying vec4 vDetailPattern;
varying vec3 vDetailPlace;
`;
export const PATTERN_VERTEX = /* glsl */ `vDetailPattern = ${FORM_PATTERN};
vDetailPlace = position;`;

export const PATTERN_FRAGMENT_HEAD = /* glsl */ `uniform sampler2D detailOrnament;
uniform float detailSurroundings;
varying vec4 vDetailPattern;
varying vec3 vDetailPlace;
// A gilt figure where the surface passes within reach of a point of a lattice: a flower of five petals. p in metres, n the surface's normal.
float detailFigure(vec3 p, vec3 n, mat3 turn, float cell, float reach) {
  vec3 q = turn * p / cell;
  vec3 d = (q - floor(q + .5)) * cell;
  float r = length(d) / reach;
  vec3 m = turn * n;
  vec3 t1 = cross(m, vec3(.31, .77, .56));
  t1 /= max(length(t1), 1e-5);
  vec3 t2 = cross(m, t1);
  float petal = .5 + .5 * pow(abs(cos(2.5 * atan(dot(d, t2), dot(d, t1) + 1e-9))), .6);
  float soft = clamp(fwidth(r), .03, .25);
  return 1. - smoothstep(petal - soft, petal + soft, r);
}
// A periodic pulse's integral, the share of [0, t] where fract lies in [a, a + width], and the share of a box w wide centred on t: the exact box
// filter of the pulse (src/model/collection/armour/ornament.ts box).
float detailPulse(float t, float a, float width) {
  return floor(t) * width + clamp(fract(t) - a, 0., width);
}
float detailBox(float t, float w, float a, float width) {
  return (detailPulse(t + .5 * w, a, width) - detailPulse(t - .5 * w, a, width)) / w;
}
// Three values in [0, 1) from a cell of the field (Dave Hoskins's hash without sine), for its motif and its turning over along and across.
vec3 detailHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031, .103, .0973));
  q += dot(q, q.yxz + 33.33);
  return fract((q.xxy + q.yzz) * q.zyx);
}
// A tongue's relief, 0 to 1, from its arch to its end (ornament.ts tongue).
float detailTongue(float s, float etched, float r) {
  return sin(3.14159265 * clamp((fract(s) - etched) / (1. - etched), 0., 1.)) * (.4 + .6 * r);
}
// The scales (kinds 5 and 6), from the band's place (u along it, v across it, 0 to 1) and their slopes on screen (du, dv: x and y), never from
// texels, as ornament.ts scalesAt draws them into the tile for their means. x their tone, each edge box-filtered by its own width on screen,
// fading to \`mean\` as a pixel comes to span a tongue; yz the slope on screen of their relief (0 to 1 high), box-filtered, gone by then.
vec3 detailScales(float kind, float u, float v, vec2 du, vec2 dv, float mean) {
  float etched = kind < 5.5 ? ${SCALE_ETCHED[0].toFixed(3)} : ${SCALE_ETCHED[1].toFixed(3)};
  float x = 2. * v - 1.;
  float r = sqrt(max(1e-4, 1. - x * x));
  float s = u + ${SCALE_ARCH.toFixed(3)} * r;
  vec2 ds = du + ${SCALE_ARCH.toFixed(3)} * clamp(-2. * x / r, -6., 6.) * dv;
  float w = max(abs(ds.x) + abs(ds.y), 1e-5);
  float polished = detailBox(s, w, etched, 1. - etched);
  float line = detailBox(s, w, etched - ${SCALE_LINE.toFixed(3)}, ${(2 * SCALE_LINE).toFixed(3)});
  float tone = mix(mix(${SCALE_TONES.lunette.toFixed(3)}, ${SCALE_TONES.polished.toFixed(3)}, polished), ${SCALE_TONES.line.toFixed(3)}, line);
  float slope = (detailTongue(s + .5 * w, etched, r) - detailTongue(s - .5 * w, etched, r)) / w * (1. - smoothstep(.35, .7, w));
  return vec3(mix(tone, mean, smoothstep(${(BAND_FADES[5]?.from ?? 0.35).toFixed(3)}, ${(BAND_FADES[5]?.to ?? 0.8).toFixed(3)}, w)), slope * ds);
}
`;

/** After the colour: the bands, the strewn figures, the flutes' hollows and the mail; it sets the tone, ground and gilt the later parts read. */
export const PATTERN_COLOUR = /* glsl */ `
float etchGround = 0.;
float etchGilt = 0.;
float etchTone = 1.;
// How much rougher the bitten ground is than the bright steel: the field's (kind 4), rough and dark, more than the bands'.
float etchRough = .3;
{
  vec3 ax = dFdx(vDetailPlace), ay = dFdy(vDetailPlace);
  // The size of a pixel on the surface, in metres.
  float pitch = sqrt(max(dot(ax, ax), dot(ay, ay)));
  // Inside an etched band: its vertices carry 1, or 1 + its ornament's kind for the kinds from ${String(FIRST_KINDS)} on; a plain cell's 0.
  float inside = step(.5, vDetailPattern.z);
  // The tile: along wraps every two band widths; across, ornament k is the k-th block of rows, its vertices carrying 0 to 1. The field (kind 4)
  // is square cells a period wide, its place in periods over the whole plate (src/model/collection/armour/sculpt.ts): each cell one of the four
  // motifs in blocks ${String(FIELD_BLOCK)} and ${String(FIELD_BLOCK + 1)}, two to a block, turned over along and across, all by a hash of the cell (src/model/collection/armour/field.ts).
  // The tile is read with the slopes of the unbroken place, so that a cell's edge draws no seam of its smallest mipmap.
  // The first kinds carry their rows, 2k + across, in the second value (src/model/collection/armour/roles.ts FIRST_KINDS).
  float later = step(1.5, vDetailPattern.z);
  float kind = mix(floor((vDetailPattern.y + .5) * .5), floor(vDetailPattern.z - .5), later);
  float acrossRun = vDetailPattern.y - 2. * kind * (1. - later);
  float across = clamp(acrossRun, 0., 1.);
  vec2 ornamentAt = vec2(vDetailPattern.x * .5, (kind * ${String(ORNAMENT_ACROSS)}. + .5 + across * ${String(ORNAMENT_ACROSS - 1)}.) / ${String(ORNAMENT_KINDS * ORNAMENT_ACROSS)}.);
  vec2 fieldCell = floor(vDetailPattern.xy);
  vec3 fieldHash = detailHash(fieldCell);
  float motif = floor(fieldHash.x * 4.);
  vec2 fieldLocal = vDetailPattern.xy - fieldCell;
  fieldLocal = mix(fieldLocal, 1. - fieldLocal, step(.5, fieldHash.yz));
  vec2 fieldAt = vec2((mod(motif, 2.) + fieldLocal.x) * .5, ((${String(FIELD_BLOCK)}. + floor(motif * .5)) * ${String(ORNAMENT_ACROSS)}. + .5 + fieldLocal.y * ${String(ORNAMENT_ACROSS - 1)}.) / ${String(ORNAMENT_KINDS * ORNAMENT_ACROSS)}.);
  ornamentAt = mix(ornamentAt, fieldAt, step(3.5, kind) * (1. - step(4.5, kind)));
  vec2 unwrapped = vec2(vDetailPattern.x * .5, acrossRun * ${String(ORNAMENT_ACROSS - 1)}. / ${String(ORNAMENT_KINDS * ORNAMENT_ACROSS)}.);
  float sharp = textureGrad(detailOrnament, ornamentAt, dFdx(unwrapped), dFdy(unwrapped)).r;
  vec4 ofKind = vec4(equal(vec4(kind), vec4(0., 1., 2., 3.)));
  vec4 ofKind2 = vec4(equal(vec4(kind), vec4(4., 5., 6., 7.)));
  // How much of a band width a pixel spans: as it comes to span the ornament's strokes, the band fades to its ornament's means, each kind by its own.
  float span = max(length(dFdx(vDetailPattern.xy)), length(dFdy(vDetailPattern.xy)));
  // The scales are drawn from their place, each edge filtered by its own width, and fade to their mean by it (detailScales).
  float scaled = step(4.5, kind);
  sharp = mix(sharp, detailScales(kind, vDetailPattern.x, across, vec2(dFdx(vDetailPattern.x), dFdy(vDetailPattern.x)), vec2(dFdx(vDetailPattern.y), dFdy(vDetailPattern.y)), ${meanOf((mean) => mean.tone)}).x, scaled);
  float blur = smoothstep(${byKind(BAND_FADES.map((f) => f.from))}, ${byKind(BAND_FADES.map((f) => f.to))}, span) * (1. - scaled);
  float left = mix(sharp, ${meanOf((mean) => mean.tone)}, blur);
  vec3 plate = diffuseColor.rgb;
  float tone = vDetailPattern.w;
  float strewn = step(2.5, tone) * (1. - step(3.5, tone));
  float gilt = step(.5, tone) * (1. - step(1.5, tone)) + strewn;
  float figure = mix(smoothstep(.5, 1., sharp), ${meanOf((mean) => mean.gilt)}, blur);
  vec3 worked = mix(plate, mix(vec3(.2, .11, .022), vec3(.62, .37, .075), figure), gilt);
  diffuseColor.rgb = mix(plate, worked, inside);
  etchTone = mix(1., left, inside * (1. - gilt));
  etchGround = inside * mix(clamp((.98 - sharp) / .45, 0., 1.), ${meanOf((mean) => mean.ground)}, blur);
  etchRough = mix(.3, .45, step(3.5, kind) * (1. - step(4.5, kind)));
  etchGilt = inside * gilt;
  // Gilt figures strewn over the plain ground between the bands, where the tone is 3: two lattices, turned apart.
  vec3 facet = cross(ax, ay);
  facet /= max(length(facet), 1e-12);
  float strewnFigure = max(
    detailFigure(vDetailPlace, facet, mat3(.36, .48, -.8, -.8, .6, 0., .48, .64, .6), .078, .023),
    detailFigure(vDetailPlace + .031, facet, mat3(.6, 0., .8, .48, .8, -.36, -.64, .6, .48), .09, .02));
  strewnFigure *= strewn * (1. - inside);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .37, .075), strewnFigure);
  etchGilt = max(etchGilt, strewnFigure);
  // Flutes, where the tone is 4 or more: the hollows between the ridges are darker; the ridges themselves are raised in the normal.
  float fluted = step(3.5, tone);
  // The hollows' shade box-filtered over the pixel: the cosine's mean over a box wt wide is itself times sin(pi wt) / (pi wt).
  float wt = max(fwidth(tone), 1e-5);
  diffuseColor.rgb *= 1. - .22 * fluted * (.5 + .5 * cos(6.2832 * tone) * clamp(sin(3.14159265 * wt) / (3.14159265 * wt), 0., 1.));
  // Mail, where the tone is 2: rows of round links, each row half a link along from the last and lapping it, fading to their mean at a distance.
  // Links 9.5 mm apart, or 13.5 mm where the tone is 2.3 (coarse mail, 35739).
  float linkPitch = mix(.0095, .0135, step(2.15, tone));
  vec3 mp = vDetailPlace / linkPitch;
  float mailRow = mp.y * 1.55;
  float mailAlong = (abs(facet.x) > abs(facet.z) ? mp.z : mp.x) + .5 * mod(floor(mailRow), 2.);
  vec2 mailCell = vec2(fract(mailAlong), fract(mailRow)) - .5;
  // Each link's edge smoothed over a pixel, in links.
  float linkEdge = max(.05, .6 * pitch / linkPitch);
  float links = 1. - smoothstep(.12 - linkEdge, .12 + linkEdge, abs(length(mailCell * vec2(1., .82)) - .33));
  links = mix(.52, links, 1. - smoothstep(.25, .6, pitch / linkPitch));
  diffuseColor.rgb *= mix(1., mix(.3, 1.3, links), step(1.5, tone) * (1. - step(2.5, tone)));
}
`;

/** After the normal: the flutes' ridges, one unit of the tone apart, raised in the shading normal and fading as they near a pixel. */
export const PATTERN_NORMAL = /* glsl */ `
{
  // The relief's slope on screen, never a screen derivative of its height, which three.js's derivatives give a 2x2 block of pixels at a time:
  // the flutes' ridges (where the tone is 4 or more, one unit of it apart, 1.1 mm high) and the scales' tongues (kinds 5 and 6, 3 mm high), each
  // box-filtered over the pixel and gone as it comes to span them.
  float fluteTone = vDetailPattern.w;
  vec2 dTone = vec2(dFdx(fluteTone), dFdy(fluteTone));
  float wt = max(abs(dTone.x) + abs(dTone.y), 1e-5);
  float ridge = (cos(6.2832 * (fluteTone - .5 * wt)) - cos(6.2832 * (fluteTone + .5 * wt))) * .5 / wt;
  vec2 heightSlope = .0011 * step(3.5, fluteTone) * (1. - smoothstep(.25, .5, wt)) * ridge * dTone;
  // The later kinds' own (src/model/collection/armour/roles.ts FIRST_KINDS): a first kind, which carries 1 there, reads as kind 0, unrelieved.
  float reliefKind = floor(vDetailPattern.z - .5);
  float relieved = step(4.5, reliefKind) * (1. - step(6.5, reliefKind));
  vec2 du = vec2(dFdx(vDetailPattern.x), dFdy(vDetailPattern.x));
  vec2 dv = vec2(dFdx(vDetailPattern.y), dFdy(vDetailPattern.y));
  heightSlope += .003 * relieved * detailScales(reliefKind, vDetailPattern.x, clamp(vDetailPattern.y, 0., 1.), du, dv, 0.).yz;
  vec3 sigmaX = dFdx(-vViewPosition), sigmaY = dFdy(-vViewPosition);
  vec3 r1 = cross(sigmaY, normal), r2 = cross(normal, sigmaX);
  float fluteDet = dot(sigmaX, r1);
  normal = normalize(abs(fluteDet) * normal - sign(fluteDet) * (heightSlope.x * r1 + heightSlope.y * r2));
}
`;

export const PATTERN_ROUGHNESS = 'roughnessFactor = clamp(mix(vDetailFinish.x, .4, etchGilt) + etchRough * etchGround, .05, 1.);';
export const PATTERN_METALNESS = 'metalnessFactor = mix(vDetailFinish.y, .9, etchGilt);';

/** Before the exhibit light: polished plate mirrors its surroundings, raised (src/model/collection/armour/metal-light.ts). */
export const PATTERN_SURROUNDINGS = surroundingsLight('detailSurroundings');

/** Last: the light the plate gives back held under its shoulder, and the etching's tone laid over all of it. */
export const PATTERN_FINISHING = finishingLight('etchTone');
