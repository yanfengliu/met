/**
 * How a lit fragment leaves its material. Three.js mixes the haze in after the display curve, in the screen's own colours; here haze is light like any other, so it goes
 * in first, and the curve (./film.ts) is applied once at the end. In the room pass (src/viewer/contact-shading.ts) nothing is curved yet, and an opaque
 * fragment's alpha carries how much of its light is soft: corners shade that part and leave the sun's beam alone.
 */
import { ShaderChunk } from 'three';

import { filmShader } from './film.js';

const THREE_CUSTOM = 'vec3 CustomToneMapping( vec3 color ) { return color; }';

const opaque = /* glsl */ `
#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );
#if defined( OPAQUE ) && defined( RE_IndirectDiffuse ) && ! defined( TONE_MAPPING )
  gl_FragColor.a = clamp( dot( reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular, vec3( 1.0 ) ) / max( 1e-5, dot( outgoingLight, vec3( 1.0 ) ) ), 0.0, 1.0 );
#endif
`;

const curve = /* glsl */ `
#ifdef USE_FOG
  #ifdef FOG_EXP2
    gl_FragColor.rgb = mix( fogColor, gl_FragColor.rgb, exp( - fogDensity * fogDensity * vFogDepth * vFogDepth ) );
  #else
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, smoothstep( fogNear, fogFar, vFogDepth ) );
  #endif
#endif
#if defined( TONE_MAPPING )
  gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif
`;

/** Puts both into three's shader library; call once, before the first material compiles, with the renderer's tone mapping set to `CustomToneMapping`. */
export function installFrame(): void {
  const chunks = ShaderChunk as Record<string, string>;
  const pars = chunks['tonemapping_pars_fragment'] ?? '';
  if (pars.includes('filmCurve')) return;
  if (!pars.includes(THREE_CUSTOM)) throw new Error(`installFrame: three.js's tonemapping_pars_fragment has no "${THREE_CUSTOM}".`);
  chunks['tonemapping_pars_fragment'] = pars.replace(THREE_CUSTOM, `${filmShader}\nvec3 CustomToneMapping( vec3 color ) { return filmCurve( toneMappingExposure * color ); }`);
  chunks['opaque_fragment'] = opaque;
  chunks['tonemapping_fragment'] = curve;
  chunks['fog_fragment'] = '';
}
