import { type Board, depthOf, widthOf } from '../../core/board';
import type { Layout, PlacedPiece, SceneryItem } from '../../core/layout';
import { type Pose, compose, pose } from '../../core/math';
import { getDef } from '../../core/pieces';
import { type Sort, getSceneryDef, groundCorners, sortOf } from '../../core/scenery';
import { contours } from '../../core/terrain/contours';
import { type Terrain, WATER } from '../../core/terrain/field';
import { shedOutline, tracePath } from '../trace';

/** What there is to draw of a layout as seen from straight above, as SVG. */
export interface MapDrawing {
  board: Board;
  /** From the ground up. Each sort of thing is a single path, so that even a city is quick to show. */
  paths: readonly (readonly [sort: Sort | 'rise' | 'river' | 'track', path: string])[];
}

/** What is large enough to be seen on it, from the ground up. */
const LAYERS: readonly Sort[] = ['field', 'water', 'hill', 'road', 'shrub', 'tree', 'conifer', 'fence', 'platform', 'goods', 'house', 'hall', 'shop', 'works', 'tower'];
/** How far a tree reaches over the ground that it stands on. */
const CROWN: Partial<Record<Sort, number>> = { tree: 14, conifer: 10 };
/** The heights that a hill has a line round it at, in millimetres: each of them is a shade darker than the one below. */
const LINES = [8, 45, 85, 125];

const n = (v: number): string => v.toFixed(0);

/** The ground an item covers, or the crown of a tree. */
function plan(item: SceneryItem): string {
  const corners = groundCorners(item);
  if (corners) return `M${corners.map(([x, y]) => `${n(x)} ${n(-y)}`).join('L')}Z`;
  const { sort, footprint } = getSceneryDef(item.kind);
  const r = CROWN[sort] ?? (footprint.shape === 'circle' ? footprint.r : 0);
  return `M${n(item.pose.x - r)} ${n(-item.pose.y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
}

/** The lines of a piece of track. A turntable is a circle with a line across it: only one of its ways is ever open. */
function trackOf({ def, pose: at }: PlacedPiece): string {
  const { paths, places } = getDef(def);
  if (!places) return paths.map((path) => tracePath(path, at)).join('');
  const r = paths[0].len / 2;
  const { x, y } = compose(at, pose(r, 0));
  return `${tracePath(paths[0], at)}M${n(x - r)} ${n(-y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
}

/** The ground that an engine shed takes. */
function shedOf({ def, pose: at }: PlacedPiece): string {
  const { shed } = getDef(def);
  return shed ? shedOutline(shed, at) : '';
}

/** All the ground that is higher than so much, or the water if that is where it lies. */
const beyond = (terrain: Terrain, board: Board, level: number): string => contours(terrain, board, level).map((ring) => `M${ring.map(([x, y]) => `${n(x)} ${n(-y)}`).join('L')}Z`).join('');

export function drawMap({ board, terrain, pieces, scenery }: Layout): MapDrawing {
  const land: MapDrawing['paths'] = terrain ? [...LINES.map((level) => ['rise', beyond(terrain, board, level)] as const), ['river', beyond(terrain, board, WATER)]] : [];
  const things = LAYERS.map((sort) => [sort, [...scenery.filter(({ kind }) => sortOf(kind) === sort).map(plan), ...(sort === 'works' ? pieces.map(shedOf) : [])].join('')] as const);
  return { board, paths: [...land, ...things, ['track', pieces.map(trackOf).join('')]].filter(([, path]) => path) as MapDrawing['paths'] };
}

/** The vehicles of a train, each a line from end to end. */
export const drawTrain = (cars: readonly { at: Pose; length: number }[]): string =>
  cars
    .map(({ at: { x, y, h }, length }) => {
      const [dx, dy] = [(Math.cos(h) * length) / 2, (Math.sin(h) * length) / 2];
      return `M${n(x - dx)} ${n(-y + dy)}L${n(x + dx)} ${n(-y - dy)}`;
    })
    .join('');

/** What a map shows of the table: left, top, width and height. */
export const boxOf = (board: Board): [x: number, y: number, width: number, height: number] => [board.west, -board.north, widthOf(board), depthOf(board)];
