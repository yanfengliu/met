/**
 * The strips of lamps on the two caps of the stair's arch toward the hall (./stair-bay.ts). They lie along the caps' front edges, burn out the arch's feet, graze its
 * stones up to about half its height, and throw most of their light on the vault over the balcony (interior-images.md #150, #154 and #155: the second by day).
 * Near them the light falls off within a hand's breadth, which probes 0.8 m apart cannot hold: so the page draws what they give the arch and the vault itself
 * (`uplit`), and the traced light keeps only what those surfaces send on (`live` in src/model/lamps.ts).
 */
import { Color, type MeshStandardMaterial } from 'three';

import { LAMP_GAIN } from '../lamp-gain.js';
import type { Lamp } from '../lamps.js';
import { HALL_WEST_Z, SECOND } from './dims.js';
import { HALL_ARCH, HALL_CAP } from './stair-dims.js';

/** A strip: its two ends off the axis, its height over the balcony's floor and how far it lies out from the wall. */
export const STRIP = { from: 2.72, to: 3.95, y: HALL_CAP.top + 0.05, z: 0.575 } as const;
const COLOUR = '#ffe6c4';
/** Its two kinds of lamp: a broad light for the arch and a stronger beam for the vault, `aim` as (toward the axis, up, out from the wall). */
const ARCH = { lumens: 5600, aim: [0, 1, 0], angle: 1.35 } as const;
const VAULT = { lumens: 12_000, aim: [0.14, 0.94, 0.31], angle: 0.95 } as const;

/** Where the light has to pass, as radii about the arch's centre and how far each edge stands out from the wall: the outer order's arris, and its rim (./stair-bay.ts). */
const ARRIS = { r: 2.93, z: 0.33 } as const;
const RIM = { r: 4.04, z: 0.55 } as const;

export const UPLIGHTS: readonly Lamp[] = [-1, 1].flatMap((s) => [ARCH, VAULT].map(({ lumens, aim, angle }): Lamp => {
  const [x, y, z] = [(s * (STRIP.from + STRIP.to)) / 2, SECOND + STRIP.y, HALL_WEST_Z + STRIP.z];
  return { x, y, z, colour: COLOUR, lumens, radius: 0.3, aim: [x - s * aim[0], y + aim[1], z + aim[2]], angle, live: true };
}));

const n = (v: number): string => v.toFixed(4);
const v3 = (v: readonly number[]): string => `vec3(${v.map(n).join(', ')})`;
const linear = new Color(COLOUR);
const tint = [linear.r, linear.g, linear.b].map((c) => c / (0.2126 * linear.r + 0.7152 * linear.g + 0.0722 * linear.b));
/** Light in the page's units of a square metre one metre off, square to a lamp, as scripts/light/lamp-light.ts reckons it. */
const strength = ({ lumens, angle }: { readonly lumens: number; readonly angle: number }): number => (lumens / (2 * Math.PI * (1 - Math.cos(angle))) / 10_000) * LAMP_GAIN;

const uplight = /* glsl */ `
  {
    // From the arch's centre on the wall's face: across, up and out.
    vec3 q = vBuildingPosition - ${v3([0, SECOND + HALL_ARCH.spring, HALL_WEST_Z])};
    if (abs(q.x) < 7.3 && q.y > -.02 && q.z > -1.2 && q.z < 8.) {
      float fromCentre = dot(q.xy, q.xy);
      bool onArch = fromCentre < ${n((RIM.r + 0.02) ** 2)} && q.z < ${n(RIM.z + 0.01)};
      bool within = fromCentre < ${n(ARRIS.r ** 2)};
      float cone = onArch ? ${n(Math.cos(ARCH.angle))} : ${n(Math.cos(VAULT.angle))};
      for (int k = 0; k < 2; k++) {
        float side = k == 0 ? 1. : -1.;
        // The nearest part of the strip stands for the whole of it.
        vec3 to = vec3(side * clamp(side * q.x, ${n(STRIP.from)}, ${n(STRIP.to)}), ${n(STRIP.y - HALL_ARCH.spring)}, ${n(STRIP.z)}) - q;
        float far = length(to);
        vec3 way = to / far;
        vec3 axis = onArch ? ${v3(ARCH.aim)} : ${v3(VAULT.aim)} * vec3(-side, 1., 1.);
        float beam = clamp((dot(-way, axis) - cone) / ((1. - cone) * .35), 0., 1.);
        float light = beam * beam * (3. - 2. * beam) * (onArch ? ${n(strength(ARCH))} : ${n(strength(VAULT))}) / max(.04, far * sqrt(far * far + ${n(((STRIP.to - STRIP.from) / 2) ** 2)}));
        if (within || !onArch) {
          float a = dot(to.xy, to.xy);
          float b = dot(q.xy, to.xy);
          float edge = within ? ${n(ARRIS.r)} : ${n(RIM.r)};
          float h = b * b - a * (fromCentre - edge * edge);
          if (h > 0.) {
            float t = ((within ? 1. : -1.) * sqrt(h) - b) / a;
            float high = within ? ${n(ARRIS.z)} : ${n(RIM.z)};
            if (t > 0. && t < 1.) light *= smoothstep(high - .03, high + .03, q.z + t * to.z);
          }
        }
        IncidentLight strip;
        strip.visible = true;
        strip.direction = (viewMatrix * vec4(way, 0.)).xyz;
        strip.color = ${v3(tint)} * light;
        RE_Direct(strip, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
      }
    }
  }
`;

/** Lets the strips light a surfaced material (src/model/finishes.ts) in the stair's bay; `key` names the material's program with this in it. */
export function uplit<T extends MeshStandardMaterial>(material: T, key: string): T {
  const finish = material.onBeforeCompile.bind(material);
  material.customProgramCacheKey = () => key;
  material.onBeforeCompile = (shader, renderer) => {
    finish(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + uplight);
  };
  return material;
}
