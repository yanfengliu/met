/**
 * What sunlight does at glass. A pane lets part of the beam through and spreads the rest, so glazing throws a half shadow: in the sun's depth maps it is drawn as a
 * fine screen, every other texel solid, which the maps' smoothing (./sun-shadows.ts) turns into an even half. The light bake (scripts/light/) passes the same
 * share, so a sun patch and the light it sends on agree. A material says so itself: `userData.sunThrough`, the share of the beam that passes
 * (src/model/palette.ts). Limits: the maps know two shares, a half and three quarters, and two panes one behind the other stop no more than one.
 */
import { MeshDepthMaterial } from 'three';
import type { Material, Mesh } from 'three';

/** The share of the sun's beam that passes `material`, or null when it is not glazing. */
export function sunThrough(material: Material): number | null {
  const share: unknown = material.userData['sunThrough'];
  return typeof share === 'number' ? share : null;
}

/** A depth material that keeps the texels `kept` says, in GLSL, and leaves the rest open. */
function screen(name: string, kept: string): MeshDepthMaterial {
  const material = new MeshDepthMaterial();
  material.name = name;
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      ivec2 at = ivec2(gl_FragCoord.xy) & 1;
      if (!(${kept})) discard;`);
  };
  material.customProgramCacheKey = () => name;
  return material;
}
const half = screen('glazing-half', 'at.x == at.y');
const quarter = screen('glazing-quarter', 'at.x + at.y == 0');

/** Has every glazing mesh among `meshes` throw its half shadow, and every diffuser a whole one; the others keep what the build gave them (src/build/batch.ts). */
export function screenGlazing(meshes: Iterable<Mesh>): void {
  for (const mesh of meshes) {
    if (Array.isArray(mesh.material)) continue;
    const share = sunThrough(mesh.material);
    // A diffuser spreads the whole beam: its shadow is solid.
    if (share === null && mesh.material.userData['diffuses'] !== true) continue;
    mesh.castShadow = true;
    if (share !== null) mesh.customDepthMaterial = share > 0.62 ? quarter : half;
  }
}
