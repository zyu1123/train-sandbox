import { pieceTrace } from '../layout';
import { compose } from '../math';
import { pathPoseAt } from '../path';
import { getDef } from '../pieces';
import { type Terrain, madeOn, tilesRound } from '../terrain/field';
import type { Ground } from '../terrain/ground';
import { LOW, waysOf } from '../terrain/ways';
import { type Span, type Web, beyond } from './web';

/**
 * How track lies on the ground: on top of it, in a cutting or a tunnel, or up
 * in the air; and how high each joint wants to be once the ground is another
 * one. What lies on the ground goes up and down with it. What comes down from
 * there through the air, or leads across to where there is ground again, goes
 * along. A line that stands on piers from lower ground up stays as high as it
 * is, unless all of the ground that it comes from goes the same way, and so
 * does one that leads through a hill.
 */

/** The heights of track that follows the ground are so many millimetres apart. */
export const STEP = 0.1;
export const onStep = (z: number): number => Math.round(z / STEP) * STEP;

/** How a spot of the track can lie, and a joint. */
export const [ABOVE, ON, INSIDE] = [0, 1, 2];

/** A spot on the track: the joint that it is at, or the plain track that it lies in the middle of and how far along that it is. */
interface Spot {
  joint: number;
  span: Span | null;
  s: number;
  x: number;
  y: number;
  /** Which way the track runs there, by cosine and sine. */
  c: number;
  n: number;
  z: number;
}

/** The spots of a piece, and the tiles of the ground that have to do with them. */
interface Bed {
  first: number;
  end: number;
  keys: readonly number[];
  isBridge: boolean;
}

/** They are no further apart than this. */
const APART = 40;
/** The ground counts that lies so far before a spot and behind it, each place with its weight, and so far to either side: a track runs over a small hump, or through it. */
const ALONG = [[0, 3], [15, 2], [-15, 2], [30, 1], [-30, 1]] as const;
const ACROSS = [0, 8, -8] as const;
const WEIGHT = ALONG.reduce((sum, [, weight]) => sum + weight, 0) * ACROSS.length;
const AROUND = 42;

/** How high the ground has been made under a spot of the track. */
function madeUnder(terrain: Terrain, { x, y, c, n }: Spot): number {
  let sum = 0;
  for (const [on, weight] of ALONG) for (const aside of ACROSS) sum += weight * madeOn(terrain, x + c * on - n * aside, y + n * on + c * aside);
  return sum / WEIGHT;
}

/** What is no higher than this above the ground lies on it. Where somebody has made the ground that may be a little more, for it is filled up there. */
const [TOUCHING, FILLED] = [0.3, 8];
export const isOnGround = (z: number, made: number, isBridge = false): boolean => z <= made + (made > LOW && !isBridge ? FILLED : TOUCHING);
/** What is so far below the ground does not lie on it any more: it leads through the hill. */
const DEEP = 8;

/** Less than this is no change at all. */
const NOTHING = 0.02;

/** Joints in the air that depend on the same ground: on other joints, or on spots in the middle of plain track, whose numbers are counted down from -1. */
interface Flight {
  joints: readonly number[];
  by: readonly number[];
  /** That ground is as high as they are, or higher. */
  hangs: boolean;
}

/** What the joints want, how high the ground is under each of them, and where somebody has levelled it. */
export interface Wanted {
  wishes: Float64Array;
  floor: Float64Array;
  levelled: Uint8Array;
}

/** What several changes have in common: nothing if the ground goes up in one place and down in another. */
const common = (changes: readonly number[]): number => {
  const [least, most] = [Math.min(...changes), Math.max(...changes)];
  return !changes.length || least * most <= 0 ? 0 : least > 0 ? least : most;
};

export class Bedding {
  /** How the joints lie. */
  readonly joints: Uint8Array;
  /** Those in the air that hang on higher ground. */
  readonly hung: ReadonlySet<number>;
  private readonly spots: Spot[] = [];
  private readonly beds: readonly Bed[];
  /** How high the ground is under each spot, and how the spot lies there. */
  private readonly made: Float64Array;
  private readonly lies: Uint8Array;
  /** The ground that was asked about last, and how high that is under each spot. */
  private last: { terrain: Terrain | undefined; made: Float64Array };
  /** Those that lie deep in the ground, and the joints among them. */
  private readonly deep: Uint8Array;
  private readonly sunk = new Set<number>();
  private readonly flights: readonly Flight[];

