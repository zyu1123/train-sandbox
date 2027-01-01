import { type Pose, compose, pose } from './math';

/** What a curve asks of the vehicles that go round it, and how tight a curve a train can take. */

/** A vehicle as seen from above: a box on two bogies. */
export interface Box {
  length: number;
  width: number;
  /** Distance from the end that leads to the bogie pivot there, and from the other end to the other pivot. */
  insets: readonly [lead: number, trail: number];
  /** Half of its width at the end that leads, if that is less than the half of all of it: the nose of a fast train with the cover off its coupler. */
  mouth?: number;
}

/** The spot on a circle round the origin that lies `s` along it, facing along it. It bends to the left. */
const onCircle = (radius: number, s: number): Pose => {
  const turn = s / radius;
  return pose(radius * Math.sin(turn), -radius * Math.cos(turn), turn);
};

/** Where a vehicle is on a circle with its front end `head` along it: the middle of its front, facing forwards. */
function frontOn(radius: number, { length, insets: [lead, trail] }: Box, head: number): Pose {
  const [a, b] = [onCircle(radius, head - lead), onCircle(radius, head - length + trail)];
  const h = Math.atan2(a.y - b.y, a.x - b.x);
  return pose(a.x + lead * Math.cos(h), a.y + lead * Math.sin(h), h);
}

/** The end of a vehicle that tapers to a long nose, so that it is nowhere near as wide out there as between its bogies. */
export type Nose = 'lead' | 'trail';

/** How far a vehicle reaches from the middle of its track on a curve, to whichever side is the worse. A nose is left out of it. */
export function reachOn(radius: number, { length, width, insets: [lead, trail] }: Box, nose?: Nose): number {
  const half = (length - lead - trail) / 2;
  const axis = Math.sqrt(radius ** 2 - half ** 2); // from the middle of the circle to that of the vehicle
  const overhang = nose === 'lead' ? trail : nose === 'trail' ? lead : Math.max(lead, trail);
  return Math.max(radius - axis + width / 2, Math.hypot(axis + width / 2, half + overhang) - radius);
}

/** How deep the corners of two coupled vehicles would be in one another on a curve. Negative if there is room between them. */
export function pinchOn(radius: number, front: Box, rear: Box, gap: number): number {
  const first = frontOn(radius, front, 0);
  const second = frontOn(radius, rear, -front.length - gap);
  // the corners on the inside of the curve are those that come near to each other
  const corner = compose(second, pose(0, rear.mouth ?? rear.width / 2));
  const [dx, dy] = [corner.x - first.x, corner.y - first.y];
  return dx * Math.cos(first.h) + dy * Math.sin(first.h) + front.length;
}

/** What a curve may ask of a train: how far a vehicle reaches from the middle of its track, and how deep the corners of two of them are in one another. */
export interface Strain {
  reach: number;
  pinch: number;
}
/** With no more than this nothing shows, and nothing that stands beside the track is brushed against. */
export const EASY: Strain = { reach: 18.2, pinch: 4 };
/** With more than this no train gets round, however slowly: the middle of a long car would be off its track altogether. */
export const CRAWLING: Strain = { reach: 24.5, pinch: 6.5 };

/** A vehicle of a train, and the gap to the one behind it. */
export type Coupled = Box & { gap: number; nose?: Nose };

/** The tightest curve there can be, and one that everything gets round. */
const [TIGHTEST, WIDE] = [80, 280];

/** The radius of the tightest curve that asks no more than that of a train, in whole millimetres. */
export function leastOf(train: readonly Coupled[], { reach, pinch }: Strain): number {
  const fits = (radius: number): boolean =>
    train.every((car, i) => {
      const next = train[i + 1];
      // parts of an engine that lie over one another are not in each other's way
      return reachOn(radius, car, car.nose) <= reach && (!next || car.gap < 0 || pinchOn(radius, car, next, car.gap) <= pinch);
    });
  // the wider a curve is, the less it asks: so half of what is left can be left out each time
  let [no, yes] = [TIGHTEST - 1, WIDE];
  while (yes - no > 1) {
    const middle = (no + yes) >> 1;
    if (fits(middle)) yes = middle;
    else no = middle;
  }
  return yes;
}
