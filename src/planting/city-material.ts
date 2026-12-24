/**
 * The city's one material (./city.ts): sets each house's boxes in the world, sunk out of the museum's way (./city-sun.ts) and turned to the eye, and lights
 * what ./city-walls.ts paints on them.
 */
import { Color, MeshStandardMaterial } from 'three';
import type { DataTexture } from 'three';

import { grainTile } from '../model/finish-grain.js';
import { ALONG, DRESSED, FAR_PAIR, GROUND, NEAR_PAIR, STYLE } from './city-kit.js';
import { CEILING, CITY_SUN } from './city-sun.js';
import { WALLS, WALL_PARS } from './city-walls.js';

const VARYINGS = /* glsl */ `
/** Along a wall and up it, or over a roof, metres; and how far the house has sunk. */
varying vec3 vFace;
varying vec3 vCity;
varying vec3 vWall;
/** The wall's or the roof's size, and the style. */
flat varying vec3 vHouse;
flat varying vec4 vPaint;
flat varying vec4 vPlan;
/** Which side it is (4 a roof, 5 a tank's leg, 6 an underside), the cut, whether it stands on the ground (1), follows the avenue (2) and is dressed (4), and whether it runs along Z. */
flat varying vec4 vSide;
`;

const VERTEX_PARS = /* glsl */ `
attribute vec4 boxAt;
attribute vec4 boxSize;
attribute vec4 boxTint;
attribute vec4 boxHost;
attribute vec4 boxPlan;
attribute vec4 boxLean;
${VARYINGS}
${CEILING}
`;

const PLACE = /* glsl */ `
float over = max(0., boxHost.z - cityCeiling(boxHost.xy));
int walls = int(boxSize.w + .5);
float standing = (walls & ${String(GROUND)}) != 0 ? 1. : 0.;
vec2 toEye = cameraPosition.xz - boxAt.xz - .5 * boxSize.xz;
vec3 unit = position, objectNormal = normal, inBox;
float own = 4., alongZ = 0.;
vec2 face = vec2(0.), size = vec2(0.);
if (boxAt.w > ${(STYLE.row + 0.5).toFixed(1)}) {
  // A tank turns its near half to the eye, and each leg its flat side.
  vec2 e = toEye / max(length(toEye), 1e-3);
  vec2 ring = vec2(unit.x * e.x - unit.z * e.y, unit.x * e.y + unit.z * e.x);
  if (normal.y < -.5) { own = 5.; ring = normal.xz + .07 * ring; objectNormal = vec3(e.x, 0., e.y); }
  else { own = 1.; objectNormal = normalize(vec3(normal.x * e.x - normal.z * e.y, normal.y, normal.x * e.y + normal.z * e.x)); }
  inBox = vec3(ring.x + .5, unit.y, ring.y + .5) * boxSize.xyz;
  face = inBox.xy; size = boxSize.xy;
} else {
  if (normal.y < .5) {
    // Of its four walls the eye can see two: these turn to it. A low hip shows more, so its boxes come in pairs, each with its own two.
    bool ends = normal.x < -.5;
    bool other = (walls & ${String(NEAR_PAIR + FAR_PAIR)}) != 0 ? (walls & ${String(FAR_PAIR)}) != 0 : (ends ? toEye.x : toEye.y) > 0.;
    if (other) { unit.xz = -unit.xz; objectNormal.xz = -objectNormal.xz; }
    int place = ends ? (other ? 6 : 4) : (other ? 2 : 0);
    own = float((walls >> place) & 3);
    alongZ = ends ? 1. : 0.;
    float lean = ends ? (other ? boxLean.y : boxLean.x) : (other ? boxLean.w : boxLean.z);
    objectNormal = normalize(vec3(objectNormal.x * boxSize.y, lean, objectNormal.z * boxSize.y));
    size = vec2(ends ? boxSize.z : boxSize.x, length(vec2(boxSize.y, lean)));
  } else if (cameraPosition.y < boxAt.y - over) {
    // From below a box shows its underside: a cornice, a canopy, a balcony.
    own = 6.; unit.yz = vec2(0., -unit.z); objectNormal.y = -1.; size = boxSize.xz;
  } else size = boxSize.xz - vec2(boxLean.x + boxLean.y, boxLean.z + boxLean.w);
  inBox = (unit + vec3(.5, 0., .5)) * boxSize.xyz;
  inBox.xz += unit.y * vec2(unit.x < 0. ? boxLean.x : -boxLean.y, unit.z < 0. ? boxLean.z : -boxLean.w);
  face = own == 4. ? inBox.xz - boxLean.xz : own == 6. ? inBox.xz : vec2(ends_(normal) ? inBox.z : inBox.x, unit.y * size.y);
}
// What stands on a roof of the front row folds away as its house sinks, out of the plaza's view.
if (boxAt.y > boxHost.z - .01) inBox.y *= 1. - smoothstep(0., 7., over) * (1. - smoothstep(95., 130., boxHost.y));
float buried = own == 6. ? 0. : standing * (1. - unit.y) * 3.;
inBox.y -= buried;
vFace = vec3(face - vec2(0., normal.y > .5 ? 0. : buried), over);
vCity = boxAt.xyz + inBox - vec3(0., over, 0.);
vWall = objectNormal;
vHouse = vec3(size, boxAt.w);
vPaint = boxTint;
vPlan = boxPlan;
vSide = vec4(own, boxHost.w, standing + ((walls & ${String(ALONG)}) != 0 ? 2. : 0.) + ((walls & ${String(DRESSED)}) != 0 ? 4. : 0.), alongZ);
`;

