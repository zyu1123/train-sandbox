import { bedOf } from '../../core/grading/onto';
import { type Layout, type PlacedPiece, type SceneryItem, buildTopology, nearestOnPiece, snapPose } from '../../core/layout';
import { whyNot } from '../../core/laying';
import { type Pose, clamp, compose, normAngle, pose, seenFrom } from '../../core/math';
import { type Conflicts, type Meeting, type Motion, type Part, Rest, STILL, alongWith, endsOfPart, gone, goneAlong, joinedByNext, joining, motionTo, onWhatIsThere, openEnds, withAllOnThem, without } from '../../core/moving';
import { pathPoseAt } from '../../core/path';
import { LEVEL, climbing, getDef, levelForm, pathAt } from '../../core/pieces';
import { isDrawn } from '../../core/roads/drawn';
import { type Fitted, UPRIGHT, fittedAt, getSceneryDef, handOf, isBound, loosePose, measuresOf, sceneryConflict, toMeasure, tracksidePose } from '../../core/scenery';
import { wouldUpset } from '../../core/terrain/changes';
import { type Ground, groundOf } from '../../core/terrain/ground';
import { sim } from '../fleet';
import { type Held, closingOf, cursor, reaching } from './cursor';
import { type Aloft, type Lifted, type Pointer, type State, type Tool, liftedNow, regionHere } from './state';

/** What has been picked up off the table, and what would come of it if it were put down where the mouse is. */

/** An open end draws it on when the spot that the mouse has hold of comes so near to where that would lie then: in millimetres, or in pixels where those are more. */
const draws = (grain: number): number => Math.max(24, 18 * grain);
const NOTHING: Conflicts = new Map();
/** Two heights that are no further from each other than this are the same. */
const ALIKE = 0.5;

/** What had its place beside something does not leave that before the mouse has gone so far. */
const sticks = (grain: number): number => Math.max(8, 6 * grain);
/** Something that has gone no further than this is where it was. */
const NOWHERE = 0.3;
const STRAIGHT = 1e-6;

/** Does something of this kind belong beside other things? */
const isFitted = ({ kind }: SceneryItem): boolean => {
  const { sort, trackside, through, links, drives } = getSceneryDef(kind);
  return sort === 'platform' || !!(trackside || through || links || drives);
};

/** How high above the table a piece of track lies at the spot that is nearest to this one. */
function heightOn(piece: PlacedPiece, { x, y }: { x: number; y: number }): number {
  const { path, s } = nearestOnPiece(piece, x, y);
  return piece.pose.z + pathPoseAt(getDef(piece.def).paths[path], s).z;
}

/** How high the lowest of these things is, of track and what belongs to it. */
const lowestOf = ({ pieces, items }: Part): number =>
  Math.min(...pieces.flatMap((piece) => getDef(piece.def).ports.map((port) => piece.pose.z + port.pose.z)), ...items.filter(({ kind }) => isBound(getSceneryDef(kind))).map(({ pose: { z } }) => z));

/** Take these things in hand, by a spot of one of them that the mouse is over, so `high` above the table. */
export function takenUp(names: readonly string[], id: string, { x, y, lean }: Pointer, high: number, s: Pick<State, 'layout' | 'topo' | 'tool' | 'follows'>): Lifted {
  const { layout: from, topo: before, tool: back, follows } = s;
  const { part, rides } = withAllOnThem(from, new Set(names));
  const lead = from.scenery.find((item) => item.id === id) ?? null;
  const grip = { x: x + lean.x * high, y: y + lean.y * high, z: high };
  const foot = lead ? groundOf(from).standing(lead) : heightOn(before.pieces.get(id)!, grip);
  const layout = without(from, part);
  const topo = buildTopology(layout, { layout: from, topo: before });
  const bedAt = bedOf(from, follows);
  const bed = follows ? bedAt : null;
  const ends = endsOfPart(part, before, bed);
  const wasJoined = ends.some(({ port }) => port && before.joints.has(`${port.ref.piece}:${port.ref.port}`));
  return {
    type: 'lift', picked: names, part, rides, ends, open: openEnds(topo, layout, bed),
    settled: wasJoined || (!part.pieces.length && !!lead && isFitted(lead)),
    lead, grip, foot, bed: bedAt(grip.x, grip.y), low: lowestOf(part), rot: 0, turn: 0,
    trains: [...sim].filter(([, { at }]) => at.route.every(({ piece }) => names.includes(piece))).map(([number]) => number),
    from, rest: new Rest(layout), layout, topo, back,
  };
}

