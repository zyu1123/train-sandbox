import { type FreePort, type Layout, type PlacedPiece, type PortRef, type SceneryItem, type Topology, buildTopology, canJoin, endsOf, nearestOnPiece, pieceTrace, portKey, portPose } from './layout';
import { whyNot } from './laying';
import { DEG, type Pose, compose, normAngle, pose, seenFrom } from './math';
import { getDef, runsStraight } from './pieces';
import { getSceneryDef, offsetBeside, trackHitsScenery } from './scenery';
import { type Row, leastSquares } from './squares';

/**
 * Real track has a little play in every joint, and whoever builds with it
 * makes use of that: where the two ends of a line miss each other by a
 * millimetre or two, the line is pushed a bit until they meet. This does the
 * same, and no more than that. What runs straight stays straight: pieces that
 * go straight on into each other move and turn only all together. What is
 * looked for is how all these have to lie for the joints between them to be
 * strained the least.
 */

/** No joint gives way by more than this, in millimetres and in radians. Nobody sees so much. */
const PLAY = 0.4;
const BEND = 0.4 * DEG;
/** Turning a joint strains it as much as pulling at it does with so long a lever. */
const LEVER = PLAY / BEND;
/** Two ends that miss each other by more than this are not pulled together by themselves, however long the line is that would take it up. */
const GIVES = 3;
/** The same if somebody asks for it. */
export const GIVES_IF_ASKED = 6;
/** And by what angle they may be out of line. */
const GIVES_ASKEW = 1.5 * DEG;
/** How hard a piece holds on to its place, compared with a joint. */
const LOOSELY = 0.02;
/** The same for one that something stands right beside. If there is too little play left between those, they have to give way as well. */
const FIRMLY = [3, 0.2];
/** What stands so near to the track that the track cannot be pushed this far is right beside it. */
const NUDGE = 1.5;
/** No piece that something stands beside goes further than this. */
const NOT_AWAY = 1;
/** Pieces that have moved by no more than this against each other cannot have got into each other's way. */
const TOGETHER = 0.5;

/** Ends that miss each other by no more than this are taken to be meant to meet. It is about half of the shortest straight, so that some straight always comes as near as this. */
const NEARLY = 10;
const NEARLY_STRAIGHT = 4 * DEG;
const SAME_HEIGHT = 0.5;
/** What a single joint takes up without anybody seeing it. */
const UNSEEN = 0.3;

type Pieces = ReadonlyMap<string, PlacedPiece>;
/** Two ends that belong together. */
type Joint = readonly [PortRef, PortRef];

/** All the pieces that hang together with these. */
function hangingOn({ pieces, joints }: Topology, from: readonly string[]): PlacedPiece[] {
  const found = new Set(from);
  for (const id of found) endsOf(pieces.get(id)!).forEach((_, port) => {
    const joined = joints.get(portKey(id, port));
    if (joined) found.add(joined.piece);
  });
  return [...found].map((id) => pieces.get(id)!);
}

const moved = (piece: PlacedPiece, dx: number, dy: number): PlacedPiece => ({ ...piece, pose: { ...piece.pose, x: piece.pose.x + dx, y: piece.pose.y + dy } });

/** Does something belong to a piece where it lies: a signal or a platform beside it, or a road that crosses it? Or is there anything else right next to it? */
function isHemmedIn(piece: PlacedPiece, scenery: Layout['scenery']): boolean {
  const { cx, cy, radius } = pieceTrace(piece);
  const near = scenery.filter(({ pose: { x, y } }) => Math.hypot(x - cx, y - cy) < radius + 250);
  const isBeside = ({ kind, pose: { x, y } }: SceneryItem): boolean => {
    const offset = offsetBeside(getDef(piece.def), getSceneryDef(kind));
    return offset !== null && nearestOnPiece(piece, x, y).dist < offset + NUDGE;
  };
  return near.some(isBeside) || (near.length > 0 && [[NUDGE, 0], [-NUDGE, 0], [0, NUDGE], [0, -NUDGE]].some(([dx, dy]) => trackHitsScenery(moved(piece, dx, dy), near)));
}

/** Pieces that go straight on into each other, and so move and turn only together. */
interface Body {
  /** Each of them, and how it lies as seen from the middle of all of them. */
  pieces: { piece: PlacedPiece; own: Pose }[];
  /** Where that middle is. */
  at: Pose;
}

/** Does the line go straight on from one of these ends into the other? */
const isStiff = (pieces: Pieces, joint: Joint): boolean => joint.every(({ piece, port }) => runsStraight(getDef(pieces.get(piece)!.def), port));

