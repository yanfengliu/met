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
 * The tile is made once, when the layer is made over an object of a patterned kind (./detail-layer.ts), never in a frame.
 */
import { ClampToEdgeWrapping, DataTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RedFormat, RepeatWrapping, UnsignedByteType } from 'three';

import { ORNAMENT_ACROSS, ORNAMENT_ALONG, ORNAMENT_KINDS, ornamentTile } from '../model/collection/armour/ornament.js';
import { finishingLight, surroundingsLight } from '../model/collection/armour/metal-light.js';
import { BAND_MEAN } from '../model/collection/armour/roles.js';

/** The attribute a patterned form's pattern is drawn from: four floats a vertex. */
export const FORM_PATTERN = 'detailPattern';

export { SURROUNDINGS } from '../model/collection/armour/metal-light.js';

/**
 * How much of a band's width a pixel spans, along or across it, where the ornament begins to fade and where it is gone: its strokes are 0.09 to 0.18
 * of a band width, the vine's scroll and the rosette's petals to its leaves (src/model/collection/armour/ornament.ts), so it fades as a pixel comes
 * to span them.
 */
export const BAND_FADE = { from: 0.09, to: 0.18 } as const;

/** The ornaments' means of `of`, by kind, as a GLSL vec4: one for each of the tile's kinds, which its type holds to four. */
const byKind = (of: (mean: (typeof BAND_MEAN)[number]) => number): string => {
  if (BAND_MEAN.length !== ORNAMENT_KINDS) throw new Error(`BAND_MEAN holds ${String(BAND_MEAN.length)} ornaments, the tile ${String(ORNAMENT_KINDS)}.`);
  return `vec4(${BAND_MEAN.map((mean) => of(mean).toFixed(3)).join(', ')})`;
};

