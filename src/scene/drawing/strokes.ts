/**
 * The strokes of the pen that belong to a surface, in the language of the
 * graphics card: hatching in the shade, tiles, stones, grass. It counts on the
 * names of the marks being defined, and on `inkLook` being called first.
 *
 * How fast something changes from one pixel to the next is worked out by hand,
 * from two differences that are taken once, before anything is decided. The
 * card has a function for it, but Direct3D cannot ask that inside a branch: it
 * would work out every mark there is for every pixel, and throw all but one away.
 */
export const STROKES = /* glsl */ `
uniform float uRatio;

/** How far one goes on the model from a rendered pixel to the next one, across the picture and up. */
vec3 inkRight;
vec3 inkUp;
/** Millimetres of the model that one CSS pixel covers here. */
float inkMm;

void inkLook(vec3 p) {
  inkRight = dFdx(p);
  inkUp = dFdy(p);
  inkMm = max(max(length(inkRight), length(inkUp)) * uRatio, 1e-4);
}

/** By how much something differs between neighbouring pixels that grows by so much with every millimetre along each axis. */
float inkChange(vec3 slope) {
  return abs(dot(inkRight, slope)) + abs(dot(inkUp, slope));
}

float inkHash(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}

float inkNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 o = vec2(0.0, 1.0);
  return mix(
    mix(mix(inkHash(i), inkHash(i + o.yxx), f.x), mix(inkHash(i + o.xyx), inkHash(i + o.yyx), f.x), f.y),
    mix(mix(inkHash(i + o.xxy), inkHash(i + o.yxy), f.x), mix(inkHash(i + o.xyy), inkHash(i + o.yyy), f.x), f.y),
    f.z);
}

/** The same noise in x, and in yzw how it grows along each axis. */
vec4 inkSlopes(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  vec3 du = 6.0 * f * (1.0 - f);
  vec2 o = vec2(0.0, 1.0);
  float a = inkHash(i);
  float b = inkHash(i + o.yxx);
  float c = inkHash(i + o.xyx);
  float d = inkHash(i + o.yyx);
  float e = inkHash(i + o.xxy);
  float g = inkHash(i + o.yxy);
  float h = inkHash(i + o.xyy);
  float k = inkHash(i + o.yyy);
  vec3 one = vec3(b, c, e) - a;
  vec3 two = vec3(a - b - c + d, a - c - e + h, a - b - e + g);
  float three = b + c - d + e - g - h + k - a;
  return vec4(
    a + dot(one, u) + dot(two, u * u.yzx) + three * u.x * u.y * u.z,
    du * (one + u.yzx * two + u.zxy * two.zxy + three * u.yzx * u.zxy));
}

/** A pen line, given how many CSS pixels away its middle is. */
float inkLine(float away, float width) {
  float soft = 0.55 / uRatio;
  return 1.0 - smoothstep(width * 0.5 - soft, width * 0.5 + soft, away);
}

/**
 * Parallel strokes across x, a distance in millimetres, which changes by so
 * much from pixel to pixel. Their spacing doubles and halves with the size on
 * the page, so they stay about gap pixels apart.
 */
float inkStrokes(float x, float change, float gap, float width) {
  float mm = max(change * uRatio, 1e-4);
  float level = log2(gap * mm);
  float pitch = exp2(floor(level) + 1.0);
  float u = x / pitch;
  float every = abs(fract(u + 0.5) - 0.5) * pitch / mm;
  float between = abs(fract(u) - 0.5) * pitch / mm;
  return max(inkLine(every, width), inkLine(between, width) * (1.0 - smoothstep(0.25, 0.85, fract(level))));
}

/** Slanting strokes, ruled, that stick to the object whichever way its faces turn. */
float inkHatch(vec3 p) {
  const vec3 SLANT = vec3(0.9, 0.8, 0.9);
  return inkStrokes(dot(p, SLANT), inkChange(SLANT), 4.6, 0.8) * smoothstep(0.12, 0.30, inkNoise(p * 0.10 + 3.0));
}

float inkSegment(vec2 p, vec2 a, vec2 b) {
  vec2 d = b - a;
  return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0));
}

/** Here a tuft of grass, there two pebbles, and mostly nothing. */
float inkTufts(vec2 p, float mm) {
  const float CELL = 34.0;
  vec2 id = floor(p / CELL);
  float kind = inkHash(vec3(id, 1.0));
  float drawn = 0.0;
  if (kind < 0.42 && mm < 2.3) {
    vec2 at = (fract(p / CELL) - 0.5) * CELL;
    at -= (vec2(inkHash(vec3(id, 2.0)), inkHash(vec3(id, 3.0))) - 0.5) * CELL * 0.45;
    float away = 1e3;
    if (kind < 0.34) {
      for (int i = 0; i < 4; i++) {
        float k = float(i) - 1.5;
        float reach = 4.5 + 4.0 * inkHash(vec3(id, 5.0 + k));
        float lean = k * 0.36 + (kind - 0.17) * 1.5;
        vec2 foot = vec2(k * 0.9, 0.0);
        away = min(away, inkSegment(at, foot, foot + vec2(sin(lean), -cos(lean)) * reach));
      }
    } else {
      away = min(abs(length(at * vec2(1.0, 1.5)) - 1.9), abs(length((at - vec2(4.2, 0.9)) * vec2(1.0, 1.4)) - 1.3));
    }
    drawn = inkLine(away / mm, 0.85) * (1.0 - smoothstep(1.5, 2.3, mm));
  }
  return drawn;
}

/** Loose ballast: small stones, drawn here and there rather than one by one. */
float inkStones(vec2 p) {
  const float CELL = 1.25;
  float size = CELL / inkMm; // of a stone, in CSS pixels
  float stones = 0.0;
  if (size > 1.3) {
    vec2 i = floor(p / CELL);
    vec2 f = fract(p / CELL);
    float first = 8.0;
    float second = 8.0;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 g = vec2(float(x), float(y));
        vec2 o = g + 0.15 + 0.7 * vec2(inkHash(vec3(i + g, 4.0)), inkHash(vec3(i + g, 9.0))) - f;
        float d = dot(o, o);
        if (d < first) { second = first; first = d; } else if (d < second) { second = d; }
      }
    }
    float gaps = inkLine((sqrt(second) - sqrt(first)) * 0.5 * size, 0.8) * smoothstep(3.0, 5.5, size);
    // from further off, a stone is a dot of the pen
    float dots = inkLine(sqrt(first) * size, 1.1) * step(0.62, inkHash(vec3(i, 6.0))) * smoothstep(1.3, 2.2, size);
    float drawn = smoothstep(0.34, 0.60, inkNoise(vec3(p * 0.16, 2.0)));
    stones = max(gaps * (0.22 + 0.50 * drawn), dots * 0.8);
  }
  return stones;
}

/** Contour lines of a noise field, which read as scribbled foliage. */
float inkScribble(vec3 p) {
  float level = log2(inkMm * 11.0);
  float cell = exp2(floor(level));
  float line = 0.0;
  for (int i = 0; i < 2; i++) {
    vec4 field = inkSlopes(p / cell) * 2.6;
    float away = abs(fract(field.x + 0.5) - 0.5) / max(inkChange(field.yzw / cell), 1e-4) / uRatio;
    line = max(line, inkLine(away, 0.8) * (i == 0 ? 1.0 - fract(level) : fract(level)));
    cell *= 2.0;
  }
  return line;
}

/** Which way it goes along a wall or across a roof, whichever way that faces. */
vec3 inkAlong() {
  vec3 n = abs(cross(inkRight, inkUp));
  return n.x > n.z ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
}

/** Lines at a pitch of their own, which can be seen from near enough only. */
float inkRuled(float x, float pitch) {
  float size = pitch / inkMm; // in CSS pixels
  return inkLine(abs(fract(x / pitch) - 0.5) * size, 0.7) * smoothstep(3.2, 7.0, size);
}

/** Smooth random values over the plane. */
float inkField(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 o = vec2(0.0, 1.0);
  return mix(
    mix(inkHash(vec3(i, 5.0)), inkHash(vec3(i + o.yx, 5.0)), f.x),
    mix(inkHash(vec3(i + o.xy, 5.0)), inkHash(vec3(i + o.yy, 5.0)), f.x), f.y);
}

/**
 * The ground of the table: three thin washes on paper, of bare earth, of straw
 * and of grass, each with the darker rim that a drying wash leaves. They are
 * on the yellow side, so that they sit with the paper.
 */
vec3 inkTurf(vec2 p) {
  float broad = 0.55 * inkField(p / 234.0) + 0.30 * inkField(p / 81.0 + 40.0) + 0.15 * inkField(p / 26.6 + 7.0);
  float green = clamp((broad - 0.3) / 0.4, 0.0, 1.0);
  vec3 colour = mix(vec3(0.918, 0.878, 0.773), vec3(0.878, 0.851, 0.722), clamp((green - 0.36) / 0.035, 0.0, 1.0));
  colour = mix(colour, vec3(0.804, 0.812, 0.678), clamp((green - 0.68) / 0.035, 0.0, 1.0));
  float rim = max(0.0, 1.0 - abs(green - 0.385) / 0.03) + max(0.0, 1.0 - abs(green - 0.705) / 0.03);
  return colour * (1.0 - 0.05 * rim);
}

/** How level the ground is here, 1 if it is quite, and how deep the water on it, or less than nothing where there is none. */
float inkLevel;
float inkDeep;

/** A thin wash that begins where \`x\` passes \`from\`, with a darker rim along its edge. */
vec3 inkWash(vec3 under, vec3 colour, float x, float from, float soft) {
  float part = (x - from) / soft;
  return mix(under, colour, clamp(part, 0.0, 1.0)) * (1.0 - 0.06 * max(0.0, 1.0 - abs(part - 0.5) * 1.1));
}

/**
 * The ground where somebody has shaped it: grass on the flanks of a hill, bare
 * rock where they are steep, and sand by the water, which is darker where it is
 * deep.
 */
vec3 inkLand(vec3 p) {
  vec3 colour;
  if (inkDeep > -0.5) {
    float uneven = inkField(p.xz / 13.0) - 0.5;
    colour = inkWash(vec3(0.640, 0.737, 0.730), vec3(0.576, 0.690, 0.698), inkDeep, 2.0 + 1.2 * uneven, 0.35);
    colour = inkWash(colour, vec3(0.525, 0.647, 0.663), inkDeep, 5.6 + 2.2 * uneven, 0.35);
  } else {
    colour = inkTurf(p.xz);
    float uneven = inkField(p.xz / 21.0) + 0.5 * inkField(p.xz / 7.0 + 9.0) - 0.75;
    float steep = 1.0 - inkLevel;
    colour = inkWash(colour, vec3(0.745, 0.757, 0.600), steep, 0.10 + 0.10 * uneven, 0.018);
    colour = inkWash(colour, vec3(0.788, 0.757, 0.647), steep, 0.34 + 0.14 * uneven, 0.022);
    colour = inkWash(colour, vec3(0.835, 0.773, 0.624), -p.y, 5.5 + 5.0 * uneven, 0.5);
  }
  return colour;
}

/** Ledges in the rock, drawn here and there. */
float inkLedges(vec3 p) {
  vec4 wave = inkSlopes(vec3(p.x, 0.0, p.z) * 0.045);
  float x = p.y + (wave.x - 0.5) * 16.0;
  vec3 slope = vec3(0.0, 1.0, 0.0) + 16.0 * 0.045 * vec3(wave.y, 0.0, wave.w);
  return inkStrokes(x, inkChange(slope), 7.0, 0.8) * smoothstep(0.42, 0.60, inkNoise(p * vec3(0.05, 0.11, 0.05) + 7.0));
}

/** Small waves: a short stroke here and there, and two of them where there is room. */
float inkRipples(vec2 p, float mm) {
  const vec2 CELL = vec2(19.0, 8.5);
  float drawn = 0.0;
  if (mm < 1.9) {
    p.x += 9.5 * mod(floor(p.y / CELL.y), 2.0);
    vec2 id = floor(p / CELL);
    if (inkHash(vec3(id, 21.0)) < 0.46) {
      vec2 at = (fract(p / CELL) - 0.5) * CELL;
      at -= (vec2(inkHash(vec3(id, 22.0)), inkHash(vec3(id, 23.0))) - 0.5) * vec2(6.0, 3.0);
      float half_ = 3.0 + 2.6 * inkHash(vec3(id, 24.0));
      at.y += 0.35 * cos(at.x * 1.1);
      drawn = inkLine(max(abs(at.y), abs(at.x) - half_) / mm, 0.8) * (1.0 - smoothstep(1.1, 1.9, mm));
    }
  }
  return drawn;
}

/** Blocks of stone laid across a street in courses, each half a block on from the last. */
float inkSetts(vec2 p) {
  const vec2 BLOCK = vec2(1.9, 3.4);
  float course = floor(p.x / BLOCK.x);
  float along = fract(p.y / BLOCK.y + 0.5 * mod(course, 2.0));
  float size = BLOCK.x / inkMm; // in CSS pixels
  float lines = max(inkLine(abs(fract(p.x / BLOCK.x + 0.5) - 0.5) * size, 0.7), inkLine((0.5 - abs(along - 0.5)) * BLOCK.y / inkMm, 0.7));
  return lines * smoothstep(3.0, 6.0, size);
}

/** The bark and the needles of a fir, which go round it. */
float inkNeedles(vec3 p, float shade) {
  vec4 wave = inkSlopes(p * 0.3);
  float round = atan(p.z, p.x) * 9.0 + (wave.x - 0.5) * 2.0;
  vec3 slope = vec3(-p.z, 0.0, p.x) * 9.0 / max(dot(p.xz, p.xz), 1e-4) + wave.yzw * 0.6;
  return inkStrokes(round, inkChange(slope), 3.6, 0.8) * smoothstep(0.35, 0.6, inkNoise(p * 0.35)) * (0.45 + 0.55 * shade);
}

/** The grain of a board, which is long and seldom straight. */
float inkGrain(vec3 p) {
  const vec3 LONG = vec3(0.02, 0.12, 0.02);
  vec4 wave = inkSlopes(p * LONG);
  float grain = p.y + (wave.x - 0.5) * 14.0;
  vec3 slope = vec3(0.0, 1.0, 0.0) + 14.0 * LONG * wave.yzw;
  return inkStrokes(grain, inkChange(slope), 6.0, 0.8) * smoothstep(0.3, 0.55, inkNoise(vec3(p.x * 0.03, p.y, p.z * 0.03)));
}

/** Slates and shingles, and the ribbed tiles of Japan. Fewer of the lines are drawn in some places than in others. */
float inkRoof(vec3 p, bool ribbed) {
  vec3 along = inkAlong();
  float across = dot(p, along);
  float worn = inkNoise(p * 0.2);
  float lines;
  if (ribbed) {
    lines = max(inkStrokes(across, inkChange(along), 4.4, 0.75), 0.7 * inkRuled(p.y, 1.1)) * (0.45 + 0.35 * worn);
  } else {
    // courses down the slope, and staggered joints between the tiles
    float down = p.y * 2.0;
    float joint = across + 1.7 * floor(down / 3.4);
    lines = max(
      inkStrokes(down, inkChange(vec3(0.0, 2.0, 0.0)), 4.2, 0.75),
      inkLine(abs(fract(joint / 3.4) - 0.5) * 3.4 / inkMm, 0.7) * smoothstep(4.0, 9.0, 3.4 / inkMm)) * (0.5 + 0.3 * worn);
  }
  return lines;
}

/** Courses of bricks, or of the glazed tiles on a block of flats. */
float inkBricks(vec3 p) {
  float joint = dot(p, inkAlong()) / 2.2 + 0.5 * mod(floor(p.y / 1.1), 2.0);
  float size = 1.1 / inkMm;
  return max(inkRuled(p.y, 1.1), inkLine(abs(fract(joint) - 0.5) * 2.0 * size, 0.6) * smoothstep(4.0, 8.0, size));
}

/** The strokes that belong to a kind of surface, at p on the model. */
float inkMark(float mark, vec3 p, float light) {
  float drawn = 0.0;
  if (mark != BARE) {
    float shade = 1.0 - smoothstep(0.05, 0.28, light);
    float hatch = 0.0;
    // most of what there is to see lies in the light
    if (shade > 0.0 && mark != NEEDLES && mark != PLANKS) hatch = shade * inkHatch(p);
    if (mark == PLAIN) {
      drawn = hatch;
    } else if (mark == TURF) {
      if (inkDeep > -0.5) {
        drawn = max(0.5 * hatch, 0.55 * inkRipples(p.xz, inkMm));
      } else {
        drawn = max(0.8 * hatch, inkTufts(p.xz, inkMm) * smoothstep(0.78, 0.92, inkLevel));
        if (inkLevel < 0.76) drawn = max(drawn, 0.5 * inkLedges(p) * (1.0 - smoothstep(0.60, 0.76, inkLevel)));
      }
    } else if (mark == GROUND) {
      // tufts are laid out on the map, and would be drawn out long on the flanks of a hill
      float level = abs(normalize(cross(inkRight, inkUp)).y);
      drawn = max(0.8 * hatch, inkTufts(p.xz, inkMm) * smoothstep(0.62, 0.80, level));
    } else if (mark == LAWN) {
      drawn = max(0.7 * hatch, 0.8 * max(inkTufts(p.xz * 4.5, inkMm * 4.5), inkTufts(p.zx * 5.5 + 11.0, inkMm * 5.5)));
    } else if (mark == PAPER) {
      drawn = 0.75 * hatch;
    } else if (mark == STONES) {
      drawn = max(0.8 * hatch, inkStones(vec2(p.x, p.z + p.y)));
    } else if (mark == LEAVES) {
      drawn = max(0.7 * hatch, inkScribble(p) * (0.35 + 0.65 * (1.0 - smoothstep(0.1, 0.75, light))));
    } else if (mark == NEEDLES) {
      drawn = inkNeedles(p, shade);
    } else if (mark == TILES || mark == PANTILES) {
      drawn = max(inkRoof(p, mark == PANTILES), 0.8 * hatch);
    } else if (mark == PLANKS) {
      drawn = inkGrain(p);
    } else if (mark == BOARDS) {
      drawn = max(0.45 * inkRuled(p.y, 1.7), hatch);
    } else if (mark == RIBS) {
      drawn = max(0.45 * inkRuled(dot(p, inkAlong()), 1.3), hatch);
    } else if (mark == BRICKS) {
      drawn = max(0.38 * inkBricks(p), hatch);
    } else if (mark == SETTS) {
      drawn = max(0.45 * inkSetts(p.xz), hatch);
    }
  }
  return drawn;
}
`;
