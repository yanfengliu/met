/** Fifth Avenue entrance. See exterior.md S8 and S10. The leaf instance supplies the local
 * coordinates for wear. The metal on the jamb stays still. */
import type { MeshPhysicalMaterial, MeshStandardMaterial } from 'three';

import { grainTile } from '../finish-grain.js';

const varying = 'varying vec3 vJoinery;\n';

export function agedBronze<T extends MeshStandardMaterial>(metal: T, moving: boolean): T {
  metal.color.set('#443e38');
  metal.metalness = .79;
  metal.roughness = .43;
  metal.customProgramCacheKey = () => moving ? 'met-bronze-leaf' : 'met-bronze-reveal';
  metal.onBeforeCompile = (shader) => {
    shader.uniforms['patina'] = { value: grainTile() };
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvJoinery = position;');
    shader.fragmentShader = varying + 'uniform sampler2D patina;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', /* glsl */ `
        #include <color_fragment>
        vec3 p = vJoinery;
        vec2 grainAt = vec2(p.x + p.z * .61, p.y);
        vec3 oxide = texture(patina, grainAt * vec2(2.8, .9)).rgb;
        float brush = texture(patina, grainAt * vec2(7., .58)).b - .5;
        float grip = ${moving ? 'smoothstep(.039, .064, abs(p.z + .07))' : '0.'};
        float buff = grip * (1. - smoothstep(.12, .24, abs(p.y - 1.03)));
        float polished = .39 * grip + .41 * buff;
        float low = ${moving ? '1. - smoothstep(.17, .23, p.y)' : '0.'};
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
  return metal;
}

/**
 * The front's door and lunette glass: ordinary clear glass, smooth, with next to no colour of its own, dark from outside only because the rooms behind it are. Nine
 * tenths of the daylight pass it, sun and sky alike: from inside the hall the windows are the brightest things in it and light the vaults before them as strongly
 * as the domes light the floor (interior-images.md #P2, #160). A pane shows what `opacity` leaves less what it mirrors at this angle, and what it mirrors stands over that undimmed; three.js would dim it by the opacity. One
 * sheet is drawn for a pane's two faces, so its index is 1.8, whose mirror at a right angle, 8%, is what two faces of glass at 1.5 send back.
 */
export function clearPane<T extends MeshPhysicalMaterial>(pane: T): T {
  pane.color.set('#0b0e0f');
  pane.opacity = .15;
  pane.userData['sunThrough'] = .9;
  pane.roughness = .03;
  pane.ior = 1.8;
  pane.envMapIntensity = 1;
  pane.customProgramCacheKey = () => 'met-clear-pane';
  pane.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', /* glsl */ `
      float paneSlant = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 5.);
      float paneMirror = mix(material.specularColor.g, 1., paneSlant);
      diffuseColor.a = 1. - (1. - diffuseColor.a) * (1. - paneMirror);
      outgoingLight /= diffuseColor.a;
      #include <opaque_fragment>
    `);
  };
  return pane;
}
