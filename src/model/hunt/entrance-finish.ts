/** Fifth Avenue entrance. See exterior.md S8 and S10. The leaf instance supplies the local
 * coordinates for wear. The metal on the jamb stays still. */
import type { MeshPhysicalMaterial, MeshStandardMaterial } from 'three';

import { facesAvenue, sheenOfAvenue } from '../avenue-glass.js';
import type { Pane } from '../avenue-glass.js';
import { grainTile } from '../finish-grain.js';

const varying = 'varying vec3 vJoinery;\n';

export function agedBronze<T extends MeshStandardMaterial>(metal: T, moving: boolean): T {
  metal.color.set('#443e38');
  metal.metalness = .79;
  metal.roughness = .43;
  metal.onBeforeCompile = (shader) => {
    shader.uniforms['patina'] = { value: grainTile() };
    shader.uniforms['movingLeaf'] = { value: moving };
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvJoinery = position;');
    shader.fragmentShader = varying + 'uniform sampler2D patina;\nuniform bool movingLeaf;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', /* glsl */ `
        #include <color_fragment>
        vec3 p = vJoinery;
        vec2 grainAt = vec2(p.x + p.z * .61, p.y);
        vec3 oxide = texture(patina, grainAt * vec2(2.8, .9)).rgb;
        float brush = texture(patina, grainAt * vec2(7., .58)).b - .5;
        float grip = movingLeaf ? smoothstep(.039, .064, abs(p.z + .07)) : 0.;
        // Dark like the leaves, and rubbed where hands take hold.
        float buff = grip * (1. - smoothstep(.05, .13, abs(p.y - .89)));
        float polished = .1 * grip + .24 * buff;
        float low = movingLeaf ? 1. - smoothstep(.17, .23, p.y) : 0.;
        vec3 zinc = vec3(.046, .064, .058);
        vec3 dark = mix(diffuseColor.rgb, zinc, smoothstep(.49, .88, oxide.r) * .46);
        diffuseColor.rgb = mix(dark, vec3(.42, .254, .102), polished) *
          (1. + .14 * (oxide.r - .5) + (.09 + .26 * low) * brush);
      `)
      .replace('#include <roughnessmap_fragment>', /* glsl */ `
        #include <roughnessmap_fragment>
        roughnessFactor = clamp(.47 + .047 * (oxide.g - .45) + .03 * brush - .25 * polished, .18, .58);
      `);
  };
  return sheenOfAvenue(metal, 'met-bronze-door');
}

/**
 * The front's door and lunette glass: smooth, with next to no colour of its own; the doors' carries a film that mirrors a quarter of the street (../avenue-glass.ts). Seven tenths of the daylight
 * pass it, sun and sky alike: from inside the hall the windows are the brightest things in it and light the vaults before them as strongly as the domes light the floor
 * (interior-images.md #P2, #160). A pane shows what `opacity` leaves less what it mirrors at this angle, and what it mirrors stands over that undimmed; three.js would dim it by the opacity. One
 * sheet is drawn for a pane's two faces, so its index is 1.8, whose mirror at a right angle, 8%, is what two faces of glass at 1.5 send back, and all one sees of it in a dim room.
 */
export function clearPane<T extends MeshPhysicalMaterial>(pane: T, hung: Pick<Pane, 'key' | 'film' | 'tilt' | 'second'>): T {
  pane.color.set('#0b0e0f');
  pane.opacity = .28;
  pane.userData['sunThrough'] = .7;
  pane.roughness = .03;
  pane.ior = 1.8;
  pane.envMapIntensity = 1;
  return facesAvenue(pane, { undimmed: true, ...hung });
}