/** The bodies that some pieces make with the joints between them. */
function bodiesOf(pieces: readonly PlacedPiece[], joints: readonly Joint[]): Body[] {
  const byId = new Map(pieces.map((piece) => [piece.id, piece]));
  const beside = new Map(pieces.map(({ id }): [string, string[]] => [id, []]));
  for (const joint of joints) {
    if (!isStiff(byId, joint)) continue;
    const [a, b] = joint;
    beside.get(a.piece)!.push(b.piece);
    beside.get(b.piece)!.push(a.piece);
  }
  const bodies: Body[] = [];
  const seen = new Set<string>();
  for (const { id } of pieces) {
    if (seen.has(id)) continue;
    const all = new Set([id]);
    for (const one of all) for (const next of beside.get(one)!) all.add(next);
    const own = [...all].map((one) => byId.get(one)!);
    const mean = (of: 'cx' | 'cy'): number => own.reduce((sum, piece) => sum + pieceTrace(piece)[of], 0) / own.length;
    const [x, y] = [mean('cx'), mean('cy')];
    bodies.push({ pieces: own.map((piece) => ({ piece, own: { ...piece.pose, x: piece.pose.x - x, y: piece.pose.y - y } })), at: pose(x, y) });
    for (const one of all) seen.add(one);
  }
  return bodies;
}

/** Where the middle of a piece is that has been moved, by its place before. */
function middleOf(now: PlacedPiece, before: PlacedPiece): { x: number; y: number } {
  const { cx, cy } = pieceTrace(before);
  const own = seenFrom(before.pose, cx, cy);
  return compose(now.pose, pose(own.x, own.y));
}

/** All the pieces of these bodies, each body pushed to where the joints between all of them are strained the least. `holdOf` tells how hard each piece holds on to its place. */
function pushed(bodies: readonly Body[], joints: readonly Joint[], holdOf: (piece: PlacedPiece) => number): Pieces {
  const numbers = new Map(bodies.flatMap(({ pieces }, i) => pieces.map(({ piece }): [string, number] => [piece.id, i])));
  let places = bodies.map(({ at }) => at);
  const lying = (): Map<string, PlacedPiece> => new Map(bodies.flatMap(({ pieces }, i) => pieces.map(({ piece, own }): [string, PlacedPiece] => [piece.id, { ...piece, pose: compose(places[i], own) }])));
  let now = lying();
  // the second and the third time make up for all this being round, and not straight
  for (let round = 0; round < 3; round++) {
    const rows: Row[] = [];
    // three unknowns for each body: how far it goes to either side, and how far it turns, measured at the end of the lever
    const arm = (i: number, x: number, y: number): [number, number] => [(x - places[i].x) / LEVER, (y - places[i].y) / LEVER];
    for (const [a, b] of joints) {
      const [i, j] = [numbers.get(a.piece)!, numbers.get(b.piece)!];
      if (i === j) continue;
      const [p, q] = [portPose(now.get(a.piece)!, a.port), portPose(now.get(b.piece)!, b.port)];
      const [[px, py], [qx, qy]] = [arm(i, p.x, p.y), arm(j, q.x, q.y)];
      rows.push({ of: [[3 * i, 1], [3 * i + 2, -py], [3 * j, -1], [3 * j + 2, qy]], off: p.x - q.x });
      rows.push({ of: [[3 * i + 1, 1], [3 * i + 2, px], [3 * j + 1, -1], [3 * j + 2, -qx]], off: p.y - q.y });
      rows.push({ of: [[3 * i + 2, 1], [3 * j + 2, -1]], off: LEVER * normAngle(p.h - q.h + Math.PI) });
    }
    bodies.forEach(({ pieces }, i) => {
      for (const { piece: before } of pieces) {
        const hold = holdOf(before);
        const { cx, cy } = pieceTrace(before);
        const at = middleOf(now.get(before.id)!, before);
        const [ax, ay] = arm(i, at.x, at.y);
        rows.push({ of: [[3 * i, hold], [3 * i + 2, -hold * ay]], off: hold * (at.x - cx) });
        rows.push({ of: [[3 * i + 1, hold], [3 * i + 2, hold * ax]], off: hold * (at.y - cy) });
        rows.push({ of: [[3 * i + 2, hold]], off: hold * LEVER * places[i].h });
      }
    });
    const by = leastSquares(rows, 3 * bodies.length);
    places = places.map(({ x, y, h }, i) => pose(x + by[3 * i], y + by[3 * i + 1], h + by[3 * i + 2] / LEVER));
    now = lying();
  }
  return now;
}

/** How far two ends are apart that ought to meet, and by what angle they are out of line. */
function offBy(pieces: Pieces, [a, b]: Joint): { gap: number; askew: number } {
  const [p, q] = [a, b].map(({ piece, port }) => portPose(pieces.get(piece)!, port));
  return { gap: Math.hypot(p.x - q.x, p.y - q.y), askew: Math.abs(normAngle(p.h - q.h + Math.PI)) };
}

/** Is no joint strained by more than it can take? One that was like that before may stay so. */
const holdsTogether = (now: Pieces, before: Pieces, joints: readonly Joint[], ends: Joint): boolean =>
  joints.every((joint) => {
    const { gap, askew } = offBy(now, joint);
    if (gap <= PLAY && askew <= BEND) return true;
    const was = offBy(before, joint);
    return joint !== ends && gap <= was.gap + 0.01 && askew <= was.askew + 1e-4;
  });

