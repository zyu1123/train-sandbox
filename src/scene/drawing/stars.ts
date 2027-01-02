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
    #ifdef TRUE_MOON
    // nearly full, with its seas, and a little darker towards the side where it wanes
    const float R = 0.030;
    vec3 right = normalize(cross(MOON, vec3(0.0, 1.0, 0.0)));
    vec2 on = vec2(dot(off, right), dot(off, cross(right, MOON))) / R;
    float r2 = dot(on, on);
    sky += vec3(0.090, 0.105, 0.130) * clear * exp(-max(far / R - 1.0, 0.0) * 0.85);
    sky += vec3(0.030, 0.038, 0.050) * clear * exp(-max(far / R - 1.0, 0.0) * 0.16);
    if (r2 < 1.1) {
      float seas = 0.0;
      seas = max(seas, 1.0 - smoothstep(0.20, 0.44, length((on - vec2(-0.36, 0.34)) * vec2(1.0, 1.15))));
      seas = max(seas, 1.0 - smoothstep(0.12, 0.30, length(on - vec2(0.18, 0.44))));
      seas = max(seas, 1.0 - smoothstep(0.13, 0.33, length(on - vec2(0.42, 0.16))));
      seas = max(seas, 0.9 - 0.9 * smoothstep(0.18, 0.50, length((on - vec2(-0.55, -0.08)) * vec2(1.25, 0.85))));
      seas = max(seas, 0.8 - 0.8 * smoothstep(0.08, 0.26, length(on - vec2(-0.20, -0.36))));
      seas = max(seas, 0.7 - 0.7 * smoothstep(0.04, 0.15, length(on - vec2(0.72, 0.36))));
      float rays = 1.0 - smoothstep(0.03, 0.16, length(on - vec2(-0.08, -0.70)));
      float deep = sqrt(max(1.0 - r2, 0.0));
      float lit = smoothstep(-0.12, 0.42, dot(vec3(on, deep), normalize(vec3(0.62, 0.18, 0.76))));
      vec3 face = vec3(0.955, 0.945, 0.900) * (1.0 - 0.20 * seas + 0.05 * rays) * mix(0.86, 1.0, deep);
      float edge = 1.0 - smoothstep(1.0 - 2.0 * fwidth(far) / R, 1.0, sqrt(r2));
      sky = mix(sky, mix(sky, face, lit), edge * clear);
    }
    #else
    float disc = 1.0 - smoothstep(0.0315, 0.0330, far);
    // the shadow on it, and the pen round it
    float dark = 1.0 - smoothstep(0.0300, 0.0320, length(off - vec3(-0.016, 0.010, 0.0)));
    vec3 moon = mix(vec3(0.985, 0.945, 0.800), sky * 1.12, dark);
    sky += vec3(0.30, 0.28, 0.20) * clear * exp(-max(far - 0.03, 0.0) * 16.0) * (1.0 - disc);
    sky = mix(sky, moon, disc * clear);
    #endif
  }
  return sky;
}
`;
