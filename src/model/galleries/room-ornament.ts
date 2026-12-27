/**
 * The English rooms' moulded plaster, Viennese gilt, Chinese paper at Powel and the oak bands at Little
 * (interior-images.md #219, #218, #197 and #201). A choice of repeat and colour from each, not a record of each panel.
 * The wall and ceiling strokes fade when the eye can no longer separate them. Metres in the piece's plane.
 */
export const ORNAMENT = /* glsl */ `
// A fluted flower with a boss in the middle. Fold a petal without an angular seam at the pole.
float roomRose(vec2 p, float r, float f) {
  float d = length(p);
  if (d > 1.2 * r + f) return 0.;
  vec2 u = p / max(d, .0001);
  float lobe = u.x * u.x - u.y * u.y;
  lobe = 2. * lobe * lobe - 1.;
  lobe = 2. * lobe * lobe - 1.;
  float edge = d - r * (.86 + .14 * lobe);
  return max(roomIn(d, -1., r * .32, f), roomIn(edge, -.53 * r, 0., f) * (.73 + .24 * lobe));
}

// A pair of curving leafy stems, the leaves alternating. The gold paper's branches turn at different heights.
vec3 roomPaper(vec3 wall, vec2 p, float f, bool tapestry) {
  vec2 q = vec2(p.x, p.y + .14 * sin(5.7 * p.x));
  float pitch = tapestry ? .54 : .72;
  float col = floor(q.x / pitch);
  float seed = roomSeed(vec2(col, 7.));
  float y = q.y + (tapestry ? 0. : 2. * seed);
  float bend = sin(6. * y) * .085 + .035 * sin(11. * y);
  float u = mod(q.x, pitch) - .5 * pitch - bend;
  float stepY = floor(y / .16);
  vec2 leaf = vec2(abs(u), mod(y, .16) - .08);
  leaf.y -= (leaf.x - .075) * .46;
  float a = length((leaf - vec2(.075, 0.)) * vec2(.45, 1.));
  float leaves = max(roomIn(abs(u), -1., .006, f), roomIn(a, -1., .033, f) * (.6 + .4 * roomSeed(vec2(stepY, col))));
  vec2 flower = vec2(u - (mod(stepY, 2.) < 1. ? .135 : -.135), mod(y, .48) - .24);
  vec3 tint = tapestry ? vec3(.48, .31, .11) : vec3(.056, .088, .04);
  wall = mix(wall, tint, .65 * leaves);
  return mix(wall, tapestry ? vec3(.77, .39, .22) : vec3(.36, .048, .019), roomRose(flower, .062, f));
}

// Wreaths either side of a framed oval, with a cast shadow below the band. Diminish the fine beads at a distance.
vec3 roomSwag(vec3 paint, vec3 trim, vec2 p, float width, float f) {
  float bay = width / max(1., floor(width / 2.3 + .5));
  float x = mod(p.x, bay) - .5 * bay, t = abs(x) / bay;
  float d = length(vec2(x, p.y * .81));
  float l = 1. - smoothstep(.009, .06, f);
  float chain = p.y + .105 - .19 * cos(12.56637 * t) + .011 * sin(85. * x) * l;
  float seam = min(abs(chain) + max(.18 - abs(x), 0.), abs(d - .185));
  float bead = roomIn(seam, -1., .023, f);
  float inner = roomIn(d, -1., .139, f);
  float flower = roomRose(vec2(x, p.y * .81), .13, f);
  float tie = roomRose(vec2(.5 * bay - abs(x), p.y - .085), .078, f);
  paint = mix(paint, trim, max(max(bead, tie), max(flower, .36 * inner)));
  return paint * (1. - .32 * roomIn(seam, .021, .037, f) - .24 * roomIn(d, .14, .16, f) + .12 * flower);
}

vec3 roomPlaster(vec3 paint, vec3 trim, vec2 p, vec2 size, float f) {
  vec2 g = min(p, size - p);
  float e = min(g.x, g.y), u = g.x < g.y ? g.y : g.x;
  float rings = min(abs(e - .29), abs(e - .39));
  float flower = roomRose(vec2(mod(u + .18, .36) - .18, e - .64), .12, f);
  float band = roomIn(rings, -1., .024, f);
  float rim = roomIn(abs(e - .87), -1., .045, f);
  float boss = length(p - .5 * size);
  float reed = min(abs(boss - .55), abs(boss - .61));
  vec3 base = mix(paint, trim, max(max(band, rim), max(flower, roomIn(reed, -1., .02, f))));
  return base * (1. - .32 * roomIn(rings, .023, .042, f) - .25 * roomIn(reed, .02, .04, f)
    - .16 * roomIn(e, .43, .805, f) + .28 * flower + .09 * band);
}
`;
