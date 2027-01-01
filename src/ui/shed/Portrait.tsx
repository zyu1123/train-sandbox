import type { Row } from '../../data/trains/row';
import { type Pose, usePortrait } from '../../scene/portraits/trains';

/** The picture of a train in its frame, which is there before it. */
export function Portrait({ type, livery, view, load, double, row }: { type: string; livery: string; view: Pose; load?: readonly string[]; double?: boolean; row?: Row }) {
  const picture = usePortrait(type, livery, view, load, double, row);
  return <span className={`portrait ${view}`}>{picture && <img src={picture} alt="" draggable={false} />}</span>;
}
