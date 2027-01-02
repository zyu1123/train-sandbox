import * as THREE from 'three';
import { reddened } from '../trains/kit/bulbs';
import { ACROSS, Tiles, UP, patchOf } from './tiles';

/**
 * The lamps that are lit, on trains, signals and crossings: what falls from
 * them on everything in front of them, and the shine round each. A train says
 * so in the `beam` of a mesh, and whatever else has lamps in a list of
 * `lights`. They are found there for every picture anew.
 */

export type Beam = 'head' | 'tail';

/** A single lamp by itself: where it is, which way it looks, and its colour. */
export interface Light {
  at: THREE.Vector3;
  way: THREE.Vector3;
  hue: string;
  /** How strong it is, if not as usual, and how far its light goes: that of a lamp indoors must not come through the floor. */
  strength?: number;
  reach?: number;
  /** There is a floor so far below it, through which nothing falls. */
  floor?: number;
  /** It is a bulb that hangs under a board: its shine is seen from every side, but not from above. */
  hangs?: boolean;
  /** It is as long as a coach, so far to either end along x, and falls out of the windows on both sides: nothing of it is under the floor. Only what the others leave of the lights there may be goes to these. */
  long?: number;
  /** It is seen from everywhere, unless something is in front of it, however little. It throws no light: what it lights knows that by itself. */
  bare?: boolean;
  /** The least thing in front of it hides its shine, such as the skirt that it hangs behind. */
  sunk?: boolean;
  /** It throws no light either, but is seen only from in front of it, like any other lamp: that of a car, whose light is on the map of the town. */
  mute?: boolean;
  /** It only throws light, and has no shine of its own. */
  unseen?: boolean;
  /** Like those of the windows, it gets only what the others leave of the lights there may be. */
  spare?: boolean;
  /** It is behind something on a road: a few of those are always among them. */
  road?: boolean;
  /** How large the shine round it is, if it is not one by the track. */
  size?: number;
}

/** So many of them can throw light in one picture, and so many can shine at the camera. If there are more, the nearest have it. */
const BEAMS = 64;
const GLOWS = 64;
/** And so many of those may be on the roads, which are seen from afar, while the bulbs in the coaches are mostly hidden. */
const ROADS = 24;
/** So many of the red lights that are thrown on the roads come before those in the coaches, of which a long train has enough for all there may be. */
const REDS = 16;
/** Lamps at one end of a vehicle are no further behind one another than this, in millimetres. */
const TOGETHER = 20;
/** Corners that are no further apart than this, in millimetres, belong to the same lamp. */
const ONE_LAMP = 2.6;
/** How far the light of a headlight goes, and that of any other lamp. */
export const [FAR, NEAR] = [620, 75];
/** How large the shine is round a headlight, a tail light, and a lamp that stands by the track. */
const [BROAD, SMALL, WIDE] = [1.15, 1.05, 1.7];

/** The sine of how high the camera stands over a hanging lamp when the board hides it. */
const HIDDEN = 0.38;

/** What the light of the trains is like: as red, green and blue, and not as a screen has it. */
const HEADLIGHT = new THREE.Vector3(1, 0.84, 0.6);
/** That of a newer one with light-emitting diodes, which is a little blue. */
const COLD = new THREE.Vector3(0.84, 0.88, 1.2);
const TAILLIGHT = new THREE.Vector3(1, 0.07, 0.04);
/** So much brighter than any other lamp of its size a tail light is, which is there to be seen from afar: its shine, and what it throws on the track. */
const [WARNS, REDDENS] = [2.2, 1.9];
/** The shine of one that is made up of many small lights, which would not be seen for themselves behind more of it. */
const DOTTED = 1.5;
/** Such a lamp lies flat in a long nose. Nothing keeps light from what is in its way, so it is small, and what it throws begins only beyond that nose: or the housings of the headlights before it would be red too. */
const [FLUSH, NOSE] = [0.62, 30];
/** Where its small lights stand in rows that are to be seen as such, there is a little shine along them: so large, and so strong for each place seen from near, and from so far away that it all runs into one. */
const ROWS = { size: 0.3, near: 0.5, far: 0.13 };
/** The headlights of such a nose light up their own housings: from a little above and behind the middle of either pair, so strongly, and so far. */
const HOUSED = { back: 0.9, up: 0.25, strength: 2.4, reach: 11 };
/** What a lantern throws on the track, which is little, and yellow. */
const LANTERN = new THREE.Vector3(0.3, 0.2, 0.09);
/** How far a headlight is turned down, for every millimetre ahead: the middle of its light meets the track some 150 mm in front of the train. Real ones look almost level, but far along the line, and a table has no room for that. */
const DIP = 0.12;
/** And a tail light, so that there is red on the track right behind the train. */
const RED_DIP = 0.45;

