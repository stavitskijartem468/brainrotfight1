// Feed the fragment shader the local vertex positions before and after the
// morph targets, both evaluated before the object transform. color is sRGB.
vec3 shadeBiteMouth(vec3 color, vec3 basePosition, vec3 morphedPosition) {
    float baseArea = length(cross(dFdx(basePosition), dFdy(basePosition)));
    float morphedArea = length(cross(dFdx(morphedPosition), dFdy(morphedPosition)));
    float mouth = smoothstep(1.40, 2.25, morphedArea / max(baseArea, 1e-8));
    return mix(color, vec3(0.060, 0.028, 0.022), 0.97 * mouth);
}
