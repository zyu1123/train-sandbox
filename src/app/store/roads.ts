import type { Layout, SceneryItem } from '../../core/layout';
import type { WaySpot } from '../../core/roads/course';
import { type Drawing, beginning, drawnOn, firstBit, pulled } from '../../core/roads/drawing';
import { drawnRoad, isDrawn, spotsOf } from '../../core/roads/drawn';
import { inEachOthersWay, sceneryConflict, sortOf } from '../../core/scenery';
import { type Ground, groundOf } from '../../core/terrain/ground';
import type { InHand, Pointer, PropGhost } from './state';

/** The roads that are drawn from spot to spot: what one becomes where the mouse is. */

/** What is being drawn from spot to spot: where that begins, and by which id it is known as soon as there is any of it on the table. */
export interface Begun {
  id: string;
  from: WaySpot;
}

/** What grows wild has to go where a road is drawn. */
const WILD = ['tree', 'conifer', 'shrub'];

/** From so near a road somebody means that one. */
const reach = (grain: number): number => Math.max(24, 20 * grain);

/** Where on the ground the mouse points. */
function onGround(ground: Ground, { x, y, lean }: Pointer): { x: number; y: number } {
  const { z } = ground.seenAt(x, y, lean);
  return { x: x + lean.x * z, y: y + lean.y * z };
}

/** A road that somebody holds, and what is in its way. */
function heldRoad(layout: Layout, item: SceneryItem, step: NonNullable<PropGhost['road']>['step'], snapped: boolean): PropGhost {
  const ground = groundOf(layout);
  const standing = (one: SceneryItem): number => (one === item ? ground.wouldStand(one) : ground.standing(one));
  const others = layout.scenery.filter(({ id }) => id !== item.id);
  const gone = others.filter((other) => WILD.includes(sortOf(other.kind)) && inEachOthersWay(item, other, standing));
  const blocked = sceneryConflict(item, layout.pieces, others.filter((other) => !gone.includes(other)), layout.board, standing, (x, y) => ground.at(x, y));
  return { item, snapped, blocked, road: { step, clears: gone.map(({ id }) => id) } };
}

/** The road in hand, as it is with one more spot where the mouse points. */
export function roadInHand(layout: Layout, { kind, begun }: InHand & { begun?: Begun }, pointer: Pointer): PropGhost {
  const at = onGround(groundOf(layout), pointer);
  const bit = (from: WaySpot): SceneryItem => drawnRoad('ghost', kind, firstBit(from, layout.scenery, at));
  if (!begun) {
    const { spot, joins } = beginning(layout.scenery, at, reach(pointer.grain));
    return heldRoad(layout, bit(spot), 'begin', joins);
  }
  const known = layout.scenery.find(({ id }) => id === begun.id);
  const before = known && isDrawn(known) ? spotsOf(known) : [begun.from];
  const next = drawnOn(kind, before, layout.scenery.filter((item) => item !== known), at, reach(pointer.grain));
  if (next) return heldRoad(layout, drawnRoad(begun.id, kind, next.spots), 'go', next.joins);
  return known ? { item: known, snapped: false, blocked: null, road: { step: 'end', clears: [] } } : { ...heldRoad(layout, bit(begun.from), 'stay', false), blocked: null };
}

/** Where a road begins with a click there. */
export const beginningAt = (layout: Layout, pointer: Pointer): WaySpot => beginning(layout.scenery, onGround(groundOf(layout), pointer), reach(pointer.grain)).spot;

/** A road with one of its spots pulled to where the mouse points. */
export function pulledRoad(layout: Layout, road: SceneryItem, which: number, pointer: Pointer): PropGhost | null {
  if (!isDrawn(road)) return null;
  const { spots, joins }: Drawing = pulled(road.kind, spotsOf(road), which, layout.scenery.filter((item) => item !== road), onGround(groundOf(layout), pointer), reach(pointer.grain));
  return heldRoad(layout, drawnRoad(road.id, road.kind, spots, road.variant), 'pull', joins);
}

/** The scenery once a road lies there as somebody holds it, and all is gone that was in its way. */
export function withRoad(scenery: readonly SceneryItem[], { item, road }: PropGhost): SceneryItem[] {
  const left = scenery.filter(({ id }) => !road?.clears.includes(id));
  return left.some(({ id }) => id === item.id) ? left.map((one) => (one.id === item.id ? item : one)) : [...left, item];
}