/** The middle of each of the lamps that a solid is made of. Nobody can tell any more once its corners are on the graphics card: it has to be asked when the solid is new. */
export function lampsOf(geometry: THREE.BufferGeometry): THREE.Vector3[] {
  const lamps: THREE.Box3[] = [];
  const { position } = geometry.attributes;
  const corner = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    corner.fromBufferAttribute(position, i);
    const near = lamps.find((box) => box.distanceToPoint(corner) < ONE_LAMP && Math.sign(Math.round(box.min.z)) * corner.z >= -ONE_LAMP);
    if (near) near.expandByPoint(corner);
    else lamps.push(new THREE.Box3(corner.clone(), corner.clone()));
  }
  return lamps.map((box) => box.getCenter(new THREE.Vector3()));
}

const many = (count: number): THREE.Vector4[] => Array.from({ length: count }, () => new THREE.Vector4());
const hues = (count: number): THREE.Vector3[] => Array.from({ length: count }, () => new THREE.Vector3());

/** What is needed of one to light what falls. If it is on the side of a coach, that is in the way of its light: `out` leads away from there. */
type Falls = Pick<Thrown, 'at' | 'way' | 'hue'> & { out?: THREE.Vector3 };

/** What one lamp, or all at the same end of a train, throw on what is in front. */
interface Thrown {
  at: THREE.Vector3;
  way: THREE.Vector3;
  hue: THREE.Vector3;
  head: boolean;
  /** It is that of the tail lamps of a train. */
  tail?: boolean;
  size: number;
  reach?: number;
  floor?: number;
  hangs?: boolean;
  bare?: boolean;
  sunk?: boolean;
  mute?: boolean;
  spare?: boolean;
  road?: boolean;
  along?: THREE.Vector3;
}

/** The colours of lamps that have been met with already. */
const known = new Map<string, THREE.Vector3>();
function hueOf(color: string): THREE.Vector3 {
  let hue = known.get(color);
  if (!hue) known.set(color, (hue = new THREE.Vector3(...new THREE.Color(color).toArray())));
  return hue;
}

export class Beams {
  /** All places and directions are as the camera sees them. The fourth part of where a beam is from is 1 for a headlight, 0 for any other, and less than that, by how far its light goes, for one that says so; that of a glow its size, below 0 if the least thing in front hides it, and that of its colour how squarely the lamp is seen, below 0 if it hangs under a board. That of the way of a beam is how far below it there is a floor, or 0. */
  readonly uniforms = {
    uBeams: { value: 0 },
    uBeamAt: { value: many(BEAMS) },
    uBeamWay: { value: many(BEAMS) },
    uBeamHue: { value: hues(BEAMS) },
    uBeamLong: { value: hues(BEAMS) },
    uGlows: { value: 0 },
    uGlowAt: { value: many(GLOWS) },
    uGlowHue: { value: many(GLOWS) },
    tAsked: { value: null as THREE.Texture | null },
  };
  /** The headlights among them, the nearest first, as the camera sees them: what falls through their light shines. */
  heads: readonly Pick<Thrown, 'at' | 'way' | 'hue'>[] = [];
  /** And the tail lamps of the trains, whose light does not go far. */
  tails: readonly Falls[] = [];
  private readonly tiles = new Tiles();
  private readonly span = new THREE.Vector2();

