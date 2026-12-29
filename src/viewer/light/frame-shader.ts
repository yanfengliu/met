/**
 * How a lit fragment leaves its material. Three.js mixes the haze in after the display curve, in the screen's own colours; here haze is light like any other, so it goes
 * in first, and the curve (./film.ts) is applied once at the end. In the room pass (src/viewer/contact-shading.ts) nothing is curved yet: light far over the screen's
 * white is squeezed there until the samples of a pixel are averaged, and an opaque fragment's alpha carries how much of its light is soft: corners shade that part
 * and leave the sun's beam alone. A pass that keeps its light as light (a reflection, a reflection map) is drawn with the renderer's exposure at 0.
 */
import { ShaderChunk } from 'three';

import { filmShader, squeezeShader } from './film.js';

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
  {
    float softLight = dot(reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular, vec3(1.));
    float allLight = max(1.e-5, dot(outgoingLight, vec3(1.)));
    float share = clamp(softLight / allLight, 0., 1.);
    // Round once to the spacing just below one in the half-float target.
    // A small roundoff in the light sum should not shade a still surface.
    gl_FragColor.a = roundEven(share * 2048.) / 2048.;
  }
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
#elif defined( SQUEEZED )
  #if defined( OPAQUE ) || defined( ALPHA_TO_COVERAGE )
    gl_FragColor.rgb = squeezeLight( gl_FragColor.rgb, toneMappingExposure );
  #else
    // Of a pane, what it adds to the light behind it.
    gl_FragColor.rgb = squeezeLight( gl_FragColor.rgb * gl_FragColor.a, toneMappingExposure ) / max( gl_FragColor.a, 1e-3 );
  #endif
#endif
`;

/** three.js gives every program its exposure, whether or not it curves the light. */
const squeezed = /* glsl */ `
#ifndef TONE_MAPPING
  #define SQUEEZED
  uniform float toneMappingExposure;
  ${squeezeShader}
#endif
`;

/**
 * Puts them into three's shader library; call once, before the first material compiles, with the renderer's tone mapping set to `CustomToneMapping`. A shader of the
 * viewer's own that ends with `tonemapping_fragment` takes `fog_pars_fragment` too.
 */
export function installFrame(): void {
  const chunks = ShaderChunk as Record<string, string>;
  const pars = chunks['tonemapping_pars_fragment'] ?? '';
  if (pars.includes('filmCurve')) return;
  if (!pars.includes(THREE_CUSTOM)) throw new Error(`installFrame: three.js's tonemapping_pars_fragment has no "${THREE_CUSTOM}".`);
  chunks['tonemapping_pars_fragment'] = pars.replace(THREE_CUSTOM, `${filmShader}\nvec3 CustomToneMapping( vec3 color ) { return filmCurve( toneMappingExposure * color ); }`);
  chunks['opaque_fragment'] = opaque;
  chunks['tonemapping_fragment'] = curve;
  chunks['fog_fragment'] = '';
  chunks['fog_pars_fragment'] = `${chunks['fog_pars_fragment'] ?? ''}\n${squeezed}`;
}