/** Has nothing gone further than `most`, or got into the way of something else that it was clear of before? The two pieces of the new joint may have lain on each other, and one of them, `fresh`, has not lain there at all. */
function isClear(layout: Layout, now: Pieces, firm: ReadonlySet<PlacedPiece>, joint: Joint, most: number, fresh?: string): boolean {
  const all = layout.pieces.map((before) => {
    const after = now.get(before.id) ?? before;
    const { cx, cy } = pieceTrace(before);
    const { x, y } = middleOf(after, before);
    return { before, after, dx: x - cx, dy: y - cy };
  });
  return all.every((one) => {
    if (one.before === one.after) return true;
    if (Math.hypot(one.dx, one.dy) > (firm.has(one.before) ? NOT_AWAY : most)) return false;
    const { id } = one.before;
    const others = all.filter((other) => other !== one && (id === fresh || Math.hypot(one.dx - other.dx, one.dy - other.dy) > TOGETHER));
    const why = whyNot(one.after, { ...layout, pieces: others.map(({ after }) => after) });
    return !why || (joint.every(({ piece }) => piece !== id) && why === whyNot(one.before, { ...layout, pieces: others.map(({ before }) => before) }));
  });
}

/**
 * All the track of a layout, pushed so that these two ends are joined. Null if
 * they are further apart than `gives`, if it takes more play than there is in
 * the joints, or if there is no room for it. `fresh` is a piece that is only
 * about to be laid.
 */
export function eased(layout: Layout, ends: Joint, fresh?: string, gives = GIVES): PlacedPiece[] | null {
  const topo = buildTopology(layout);
  const { gap, askew } = offBy(topo.pieces, ends);
  if (gap > gives || askew > GIVES_ASKEW) return null;
  const pieces = hangingOn(topo, ends.map(({ piece }) => piece));
  const joints: Joint[] = [];
  for (const { id } of pieces) endsOf(topo.pieces.get(id)!).forEach(({ ref }) => {
    const other = topo.joints.get(portKey(id, ref.port));
    // each of them is found from either side
    if (other && portKey(id, ref.port) < portKey(other.piece, other.port)) joints.push([ref, other]);
  });
  const bodies = bodiesOf(pieces, joints);
  const all = [ends, ...joints];
  const firm = new Set(pieces.filter((piece) => piece.id !== fresh && isHemmedIn(piece, layout.scenery)));
  for (const firmly of firm.size ? FIRMLY : [LOOSELY]) {
    const now = pushed(bodies, all, (piece) => (firm.has(piece) ? firmly : LOOSELY));
    if (holdsTogether(now, topo.pieces, all, ends) && isClear(layout, now, firm, ends, gives + PLAY, fresh)) return layout.pieces.map((piece) => now.get(piece.id) ?? piece);
  }
  return null;
}

/** How far two ends miss each other that are surely meant to meet. Null if they are not, or if nobody sees that they do. */
export function missBy(a: FreePort, b: FreePort): number | null {
  const gap = Math.hypot(a.pose.x - b.pose.x, a.pose.y - b.pose.y);
  const askew = Math.abs(normAngle(a.pose.h - b.pose.h + Math.PI));
  if (a.ref.piece === b.ref.piece || a.joint !== b.joint || gap > NEARLY || askew > NEARLY_STRAIGHT || Math.abs(a.pose.z - b.pose.z) > SAME_HEIGHT) return null;
  return gap > UNSEEN || askew * LEVER > UNSEEN ? gap : null;
}

/** What becomes of a piece whose far end does not quite meet the open end that it leads to. */
export interface Closing {
  /** How far they miss each other. Less than a millimetre is as good as joined. */
  gap: number;
  /** All the track, with this piece in it, once it has been pushed until they meet. Null if there is not so much play in it. */
  pieces: PlacedPiece[] | null;
  /** The open ends that it misses for good, each with the end of its own that is nearest to it. */
  missed?: { port: number; end: FreePort }[];
}

/** The same for a piece that is about to be laid. Null if there is no such end, or if they meet as they are. */
export function closing(piece: PlacedPiece, layout: Layout, { freePorts }: Topology): Closing | null {
  const misses = endsOf(piece).flatMap((mine) => freePorts.flatMap((other) => {
    const gap = missBy(mine, other);
    return gap === null ? [] : [{ ends: [mine.ref, other.ref] as const, other, gap, joined: canJoin(mine, other) }];
  }));
  if (!misses.length) return null;
  let pieces: PlacedPiece[] | null = null;
  const missed: Closing['missed'] = [];
  // the nearest first: the two tracks of a double line are both there once one of them is
  misses.sort((a, b) => a.gap - b.gap);
  let widest = misses[misses.length - 1].gap;
  for (const { ends, gap, joined, other } of misses) {
    const next = eased({ ...layout, pieces: pieces ?? [...layout.pieces, piece] }, ends, piece.id);
    if (next) pieces = next;
    else if (!joined) {
      missed.push({ port: ends[0].port, end: other });
      widest = gap;
    }
  }
  return { gap: widest, pieces, ...(missed.length && { missed }) };
}