  constructor() {
    this.uniforms.tAsked.value = this.tiles.texture;
  }
  private readonly lit: THREE.Object3D[] = [];

  clear(): void {
    this.lit.length = 0;
  }

  /** Take something in, if it has lamps that are lit. */
  note(thing: THREE.Object3D): void {
    if (thing.userData.beam || thing.userData.lights) this.lit.push(thing);
  }

  /** How many lamps are asked about a place in the picture, from 0 to 1 either way. */
  asked(x: number, y: number): [thrown: number, shining: number] {
    return this.tiles.asked(x, y);
  }

  dispose(): void {
    this.tiles.dispose();
  }

  /** Work out where all of them are for this camera, in a picture that has so many CSS pixels to a millimetre at a distance of one. */
  through(camera: THREE.PerspectiveCamera, lens = 1000): void {
    const beams: Thrown[] = [];
    const glows: (Thrown & { facing: number })[] = [];
    const up = new THREE.Vector3(0, 1, 0).transformDirection(camera.matrixWorldInverse);
    const shine = (one: Thrown): void => {
      // the shine of a lamp can only be seen from in front of it, and that of one that hangs as long as the board over it is not in between
      const facing = one.bare ? 1 : one.hangs ? HIDDEN + up.dot(one.at) / one.at.length() : -one.way.dot(one.at) / one.at.length();
      if (one.at.z < 0 && facing > 0) glows.push({ ...one, facing: Math.min(facing, 1) });
    };
    // the headlights at one end of a train may be made of several parts, such as bulbs and rows of small lights, but they throw one light
    const falling: Falls[] = [];
    const ends: { of: THREE.Object3D; name: string }[] = [];
    for (const thing of this.lit) {
      const { power = 1 } = thing.userData as { power?: number };
      const part = power < 1 ? new THREE.Vector3(...reddened(power)) : null;
      // one that is not quite on yet gives less light, and that is redder
      const dim = (hue: THREE.Vector3): THREE.Vector3 => (part ? hue.clone().multiply(part) : hue);
      const seen = (at: THREE.Vector3): THREE.Vector3 => at.applyMatrix4(thing.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      const turned = (way: THREE.Vector3): THREE.Vector3 => way.transformDirection(thing.matrixWorld).transformDirection(camera.matrixWorldInverse);
      for (const { at, way, hue, strength = 1, reach, floor, hangs, bare, sunk, mute, unseen, spare, road, long, size = WIDE } of (thing.userData.lights ?? []) as Light[]) {
        if (strength <= 0) continue;
        const one = { at: seen(at.clone()), way: turned(way.clone()), hue: dim(hueOf(hue)), head: false, size, reach, floor, hangs, bare, sunk, mute, spare, road, along: long ? new THREE.Vector3(long, 0, 0).transformDirection(thing.matrixWorld).transformDirection(camera.matrixWorldInverse).multiplyScalar(long) : undefined };
        if (!long && !unseen) shine({ ...one, hue: one.hue.clone().multiplyScalar(mute ? strength : Math.min(strength, 1)) });
        if (bare || mute) continue;
        one.hue = one.hue.clone().multiplyScalar(strength);
        // its light begins right at the glass, so that some of it falls on the hood
        beams.push({ ...one, at: one.at.clone().addScaledVector(one.way, 0.2) });
      }
      const lamps = thing.userData.beam ? ((thing.userData.lamps ?? []) as [number, number, number][]) : [];
      if (!lamps.length) continue;
      const head = thing.userData.beam === 'head';
      if (head && thing.parent) {
        if (ends.some(({ of, name }) => of === thing.parent && name === thing.name)) continue;
        ends.push({ of: thing.parent, name: thing.name });
      }
      const way = turned(new THREE.Vector3(thing.name.startsWith('rear-') ? -1 : 1, head ? -DIP : -RED_DIP, 0));
      const hue = dim(head ? (thing.userData.cold ? COLD : HEADLIGHT) : TAILLIGHT);
      // a lantern with a flame in it is there to be seen, and not to see by
      const thrown = thing.userData.lantern && head ? dim(LANTERN) : hue;
      const flush = !head && thing.userData.dots;
      if (head && thing.userData.dots)
        for (const [x, y, z] of lamps) {
          const at = seen(new THREE.Vector3(x - Math.sign(x) * HOUSED.back, y + HOUSED.up, z));
          beams.push({ at, way, hue: hue.clone().multiplyScalar(HOUSED.strength), head: false, size: BROAD, reach: HOUSED.reach, spare: true });
        }
      const size = head ? BROAD : flush ? FLUSH : SMALL;
      const rows = !head && thing.userData.rows;
      // where lamps are at both ends of a coach, its light comes from those at the one that they shine from, and not from the middle between them
      const ahead = (x: number): number => (thing.name.startsWith('rear-') ? -x : x);
      const first = Math.max(...lamps.map(([x]) => ahead(x)));
      const middle = new THREE.Vector3();
      let many = 0;
      for (const lamp of lamps) {
        const at = seen(new THREE.Vector3(...lamp));
        if (ahead(lamp[0]) > first - TOGETHER) {
          middle.add(at);
          many++;
        } else if (!head) falling.push({ at: at.clone().addScaledVector(way, 1.5), way, out: turned(new THREE.Vector3(0, 0, Math.sign(lamp[2]))), hue: hue.clone().multiplyScalar(REDDENS) });
        // the shine gets no smaller than a few pixels, and then that of one place lies on that of the next
        const apart = rows ? Math.min((ROWS.size * lens) / (-1.3 * at.z || 1), 1) ** 2 : 1;
        const strength = rows ? ROWS.far + (ROWS.near - ROWS.far) * apart : flush ? DOTTED : WARNS;
        shine({ at, way, hue: head ? hue : hue.clone().multiplyScalar(strength), head, size: rows ? ROWS.size : size });
      }
      beams.push({ at: middle.divideScalar(many).addScaledVector(way, flush ? NOSE : 1.5), way, hue: head ? thrown : thrown.clone().multiplyScalar(REDDENS), head, tail: !head, size });
    }
    const { tiles, span } = this;
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) / camera.zoom;
    span.set(half * camera.aspect, half);
    // what is behind the camera for as far as its light goes is not to be seen
    const seen = beams.filter(({ at, head, along }) => at.z < (head ? FAR : NEAR + (along?.length() ?? 0)));
    const thrown = nearest(seen.filter(({ along, spare }) => !along && !spare), BEAMS);
    const inPicture = ({ at, reach, along }: Thrown): boolean => !!patchOf(at, (reach ?? NEAR) + (along?.length() ?? 0), span);
    const others = seen.filter((one) => (one.along || one.spare) && inPicture(one));
    const reds = nearest(others.filter(({ road }) => road), Math.min(REDS, BEAMS - thrown.length));
    thrown.push(...reds, ...nearest(others.filter((one) => !reds.includes(one)), BEAMS - thrown.length - reds.length));
    const first = (a: Pick<Thrown, 'at'>, b: Pick<Thrown, 'at'>): number => a.at.lengthSq() - b.at.lengthSq();
    this.heads = seen.filter(({ head }) => head).sort(first);
    // the lamp at the other end of the last coach lights only what falls past it
    this.tails = [...seen.filter(({ tail }) => tail), ...falling].sort(first);
    // those in the coaches and on the roads, of which there are a great many, get what the lamps of the trains and signals leave
    const shining = nearest(glows.filter(({ bare, mute }) => !bare && !mute), GLOWS);
    shining.push(...nearest(glows.filter(({ mute }) => mute), Math.min(ROADS, GLOWS - shining.length)));
    shining.push(...nearest(glows.filter(({ bare }) => bare), GLOWS - shining.length));
    const { uBeams, uBeamAt, uBeamWay, uBeamHue, uBeamLong, uGlows, uGlowAt, uGlowHue } = this.uniforms;
    uBeams.value = thrown.length;
    thrown.forEach(({ at, way, hue, head, reach, floor = 0, along }, i) => {
      uBeamLong.value[i].copy(along ?? NOWHERE);
      uBeamAt.value[i].set(at.x, at.y, at.z, head ? 1 : reach ? -reach : 0);
      uBeamWay.value[i].set(way.x, way.y, way.z, floor);
      uBeamHue.value[i].copy(hue);
    });
    uGlows.value = shining.length;
    shining.forEach(({ at, hue, size, facing, hangs, bare, sunk }, i) => {
      uGlowAt.value[i].set(at.x, at.y, at.z, bare || sunk ? -size : size);
      uGlowHue.value[i].set(hue.x, hue.y, hue.z, hangs ? -facing : facing);
    });

    tiles.clear();
    thrown.forEach(({ at, head, reach, along }, i) => {
      const patch = patchOf(at, (head ? FAR : (reach ?? NEAR)) + (along?.length() ?? 0), span);
      if (patch) tiles.mark(patch, i, i < 32 ? 0 : 2);
    });
    shining.forEach(({ at, size }, i) => {
      const [off, r] = [-at.z, 9 * Math.max(size, (1.3 * -at.z) / lens)];
      const part = (way: number, side: number): number => 0.5 + (0.5 * way) / off / side;
      const patch = { left: part(at.x - r, span.x), right: part(at.x + r, span.x), low: part(at.y - r, span.y), high: part(at.y + r, span.y) };
      if (patch.right >= 0 && patch.left <= 1 && patch.high >= 0 && patch.low <= 1) tiles.mark(patch, i, 1);
    });
    tiles.settle();
  }
}

