import { type FreePort, type Layout, type PlacedPiece, type Topology, buildTopology, canJoin, endsOf, portKey } from '../layout';
import { DEG, normAngle, seenFrom } from '../math';
import { getDef } from '../pieces';
import { type Wanted, between, buffersAt, defAt, goIn, pressed, wantedId } from './mend';

/** The open ends of the track: those that should have met, those that lead nowhere, and pieces that are joined to nothing at all. */

/** How two ends that should have met lie to each other. */
export interface Misfit {
  /** How far it is along the line from the one to the other, in millimetres. Less than nothing if they lie over each other. */
  ahead: number;
  /** By how much they miss each other to the side, by how many degrees, and by how much in height. */
  aside: number;
  askew: number;
  step: number;
}

/** Two ends that face each other. */
export interface Gap {
  ends: [FreePort, FreePort];
  misfit: Misfit;
  /** What closes it. */
  mend: Wanted[] | null;
  /** If that does not close it by itself: all the track, with those parts in it, pushed until the ends meet, or without the piece that they are laid `instead` of. */
  track?: PlacedPiece[];
  instead?: string;
}

/** An end that leads nowhere. Those of a double line, side by side, are taken together. */
export interface DeadEnd {
  ends: FreePort[];
  /** The buffers for it, if there is room for them. */
  mend: Wanted[] | null;
}

export interface Ends {
  gaps: Gap[];
  dead: DeadEnd[];
  /** The pieces that lie by themselves. */
  loose: string[];
}

/** The parts that close a gap are never longer than this together. */
const LONGEST = 850;
/** Two ends no further apart than this were surely meant to meet, even though no part fits between them. */
const AHEAD = 40;
const [OVER, ASIDE, ASKEW, STEP] = [12, 15, 20, 20];

const apart = ({ pose: a }: FreePort, { pose: b }: FreePort): number => Math.hypot(a.x - b.x, a.y - b.y);

function misfitOf(a: FreePort, b: FreePort): Misfit {
  const { x, y } = seenFrom(a.pose, b.pose.x, b.pose.y);
  return { ahead: x, aside: Math.abs(y), askew: Math.abs(normAngle(b.pose.h + Math.PI - a.pose.h)) / DEG, step: Math.abs(b.pose.z - a.pose.z) };
}

const allButMeet = ({ ahead, aside, askew, step }: Misfit): boolean => ahead < AHEAD && ahead > -OVER && aside < ASIDE && askew < ASKEW && step < STEP;

/** Is it one of the places round a turntable? Nobody means to join something to all of them. */
const isPlace = (topo: Topology, end: FreePort): boolean => !!defAt(topo, end).places;

/** The open ends that are open no more once these pieces lie there. One for two tracks closes two gaps at once. */
const closedBy = (wanted: readonly Wanted[], free: readonly FreePort[]): FreePort[] => {
  const theirs = wanted.flatMap((one, i) => endsOf({ id: wantedId(i), ...one }));
  return free.filter((end) => theirs.some((other) => canJoin(end, other)));
};

/** The same once all the track lies like this. */
const closedIn = (track: PlacedPiece[], free: readonly FreePort[]): FreePort[] => {
  const { joints } = buildTopology({ pieces: track });
  return free.filter(({ ref }) => joints.has(portKey(ref.piece, ref.port)));
};

/** What the ends of one side of a piece for two tracks have in common. Any other end is by itself. */
function sideOf(topo: Topology, end: FreePort): string {
  const { piece, port } = end.ref;
  return `${piece}:${defAt(topo, end).kind === 'double' ? port % 2 : port}`;
}

/** By the layout and not by its track: the scenery and the edges of the table say what else there is room for. */
const known = new WeakMap<Layout, Ends>();

export function endsIn(layout: Layout, topo: Topology): Ends {
  let found = known.get(layout);
  if (found) return found;
  const free = topo.freePorts.filter((end) => !isPlace(topo, end));
  const places = topo.freePorts.filter((end) => isPlace(topo, end));
  const pairs = [
    ...free.flatMap((a, i) => free.slice(i + 1).flatMap((b): [FreePort, FreePort][] => (a.ref.piece !== b.ref.piece && apart(a, b) < LONGEST ? [[a, b]] : []))),
    ...free.flatMap((a) => places.flatMap((b): [FreePort, FreePort][] => (a.ref.piece !== b.ref.piece && allButMeet(misfitOf(a, b)) ? [[a, b]] : []))),
  ];
  const done = new Set<FreePort>();
  const gaps: Gap[] = [];

  // first what a part closes, or as few of them as will do
  const mended = pairs.flatMap((ends) => {
    const mend = between(layout, topo, ...ends);
    return mend ? [{ ends, mend }] : [];
  });
  for (const { ends, mend } of mended.sort((p, q) => p.mend.length - q.mend.length || apart(...p.ends) - apart(...q.ends))) {
    if (ends.some((end) => done.has(end))) continue;
    for (const end of closedBy(mend, free)) done.add(end);
    gaps.push({ ends, misfit: misfitOf(...ends), mend });
  }
  // then what closes if the track gives way a little, or if something is cut to measure
  for (const ends of pairs.sort((p, q) => apart(...p) - apart(...q))) {
    if (ends.some((end) => done.has(end))) continue;
    const misfit = misfitOf(...ends);
    const found = pressed(layout, topo, ...ends, allButMeet(misfit));
    if (!found) continue;
    const { wanted: mend, ...rest } = found;
    // one of the two is gone from there if the piece that it belongs to is changed for another
    for (const end of [...ends, ...(rest.track ? closedIn(rest.track, free) : closedBy(mend, free))]) done.add(end);
    gaps.push({ ends, misfit, mend, ...rest });
  }
  // and those that nothing closes
  const missed = pairs.map((ends) => ({ ends, misfit: misfitOf(...ends) })).filter(({ misfit }) => allButMeet(misfit));
  const between2 = new Set<string>();
  for (const { ends, misfit } of missed.sort((p, q) => apart(...p.ends) - apart(...q.ends))) {
    if (ends.some((end) => done.has(end))) continue;
    for (const end of ends) done.add(end);
    const sides = ends.map((end) => sideOf(topo, end)).join();
    if (between2.has(sides)) continue;
    between2.add(sides);
    gaps.push({ ends, misfit, mend: null });
  }

  const rest = free.filter((end) => !done.has(end));
  const open = new Map<string, number>();
  for (const { ref } of rest) open.set(ref.piece, (open.get(ref.piece) ?? 0) + 1);
  const loose = [
    ...[...open].filter(([piece, count]) => count === endsOf(topo.pieces.get(piece)!).length).map(([piece]) => piece),
    ...[...topo.pieces.values()].filter((piece) => getDef(piece.def).places && endsOf(piece).every((_, port) => !topo.joints.has(portKey(piece.id, port)))).map(({ id }) => id),
  ];
  const sides = new Map<string, FreePort[]>();
  for (const end of rest) {
    if (loose.includes(end.ref.piece)) continue;
    const side = sideOf(topo, end);
    sides.set(side, [...(sides.get(side) ?? []), end]);
  }
  const dead = [...sides.values()].map((ends) => {
    const buffers = ends.map((end) => buffersAt(topo, end));
    return { ends, mend: goIn(buffers, layout) ? buffers : null };
  });
  known.set(layout, (found = { gaps, dead, loose }));
  return found;
}
