/**
 * Approximate the warm overhead lighting in display cases with the standard material's own
 * diffuse and specular response. The direction is fixed in the building. Limiting this light to
 * objects keeps it off the walls and out of the scene's light loop. Pictures have their own fill.
 * Its strength is a spotlight's beside a gallery's lamps on the page, where a unit of light is 10,000 lux and the traced field (src/viewer/light/)
 * lights the room; the parts viewer has no field and shows the lamp at full strength in its studio light.
 */
export function exhibitLamp(direction: string, colour: string): string {
  return /* glsl */ `
  IncidentLight exhibit;
  exhibit.visible = true;
  exhibit.direction = ${direction};
  exhibit.color = ${colour};
  #ifdef USE_LIGHT_PROBES_GRID
    exhibit.color *= .24;
  #endif
  RE_Direct(exhibit, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
`;
}

/** GLSL for the brightness of the place, about a pale wall's: the traced field's mean here, or the parts viewer's studio, 1. For what a shader paints instead of mirroring. */
export const ROOM_LIGHT = /* glsl */ `
#ifdef USE_LIGHT_PROBES_GRID
  float roomLight = 1.2 * dot(fieldMean, vec3(.2126, .7152, .0722));
#else
  float roomLight = 1.;
#endif
`;

export const exhibitLight = exhibitLamp('mat3(viewMatrix) * normalize(vec3(.48, .8, .36))', 'vec3(1.32, 1.22, 1.09)');
