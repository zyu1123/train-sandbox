import { type Coupling, type Livery, OPEN, type TrainType, type Unit, turnRound } from './kinds';

/** Trains that are made up of two: one coupled to the end of another, or two engines in front of the same one. */

/** Did trains of the one type, in certain colours, run with those of the other? */
const goesWith = ({ couples }: TrainType, livery: string, other: TrainType): boolean =>
  !!couples?.with.some(({ type, own }) => type === other.id && (!own || own.includes(livery)));

/** Whether the real trains ran coupled, each in the colours it is in. */
export const canCouple = (front: TrainType, livery: string, rear: TrainType, its: string): boolean => goesWith(front, livery, rear) && goesWith(rear, its, front);

/** A whole train the other way round. Every gap stays between the two vehicles that it was between. */
export const turnedAbout = (units: readonly Unit[]): Unit[] => units.map((unit, i): Unit => ({ ...turnRound(unit), gap: units[i - 1]?.gap })).reverse();

/** A vehicle with the cover off the coupler at one of its ends, or whatever else is opened there. */
function opened(unit: Unit, { nose, opens }: Coupling, end: 'lead' | 'trail'): Unit {
  if (!nose && !opens) return unit;
  const open = { ...unit, model: unit.model + OPEN };
  if (!nose) return open;
  const [off, half] = nose;
  const { length, insets: [lead, trail] } = unit;
  const bare = { ...open, length: length - off };
  return end === 'lead' ? { ...bare, insets: [lead - off, trail], mouth: half } : { ...bare, insets: [lead, trail - off] };
}

/** What is needed of a train to couple it to another: its type, its colours and its vehicles. */
interface Part {
  type: TrainType;
  livery: string;
  units: readonly Unit[];
}

/** The vehicles of two trains coupled to one another. Those of the second say whose they are. */
export function joined(front: Part, rear: Part): Unit[] {
  const [one, other] = [front.type.couples, rear.type.couples];
  if (!one || !other) return [...front.units];
  const [first, second] = [one.end === 'front' ? turnedAbout(front.units) : [...front.units], other.end === 'rear' ? turnedAbout(rear.units) : [...rear.units]];
  const of = { type: rear.type.id, livery: rear.livery };
  return [
    ...first.slice(0, -1),
    { ...opened(first[first.length - 1], one, 'trail'), gap: (one.gap + other.gap) / 2 },
    ...second.map((unit, i): Unit => ({ ...(i ? unit : opened(unit, other, 'lead')), gap: unit.gap ?? rear.type.gap, of })),
  ];
}

/** A train with a second engine behind its first one. */
export function doubled({ pairs }: TrainType, units: readonly Unit[]): Unit[] {
  if (!pairs) return [...units];
  const engine = units.slice(0, pairs.engine);
  const first = engine.map((unit, i) => (i === engine.length - 1 ? { ...unit, gap: pairs.gap } : unit));
  return [...first, ...engine.map((unit): Unit => ({ ...unit, mate: true })), ...units.slice(pairs.engine)];
}

/** What the second engine wears in front of a train in these colours. */
export function mateOf({ liveries }: TrainType, livery: Livery): Livery {
  const { livery: id, number } = livery.mate ?? {};
  const like = liveries.find((l) => l.id === id);
  return like ? { ...like, number: number ?? like.number } : { ...livery, number: number ?? (livery.number && livery.number + 1) };
}
