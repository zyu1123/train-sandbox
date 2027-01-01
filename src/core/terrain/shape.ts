import { isAlike } from '../math';
import { CELL, DEEPEST, SPAN, columnOf, rowOf } from './field';
import { type Stand, heldRound, leastRound, mostRound, offStand } from './stands';
import type { Gate, Part } from './tunnels';
import { CUTTING, FALL, type Foot, MARGIN, REACH, type Rectangle, type Way, filled, footOn, isRaised, leastBeside, mayReach, mostBeside, raisedTo, raisesBeside, saysWithin } from './ways';

/** How high the ground lies, with all that is near having its way: what stands on it, the tracks, and the tunnels under it. */

/** A part of a track that lies under the open sky, and the portals that it ends at. */
export interface Open {
  way: Way;
  from: number;
  to: number;
  gates: readonly [Gate | null, Gate | null];
}

/** A part of a track in a tunnel. */
export interface Roofed extends Part {
  gates: readonly [Gate | null, Gate | null];
}

/** All of the tracks that have a say in how high the ground lies somewhere. */
export interface Tracks {
  open: readonly Open[];
  roofed: readonly Roofed[];
  gates: readonly Gate[];
}

/** A place on the ground, and how high it is. */
export interface Terrace {
  stand: Stand;
  z: number;
}

// ---------------------------------------------------------------------------
// Portals

/** The wall of a portal is so high above the bed of the track, and the ground behind it rises no faster than this at first. */
export const WALL = 56;
const BEHIND = 2;
/** In front of it the sides of the cutting are this steep, and like all others so far away. */
const STEEP = 4.7;
const FRONT = 50;
/** The ground meets the top of the wall so far beside the bed of the track. */
export const SHOULDER = (WALL + 0.4) / STEEP;
/** A portal has nothing to do with what is further to the side of it than this. */
const ASIDE = 125;
/** So near to its plane the ground is no higher than its wall as far as that goes to either side, or the seam between what is before it and what is behind would show there. Further away that goes for less and less. */
const LEDGE = 1.5 * CELL;
/** From its middle to the furthest spot that it has to do with. */
export const AROUND_GATE = Math.hypot(FRONT, ASIDE);
/** So much ground lies on a tunnel at least, and as far to either side as that takes. */
const LID = 50;
export const LID_WIDTH = 33;

/** Which side of a portal is meant, where both of them meet in one line. */
export type Side = 'front' | 'back';

/** How far a spot lies before a portal, or behind it if that is less than nothing, and how far to the left of its middle for whoever comes out. What lies in its plane is before it. */
export const seenFromGate = ({ x: gx, y: gy, h }: Gate, x: number, y: number): [u: number, t: number] => {
  const [dx, dy, c, s] = [x - gx, y - gy, Math.cos(h), Math.sin(h)];
  const u = dx * c + dy * s;
  return [Math.abs(u) < 1e-6 ? 0 : u, dy * c - dx * s];
};

/** The nearest spot on any of these ways. */
export function nearestFoot(ways: readonly Way[], x: number, y: number): Foot & { way: Way } {
  let best: (Foot & { way: Way }) | null = null;
  for (const way of ways) {
    const foot = footOn(way, x, y);
    if (!best || foot.dist < best.dist) best = { ...foot, way };
  }
  return best!;
}

/** How far a spot lies before a portal that has a say there. Null if it has none. */
function beforeGate(gate: Gate, x: number, y: number): number | null {
  const [u, t] = seenFromGate(gate, x, y);
  const { mouths } = gate;
  return Math.abs(u) < FRONT && t > mouths[0].t - ASIDE && t < mouths[mouths.length - 1].t + ASIDE ? u : null;
}

/** Does a part of a track end at a portal, with the spot on the other side of that? */
function isBeyond({ from, to, gates }: Open | Roofed, { s }: Foot, x: number, y: number, out: 1 | -1): boolean {
  const gate = Math.abs(s - from) < 1e-3 ? gates[0] : Math.abs(s - to) < 1e-3 ? gates[1] : null;
  return !!gate && seenFromGate(gate, x, y)[0] * out < 0;
}

