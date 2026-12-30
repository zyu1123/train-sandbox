import { memo } from 'react';
import { type MapDrawing, boxOf } from './map';
import type { TrainOnPlan } from './plans';

interface Props {
  map: MapDrawing;
  trains?: readonly TrainOnPlan[];
}

/** A plan of a layout from straight above. */
export const LayoutMap = memo(function LayoutMap({ map: { board, paths }, trains = [] }: Props) {
  const [x, y, width, height] = boxOf(board);
  return (
    <svg className="layout-map" viewBox={`${x} ${y} ${width} ${height}`} aria-hidden>
      <rect className="map-board" {...{ x, y, width, height }} />
      {paths.map(([sort, path], i) => (
        <path key={i} className={`map-${sort}`} d={path} />
      ))}
      {trains.map(({ line, colour }, i) => (
        <path key={i} className="map-train" d={line} style={{ stroke: colour }} />
      ))}
    </svg>
  );
});
