/**
 * How open to the sky each place is: less in corners, under eaves and where a
 * thing stands on the ground. It is worked out from the depths alone, in
 * pixels twice as large, from a few places round about that are turned by
 * another angle in each of four by four pixels. Whoever reads it takes the mean of as many.
 */
export const OPENNESS = /* glsl */ `
uniform sampler2D tSurface;
uniform sampler2D tDepth;
uniform vec2 uClip; // the camera's near and far planes
uniform vec2 uSpan; // half of what the camera sees at a distance of one

const float REACH = 20.0; // millimetres
const int LOOKS = 10;

vec3 placeOf(vec2 uv) {
  float off = (uClip.x * uClip.y) / (uClip.y - textureLod(tDepth, uv, 0.0).x * (uClip.y - uClip.x));
  return vec3((uv * 2.0 - 1.0) * uSpan, -1.0) * off;
}

void main() {
  vec2 size = vec2(textureSize(tDepth, 0));
  vec2 uv = (floor(gl_FragCoord.xy) * 2.0 + 0.5) / size;
  vec3 here = placeOf(uv);
  float open = 1.0;
  if (-here.z < 0.95 * uClip.y) {
    vec3 facing = normalize(textureLod(tSurface, uv, 0.0).xyz * 2.0 - 1.0);
    vec2 reach = clamp(REACH / (-here.z * 2.0 * uSpan) , 4.0 / size, vec2(0.12));
    ivec2 cell = ivec2(gl_FragCoord.xy) & 3;
    float turn = float((cell.x * 4 + cell.y) * 7 & 15) / 16.0;
    float shut = 0.0;
    for (int i = 0; i < LOOKS; i++) {
      float a = (float(i) * 0.381966 + turn) * 6.2831853;
      float r = (float(i) + 0.3 + 0.7 * turn) / float(LOOKS);
      vec3 to = placeOf(uv + vec2(cos(a), sin(a)) * r * reach) - here;
      float far = dot(to, to);
      float near = max(1.0 - far / (REACH * REACH), 0.0);
      shut += near * max(dot(to, facing) - 0.25 - 0.0004 * -here.z, 0.0) / sqrt(far + 0.05);
    }
    open = clamp(1.0 - 1.7 * shut / float(LOOKS), 0.0, 1.0);
  }
  result = vec4(open);
}
`;