const leadsTo = (gate: Gate, way: Way): boolean => gate.mouths.some(({ near }) => near.includes(way));

/** How much further than the edge of its cutting a spot lies from a track, but that the wall of a portal which is so far away has a ledge at its ends. */
function pastLedge(off: number, steep: number, u: number): number {
  const wide = MARGIN * Math.min((FRONT - Math.abs(u)) / (FRONT - LEDGE), 1);
  const wall = WALL / steep;
  return off < wall ? off : Math.max(off - wide, wall);
}

// ---------------------------------------------------------------------------
// Tracks

/** No higher than `most`, and no lower than `least`. */
export interface Asked {
  most: number;
  least: number;
}

/** What the tracks ask of the ground at a spot. At a portal both sides of its wall can be asked for. */
export function askedAt({ open, roofed, gates }: Tracks, x: number, y: number, side?: Side): Asked {
  let [most, least] = [Infinity, -Infinity];
  let near: Gate[] | null = null;
  for (const gate of gates) {
    const u = beforeGate(gate, x, y);
    if (u === null) continue;
    (near ??= []).push(gate);
    for (const mouth of gate.mouths) {
      const foot = nearestFoot(mouth.near, x, y);
      const { way, dist, z } = foot;
      const atWall = dist < way.level + SHOULDER;
      if (side && atWall ? side === 'front' : u >= 0) {
        const steep = STEEP + (CUTTING - STEEP) * Math.max(u / FRONT, 0);
        most = Math.min(most, mostBeside(way, { ...foot, dist: way.level + pastLedge(dist - way.level, steep, u) }, steep));
        least = Math.max(least, leastBeside(way, foot, x, y));
      } else {
        most = Math.min(most, z + Math.max(WALL + BEHIND * Math.max(-u - LEDGE, 0), pastLedge(dist - way.level, STEEP, u) * STEEP));
        if (dist < LID_WIDTH) least = Math.max(least, z + LID);
      }
    }
  }
  for (const part of open) {
    const { way } = part;
    if (!mayReach(way.piece, x, y, REACH) || near?.some((gate) => leadsTo(gate, way))) continue;
    const foot = footOn(way, x, y, part.from, part.to);
    if (isBeyond(part, foot, x, y, 1)) continue;
    most = Math.min(most, mostBeside(way, foot));
    least = Math.max(least, leastBeside(way, foot, x, y));
  }
  for (const part of roofed) {
    const { way } = part;
    if (!mayReach(way.piece, x, y, LID_WIDTH) || near?.some((gate) => leadsTo(gate, way))) continue;
    const foot = footOn(way, x, y, Math.min(part.from, part.to), Math.max(part.from, part.to));
    if (foot.dist < LID_WIDTH && !isBeyond(part, foot, x, y, -1)) least = Math.max(least, foot.z + LID);
  }
  return { most, least };
}

/** The same at every corner of a tile, and the tracks on piers that the ground may be raised to if it is nearly as high. */
export interface AskedOfTile {
  most: Float32Array;
  least: Float32Array;
  raised: readonly Open[];
}

/** Ground that is nowhere higher nor lower than that before the tracks have had their say. What they ask for beyond it makes no difference. */
export interface Extent {
  top: number;
  low: number;
}
const ALL: Extent = { top: Infinity, low: -Infinity };

/** The corners of a tile that lie no further than so far from a rectangle: the first and the last column, and the first and the last row. */
function cornersRound([west, south, east, north]: Rectangle, far: number, key: number): readonly [from: number, to: number, first: number, last: number] {
  const [a0, b0] = [columnOf(key) * SPAN, rowOf(key) * SPAN];
  return [Math.max(Math.ceil((west - far) / CELL) - a0, 0), Math.min(Math.floor((east + far) / CELL) - a0, SPAN - 1), Math.max(Math.ceil((south - far) / CELL) - b0, 0), Math.min(Math.floor((north + far) / CELL) - b0, SPAN - 1)];
}