/** The number of a train that stands or runs only partly on what is picked up, if there is one: it can neither go along nor stay. */
export function trainAcross(names: readonly string[]): number | null {
  for (const [id, { at }] of sim) {
    const on = at.route.filter(({ piece }) => names.includes(piece)).length;
    if (on && on < at.route.length) return id;
  }
  return null;
}

/** The only piece of track that has been picked up, if that is all: it can be raised, lowered and drawn out, and the others may give way to it. */
const soleOf = ({ part: { pieces }, picked }: Lifted): PlacedPiece | null => (pieces.length === 1 && picked.length === 1 ? pieces[0] : null);

/** A single piece joined by one of its ends to an open one. One on a slope goes on climbing as it did, as far as there is anywhere to climb to. */
function joinedAs(piece: PlacedPiece, via: number, to: Pose, { topo }: Lifted): PlacedPiece {
  const own = getDef(piece.def);
  const flat = reaching(levelForm(own), via, to, topo.freePorts);
  const gain = own.rise ? clamp(to.z + (pathAt(own, via)?.a === via ? own.rise : -own.rise), 0, Math.max(LEVEL, to.z)) - to.z : 0;
  const def = Math.abs(gain) < 0.01 ? flat : climbing(flat, via, gain);
  return { ...piece, def: def.id, pose: snapPose(def, via, to) };
}

/** All of it, each thing with how high it stands. What rides on another one goes by that. */
function lying(held: Lifted, ground: Ground, all: Omit<Aloft, 'heights' | 'against'>): Omit<Aloft, 'against'> {
  const byName = new Map(all.items.map((item) => [item.id, item]));
  const heights = all.items.map((item) => {
    const on = byName.get(held.rides.get(item.id) ?? '');
    return on ? ground.wouldStand(on) + item.pose.z : ground.wouldStand(item);
  });
  return { ...all, heights };
}

const heightsOf = (ground: Ground) => (x: number, y: number): number => ground.at(x, y);

/** How high these things stand, and those on the rest of the table. */
const standingOf = ({ items, heights }: Pick<Aloft, 'items' | 'heights'>, ground: Ground) => (item: SceneryItem): number => {
  const i = items.indexOf(item);
  return i < 0 ? ground.standing(item) : heights[i];
};

/** The place beside something that a thing goes to if the mouse has hold of its foot at (x, y), lying as nearly as it did as it can there, or turned from that. */
function placeBeside(lead: SceneryItem, x: number, y: number, floor: number, turn: number, { lean }: Pointer, s: Held, layout: Layout): Fitted | null {
  const { drives, links } = getSceneryDef(lead.kind);
  const right = !!drives && regionHere({ ...s, layout }, x, y, true) !== 'japan';
  const [groundAt, bedAt] = [heightsOf(groundOf(layout)), bedOf(layout, s.follows)];
  const at = (i: number): Fitted | null => fittedAt(lead.kind, layout, x, y, { lean, floor, turn: i, right, groundAt, bedAt });
  const first = at(0);
  if (!first) return null;
  const ways = links ? links.ends.length : 2;
  const all = [first, ...Array.from({ length: ways - 1 }, (_, i) => at(i + 1) ?? first)];
  const off = ({ pose: { h }, variant }: Fitted): number => Math.abs(normAngle(h - lead.pose.h)) + (variant !== undefined && handOf(variant) !== handOf(lead.variant) ? 1 : 0);
  const best = all.reduce((least, one, i) => (off(one) < off(all[least]) - 0.01 ? i : least), 0);
  return all[(best + turn) % ways];
}

/** A thing that belongs beside nothing where it is: as wide as it was, but on the ground. */
const byItself = (kind: string): string => {
  const { plain, wide } = measuresOf(kind);
  return toMeasure(plain, { wide });
};

/**
 * How much higher than it was all of it comes to lie where the mouse has it, or
 * lower, to be as far above the ground there. What lay in a hill does not go up
 * with another one, and none of it comes below the table.
 */
