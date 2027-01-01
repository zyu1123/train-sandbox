import { type Layout, type PlacedPiece, type SceneryItem, type Topology, pieceTrace, portKey } from '../layout';
import { seenFrom } from '../math';
import { type PieceDef, canSlope, getDef } from '../pieces';
import { getSceneryDef } from '../scenery';

/**
 * Track as whoever lays out the heights of a line sees it: joints, each of
 * which has one height, and plain track from one of them to the next, which may
 * climb or fall.
 */

/** Plain track between two joints, which are known by their numbers. */
export interface Span {
  /** The number of the piece. */
  piece: number;
  from: number;
  to: number;
  len: number;
}

/** Things that are put together bit by bit, each known by its number. */
class Groups {
  private readonly next: Int32Array;

  constructor(count: number) {
    this.next = Int32Array.from({ length: count }, (_, i) => i);
  }

  /** The one of them that stands for all that it is together with. */
  of(i: number): number {
    while (this.next[i] !== i) i = this.next[i] = this.next[this.next[i]];
    return i;
  }

  join(a: number, b: number): void {
    this.next[this.of(a)] = this.of(b);
  }
}

/** Nothing that lies along a platform is further from its middle than this, and only what lies along more of it than so much counts. */
const [BESIDE, MORE_THAN] = [1, 3];
/** Heights that differ by less than this are the same. */
const SAME = 0.5;

const isPlain = (def: PieceDef): boolean => canSlope(def) && !def.rise;

/** The pieces that a thing keeps level, as level as it is itself, by their numbers: a platform those that lie along it, a shed and a road those that lead through it. */
function keptLevelBy({ kind, pose: at }: SceneryItem, pieces: readonly PlacedPiece[]): number[] {
  const { trackside, through, footprint: fp, level = 0 } = getSceneryDef(kind);
  // masts and signs stand beside a slope as well
  if (!(trackside || through) || fp.shape === 'circle') return [];
  const [long, wide] = [fp.w / 2 - MORE_THAN, trackside ? trackside.offset + BESIDE : fp.d / 2];
  const far = Math.hypot(long, wide);
  return pieces.flatMap((piece, i) => {
    const { points, heights, cx, cy, radius } = pieceTrace(piece);
    if (Math.hypot(cx - at.x, cy - at.y) > radius + far || !isPlain(getDef(piece.def))) return [];
    const isThere = heights.some((z, k) => {
      if (Math.abs(z - at.z - level) > SAME) return false;
      const { x, y } = seenFrom(at, points[2 * k], points[2 * k + 1]);
      return Math.abs(x) < long && Math.abs(y) < wide;
    });
    return isThere ? [i] : [];
  });
}

/** The same for all things on a table, each of them that keeps any. */
export const keptLevel = ({ pieces, scenery }: Pick<Layout, 'pieces' | 'scenery'>): number[][] => scenery.map((item) => keptLevelBy(item, pieces)).filter(({ length }) => length);

export class Web {
  /** How high each of the joints is. */
  readonly heights: Float64Array;
  readonly spans: readonly Span[];
  /** The plain track that leads away from each of them. */
  readonly leading: readonly (readonly Span[])[];
  /** The number of the first end of every piece, and the joint that each end belongs to. */
  private readonly first: Int32Array;
  private readonly joints: Int32Array;

  /** Those pieces that are kept `level` together stay as level as what has no slopes. */
  constructor(readonly pieces: readonly PlacedPiece[], { joints }: Pick<Topology, 'joints'>, level: readonly (readonly number[])[]) {
    const defs = pieces.map(({ def }) => getDef(def));
    const first = (this.first = new Int32Array(pieces.length + 1));
    defs.forEach(({ ports }, i) => (first[i + 1] = first[i] + ports.length));
    const groups = new Groups(first[pieces.length]);
    const numbers = new Map(pieces.map(({ id }, i) => [id, i]));
    pieces.forEach(({ id }, i) =>
      defs[i].ports.forEach((_, port) => {
        const other = joints.get(portKey(id, port));
        if (other) groups.join(first[i] + port, first[numbers.get(other.piece)!] + other.port);
      }),
    );
    const isStiff = defs.map((def) => !canSlope(def));
    for (const all of level) {
      for (const i of all) {
        isStiff[i] = true;
        groups.join(first[i], first[all[0]]);
      }
    }
    defs.forEach(({ ports, paths }, i) => {
      if (isStiff[i]) ports.forEach((_, port) => groups.join(first[i], first[i] + port));
      // two tracks side by side climb together
      else for (const { a, b } of paths) [[a, paths[0].a], [b, paths[0].b]].forEach(([one, other]) => groups.join(first[i] + one, first[i] + other));
    });

    const names = new Map<number, number>();
    const heights: number[] = [];
    this.joints = new Int32Array(first[pieces.length]);
    pieces.forEach(({ pose: { z } }, i) =>
      defs[i].ports.forEach(({ pose }, port) => {
        const group = groups.of(first[i] + port);
        if (!names.has(group)) names.set(group, heights.push(z + pose.z) - 1);
        this.joints[first[i] + port] = names.get(group)!;
      }),
    );
    this.heights = Float64Array.from(heights);
    this.spans = defs.flatMap(({ paths }, piece) => {
      const [from, to] = [this.jointAt(piece, paths[0].a), this.jointAt(piece, paths[0].b)];
      return isStiff[piece] || from === to ? [] : [{ piece, from, to, len: Math.min(...paths.map(({ len }) => len)) }];
    });
    const leading: Span[][] = heights.map(() => []);
    for (const span of this.spans) for (const joint of [span.from, span.to]) leading[joint].push(span);
    this.leading = leading;
  }

  /** The joint that an end of a piece belongs to. */
  jointAt(piece: number, port: number): number {
    return this.joints[this.first[piece] + port];
  }
}

/** The joint at the other end. */
export const beyond = ({ from, to }: Span, joint: number): number => (joint === from ? to : from);