  constructor(private readonly web: Web, terrain: Terrain | undefined, { tunnels }: Pick<Ground, 'tunnels'>) {
    const spans = new Map(web.spans.map((span) => [span.piece, span]));
    this.beds = web.pieces.map((_, i) => this.bedOf(i, spans.get(i) ?? null));
    const { spots, beds } = this;
    this.made = new Float64Array(spots.length);
    for (const bed of beds) this.measure(this.made, bed, terrain);
    this.last = { terrain, made: this.made };

    const bored = new Map<string, [from: number, to: number][]>();
    for (const { way: { piece }, from, to } of tunnels.bores.flatMap(({ parts }) => parts)) {
      bored.set(piece.id, [...(bored.get(piece.id) ?? []), [Math.min(from, to), Math.max(from, to)]]);
    }
    this.lies = new Uint8Array(spots.length);
    this.deep = new Uint8Array(spots.length);
    this.joints = new Uint8Array(web.heights.length);
    beds.forEach(({ first, end, isBridge }, i) => {
      const bores = bored.get(web.pieces[i].id);
      for (let at = first; at < end; at++) {
        const { joint, s, z } = spots[at];
        const lies = bores?.some(([from, to]) => s >= from && s <= to) ? INSIDE : isOnGround(z, this.made[at], isBridge) ? ON : ABOVE;
        this.lies[at] = lies;
        this.deep[at] = Number(lies === INSIDE || this.made[at] - z > DEEP);
        if (joint < 0) continue;
        if (this.deep[at]) this.sunk.add(joint);
        if (this.joints[joint] !== ON && lies !== ABOVE) this.joints[joint] = lies;
      }
    });
    this.flights = this.find();
    this.hung = new Set(this.flights.flatMap(({ joints, hangs }) => (hangs ? joints : [])));
  }

  private bedOf(i: number, span: Span | null): Bed {
    const { web, spots } = this;
    const piece = web.pieces[i];
    const { paths, places } = getDef(piece.def);
    const first = spots.length;
    for (const path of paths) {
      const steps = places ? 2 : Math.ceil(path.len / APART);
      for (let k = 0; k <= steps; k++) {
        const { x, y, z, h } = compose(piece.pose, pathPoseAt(path, (path.len * k) / steps));
        const joint = !span ? web.jointAt(i, path.a) : k === 0 ? span.from : k === steps ? span.to : -1;
        spots.push({ joint, span: joint < 0 ? span : null, s: ((span?.len ?? path.len) * k) / steps, x, y, c: Math.cos(h), n: Math.sin(h), z });
      }
    }
    const { cx, cy, radius } = pieceTrace(piece);
    return { first, end: spots.length, keys: tilesRound(cx, cy, radius + AROUND), isBridge: waysOf(piece)[0].under > 0 };
  }

  /** Look up how high the ground has been made under a piece. Plain track on the table lies on a bank wherever there is a hollow. */
  private measure(made: Float64Array, { first, end, keys, isBridge }: Bed, terrain: Terrain | undefined): void {
    const isMade = !!terrain && keys.some((key) => terrain.has(key));
    for (let at = first; at < end; at++) {
      const z = isMade ? madeUnder(terrain, this.spots[at]) : 0;
      made[at] = isBridge ? z : Math.max(z, 0);
    }
  }

  // -------------------------------------------------------------------------
  // In the air

  /** All that is in the air, by the ground that it depends on. */
  private find(): Flight[] {
    const { web: { heights, leading }, joints } = this;
    const hanging = new Map<number, number[]>();
    /** Everything in the air that can be reached from there without ever going up hangs on that ground. */
    const hang = (from: number, z: number, by: number): void => {
      const seen = new Set<number>();
      const waiting: [joint: number, z: number][] = [[from, z]];
      for (const [joint, high] of waiting) {
        if (seen.has(joint) || joints[joint] !== ABOVE || heights[joint] > high + NOTHING) continue;
        seen.add(joint);
        hanging.set(joint, [...(hanging.get(joint) ?? []), by]);
        for (const span of leading[joint]) waiting.push([beyond(span, joint), heights[joint]]);
      }
    };
    const grounded = this.spots.flatMap(({ span }, at) => (span && this.lies[at] !== ABOVE ? [at] : []));
    heights.forEach((z, joint) => {
      if (joints[joint] !== ABOVE) for (const span of leading[joint]) hang(beyond(span, joint), z, joint);
    });
    for (const at of grounded) for (const end of [this.spots[at].span!.from, this.spots[at].span!.to]) hang(end, this.spots[at].z, ~at);

    const alike = new Map<string, Flight & { joints: number[] }>();
    for (const [joint, all] of hanging) {
      const by = [...new Set(all)].sort((a, b) => a - b);
      const known = alike.get(by.join());
      if (known) known.joints.push(joint);
      else alike.set(by.join(), { joints: [joint], by, hangs: true });
    }
    return [...alike.values(), ...this.standing(hanging, grounded)];
  }

