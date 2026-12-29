import { memo } from 'react';
import { depthOf, widthOf } from '../../core/board';
import type { Layout, SceneryItem } from '../../core/layout';
import type { Pose } from '../../core/math';
import { getDef } from '../../core/pieces';
import { type Sort, getSceneryDef, groundCorners, sortOf } from '../../core/scenery';
import { contours } from '../../core/terrain/contours';
import { type Terrain, WATER } from '../../core/terrain/field';
import { tracePath } from '../trace';

/** What is large enough to be seen on a plan, from the ground up. */
const LAYERS: readonly Sort[] = ['field', 'water', 'hill', 'road', 'shrub', 'tree', 'conifer', 'fence', 'platform', 'goods', 'house', 'hall', 'shop', 'works', 'tower'];
/** How far a tree reaches over the ground that it stands on. */
const CROWN: Partial<Record<Sort, number>> = { tree: 14, conifer: 10 };
/** The heights that a hill has a line round it at, in millimetres: each of them is a shade darker than the one below. */
const LINES = [8, 45, 85, 125];

const n = (v: number): string => v.toFixed(0);

/** The ground an item covers, or the crown of a tree, as SVG. */
function plan(item: SceneryItem): string {
  const corners = groundCorners(item);
  if (corners) return `M${corners.map(([x, y]) => `${n(x)} ${n(-y)}`).join('L')}Z`;
  const { sort, footprint } = getSceneryDef(item.kind);
  const r = CROWN[sort] ?? (footprint.shape === 'circle' ? footprint.r : 0);
  return `M${n(item.pose.x - r)} ${n(-item.pose.y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
}

/** What there is to draw of a ground, which stays the same as long as that does: a list of plans is opened again and again. */
interface Land {
  board: Layout['board'];
  rises: string[];
  river: string;
}
const lands = new WeakMap<Terrain, Land>();

function landOf(terrain: Terrain, board: Layout['board']): Land {
  let land = lands.get(terrain);
  if (land?.board !== board) {
    /** All the ground that is higher than so much, or the water if that is where it lies. */
    const beyond = (level: number): string => contours(terrain, board, level).map((ring) => `M${ring.map(([x, y]) => `${n(x)} ${n(-y)}`).join('L')}Z`).join('');
    lands.set(terrain, (land = { board, rises: LINES.map(beyond), river: beyond(WATER) }));
  }
  return land;
}

/** One vehicle, as a line from end to end. */
function carLine({ x, y, h }: Pose, length: number): string {
  const [dx, dy] = [(Math.cos(h) * length) / 2, (Math.sin(h) * length) / 2];
  return `M${n(x - dx)} ${n(-y + dy)}L${n(x + dx)} ${n(-y - dy)}`;
}

/** A train on a plan: where its cars are and how long, and the colour to draw them in. */
export interface TrainOnMap {
  cars: { at: Pose; length: number }[];
  colour: string;
}

interface Props {
  layout: Layout;
  trains?: readonly TrainOnMap[];
}

/** A plan of a layout from straight above. Each sort of thing is a single path, so that even a city is quick to draw. */
export const LayoutMap = memo(function LayoutMap({ layout, trains = [] }: Props) {
  const { board, terrain } = layout;
  const [x, y, width, height] = [board.west, -board.north, widthOf(board), depthOf(board)];
  const track = layout.pieces.flatMap((piece) => getDef(piece.def).paths.map((path) => tracePath(path, piece.pose))).join('');
  const land = terrain && landOf(terrain, board);
  return (
    <svg className="layout-map" viewBox={`${x} ${y} ${width} ${height}`} aria-hidden>
      <rect className="map-board" {...{ x, y, width, height }} />
      {land?.rises.map((rise, i) => <path key={i} className="map-rise" d={rise} />)}
      {land && <path className="map-river" d={land.river} />}
      {LAYERS.map((sort) => (
        <path key={sort} className={`map-${sort}`} d={layout.scenery.filter(({ kind }) => sortOf(kind) === sort).map(plan).join('')} />
      ))}
      <path className="map-track" d={track} />
      {trains.map(({ cars, colour }, i) => (
        <path key={i} className="map-train" d={cars.map(({ at, length }) => carLine(at, length)).join('')} style={{ stroke: colour }} />
      ))}
    </svg>
  );
});
