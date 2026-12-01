// Apply in model-local glTF coordinates before banking the entire model.
// The forward direction of Hover.glb and Bite.glb is +Z.
// Convert the bendDegrees from the pose to radians before calling.
void bendTail(inout vec3 position, inout vec3 normal, float bendRadians) {
    float depth = -position.z;
    if (depth <= 0.16 || abs(bendRadians) < 0.0001) return;

    float angle = bendRadians * clamp((depth - 0.16) / 0.44, 0.0, 1.15);
    float c = cos(angle);
    float s = sin(angle);
    float x = position.x;
    position.x = 0.44 * (1.0 - c) / bendRadians + x * c;
    position.z = -(0.16 + 0.44 * s / bendRadians - x * s);
    normal.xz = mat2(c, s, -s, c) * normal.xz;
}
