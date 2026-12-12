/**
 * Approximate the warm overhead lighting in display cases with the standard material's own
 * diffuse and specular response. The direction is fixed in the building. Limiting this light to
 * objects keeps it off the walls and out of the scene's light loop. Pictures have their own fill.
 */
export const exhibitLight = /* glsl */ `
  IncidentLight exhibit;
  exhibit.visible = true;
  exhibit.direction = mat3(viewMatrix) * normalize(vec3(.48, .8, .36));
  exhibit.color = vec3(1.32, 1.22, 1.09);
  RE_Direct(exhibit, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
`;