/** What is asked of a tile by one of the tracks as far as that makes a difference. */
function askFor(part: Open, key: number, { top, low }: Extent, { most, least }: AskedOfTile): void {
  const { way, from, to } = part;
  const [high, deep] = saysWithin(part, top, low);
  const far = Math.max(high, deep);
  if (far < 0) return;
  const [a0, b0] = [columnOf(key) * SPAN, rowOf(key) * SPAN];
  const [west, east, south, north] = cornersRound(way.round, far, key);
  for (let j = south; j <= north; j++) {
    for (let i = west; i <= east; i++) {
      const [x, y] = [(a0 + i) * CELL, (b0 + j) * CELL];
      const foot = footOn(way, x, y, from, to);
      if (foot.dist > far || !mayReach(way.piece, x, y, REACH) || isBeyond(part, foot, x, y, 1)) continue;
      const at = j * SPAN + i;
      // no track lies below the table, but for what is lost in adding up
      most[at] = Math.min(most[at], Math.max(mostBeside(way, foot), 0));
      if (deep >= 0) least[at] = Math.max(least[at], leastBeside(way, foot, x, y));
    }
  }
}

/** Null if they ask nothing of it. */
function askedOf(tracks: Tracks, key: number, ground: Extent): AskedOfTile | null {
  const { open, roofed, gates } = tracks;
  if (!open.length && !roofed.length && !gates.length) return null;
  const asked = { most: new Float32Array(SPAN * SPAN).fill(Infinity), least: new Float32Array(SPAN * SPAN).fill(-Infinity), raised: open.filter(isRaised) };
  if (!roofed.length && !gates.length) {
    // what is raised to one of them may be too high for another
    let [top, was] = [ground.top, -1];
    while (top > was) [top, was] = [asked.raised.reduce((high, part) => raisedTo(part, high), top), top];
    for (const part of open) askFor(part, key, { top, low: ground.low }, asked);
    return asked;
  }
  const [a0, b0] = [columnOf(key) * SPAN, rowOf(key) * SPAN];
  for (let at = 0; at < SPAN * SPAN; at++) {
    const { most, least } = askedAt(tracks, (a0 + (at & 15)) * CELL, (b0 + (at >> 4)) * CELL);
    asked.most[at] = most;
    asked.least[at] = least;
  }
  return asked;
}

/** All that is asked for by the one or the other. */
const byBoth = (a: AskedOfTile, b: AskedOfTile): AskedOfTile => ({
  most: a.most.map((most, at) => Math.min(most, b.most[at])),
  least: a.least.map((least, at) => Math.max(least, b.least[at])),
  raised: [...a.raised, ...b.raised],
});

/** What was asked of a tile, by which tracks, and for which ground that will do. */
export interface Known extends Extent {
  tracks: Tracks;
  asked: AskedOfTile | null;
}

/** Ground that grows is asked about again only after so many millimetres. */
const ROOM = 16;
const roomy = ({ top, low }: Extent): Extent => ({ top: top > 0 ? (Math.floor(top / ROOM) + 1) * ROOM : 0, low: low < 0 ? DEEPEST : 0 });

/** What is asked of a tile now, if it is known what was `before`. Whoever lays track adds to that, and then only what is new has to be looked at. */
export function knownNow(tracks: Tracks, key: number, ground: Extent, before?: Known): Known {
  const { open, roofed, gates } = tracks;
  const anew = (): Known => {
    const extent = roofed.length || gates.length ? ALL : roomy(ground);
    return { tracks, asked: askedOf(tracks, key, extent), ...extent };
  };
  if (!before || ground.top > before.top || ground.low < before.low || !isAlike(before.tracks.roofed, roofed) || !isAlike(before.tracks.gates, gates)) return anew();
  const old = before.tracks.open;
  if (old.length > open.length || !old.every((one, i) => one === open[i])) return anew();
  const { top, low, asked } = before;
  if (old.length === open.length) return { tracks, asked, top, low };
  const added = open.slice(old.length);
  // ground that is raised to one of them may be too high for those that were there
  if (top < Infinity && added.some(isRaised)) return anew();
  const more = askedOf({ open: added, roofed: [], gates }, key, before)!;
  return { tracks, asked: asked ? byBoth(asked, more) : more, top, low };
}

