/** A few stars and the moon, for the sky of a clear night, drawn or in moonlight. */
export const STARS = /* glsl */ `
/** Any number between nought and one for each of these places. */
float dice(vec2 at) {
  return fract(sin(dot(at, vec2(127.1, 311.7))) * 43758.5453);
}

/** A sky with them in it, in the direction that somebody looks. The last number is how much of them is to be seen. */
vec3 starry(vec3 sky, vec3 way, float clear) {
  if (clear <= 0.0) return sky;
  // stars keep their places in the sky: one to every cell of a net, and not in every one of them
  vec2 net = vec2(atan(way.z, way.x) * 26.0, asin(way.y) * 26.0);
  vec2 cell = floor(net);
  float chance = dice(cell);
  if (way.y > 0.02 && chance > 0.58) {
    vec2 at = fract(net) - 0.5 - 0.6 * (vec2(dice(cell + 7.0), dice(cell + 13.0)) - 0.5);
    at.x *= max(cos(asin(way.y)), 0.2);
    float large = mix(0.018, 0.052, pow(dice(cell + 3.0), 4.0));
    float far = length(at);
    float star = 1.0 - smoothstep(large * 0.6, large * 1.1, far);
    // the brightest of them have rays, as they are drawn
    star = max(star, step(0.94, dice(cell + 3.0)) * (1.0 - smoothstep(0.004, 0.016, min(abs(at.x), abs(at.y)))) * (1.0 - smoothstep(0.03, 0.15, far)));
    sky = mix(sky, vec3(0.98, 0.95, 0.82), star * smoothstep(0.02, 0.14, way.y) * clear * mix(0.55, 1.0, dice(cell + 5.0)));
  }
  const vec3 MOON = vec3(-0.420, 0.300, -0.857);
  vec3 off = way - MOON;
  float far = length(off);
  if (dot(way, MOON) > 0.0) {
    float disc = 1.0 - smoothstep(0.0315, 0.0330, far);
    // the shadow on it, and the pen round it
    float dark = 1.0 - smoothstep(0.0300, 0.0320, length(off - vec3(-0.016, 0.010, 0.0)));
    vec3 moon = mix(vec3(0.985, 0.945, 0.800), sky * 1.12, dark);
    sky += vec3(0.30, 0.28, 0.20) * clear * exp(-max(far - 0.03, 0.0) * 16.0) * (1.0 - disc);
    sky = mix(sky, moon, disc * clear);
  }
  return sky;
}
`;
