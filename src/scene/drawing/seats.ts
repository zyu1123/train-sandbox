import { COATS, HARD_SEAT as H, PLACES } from '../../data/trains/hardseat';

const f = (v: number): string => v.toFixed(4);
const colour = (hex: string): string => {
  const n = parseInt(hex.slice(1), 16);
  return `vec3(${[n >> 16, (n >> 8) & 255, n & 255].map((v) => f(v / 255)).join(', ')})`;
};

/**
 * A saloon that is not there. For every dot of a window it is worked out which
 * of the things in such a coach one would see through it from where one is, so
 * that they move behind each other as they ought to: the benches, the tables,
 * the racks with the luggage, the far windows, the tubes and the passengers. It
 * costs no faces at all, and nothing where no window is to be seen.
 */
export const SEATS = /* glsl */ `
#define SEAT_START ${f(H.long / 2 - H.from)}
#define SEAT_END ${f(H.long / 2 - H.from - H.bays * H.pitch)}
const float PITCH = ${f(H.pitch)};
const float INSIDE = ${f(H.within)};
const float PLACE[5] = float[5](${PLACES.map(f).join(', ')});
const vec3 COAT[${COATS.length}] = vec3[${COATS.length}](${COATS.map(colour).join(', ')});

float seatHit;   // how far off the nearest thing is that has been found
vec3 seatFacing; // which way it looks there
vec3 seatColour;

/** A box, if it is nearer than all else so far. */
bool seatBox(vec3 from, vec3 over, vec3 low, vec3 high, vec3 own) {
  vec3 a = (low - from) * over;
  vec3 b = (high - from) * over;
  vec3 near = min(a, b);
  vec3 far = max(a, b);
  float at = max(max(near.x, near.y), near.z);
  if (at < 0.0 || at > min(min(far.x, far.y), far.z) || at >= seatHit) return false;
  seatHit = at;
  seatFacing = at == near.x ? vec3(-sign(over.x), 0.0, 0.0) : at == near.y ? vec3(0.0, -sign(over.y), 0.0) : vec3(0.0, 0.0, -sign(over.z));
  seatColour = own;
  return true;
}

/** Something round: a head, or somebody's body. */
bool seatBall(vec3 from, vec3 way, vec3 middle, vec3 size, vec3 own) {
  vec3 o = (from - middle) / size;
  vec3 d = way / size;
  float a = dot(d, d);
  float b = dot(o, d);
  float c = b * b - a * (dot(o, o) - 1.0);
  if (c < 0.0) return false;
  float at = (-b - sqrt(c)) / a;
  if (at < 0.0 || at >= seatHit) return false;
  seatHit = at;
  seatFacing = normalize((o + d * at) / size);
  seatColour = own;
  return true;
}

/** What belongs to one window: \`from\` is measured from the middle of it here. */
void seatBay(vec3 from, vec3 way, vec3 over, int bay) {
  const vec3 SEAT = ${colour('#3f6f9e')};
  const vec3 LINEN = ${colour('#efece0')};
  const vec3 BOARD = ${colour('#d9d3c0')};
  for (int k = 0; k < 2; k++) {
    float e = k == 0 ? -1.0 : 1.0; // which of the two benches
    float wall = e * PITCH * 0.5;
    float front = wall - e * ${f(H.thick)};
    float edge = wall - e * ${f(H.deep)};
    for (int s = 0; s < 2; s++) {
      float z0 = s == 0 ? -INSIDE : ${f(H.two)};
      float z1 = s == 0 ? ${f(H.three)} : INSIDE;
      if (seatBox(from, over, vec3(min(wall, front), ${f(H.cushion - 0.4)}, z0), vec3(max(wall, front), ${f(H.back)}, z1), SEAT)) {
        // a white cloth over the head of every place
        vec3 at = from + way * seatHit;
        float each = s == 0 ? ${f((H.three + H.within) / 3)} : ${f((H.within - H.two) / 2)};
        if (at.y > ${f(H.back - 1.45)} && abs(fract((at.z - z0) / each) - 0.5) < 0.46) seatColour = LINEN;
      }
      seatBox(from, over, vec3(min(front, edge), ${f(H.cushion - 0.8)}, z0), vec3(max(front, edge), ${f(H.cushion)}, z1), SEAT);
    }
    if (uFolk) for (int p = 0; p < 5; p++) {
      if ((bay * 3 + k * 5 + p * 2 + bay * p) % 7 >= 2) continue;
      vec3 seat = vec3(e * 3.5, ${f(H.cushion)}, PLACE[p]);
      int look = bay * 3 + k * 2 + p * 5;
      vec3 coat = COAT[look % ${COATS.length}];
      // most of what a ray could meet of somebody lies within this
      vec3 to = seat + vec3(-e * 0.8, 2.6, 0.0) - from;
      if (dot(cross(to, way), cross(to, way)) > 11.0) continue;
      seatBall(from, way, seat + vec3(0.0, 1.75, 0.0), vec3(0.8, 2.05, 1.2), coat);
      seatBall(from, way, seat + vec3(-e * 1.35, 0.55, 0.0), vec3(1.5, 0.5, 1.0), vec3(0.20, 0.23, 0.29));
      seatBall(from, way, seat + vec3(-e * 0.95, 1.6, 0.0), vec3(0.85, 0.32, 1.25), coat * 0.9);
      if (seatBall(from, way, seat + vec3(-e * 0.1, 4.72, 0.0), vec3(0.62, 0.78, 0.56), vec3(0.88, 0.71, 0.58))) {
        vec3 on = from + way * seatHit - seat;
        if (on.y > 5.05 || -e * on.x < -0.02 || (look % 2 == 1 && abs(on.z) > 0.36)) seatColour = look % 5 == 4 ? vec3(0.55, 0.54, 0.52) : vec3(0.15, 0.12, 0.11);
      }
    }
  }
  for (int s = 0; s < 2; s++) {
    float e = s == 0 ? -1.0 : 1.0;
    float out2 = s == 0 ? 3.4 : 2.6;
    float a = e * INSIDE;
    float b = e * (INSIDE - out2);
    seatBox(from, over, vec3(-1.25, ${f(H.table - 0.11)}, min(a, b)), vec3(1.25, ${f(H.table + 0.11)}, max(a, b)), BOARD);
    b = e * (INSIDE - 2.9);
    seatBox(from, over, vec3(-PITCH * 0.5, ${f(H.rack - 0.1)}, min(a, b)), vec3(PITCH * 0.5, ${f(H.rack + 0.06)}, max(a, b)), vec3(0.60, 0.63, 0.61));
    if (uFolk) for (int k = 0; k < 2; k++) {
      int n = (bay * 5 + k * 3 + s * 2) % 7;
      if (n == 6) continue;
      float wide = 1.3 + float(n % 3) * 0.25;
      float x = (float(k) - 0.5) * 4.6;
      vec3 own = n == 0 ? ${colour('#7c3f3a')} : n == 1 ? ${colour('#31465f')} : n == 2 ? ${colour('#5d5346')} : n == 3 ? ${colour('#c2a35e')} : n == 4 ? ${colour('#3b3d40')} : ${colour('#56724f')};
      float z = e * (INSIDE - 1.5);
      seatBox(from, over, vec3(x - wide, ${f(H.rack + 0.06)}, z - 1.1), vec3(x + wide, ${f(H.rack + 1.36)} + float(n % 2) * 0.5, z + 1.1), own);
    }
  }
}

vec3 inkSeats() {
  // the curtains on this side hang right behind the glass
  float near = abs(fract((SEAT_START - vAt.x) / PITCH) - 0.5) * PITCH;
  if (near > 2.3) return ${colour('#8fb0c4')} * (0.86 + 0.14 * sin(vAt.x * 16.0)) * mix(0.8, uCabin.a > 0.0 ? 0.62 : 0.5, uNight);
  vec3 way = normalize(vAt - vEye);
  way = mix(way, vec3(1e-4), lessThan(abs(way), vec3(1e-4)));
  vec3 over = 1.0 / way;
  float side = sign(way.z);
  // the floor, the ceiling, the far side and the walls at both ends
  float toFloor = (${f(H.floor)} - vAt.y) * over.y;
  float toTop = (${f(H.ceiling)} - vAt.y) * over.y;
  float toSide = (side * INSIDE - vAt.z) * over.z;
  float toEnd = ((way.x > 0.0 ? SEAT_START : SEAT_END) - vAt.x) * over.x;
  float flat2 = way.y > 0.0 ? toTop : toFloor;
  seatHit = min(min(flat2, toSide), toEnd);
  vec3 at = vAt + way * seatHit;
  vec3 wall = ${colour('#e6e2d3')};
  float soft = clamp(inkMm, 0.03, 0.5);
  if (seatHit == flat2) {
    seatFacing = vec3(0.0, -sign(way.y), 0.0);
    seatColour = way.y > 0.0 ? wall : ${colour('#77807a')};
    if (way.y > 0.0 && uCabin.a > 0.0) {
      // one long tube behind the other
      float along = abs(fract((SEAT_START - at.x) / PITCH) - 0.5) * PITCH;
      float off = abs(abs(at.z) - ${f(H.tube)});
      if (off < 0.28 && along < 4.1) return vec3(1.0);
    }
  } else if (seatHit == toSide) {
    seatFacing = vec3(0.0, 0.0, -side);
    seatColour = wall;
    float across = abs(fract((SEAT_START - at.x) / PITCH) - 0.5) * PITCH;
    float open = max(across - 2.95, abs(at.y - 16.05) - 2.75);
    if (open < 0.0) {
      // out on the other side, between the curtains
      bool isCurtain = across > 2.2;
      if (!isCurtain) return mix(vec3(0.80, 0.84, 0.82), vec3(0.10, 0.125, 0.18), uNight);
      seatColour = ${colour('#8fb0c4')} * (0.88 + 0.12 * sin(at.x * 16.0));
    } else seatColour *= 1.0 - 0.35 * (1.0 - smoothstep(0.0, 0.12 + soft, open));
  } else {
    seatFacing = vec3(-sign(way.x), 0.0, 0.0);
    seatColour = abs(at.z - ${f((H.three + H.two) / 2)}) < 1.45 && at.y < 20.1 ? vec3(0.60, 0.63, 0.61) : wall;
  }
  // through one bay after the other. Nobody looks further along a coach than that from outside
  int bay = int(floor((SEAT_START - vAt.x) / PITCH));
  int step2 = way.x > 0.0 ? -1 : 1;
  for (int i = 0; i < 4; i++) {
    if (bay < 0 || bay >= ${H.bays}) break;
    float middle = SEAT_START - (float(bay) + 0.5) * PITCH;
    seatBay(vec3(vAt.x - middle, vAt.y, vAt.z), way, over, bay);
    // is there anything nearer than where the next one begins?
    if (seatHit <= (middle + sign(way.x) * PITCH * 0.5 - vAt.x) * over.x + 0.01) break;
    bay += step2;
  }
  at = vAt + way * seatHit;
  // the tubes shine down from both sides of the middle, and it is darker under the seats
  vec3 up = vec3(0.0, ${f(H.ceiling)} - at.y, (at.z > 0.0 ? 1.0 : -1.0) * ${f(H.tube)} - at.z);
  float square = 0.42 + 0.58 * max(dot(seatFacing, normalize(up)), 0.0);
  float low = smoothstep(${f(H.floor - 1)}, ${f(H.back)}, at.y);
  float lit = uCabin.a * square * (0.5 + 0.6 * low);
  // by day it comes in through the windows
  float day = mix(0.62, 0.55, uNight) * (0.5 + 0.35 * low + 0.15 * abs(seatFacing.z));
  return min(seatColour * (uCabin.a > 0.0 ? uCabin.rgb * mix(max(lit * 0.75, day), lit, uNight) : vec3(day)), vec3(1.0));
}
`;