function climbTo({ foot, bed, low, grip, layout }: Lifted, ground: Ground, { x, y, lean }: Pointer): number {
  const was = Math.min(bed, foot);
  const above = grip.z - was;
  const spot = ground.seenAt(x + lean.x * above, y + lean.y * above, lean);
  const climb = bedOf(layout, true)(spot.x, spot.y) - was;
  return +Math.max(foot < bed - 1 ? Math.min(climb, 0) : climb, -low).toFixed(3);
}

/** What has been picked up, where the mouse has it. Null if there is nothing in hand like that. */
export function aloftFor(s: Held): Aloft | null {
  const held = liftedNow(s);
  const { pointer } = cursor;
  if (!held || !pointer) return null;
  const { part, rides, ends, open, lead, grip, low, rot, turn, layout, rest } = held;
  const { x, y, lean, grain } = pointer;
  const ground = groundOf(layout);
  const sole = soleOf(held);
  /** How far from the mouse the spot is then that it has hold of. Nothing comes below the table: a single piece is laid otherwise then. */
  const off = (motion: Motion): number => {
    if (!sole && motion.z < -low - NOWHERE) return Infinity;
    const at = compose(motion, { ...grip, h: 0 });
    return Math.hypot(at.x - x - lean.x * at.z, at.y - y - lean.y * at.z);
  };
  const climb = s.follows ? climbTo(held, ground, pointer) : 0;
  const turned = compose(pose(0, 0, rot, climb), { ...grip, h: 0 });
  const loose = pose(x + lean.x * turned.z - turned.x, y + lean.y * turned.z - turned.y, rot, climb);

  // the ends of track go before everything else, and those of roads if there are several things, or one that has been drawn
  const byEnds = part.pieces.length > 0 || held.picked.length > 1 || (!!lead && isDrawn(lead));
  const within = draws(grain);
  const meeting = byEnds ? (joining(ends, open, off, within, rot, !!sole) ?? (sole && atAnEnd(held, off, pointer, within))) : null;

  const isTurned = Math.abs(normAngle(rot)) > STRAIGHT || turn > 0;
  const back = off(STILL);
  const stays = !isTurned && (back < NOWHERE || (held.settled && (byEnds ? back <= within && (!meeting || back <= off(meeting.motion) + 1) : back <= sticks(grain))));
  if (stays) {
    const same = meeting && Math.hypot(meeting.motion.x, meeting.motion.y) < 2 ? meeting : null;
    return { ...lying(held, ground, { ...part, motion: STILL, home: true, snapped: held.settled, meeting: same, closing: null }), against: NOTHING };
  }
  if (sole) return pieceAloft(sole, held, ground, meeting, loose);

  // ends that are all but as high as each other are left like that
  let motion = meeting ? { ...meeting.motion, z: Math.abs(meeting.motion.z) < ALIKE ? 0 : meeting.motion.z } : loose;
  let snapped = !!meeting;
  if (!meeting && lead && !part.pieces.length) {
    // the line of sight through the foot of the thing that the mouse has hold of, wherever that is
    const at = compose(loose, lead.pose);
    const [sx, sy] = [at.x - lean.x * (held.foot + climb), at.y - lean.y * (held.foot + climb)];
    const { z: floor } = ground.seenAt(sx, sy, lean);
    const place = isFitted(lead) ? placeBeside(lead, sx, sy, floor, turn, pointer, s, layout) : null;
    const free = (): Pose => loosePose(getSceneryDef(lead.kind), layout, sx, sy, normAngle(lead.pose.h + rot), lean, floor, (other) => ground.standing(other), bedOf(layout, s.follows));
    if (held.picked.length === 1) return thingAloft(lead, place ?? { kind: byItself(lead.kind), pose: free() }, !!place, held, ground);
    snapped = place?.kind === lead.kind;
    const there = snapped ? place!.pose : free();
    motion = { ...motionTo(lead.pose, there), z: s.follows && isBound(getSceneryDef(lead.kind)) ? there.z - lead.pose.z : climb };
  }
  const pieces = gone(part.pieces, motion);
  const items = onWhatIsThere(goneAlong(part.items, motion), rides, layout.scenery, bedOf(layout, s.follows));
  const all = lying(held, ground, { pieces, items, motion, home: false, snapped, meeting, closing: null });
  return { ...all, against: rest.against(all, part, motion, rides, standingOf(all, ground)) };
}

