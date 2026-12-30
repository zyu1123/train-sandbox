import * as THREE from 'three';
import type { Shown } from '../../app/store';
import { type Layout, pieceTrace } from '../../core/layout';
import { type Sort, getSceneryDef } from '../../core/scenery';
import { TILE, columnOf, rowOf } from '../../core/terrain/field';
import { groundOf } from '../../core/terrain/ground';

/** An area of the window in CSS pixels, given by its edges, measured from the top left. */
export interface Area {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface Stand {
  from: THREE.Vector3;
  at: THREE.Vector3;
}

/** How many millimetres one CSS pixel covers at some spot, in a window so many pixels high. */
export const grainAt = (camera: THREE.PerspectiveCamera, spot: THREE.Vector3, height: number): number =>
  (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * camera.position.distanceTo(spot)) / height;

/** Ground to show around whatever has been built. */
const MARGIN = 45;
/** Nearer than this there is no telling where on the table one is. */
const NEAREST = 1700;
/** What people have built, and hills, would stick out of the top of the picture if nobody asked how high they are. So would a platform beside a viaduct. */
const TALL: readonly Sort[] = ['house', 'shop', 'tower', 'hall', 'works', 'hill'];
/** And so would ground that has been piled up higher than this. */
const RISE = 20;

/** The points that have to be in the picture, in scene coordinates: round the track and the buildings, or the `whole` table, as it is if it is empty. */
export function landmarks(layout: Layout, whole = false): THREE.Vector3[] {
  const { board, pieces, scenery, terrain = [] } = layout;
  const ground = groundOf(layout);
  const box = new THREE.Box2();
  const tops: THREE.Vector3[] = [];
  for (const piece of pieces) {
    const { points } = pieceTrace(piece);
    for (let i = 0; i < points.length; i += 2) box.expandByPoint(new THREE.Vector2(points[i], points[i + 1]));
  }
  for (const item of scenery) {
    const { kind, pose } = item;
    const { sort, footprint, height, level } = getSceneryDef(kind);
    if (!TALL.includes(sort) && !level) continue;
    const reach = footprint.shape === 'rect' ? Math.max(footprint.w, footprint.d) / 2 : footprint.r;
    box.expandByPoint(new THREE.Vector2(pose.x - reach, pose.y - reach));
    box.expandByPoint(new THREE.Vector2(pose.x + reach, pose.y + reach));
    tops.push(new THREE.Vector3(pose.x, ground.standing(item) - pose.z + height, -pose.y));
  }
  const table = new THREE.Box2(new THREE.Vector2(board.west, board.south), new THREE.Vector2(board.east, board.north));
  const hills = new THREE.Box2();
  for (const [key, { top }] of terrain) {
    const tile = new THREE.Box2(new THREE.Vector2(columnOf(key) * TILE, rowOf(key) * TILE), new THREE.Vector2((columnOf(key) + 1) * TILE, (rowOf(key) + 1) * TILE)).intersect(table);
    if (top < RISE || tile.isEmpty()) continue;
    hills.union(tile);
    tops.push(new THREE.Vector3((tile.min.x + tile.max.x) / 2, top, -(tile.min.y + tile.max.y) / 2));
  }
  if (whole || box.isEmpty()) box.copy(table);
  else box.union(hills).expandByScalar(MARGIN).intersect(table);
  const { min, max } = box;
  const corners = [[min.x, min.y], [max.x, min.y], [min.x, max.y], [max.x, max.y]];
  return [...corners.map(([x, y]) => new THREE.Vector3(x, 0, -y)), ...tops];
}

/** What there is to be seen round a spot on the table. */
const ROUND_ABOUT = 60;

/** The points that have to be in the picture for something to be seen that is pointed out: the spots and what would go there, or the pieces of track if it is about nothing else. */
export function placesOf({ pieces }: Pick<Layout, 'pieces'>, { pieces: ids, spots, wanted = [] }: Pick<Shown, 'pieces' | 'spots' | 'wanted'>): THREE.Vector3[] {
  const round = spots.flatMap(({ x, y, z }) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => new THREE.Vector3(x + a * ROUND_ABOUT, z, -y + b * ROUND_ABOUT)));
  const about = round.length || wanted.length ? wanted.map((one) => ({ id: '', ...one })) : pieces.filter(({ id }) => ids.includes(id));
  const along = about.flatMap((piece) => {
    const { points, heights } = pieceTrace(piece);
    return heights.map((z, i) => new THREE.Vector3(points[2 * i], z, -points[2 * i + 1]));
  });
  return [...round, ...along];
}

/** Where the points are in a window of the given size, as the smallest area that holds them all. */
export function areaOf(points: THREE.Vector3[], camera: THREE.PerspectiveCamera, width: number, height: number): Area {
  const area = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  const p = new THREE.Vector3();
  for (const point of points) {
    p.copy(point).project(camera);
    const [x, y] = [((p.x + 1) / 2) * width, ((1 - p.y) / 2) * height];
    area.left = Math.min(area.left, x);
    area.right = Math.max(area.right, x);
    area.top = Math.min(area.top, y);
    area.bottom = Math.max(area.bottom, y);
  }
  return area;
}

/** Whoever looks down steeper than this looks at a spot on the table, and otherwise at the middle of what is there. */
const STEEP = 0.3;

/**
 * Where to stand, looking the way of `direction` (from the table to the
 * camera), for the points to fill one of the `areas` of the window: whichever
 * lets them be seen largest. Never nearer than `nearest`.
 */
export function frameUp(
  points: THREE.Vector3[],
  direction: THREE.Vector3,
  lens: number,
  width: number,
  height: number,
  areas: Area[],
  nearest = NEAREST,
): Stand {
  const camera = new THREE.PerspectiveCamera(lens, width / height, 40, 60000);
  const towards = direction.clone().normalize();
  // the way to the right and upwards in the picture
  const right = new THREE.Vector3(0, 1, 0).cross(towards).normalize();
  const up = towards.clone().cross(right);
  const middle = new THREE.Box3().setFromPoints(points).getCenter(new THREE.Vector3());
  const spread = 2 * Math.tan(THREE.MathUtils.degToRad(lens) / 2);

  const stands = areas.map((area) => {
    const at = middle.clone();
    let distance = Math.max(4000, nearest);
    const look = (): void => {
      camera.position.copy(at).addScaledVector(towards, distance);
      camera.lookAt(at);
      camera.updateMatrixWorld();
    };
    // each round puts the picture in the right place for the last guess, and goes half the way to
    // the right size: a whole way, along the table, would swing from too near to too far and back
    for (let round = 0; round < 24; round++) {
      look();
      const now = areaOf(points, camera, width, height);
      const scale = Math.max((now.right - now.left) / (area.right - area.left), (now.bottom - now.top) / (area.bottom - area.top));
      const mm = (spread * distance) / height; // of what is there that one pixel covers
      at.addScaledVector(right, ((now.left + now.right - area.left - area.right) / 2) * mm);
      at.addScaledVector(up, ((area.top + area.bottom - now.top - now.bottom) / 2) * mm);
      if (towards.y > STEEP) at.addScaledVector(towards, -at.y / towards.y);
      distance = Math.max(distance * Math.sqrt(scale), nearest);
    }
    look();
    return { from: camera.position.clone(), at, distance };
  });
  return stands.reduce((best, stand) => (stand.distance < best.distance ? stand : best));
}
