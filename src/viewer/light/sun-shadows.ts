/**
 * The sun's shadows: one sun, five maps. Three hold what stands still, each finer one inside the next: the whole museum, eleven centimetres to a texel; the front,
 * two; the entrance, from the landing through the doors to where their light ends, one. They are drawn once, and again only when the model or its cut changes.
 * Two hold what moves (visitors, door leaves, cars), over the street and the steps and, finer, at the entrance, and are drawn again whenever something did, so
 * a swinging door costs two small maps and not the building.
 * three.js gives each shadow map to a light of its own, so four dark lights carry the others, and the shader below reads them all for the one sun.
 */
import { Box3, DirectionalLight, Group, ShaderChunk, Vector3 } from 'three';
import type { Camera, Light, Scene, WebGLRenderer } from 'three';

import { fitRegion } from '../sun.js';

interface Region { readonly name: string; readonly box: Box3; readonly texels: number; readonly moves: boolean }
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Box3 => new Box3(new Vector3(x0, y0, z0), new Vector3(x1, y1, z1));
/** In the order the shader reads them, after the sun's own map of the whole museum. */
const REGIONS: readonly Region[] = [
  { name: 'sun-front', box: box(-37, 0, -4, 37, 31, 31), texels: 4096, moves: false },
  { name: 'sun-entrance', box: box(-9.5, 3.5, -8, 9.5, 12, 10), texels: 2048, moves: false },
  { name: 'sun-moving', box: box(-62, -1, -5, 62, 8, 50), texels: 2048, moves: true },
  { name: 'sun-moving-entrance', box: box(-9.5, 3.5, -8, 9.5, 8, 10), texels: 2048, moves: true },
];
const MAPS = REGIONS.length + 1;

const THREE_LOOP = /#if \( NUM_DIR_LIGHTS > 0 \) && defined\( RE_Direct \)[\s\S]*?#pragma unroll_loop_end\s*#endif/;

const sun = /* glsl */ `
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  getDirectionalLightInfo( directionalLights[ 0 ], directLight );
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == ${String(MAPS)}
    if ( receiveShadow && dot( directLight.direction, geometryNormal ) > 0.0 ) directLight.color *= sunShare();
  #elif defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    if ( receiveShadow ) directLight.color *= getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, 1.0, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] );
  #endif
  RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
`;

const share = /* glsl */ `
#if defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_PCF ) && NUM_DIR_LIGHT_SHADOWS == ${String(MAPS)}
  // Smooth edges without noise: a tent three texels wide in four fetches of the hardware's own two-by-two filter (after Castano), and five wide in nine.
  float sunTent3( sampler2DShadow map, vec2 size, vec3 at ) {
    vec2 uv = at.xy * size;
    vec2 base = floor( uv + 0.5 );
    vec2 s = uv + 0.5 - base;
    base -= 0.5;
    vec2 w0 = 3.0 - 2.0 * s;
    vec2 w1 = 1.0 + 2.0 * s;
    vec2 p0 = ( base + ( 2.0 - s ) / w0 - 1.0 ) / size;
    vec2 p1 = ( base + s / w1 + 1.0 ) / size;
    return ( w0.x * w0.y * texture( map, vec3( p0, at.z ) ) + w1.x * w0.y * texture( map, vec3( p1.x, p0.y, at.z ) )
      + w0.x * w1.y * texture( map, vec3( p0.x, p1.y, at.z ) ) + w1.x * w1.y * texture( map, vec3( p1, at.z ) ) ) / 16.0;
  }
  float sunTent5( sampler2DShadow map, vec2 size, vec3 at ) {
    vec2 uv = at.xy * size;
    vec2 base = floor( uv + 0.5 );
    vec2 s = uv + 0.5 - base;
    base -= 0.5;
    vec2 w0 = 4.0 - 3.0 * s;
    vec2 w2 = 1.0 + 3.0 * s;
    vec2 p0 = ( base + ( 3.0 - 2.0 * s ) / w0 - 2.0 ) / size;
    vec2 p1 = ( base + ( 3.0 + s ) / 7.0 ) / size;
    vec2 p2 = ( base + s / w2 + 2.0 ) / size;
    float a = w0.x * texture( map, vec3( p0, at.z ) ) + 7.0 * texture( map, vec3( p1.x, p0.y, at.z ) ) + w2.x * texture( map, vec3( p2.x, p0.y, at.z ) );
    float b = w0.x * texture( map, vec3( p0.x, p1.y, at.z ) ) + 7.0 * texture( map, vec3( p1, at.z ) ) + w2.x * texture( map, vec3( p2.x, p1.y, at.z ) );
    float c = w0.x * texture( map, vec3( p0.x, p2.y, at.z ) ) + 7.0 * texture( map, vec3( p1.x, p2.y, at.z ) ) + w2.x * texture( map, vec3( p2, at.z ) );
    return ( w0.y * a + 7.0 * b + w2.y * c ) / 144.0;
  }

  // How far inside map i this fragment lies: 0 outside, 1 past a narrow rim, over which a finer map takes over from a coarser one.
  float sunWithin( vec3 at ) {
    vec2 rim = min( at.xy, 1.0 - at.xy );
    return at.z > 0.0 && at.z < 1.0 ? clamp( min( rim.x, rim.y ) * 40.0, 0.0, 1.0 ) : 0.0;
  }

  // The part of the sun that reaches this fragment.
  float sunShare() {
    #define SUN_AT( i ) vec3( vDirectionalShadowCoord[ i ].xy, vDirectionalShadowCoord[ i ].z + directionalLightShadows[ i ].shadowBias )
    #define SUN_SIZE( i ) directionalLightShadows[ i ].shadowMapSize
    float lit = 1.0;
    vec3 wide = SUN_AT( 0 ), front = SUN_AT( 1 ), door = SUN_AT( 2 );
    float inDoor = sunWithin( door );
    float inFront = inDoor < 1.0 ? sunWithin( front ) : 0.0;
    if ( inDoor < 1.0 ) {
      if ( inFront < 1.0 && all( greaterThan( wide, vec3( 0.0 ) ) ) && all( lessThan( wide, vec3( 1.0 ) ) ) ) lit = sunTent5( directionalShadowMap[ 0 ], SUN_SIZE( 0 ), wide );
      if ( inFront > 0.0 ) lit = mix( lit, sunTent3( directionalShadowMap[ 1 ], SUN_SIZE( 1 ), front ), inFront );
    }
    if ( inDoor > 0.0 ) lit = mix( lit, sunTent5( directionalShadowMap[ 2 ], SUN_SIZE( 2 ), door ), inDoor );
    if ( lit > 0.0 ) {
      vec3 near = SUN_AT( 4 ), street = SUN_AT( 3 );
      float inNear = sunWithin( near );
      float free = 1.0;
      if ( inNear < 1.0 && sunWithin( street ) > 0.0 ) free = sunTent3( directionalShadowMap[ 3 ], SUN_SIZE( 3 ), street );
      if ( inNear > 0.0 ) free = mix( free, sunTent5( directionalShadowMap[ 4 ], SUN_SIZE( 4 ), near ), inNear );
      lit = min( lit, free );
    }
    return lit;
  }
#endif
`;

