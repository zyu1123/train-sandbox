/**
 * Before anything is inked, a quick look at where there can be lines at all.
 * Most of a picture is ground, walls and sheet, where nothing jumps, and
 * following the pen there would be work for nothing.
 */

/** Blocks of so many pixels a side are looked at as one. */
export const BLOCK = 4;

/** In each block: does the depth jump (r), does the direction or the colour (g)? The limits lie well below those at which a line begins. */
export const SURVEY = /* glsl */ `
uniform sampler2D tColour;
uniform sampler2D tSurface;
uniform sampler2D tChanges;
uniform sampler2D tDepth;
uniform vec2 uClip; // the camera's near and far planes

float most(vec4 v) {
  v.xy = max(v.xy, v.zw);
  return max(v.x, v.y);
}

float most(vec3 v) {
  return max(max(v.x, v.y), v.z);
}

float depth(ivec2 at) {
  return texelFetch(tDepth, at, 0).x;
}

void main() {
  ivec2 corner = ivec2(gl_FragCoord.xy) * ${BLOCK};

  // Five by five depths, one row and one column into the next blocks. On a
  // flat surface they change evenly, and every step is as big as the one before.
  vec4 row, below, lower;
  float end, endBelow, endLower;
  float deepest = 0.0;
  float bend = 0.0;
  for (int y = 0; y < 5; y++) {
    row = vec4(depth(corner + ivec2(0, y)), depth(corner + ivec2(1, y)), depth(corner + ivec2(2, y)), depth(corner + ivec2(3, y)));
    end = depth(corner + ivec2(4, y));
    deepest = max(deepest, max(most(row), end));
    bend = max(bend, most(abs(row.xyz - 2.0 * row.yzw + vec3(row.zw, end))));
    if (y > 1) bend = max(bend, max(most(abs(lower - 2.0 * below + row)), abs(endLower - 2.0 * endBelow + end)));
    lower = below;
    below = row;
    endLower = endBelow;
    endBelow = end;
  }
  float edge = step(0.0004 * (uClip.y / (uClip.y - uClip.x) - deepest), bend);

  // Each of nine looks takes in two by two pixels, six by six in all.
  vec2 pixel = 1.0 / vec2(textureSize(tDepth, 0));
  vec3 n0 = vec3(1.0), n1 = vec3(0.0), c0 = vec3(1.0), c1 = vec3(0.0);
  for (int i = 0; i < 9; i++) {
    vec2 at = (vec2(corner) + 1.0 + 2.0 * vec2(i % 3, i / 3)) * pixel;
    vec3 n = textureLod(tSurface, at, 0.0).xyz;
    vec3 c = textureLod(tColour, at, 0.0).rgb;
    n0 = min(n0, n);
    n1 = max(n1, n);
    c0 = min(c0, c);
    c1 = max(c1, c);
  }
  float change = step(0.05, most(n1 - n0));
  if (change == 0.0 && most(c1 - c0) > 0.025) {
    // on soft ground the colours run into one another without a line
    float weight = 0.0;
    for (int i = 0; i < 9; i++) {
      weight = max(weight, textureLod(tChanges, (vec2(corner) + 1.0 + 2.0 * vec2(i % 3, i / 3)) * pixel, 0.0).r);
    }
    change = step(0.01, weight);
  }
  result = vec4(edge, change, 0.0, 1.0);
}
`;

/** The same, seen from further off: is there an edge in this block or one next to it (r), up to two blocks away (g), a change next to it (b)? */
export const SPREAD = /* glsl */ `
uniform sampler2D tFound;

void main() {
  // a look at the corner where four blocks meet sees all four
  vec2 block = 1.0 / vec2(textureSize(tFound, 0));
  vec2 near = vec2(0.0);
  for (int i = 0; i < 4; i++) {
    near = max(near, textureLod(tFound, (gl_FragCoord.xy + vec2(i & 1, i >> 1) - 0.5) * block, 0.0).rg);
  }
  float far = near.r;
  for (int i = 0; i < 9; i++) {
    far = max(far, textureLod(tFound, (gl_FragCoord.xy + 1.5 * (vec2(i % 3, i / 3) - 1.0)) * block, 0.0).r);
  }
  result = vec4(step(0.01, vec3(near.r, far, near.g)), 1.0);
}
`;