/** The mouse is right over an open end, and has the piece joined there, however far that takes the spot that it has hold of. */
function atAnEnd({ ends, open, rot }: Lifted, off: (motion: Motion) => number, { x, y, lean }: Pointer, within: number): Meeting | null {
  let theirs = -1;
  let least = within;
  for (const [i, { pose: at }] of open.entries()) {
    const far = Math.hypot(at.x - x - lean.x * at.z, at.y - y - lean.y * at.z);
    if (far < least) [theirs, least] = [i, far];
  }
  const found = theirs < 0 ? null : joining(ends, [open[theirs]], off, Infinity, rot, true);
  return found && { ...found, theirs };
}

/** A single piece of track, with the signals that hang on it. */
function pieceAloft(before: PlacedPiece, held: Lifted, ground: Ground, meeting: Meeting | null, loose: Motion): Aloft {
  const { part, ends, open, layout, topo, rest, rides } = held;
  const via = meeting && ends[meeting.mine].port!.ref.port;
  const end = meeting && open[meeting.theirs].port!;
  const piece = end ? joinedAs(before, via!, end.pose, held) : gone([before], loose)[0];
  const motion = motionTo(before.pose, piece.pose);
  // they stay beside it, even if it does not climb as it did
  const items = goneAlong(part.items, motion).map((item) => (piece.def === before.def ? item : { ...item, pose: tracksidePose([piece], item.pose.x, item.pose.y, getSceneryDef(item.kind), 30, UPRIGHT, 0, heightsOf(ground)) ?? item.pose }));
  const why = whyNot(piece, layout);
  const closing = end && (!why || why === 'overlap') ? closingOf(piece, via!, end, { layout, topo }) : null;
  const all = lying(held, ground, { pieces: [piece], items, motion, home: false, snapped: !!end, meeting, closing });
  const others = rest.against({ pieces: [], items }, part, motion, rides, standingOf(all, ground));
  return { ...all, against: why && !closing?.pieces ? new Map([[piece.id, why], ...others]) : others };
}

/** A single thing that is no track, with whatever stands on it. */
function thingAloft(before: SceneryItem, place: Fitted, snapped: boolean, held: Lifted, ground: Ground): Aloft {
  const { part, layout } = held;
  const now: SceneryItem = { ...before, ...place };
  const riders = alongWith(part.items.filter((item) => item !== before), before, now);
  const motion = motionTo(before.pose, now.pose);
  const all = lying(held, ground, { pieces: [], items: [now, ...riders], motion, home: false, snapped, meeting: null, closing: null });
  const standing = standingOf(all, ground);
  const { pieces, scenery, board } = layout;
  const groundAt = heightsOf(ground);
  const why = sceneryConflict(now, pieces, scenery, board, standing, groundAt) ?? wouldUpset(now, layout);
  if (why) return { ...all, against: new Map([[now.id, why]]) };
  const under = [...scenery, now];
  return { ...all, against: new Map(riders.flatMap((one) => { const hit = sceneryConflict(one, pieces, under, board, standing, groundAt); return hit ? [[one.id, hit]] : []; })) };
}

/** Held another way round: joined by its next end, or turned by so much. `half` turns it right round. */
export function heldOtherwise(tool: Lifted, aloft: Aloft | null, by: number): Tool {
  const { ends, open, grip } = tool;
  const { pointer } = cursor;
  if (aloft?.meeting && pointer) {
    const next = joinedByNext(aloft.meeting, ends, open, !!soleOf(tool));
    if (!next) return tool;
    // the mouse stays where it is, and has hold of it at another spot now
    const { motion } = next;
    const high = grip.z + motion.z;
    const at = seenFrom(motion, pointer.x + pointer.lean.x * high, pointer.y + pointer.lean.y * high);
    return { ...tool, rot: motion.h, grip: { ...at, z: grip.z } };
  }
  return aloft?.snapped ? { ...tool, turn: tool.turn + 1 } : { ...tool, rot: tool.rot + by };
}

/** What it takes to put all of it down there: the things as they lie now, and the track that gives way to them. */
export function putThere({ pieces, items, closing }: Aloft): Part {
  return { pieces: closing?.pieces ?? pieces, items };
}