const NOWHERE = new THREE.Vector3();

/** No more than so many, those next to the camera first. */
const nearest = <T extends Thrown>(all: T[], most: number): T[] => (all.length > most ? all.sort((a, b) => a.at.lengthSq() - b.at.lengthSq()).slice(0, most) : all);

/** What the lamps do, for a shader that knows `nearness`, and `uUp`. Places are in millimetres from the camera, colours are of light and not of the screen. */
export const LAMPLIGHT = /* glsl */ `
uniform int uBeams;
uniform vec4 uBeamAt[${BEAMS}];
uniform vec4 uBeamWay[${BEAMS}];
uniform vec3 uBeamHue[${BEAMS}];
uniform vec3 uBeamLong[${BEAMS}];
uniform int uGlows;
uniform vec4 uGlowAt[${GLOWS}];
uniform vec4 uGlowHue[${GLOWS}];
uniform usampler2D tAsked; // which of them have anything to do with a part of the picture: see tiles.ts

uvec4 asked(vec2 uv) {
  return texelFetch(tAsked, clamp(ivec2(uv * vec2(${ACROSS}.0, ${UP}.0)), ivec2(0), ivec2(${ACROSS - 1}, ${UP - 1})), 0);
}

/** The number of the lowest bit that is set. WebGL has no name for that, but the exponent of a power of two says it. */
int lowest(uint bits) {
  return int(floatBitsToUint(float(bits & (~bits + 1u))) >> 23u) - 127;
}

/** The light that falls from all of them on a place that faces this way. */
vec3 lamplight(vec2 uv, vec3 at, vec3 facing) {
  vec3 sum = vec3(0.0);
  uvec2 lefts = asked(uv).ra;
  for (int word = 0; word < 2; word++) for (uint left = lefts[word]; left != 0u; left &= left - 1u) {
    int i = word * 32 + lowest(left);
    bool head = uBeamAt[i].w > 0.5;
    float range = head ? ${FAR}.0 : uBeamAt[i].w < 0.0 ? -uBeamAt[i].w : ${NEAR}.0;
    vec3 to = at - uBeamAt[i].xyz;
    float length2 = dot(uBeamLong[i], uBeamLong[i]);
    if (length2 > 0.0) to -= uBeamLong[i] * clamp(dot(to, uBeamLong[i]) / length2, -1.0, 1.0);
    float off = length(to);
    if (off > range || (uBeamWay[i].w > 0.0 && dot(to, uUp) < -uBeamWay[i].w)) continue;
    to /= max(off, 1e-3);
    float ahead = dot(to, uBeamWay[i].xyz);
    float cone = head ? smoothstep(0.93, 0.99, ahead) + 0.1 * smoothstep(0.45, 0.95, ahead) : smoothstep(0.0, 0.8, ahead);
    // out of the windows of a coach it falls beside that, and not under it, nor under a nose or a coach that comes after the last of them
    vec3 beside = to * off - uUp * dot(to * off, uUp);
    if (length2 > 0.0) cone = smoothstep(9.5, 13.0, length(beside - uBeamLong[i] * dot(beside, uBeamLong[i]) / length2)) * smoothstep(-0.1, 0.25, -dot(to, uUp))
      // nor on what stands across its ends, such as the next coach
      * (1.0 - smoothstep(0.4, 0.8, abs(dot(facing, uBeamLong[i])) / sqrt(length2)));
    // what stands higher than the lamp gets only what strays from it: the light is for the track, and not for the trees
    if (head) cone *= 1.0 - 0.9 * smoothstep(-0.02, 0.09, dot(to, uUp));
    if (cone <= 0.0) continue;
    // the ground is hit at a slant, but it is rough: some of it always faces the lamp
    float square = max(dot(facing, -to), 0.0);
    float caught = 0.45 * smoothstep(-0.02, 0.06, dot(facing, -to)) + 0.55 * square;
    float fade = 1.0 - off / range;
    float near = head ? 1.0 / (1.0 + off * off / 48000.0) : 1.0 / (1.0 + off * off / 500.0);
    sum += (head ? 2.6 : 1.1) * uBeamHue[i] * cone * caught * near * fade * fade;
  }
  return sum;
}

/** The shine round those that can be seen from here. */
vec3 shine(vec2 uv, float here) {
  vec3 sum = vec3(0.0);
  vec2 way = (uv * 2.0 - 1.0) * uSpan;
  uvec2 lefts = asked(uv).gb;
  for (int word = 0; word < 2; word++) for (uint left = lefts[word]; left != 0u; left &= left - 1u) {
    int i = word * 32 + lowest(left);
    vec4 lamp = uGlowAt[i];
    float off = -lamp.z;
    // from far away it is still a point of light
    float size = max(abs(lamp.w), 1.3 * off / uLens);
    float beside = length(way * off - lamp.xy) / size;
    if (beside > 9.0 || here * off > 1.0 + 14.0 / off) continue;
    // is anything in front of the lamp itself?
    vec2 spot = (lamp.xy / off / uSpan) * 0.5 + 0.5;
    if (nearness(spot) * off > 1.0 + (lamp.w < 0.0 ? 1.4 : 7.0) / off) continue;
    float facing = smoothstep(0.02, 0.5, abs(uGlowHue[i].w));
    // the board over a lamp that hangs keeps its shine from all that is higher
    if (uGlowHue[i].w < 0.0 && here > 0.0) facing *= 1.0 - smoothstep(0.0, 0.6, dot(vec3(way, -1.0) / here - lamp.xyz, uUp));
    float part = 1.0 - beside / 9.0;
    sum += uGlowHue[i].rgb * facing * part * part * (1.6 / (1.0 + beside * beside));
  }
  return sum;
}
`;
