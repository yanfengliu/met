/** Fifth Avenue entrance. See exterior.md S8 and S10. The leaf instance supplies both the
 * reflection plane and the local coordinates for wear. The metal on the jamb stays still. */
import type { MeshStandardMaterial } from 'three';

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

// The reflection samples an analytical view through the stone reveal. The arch is open to
// the sky above the trees and buildings. Behind the moving leaf is the warm shaded hall.
const reflected = /* glsl */ `
  vec3 toEye = normalize(vViewPosition);
  vec3 R = inverseTransformDirection(reflect(-toEye, normal), viewMatrix);
  vec3 here = cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz;
  float mu = clamp(dot(normal, toEye), 0., 1.);
  float F = .044 + .956 * pow(1. - mu, 5.);
  float front = smoothstep(.01, .21, R.z);
  vec3 atArch = here + R * (max(0., -here.z) / max(.01, R.z));
  float reveal = abs(atArch.x);
  float port = (1. - smoothstep(4.05, 4.16, reveal)) * front;
  // Daylight between the buildings across Fifth Avenue. A few degrees either side
  // of the axis the glass sees mostly the street wall, even on the upper panes.
  float bearing = R.x / max(.01, R.z);
  float skyline = 1. - smoothstep(.092, .115, abs(bearing - .038));
  float facade = mix(.005, .024, smoothstep(-.38, .41, bearing));
  port *= mix(facade, 1., skyline);
  float azimuth = atan(R.x, R.z);
  vec2 angular = vec2(azimuth, R.y);
  vec3 crown = texture(patina, angular * vec2(.86, 1.3)).rgb;
  float twigs = texture(patina, angular * 2.65).b - .5;
  // The gap follows the street axis between the crowns. Sunlit paving continues
  // the streak of daylight below the horizon where the glass faces the street.
  float gap = 1. - smoothstep(.02, .123, abs(azimuth - .046));
  float top = .066 - .174 * gap + .024 * sin(azimuth * 13.) + (crown.r - .5) * .14 + twigs * .044;
  float haze = .015 + min(.08, fwidth(top) * .82);
  float skylight = smoothstep(top - haze, top + haze, R.y);
  vec3 sky = mix(vec3(2.12, 2.39, 2.55), vec3(.52, .85, 1.4), smoothstep(.15, .85, R.y));
  vec3 trees = vec3(.039, .078, .041) * (.43 + 1.1 * crown.g + .51 * twigs);
  vec3 street = mix(vec3(.36, .346, .304), trees, smoothstep(-.25, -.09, R.y));
  vec3 daylight = mix(vec3(.64, .62, .57), sky, smoothstep(-.18, .08, R.y));
  vec3 outside = mix(street, daylight, skylight);
  // A column cuts off a narrow strip of reflected sky on the edge of an oblique pane.
  vec2 ray = normalize(R.xz + vec2(0., .00001));
  vec2 column = vec2(sign(atArch.x) * 1.2, -1.2) - here.xz;
  float intercept = length(column - ray * max(0., dot(column, ray)));
  port *= smoothstep(.278, .306, intercept);
  vec3 mirror = mix(vec3(.024, .025, .031) * (.89 + .21 * crown.g), outside, port);
  float clear = smoothstep(.6, 2.8, length(vViewPosition));
  float tint = mix(.938, .974, smoothstep(6.55, 6.85, here.y));
  float block = mix(.43, tint, clear) * mix(.44, 1., front);
  vec3 reflection = mirror * (.24 + .76 * F) + .13 * totalSpecular;
  diffuseColor.a = mix(block, .95, F);
  outgoingLight = vec3(.005, .008, .011) + reflection / diffuseColor.a;
`;

export function entrancePane<T extends MeshStandardMaterial>(pane: T): T {
  pane.customProgramCacheKey = () => 'met-door-pane';
  pane.onBeforeCompile = (shader) => {
    shader.uniforms['patina'] = { value: grainTile() };
    shader.fragmentShader = 'uniform sampler2D patina;\n' + shader.fragmentShader
      .replace('#include <opaque_fragment>', reflected + '\n#include <opaque_fragment>');
  };
  return pane;
}