const LIGHT = /* glsl */ `
reflectedLight.directDiffuse *= cityLit;
{
  // Panes mirror the sky, or from above the street.
  vec3 skyLight = reflectedLight.indirectDiffuse / max(material.diffuseColor, vec3(1e-3));
  vec3 back_ = reflect(-geometryViewDir, normal);
  float lift = (vec4(back_, 0.) * viewMatrix).y;
  // Old panes hang uneven in their frames, behind a reveal: seen along the wall they mirror less than one flat sheet would.
  float mirror = .05 + .5 * pow(1. - clamp(dot(normal, geometryViewDir), 0., 1.), 5.);
  // Deep between the houses most light comes off sunlit walls, and is warmer than the sky's. What faces the park looks out on open, sunlit ground; what
  // faces north has only the blue half of the sky, over a street in shade.
  vec3 sides_ = 1. + max(0., -vWall.z) * vec3(.3, .25, .17) - max(0., vWall.x) * vec3(.37, .33, .27);
  reflectedLight.indirectDiffuse *= cityOpen * sides_ * mix(vec3(1.17, 1., .82), vec3(1.04, 1., .96), clamp(cityOpen, 0., 1.));
  // The page may mirror the sky itself: the stronger of the two stands.
  reflectedLight.indirectSpecular = max(reflectedLight.indirectSpecular, skyLight * mirror * cityGlass * mix(.3, 1.5, smoothstep(-.12, .3, lift)));
}
`;

/** `shade` is ./city-sun.ts's map. */
export function cityMaterial(shade: DataTexture): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name: 'city', color: new Color(1, 1, 1), roughness: 0.95, metalness: 0 });
  material.customProgramCacheKey = () => 'met-city';
  material.onBeforeCompile = (shader) => {
    shader.uniforms['cityShade'] = { value: shade };
    shader.uniforms['landGrain'] = { value: grainTile() };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX_PARS}\nbool ends_(vec3 n) { return n.x < -.5; }`)
      .replace('#include <beginnormal_vertex>', PLACE)
      .replace('#include <begin_vertex>', 'vec3 transformed = vCity;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${VARYINGS}\n${CITY_SUN}\n${WALL_PARS}`)
      .replace('#include <map_fragment>', WALLS)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor = material.specularColorBlended = vec3(0.);\nmaterial.specularF90 = 0.;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${LIGHT}`);
  };
  return material;
}
