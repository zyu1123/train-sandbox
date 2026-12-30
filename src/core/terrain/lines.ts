import { type PlacedPiece, buildTopology, portKey } from '../layout';
import { compose, normAngle } from '../math';
import { type PathDef, pathPoseAt } from '../path';
import { type PieceDef, canSlope, getDef } from '../pieces';

/** Plain track as it runs on from piece to piece: what a mountain can be piled up over, so that it becomes a tunnel. */

/** The points along a line are at most so many millimetres apart. */
export const STEP = 5;

/** One way through a piece, as a part of a line. */
export interface Stretch {
  piece: PlacedPiece;
  path: PathDef;
  /** The line comes in at the far end of the path, and runs back along it. */
  back: boolean;
  /** Which points of the line lie on it: from this one on, so many steps to the first of the next stretch. */
  first: number;
  steps: number;
}

/** Track from one end to the other, or once round. */
export interface Line {
  stretches: Stretch[];
  /** Where each of its points is, how high, and which way the line runs there. */
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  h: Float32Array;
  /** How far it is from the first of them to each, and all the way. */
  far: Float32Array;
  long: number;
  /** After its last point comes the first one again. */
  ring: boolean;
}

/** Can there be a tunnel over it? Not over points, nor over anything that is built to be seen. But a line may end in a mountain. */
export const canBeCovered = (def: PieceDef): boolean => canSlope(def) || (def.kind === 'stop' && !def.shed) || def.frame === 'tunnel';

/** One way through one piece, while nobody knows yet where the lines begin. */
interface Link {
  piece: PlacedPiece;
  path: PathDef;
  /** What is joined to it where its path begins, and where that ends. */
  next: [End | undefined, End | undefined];
  used: boolean;
}

/** The end of a path: 0 where it begins, and 1 where it ends. */
interface End {
  link: Link;
  end: 0 | 1;
}

/** All the ways through plain track, each with those that it runs on into. */
function linksOf(pieces: readonly PlacedPiece[]): Link[] {
  const { joints } = buildTopology({ pieces: pieces as PlacedPiece[] });
  const byPort = new Map<string, End>();
  const links = pieces.flatMap((piece) => {
    const def = getDef(piece.def);
    if (!canBeCovered(def)) return [];
    return def.paths.map((path): Link => {
      const link: Link = { piece, path, next: [undefined, undefined], used: false };
      byPort.set(portKey(piece.id, path.a), { link, end: 0 }).set(portKey(piece.id, path.b), { link, end: 1 });
      return link;
    });
  });
  const beyond = (id: string, port: number): End | undefined => {
    const other = joints.get(portKey(id, port));
    return other && byPort.get(portKey(other.piece, other.port));
  };
  for (const link of links) link.next = [beyond(link.piece.id, link.path.a), beyond(link.piece.id, link.path.b)];
  return links;
}

/** How many steps a path is divided into. */
const stepsOf = ({ len }: PathDef): number => Math.max(1, Math.ceil(len / STEP));

/** The points along a path as it lies on the table: where each of them is, how high, and which way the path runs there. */
export type Points = Readonly<Record<'x' | 'y' | 'z' | 'h', Float32Array>>;

const laid = new WeakMap<PlacedPiece, Map<PathDef, Points>>();

/** They stay as they are for as long as the piece lies there. */
export function pointsOf(piece: PlacedPiece, path: PathDef): Points {
  let known = laid.get(piece);
  if (!known) laid.set(piece, (known = new Map()));
  let points = known.get(path);
  if (!points) {
    const steps = stepsOf(path);
    const all = Array.from({ length: steps + 1 }, (_, i) => compose(piece.pose, pathPoseAt(path, (path.len * i) / steps)));
    const [x, y, z, h] = (['x', 'y', 'z', 'h'] as const).map((key) => Float32Array.from(all, (point) => point[key]));
    known.set(path, (points = { x, y, z, h }));
  }
  return points;
}

/** The line that begins at an end of a way through a piece, and leads into it. */
function follow(start: End): Line {
  const stretches: Stretch[] = [];
  let count = 0;
  let at: End | undefined = start;
  while (at && !at.link.used) {
    const { link, end }: End = at;
    link.used = true;
    const steps = stepsOf(link.path);
    stretches.push({ piece: link.piece, path: link.path, back: end === 1, first: count, steps });
    count += steps;
    at = link.next[1 - end];
  }
  const ring = at?.link === start.link;
  const points = count + (ring ? 0 : 1);
  const line: Line = { stretches, ring, x: new Float32Array(points), y: new Float32Array(points), z: new Float32Array(points), h: new Float32Array(points), far: new Float32Array(points), long: 0 };
  let far = 0;
  for (const stretch of stretches) {
    const { piece, path, back, first, steps } = stretch;
    const { x, y, z, h } = pointsOf(piece, path);
    for (let i = 0; i <= steps && first + i < points; i++) {
      const [at, on] = [first + i, back ? steps - i : i];
      line.x[at] = x[on];
      line.y[at] = y[on];
      line.z[at] = z[on];
      line.h[at] = back ? normAngle(h[on] + Math.PI) : h[on];
      line.far[at] = far + (path.len * i) / steps;
    }
    far += path.len;
  }
  line.long = far;
  return line;
}

/** How far along its path a point of a stretch is, by its number on the line. It may lie between two of them. */
export const along = ({ path: { len }, back, first, steps }: Stretch, at: number): number => {
  const part = (at - first) / steps;
  return len * (back ? 1 - part : part);
};

/** And the number of the point that is so far along the path. */
export const numberOf = ({ path: { len }, back, first, steps }: Stretch, s: number): number => first + steps * (back ? 1 - s / len : s / len);

const known = new WeakMap<readonly PlacedPiece[], readonly Line[]>();

/** All the lines of plain track on a table. */
export function linesOf(pieces: readonly PlacedPiece[]): readonly Line[] {
  let lines = known.get(pieces);
  if (!lines) {
    const links = linksOf(pieces);
    const found: Line[] = [];
    // first those that begin somewhere, and then the rings that are left
    for (const link of links) if (!link.used && !(link.next[0] && link.next[1])) found.push(follow({ link, end: link.next[0] ? 1 : 0 }));
    for (const link of links) if (!link.used) found.push(follow({ link, end: 0 }));
    known.set(pieces, (lines = found));
  }
  return lines;
}