/** The ornament tile, mipmapped and filtered anisotropically (8 at most; three.js holds it to the renderer's maximum). */
export function patternTile(): DataTexture {
  const tile = new DataTexture(ornamentTile(), ORNAMENT_ALONG, ORNAMENT_KINDS * ORNAMENT_ACROSS, RedFormat, UnsignedByteType);
  tile.name = 'detail-pattern-ornament';
  tile.wrapS = RepeatWrapping;
  tile.wrapT = ClampToEdgeWrapping;
  tile.magFilter = LinearFilter;
  tile.minFilter = LinearMipmapLinearFilter;
  tile.generateMipmaps = true;
  tile.anisotropy = 8;
  tile.colorSpace = NoColorSpace;
  tile.unpackAlignment = 1;
  tile.needsUpdate = true;
  return tile;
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
`;

/** After the colour: the bands, the strewn figures, the flutes' hollows and the mail; it sets the tone, ground and gilt the later parts read. */
export const PATTERN_COLOUR = /* glsl */ `
float etchGround = 0.;
float etchGilt = 0.;
float etchTone = 1.;
{
  vec3 ax = dFdx(vDetailPlace), ay = dFdy(vDetailPlace);
  // The size of a pixel on the surface, in metres.
  float pitch = sqrt(max(dot(ax, ax), dot(ay, ay)));
  // Inside an etched band: its vertices carry 1, a plain cell's 0.
  float inside = step(.5, vDetailPattern.z);
  // The tile: along wraps every two band widths; across, ornament k is the k-th block of rows, its vertices carrying 2k to 2k + 1.
  float kind = floor((vDetailPattern.y + .5) * .5);
  float across = clamp(vDetailPattern.y - 2. * kind, 0., 1.);
  vec2 ornamentAt = vec2(vDetailPattern.x * .5, (kind * ${String(ORNAMENT_ACROSS)}. + .5 + across * ${String(ORNAMENT_ACROSS - 1)}.) / ${String(ORNAMENT_KINDS * ORNAMENT_ACROSS)}.);
  float sharp = texture2D(detailOrnament, ornamentAt).r;
  // How much of a band width a pixel spans: as it comes to span the ornament's strokes, the band fades to its ornament's means.
  float blur = smoothstep(${BAND_FADE.from.toFixed(2)}, ${BAND_FADE.to.toFixed(2)}, max(length(dFdx(vDetailPattern.xy)), length(dFdy(vDetailPattern.xy))));
  vec4 ofKind = vec4(equal(vec4(kind), vec4(0., 1., 2., 3.)));
  float left = mix(sharp, dot(ofKind, ${byKind((mean) => mean.tone)}), blur);
  vec3 plate = diffuseColor.rgb;
  float tone = vDetailPattern.w;
  float strewn = step(2.5, tone) * (1. - step(3.5, tone));
  float gilt = step(.5, tone) * (1. - step(1.5, tone)) + strewn;
  float figure = mix(smoothstep(.5, 1., sharp), dot(ofKind, ${byKind((mean) => mean.gilt)}), blur);
  vec3 worked = mix(plate, mix(vec3(.2, .11, .022), vec3(.62, .37, .075), figure), gilt);
  diffuseColor.rgb = mix(plate, worked, inside);
  etchTone = mix(1., left, inside * (1. - gilt));
  etchGround = inside * mix(clamp((.98 - sharp) / .45, 0., 1.), dot(ofKind, ${byKind((mean) => mean.ground)}), blur);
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
  diffuseColor.rgb *= 1. - .22 * fluted * mix(.5 + .5 * cos(6.2832 * tone), .5, smoothstep(.25, .5, fwidth(tone)));
  // Mail, where the tone is 2: rows of round links, each row half a link along from the last and lapping it, fading to their mean at a distance.
  vec3 mp = vDetailPlace / .0095;
  float mailRow = mp.y * 1.55;
  float mailAlong = (abs(facet.x) > abs(facet.z) ? mp.z : mp.x) + .5 * mod(floor(mailRow), 2.);
  vec2 mailCell = vec2(fract(mailAlong), fract(mailRow)) - .5;
  float links = 1. - smoothstep(.07, .17, abs(length(mailCell * vec2(1., .82)) - .33));
  links = mix(.52, links, 1. - smoothstep(.25, .6, pitch / .0095));
  diffuseColor.rgb *= mix(1., mix(.3, 1.3, links), step(1.5, tone) * (1. - step(2.5, tone)));
}
`;

/** After the normal: the flutes' ridges, one unit of the tone apart, raised in the shading normal and fading as they near a pixel. */
export const PATTERN_NORMAL = /* glsl */ `
{
  float fluteTone = vDetailPattern.w;
  float fluteHeight = .0011 * step(3.5, fluteTone) * (1. - smoothstep(.25, .5, fwidth(fluteTone))) * (.5 - .5 * cos(6.2832 * fluteTone));
  vec3 sigmaX = dFdx(-vViewPosition), sigmaY = dFdy(-vViewPosition);
  vec3 r1 = cross(sigmaY, normal), r2 = cross(normal, sigmaX);
  float fluteDet = dot(sigmaX, r1);
  normal = normalize(abs(fluteDet) * normal - sign(fluteDet) * (dFdx(fluteHeight) * r1 + dFdy(fluteHeight) * r2));
}
`;

export const PATTERN_ROUGHNESS = 'roughnessFactor = clamp(mix(vDetailFinish.x, .4, etchGilt) + .3 * etchGround, .05, 1.);';
export const PATTERN_METALNESS = 'metalnessFactor = mix(vDetailFinish.y, .9, etchGilt);';

/** Before the exhibit light: polished plate mirrors its surroundings, raised (src/model/collection/armour/metal-light.ts). */
export const PATTERN_SURROUNDINGS = surroundingsLight('detailSurroundings');

/** Last: the light the plate gives back held under its shoulder, and the etching's tone laid over all of it. */
export const PATTERN_FINISHING = finishingLight('etchTone');
