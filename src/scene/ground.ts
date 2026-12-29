import * as THREE from 'three';
import { type Board, depthOf, widthOf } from '../core/board';
import { Assembly, box } from './drawing/build';
import { GROUND_INK, type Paint } from './drawing/ink';
import { PAINT } from './drawing/look';

/** How thick the board is that everything stands on. */
export const BOARD_THICKNESS = 30;

/** So much of the board is left bare along its edges, which shows where the table ends when it is seen from far off. */
export const RIM = 4;

const flat = (width: number, depth: number, x: number, z: number): THREE.BufferGeometry => new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2).translate(x, 0, z);

/** What lies under everything else is drawn after it, so that nothing is worked out for the parts of it that are hidden. */
function under(solids: Assembly, order: number): THREE.Mesh {
  const mesh = solids.mesh();
  mesh.material = GROUND_INK;
  mesh.renderOrder = order;
  return mesh;
}

/** The table: a board with a planked edge and ground on top of it, which is at height 0. The ground is drawn by the shader, so that no part of it moves when the table is made larger. */
export function tableTop(board: Board): THREE.Mesh {
  const [width, depth] = [widthOf(board), depthOf(board)];
  const [x, z] = [board.west + width / 2, -board.south - depth / 2];
  const rim = [1, -1].flatMap((side) => [
    flat(width, RIM, x, z + (side * (depth - RIM)) / 2),
    flat(RIM, depth - 2 * RIM, x + (side * (width - RIM)) / 2, z),
  ]);
  const table = new Assembly()
    // far enough below the ground not to come through it when the camera is a long way off
    .add(PAINT.boardEdge, box(width, BOARD_THICKNESS - 0.6, depth, x, -BOARD_THICKNESS / 2 - 0.3, z))
    .add(PAINT.rim, ...rim)
    .add(PAINT.turf, flat(width - 2 * RIM, depth - 2 * RIM, x, z));
  return under(table, 1);
}

/** A sheet of paper that goes on past the edge of the picture. */
export function sheetPlane(coating: Paint): THREE.Mesh {
  const mesh = under(new Assembly().add(coating, new THREE.PlaneGeometry(90000, 90000).rotateX(-Math.PI / 2)), 2);
  mesh.castShadow = false;
  return mesh;
}

/** The grid shows the module that the straights are cut to. */
export const GRID = 70;

/** The lines of the grid that fall on the table. They stay where they are when it is made larger. */
export function gridLines({ west, east, south, north }: Board): THREE.BufferGeometry {
  const points: number[] = [];
  for (let x = Math.ceil(west / GRID) * GRID; x <= east; x += GRID) points.push(x, 0, -south, x, 0, -north);
  for (let y = Math.ceil(south / GRID) * GRID; y <= north; y += GRID) points.push(west, 0, -y, east, 0, -y);
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
}