/** The ground at a spot after the tracks have had their say. */
export function forTracks(h: number, { most, least }: Asked, raised: readonly Open[], x: number, y: number): number {
  for (const { way, from, to } of raised) h = Math.max(h, filled(way, footOn(way, x, y, from, to), h));
  return Math.max(Math.min(h, most), least);
}

const RAISED = new Float64Array(SPAN * SPAN);

/** The same for all of a tile. */
export function tileForTracks(heights: Float32Array, { most, least, raised }: AskedOfTile, key: number): void {
  const [a0, b0] = [columnOf(key) * SPAN, rowOf(key) * SPAN];
  RAISED.set(heights);
  for (const { way, from, to } of raised) {
    const far = raisesBeside(way);
    const [west, east, south, north] = cornersRound(way.round, far, key);
    for (let j = south; j <= north; j++) {
      for (let i = west; i <= east; i++) {
        const h = RAISED[j * SPAN + i];
        if (h <= 0) continue;
        const foot = footOn(way, (a0 + i) * CELL, (b0 + j) * CELL, from, to);
        if (foot.dist < far) RAISED[j * SPAN + i] = Math.max(h, filled(way, foot, h));
      }
    }
  }
  for (let at = 0; at < heights.length; at++) heights[at] = Math.max(Math.min(RAISED[at], most[at]), least[at]);
}

// ---------------------------------------------------------------------------
// Terraces

/** The ground at a spot after all that stands near has had its say. */
export function forTerraces(h: number, terraces: readonly Terrace[], x: number, y: number): number {
  let [most, least, held] = [Infinity, -Infinity, -Infinity];
  for (const { stand, z } of terraces) {
    const off = offStand(stand, x, y);
    if (stand.cuts) most = Math.min(most, mostRound(z, off));
    least = Math.max(least, leastRound(z, off));
    held = Math.max(held, heldRound(stand, z, off));
  }
  // where two of them meet, nothing may stand in the air
  return Math.max(Math.min(Math.max(h, least), most), held);
}

const [MOST, LEAST, HELD] = [new Float32Array(SPAN * SPAN), new Float32Array(SPAN * SPAN), new Float32Array(SPAN * SPAN)];

/** The same for all of a tile, whose heights are no more than `top` and no less than `low`. */
export function levelTile(heights: Float32Array, terraces: readonly Terrace[], key: number, top: number, low: number): void {
  const [a0, b0] = [columnOf(key) * SPAN, rowOf(key) * SPAN];
  let any = false;
  for (const { stand, z } of terraces) {
    // no further than its banks go down to the lowest ground here, and its cuttings up to the highest
    const far = MARGIN + Math.max(stand.cuts ? (top - z) / CUTTING : 0, (z - low) / FALL, 0);
    const [west, east, south, north] = cornersRound(stand.within, far, key);
    if (west > east || south > north) continue;
    if (!any) {
      MOST.fill(Infinity);
      LEAST.fill(-Infinity);
      HELD.fill(-Infinity);
      any = true;
    }
    for (let j = south; j <= north; j++) {
      for (let i = west; i <= east; i++) {
        const at = j * SPAN + i;
        const off = offStand(stand, (a0 + i) * CELL, (b0 + j) * CELL);
        if (stand.cuts) MOST[at] = Math.min(MOST[at], mostRound(z, off));
        LEAST[at] = Math.max(LEAST[at], leastRound(z, off));
        HELD[at] = Math.max(HELD[at], heldRound(stand, z, off));
      }
    }
  }
  if (any) for (let at = 0; at < heights.length; at++) heights[at] = Math.max(Math.min(Math.max(heights[at], LEAST[at]), MOST[at]), HELD[at]);
}
