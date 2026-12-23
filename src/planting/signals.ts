/** The signals' lamps, all in one draw (./street-meshes.ts): the shader lights the ones that hold now (./traffic.ts). */
import { Color, Mesh, MeshStandardMaterial } from 'three';
import type { BufferGeometry, Sphere } from 'three';

import { geometryOf, sphereOf } from './arrays.js';
import { COAT_GLOW } from './coat-material.js';
import type { Sight } from './sight.js';
import type { StreetMeshes } from './street-meshes.js';
import { CORNERS } from './street-plan.js';
import { light } from './traffic.js';

export class Signals extends Mesh<BufferGeometry, MeshStandardMaterial> {
  private readonly states: { readonly value: Float32Array } = { value: new Float32Array(CORNERS.length) };
  /** The room each corner's lamps take up. */
  private readonly balls: readonly Sphere[];

  constructor({ lamps, corners }: Pick<StreetMeshes, 'lamps' | 'corners'>) {
    const material = new MeshStandardMaterial({ name: 'signal-lamps', color: new Color(0, 0, 0), roughness: 1 });
    super(geometryOf(lamps), material);
    this.name = 'signal-lamps';
    this.matrixAutoUpdate = false;
    this.balls = corners.map(sphereOf);
    material.customProgramCacheKey = () => 'met-signal-lamps';
    material.onBeforeCompile = (shader) => {
      shader.uniforms['lampStates'] = this.states;
      shader.uniforms['coatGlow'] = COAT_GLOW;
      // What does not hold now folds away into nothing.
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nattribute vec3 glow;\nattribute vec2 lamp;\nuniform float lampStates[${String(CORNERS.length)}];\nvarying vec3 vGlow;`)
        .replace('#include <begin_vertex>', `
          float says = lampStates[int(lamp.x + .5)];
          bool on = lamp.y < 2.5 ? abs(says - lamp.y) < .5 : lamp.y < 3.5 ? says > .5 : says < .5;
          vec3 transformed = on ? position : vec3(0.);
          vGlow = glow;`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vGlow;\nuniform float coatGlow;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vGlow * coatGlow;');
    };
    this.show(0);
  }

  /** The lamps as they stand `seconds` into the run. Returns whether any changed that `sight` could have in the picture. */
  show(seconds: number, sight: Sight | null = null): boolean {
    let seen = false;
    CORNERS.forEach((corner, k) => {
      const says = light(corner, seconds);
      if (says === this.states.value[k]) return;
      this.states.value[k] = says;
      const ball = this.balls[k];
      seen ||= ball !== undefined && sight?.sees(ball) === true;
    });
    return seen;
  }
}