/** Puts the maps' reading into three's shader library; call once, before the first material compiles. */
export function installSunShadows(): void {
  const chunks = ShaderChunk as Record<string, string>;
  const pars = chunks['shadowmap_pars_fragment'] ?? '';
  if (pars.includes('sunShare')) return;
  const lights = chunks['lights_fragment_begin'] ?? '';
  if (!THREE_LOOP.test(lights)) throw new Error("installSunShadows: three.js's lights_fragment_begin has no loop over directional lights to replace.");
  chunks['lights_fragment_begin'] = lights.replace(THREE_LOOP, () => sun);
  chunks['shadowmap_pars_fragment'] = `${pars}\n${share}`;
}

export class SunShadows {
  /** Everything that moves and throws a shadow, and nothing else. */
  readonly movers = new Group();
  private stillDirty = true;
  private moversDirty = true;

  /** `sun` keeps the whole museum's map; its dark companions join `scene` after it. */
  constructor(renderer: WebGLRenderer, scene: Scene, sun: DirectionalLight, toSun: Vector3, casters: Box3) {
    this.movers.name = 'movers';
    scene.add(this.movers);
    const limit = renderer.capabilities.maxTextureSize;
    const still = [sun];
    const moving: DirectionalLight[] = [];
    for (const { name, box: region, texels, moves } of REGIONS) {
      const light = new DirectionalLight(0x000000, 0);
      light.name = name;
      light.castShadow = true;
      const fit = fitRegion(region, casters, toSun);
      light.position.copy(fit.position);
      light.target.position.copy(fit.target);
      const { shadow } = light;
      const { camera } = shadow;
      camera.up.copy(fit.up);
      camera.left = -fit.width / 2;
      camera.right = fit.width / 2;
      camera.bottom = -fit.height / 2;
      camera.top = fit.height / 2;
      camera.near = 0.1;
      camera.far = fit.depth;
      camera.updateProjectionMatrix();
      const size = Math.min(texels, limit);
      shadow.mapSize.set(size, size);
      const texel = Math.max(fit.width, fit.height) / size;
      shadow.normalBias = 1.6 * texel;
      shadow.bias = -0.004 / fit.depth;
      scene.add(light, light.target);
      (moves ? moving : still).push(light);
    }

    // three.js draws shadow maps at the start of a render, all lights with all objects. Which light sees what is decided here.
    const { shadowMap } = renderer;
    const draw = shadowMap.render.bind(shadowMap);
    shadowMap.render = (lights: Light[], rendered: Scene, camera: Camera): void => {
      // A picture without the sun in it (the clouds, a reflection map) leaves the maps for the next that has it.
      if (lights.length === 0 || (!this.stillDirty && !this.moversDirty)) return;
      if (rendered !== scene) scene.updateMatrixWorld();
      const { visible } = this.movers;
      if (this.stillDirty) {
        this.movers.visible = false;
        shadowMap.needsUpdate = true;
        draw(still, scene, camera);
        this.movers.visible = visible;
      }
      shadowMap.needsUpdate = true;
      draw(moving, this.movers as unknown as Scene, camera);
      shadowMap.needsUpdate = false;
      this.stillDirty = false;
      this.moversDirty = false;
    };
  }

  /** The model or its cut changed: every map is drawn again with the next frame. */
  changed(): void {
    this.stillDirty = true;
  }

  /** Something among the movers moved. */
  moved(): void {
    this.moversDirty = true;
  }
}