  /** The lines that come up from the ground, each of them as far as it is in the air. */
  private standing(hanging: ReadonlyMap<number, unknown>, grounded: readonly number[]): Flight[] {
    const { web: { heights, leading }, joints } = this;
    const flights: Flight[] = [];
    const seen = new Set<number>();
    heights.forEach((_, first) => {
      if (joints[first] !== ABOVE || hanging.has(first) || seen.has(first)) return;
      const [all, by] = [[first], new Set<number>()];
      seen.add(first);
      for (const joint of all) {
        for (const span of leading[joint]) {
          const next = beyond(span, joint);
          if (joints[next] !== ABOVE) by.add(next);
          else if (!hanging.has(next) && !seen.has(next)) {
            seen.add(next);
            all.push(next);
          }
          for (const at of grounded) if (this.spots[at].span === span) by.add(~at);
        }
      }
      flights.push({ joints: all, by: [...by], hangs: false });
    });
    return flights;
  }

  // -------------------------------------------------------------------------
  // What it wants

  /** Which spots are so near to a stretch on the ground. */
  near(from: { x: number; y: number }, to: { x: number; y: number }, far: number): number[] {
    const [dx, dy] = [to.x - from.x, to.y - from.y];
    const long = dx * dx + dy * dy;
    return this.spots.flatMap(({ x, y }, at) => {
      const t = long ? Math.min(Math.max(((x - from.x) * dx + (y - from.y) * dy) / long, 0), 1) : 0;
      return Math.hypot(x - from.x - dx * t, y - from.y - dy * t) < far ? [at] : [];
    });
  }

  /**
   * How high the joints want to be on that ground, if plain track can fall by
   * `grade` for every millimetre. Those spots that are `flat` come up on top of
   * it, even if they have been in a cutting: somebody has levelled it there.
   */
  wanted(terrain: Terrain | undefined, flat: ReadonlySet<number>, grade: number): Wanted {
    const { web: { heights }, spots, lies, joints, hung } = this;
    const made = this.last.made.slice();
    for (const bed of this.beds) if (bed.keys.some((key) => terrain?.get(key) !== this.last.terrain?.get(key))) this.measure(made, bed, terrain);
    this.last = { terrain, made };
    const wishes = new Float64Array(heights.length).fill(-Infinity);
    const floor = new Float64Array(heights.length);
    const levelled = new Uint8Array(heights.length);
    const want = (joint: number, z: number): void => void (wishes[joint] = Math.max(wishes[joint], z));
    /** How high what was at `z` is to be now over a spot that lies on the ground, `less` lower than that. In a cutting it stays where it was as long as there is any ground above it. */
    const overSpot = (at: number, z: number, less: number): number => {
      const by = made[at] - this.made[at];
      if (flat.has(at)) return onStep(made[at] - less);
      return Math.abs(by) < NOTHING ? z : Math.min(onStep(made[at] - less), this.deep[at] ? z : onStep(z + by));
    };
    /** Is the ground higher there than it has been? */
    const isRaised = (at: number): boolean => made[at] - this.made[at] > NOTHING;
    const isOwn = (joint: number): boolean => joints[joint] !== ABOVE || hung.has(joint);

    spots.forEach(({ joint, span, s, z }, at) => {
      if (joint >= 0) {
        floor[joint] = Math.max(floor[joint], made[at]);
        if (flat.has(at)) levelled[joint] = 1;
        if (lies[at] === ON) want(joint, overSpot(at, heights[joint], 0));
        else if (lies[at] === ABOVE && isRaised(at) && hung.has(joint)) want(joint, onStep(made[at]));
        else if (lies[at] === INSIDE && joints[joint] === INSIDE) want(joint, Math.min(heights[joint], onStep(made[at])));
      } else if (span && (flat.has(at) || !(this.sunk.has(span.from) || this.sunk.has(span.to)))) {
        for (const [end, far] of [[span.from, s], [span.to, span.len - s]]) {
          const was = heights[end];
          // what leads down from there through the air goes on doing so
          const isDown = joints[end] === ABOVE && was <= z + NOTHING;
          if (lies[at] === ON && (isDown || flat.has(at) || Math.abs(made[at] - this.made[at]) >= NOTHING)) want(end, overSpot(at, was, isDown ? z - was : grade * far));
          else if (lies[at] === ABOVE && isRaised(at) && isOwn(span.from) && isOwn(span.to)) want(end, onStep(made[at] - grade * far));
        }
      }
    });
    for (const { joints: all, by, hangs } of this.flights) {
      const changes = by.map((one) => (one >= 0 ? wishes[one] - heights[one] : overSpot(~one, spots[~one].z, 0) - spots[~one].z));
      const change = hangs ? Math.min(...changes) : common(changes);
      for (const joint of all) want(joint, heights[joint] + change);
    }
    for (let joint = 0; joint < wishes.length; joint++) want(joint, 0);
    return { wishes, floor, levelled };
  }
}
