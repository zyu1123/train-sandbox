import { useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import { carryingNow, isBuilding, useStore } from '../../app/store';
import type { Board } from '../../core/board';
import { NOWHERE, type Way } from '../../core/carry';
import { TILE, keyOf, tileAt } from '../../core/terrain/field';
import type { Ground } from '../../core/terrain/ground';
import type { Bore } from '../../core/terrain/tunnels';
import { solidMesh } from '../drawing/build';
import { GROUND_INK, INK } from '../drawing/ink';
import { MAT, placeAt } from '../drawing/look';
import { BOARD_THICKNESS, gridLines, tableTop } from '../ground';
import { OVER, gridBeside } from './grid';
import { Patches, drawnTiles } from './patches';
import { lining, portal, portalKey } from './portals';
import { tabletop } from './tabletop';
import { useGround } from './useGround';

/** What the ground is like along the edges of the table. */
function edgesOf(ground: Ground, { west, east, south, north }: Board): (Float32Array | null)[] {
  const tiles: (Float32Array | null)[] = [];
  const add = (x: number, y: number): void => void tiles.push(ground.tile(keyOf(tileAt(x), tileAt(y))));
  // the last corners of all belong to the tiles beyond, if the table ends where a tile does
  for (let x = west; tileAt(x) <= tileAt(east); x += TILE) for (const y of [south, north - 1, north]) add(x, y);
  for (let y = south; tileAt(y) <= tileAt(north); y += TILE) for (const x of [west, east - 1, east]) add(x, y);
  return tiles;
}

/** Everything that there is of a table once somebody has shaped its ground. */
class Relief {
  readonly group = new THREE.Group();
  private readonly patches = new Patches();
  private table: { mesh: THREE.Mesh; made: string; board: Board } | null = null;
  /** The grid on what is level, and for which table that is. */
  private grid: { lines: THREE.LineSegments | null; made: string; board: Board } | null = null;
  private portals = new Map<string, THREE.Mesh>();
  private linings = new Map<Bore, THREE.Mesh | null>();

  constructor() {
    this.group.add(this.patches.group);
  }

  /** The ground of a table, with the grid on it if it is `ruled`. */
  show(ground: Ground, board: Board, ruled: boolean): void {
    const drawn = drawnTiles(ground);
    const made = [...drawn].sort((a, b) => a - b).join(' ');
    this.patches.show(ground, board, drawn, ruled);
    this.level(ground, board, drawn, made);
    this.rule(board, drawn, made, ruled);
    this.tunnel(ground, board);
  }

  /** The board, which is another one if its sides are cut in another way, or less of it is level. */
  private level(ground: Ground, board: Board, drawn: ReadonlySet<number>, made: string): void {
    const cut = this.isCutAnew(ground, board);
    if (!cut && this.table?.made === made && this.table.board === board) return;
    const solid = tabletop(ground, board, drawn, BOARD_THICKNESS);
    if (this.table) {
      this.table.mesh.geometry.dispose();
      this.table.mesh.geometry = solid;
      Object.assign(this.table, { made, board });
      return;
    }
    const mesh = solidMesh(solid, GROUND_INK);
    mesh.renderOrder = 1;
    this.group.add(mesh);
    this.table = { mesh, made, board };
  }

  private rule(board: Board, drawn: ReadonlySet<number>, made: string, on: boolean): void {
    if (on ? this.grid?.made === made && this.grid.board === board : !this.grid) return;
    this.grid?.lines?.geometry.dispose();
    if (this.grid?.lines) this.group.remove(this.grid.lines);
    this.grid = null;
    if (!on) return;
    const beside = gridBeside(board, drawn);
    const lines = beside && new THREE.LineSegments(beside, MAT.grid);
    this.grid = { lines, made, board };
    if (!lines) return;
    lines.position.y = OVER;
    this.group.add(lines);
  }

  private edges: readonly (Float32Array | null)[] = [];

  /** Has the ground changed where the table ends? */
  private isCutAnew(ground: Ground, board: Board): boolean {
    const edges = edgesOf(ground, board);
    const same = edges.length === this.edges.length && edges.every((tile, i) => tile === this.edges[i]);
    this.edges = edges;
    return !same;
  }

  private tunnel({ tunnels: { bores, gates } }: Ground, board: Board): void {
    const portals = new Map<string, THREE.Mesh>();
    for (const gate of gates) {
      if (gate.bare) continue;
      // two that look alike are told apart by a number
      const look = portalKey(gate, board);
      let key = look;
      for (let i = 1; portals.has(key); i++) key = `${look} (${i})`;
      let mesh = this.portals.get(key);
      if (mesh) this.portals.delete(key);
      else this.group.add((mesh = solidMesh(portal(gate, board), INK)));
      placeAt(mesh, gate);
      portals.set(key, mesh);
    }
    for (const mesh of this.portals.values()) this.drop(mesh);
    this.portals = portals;

    for (const [bore, mesh] of this.linings) {
      if (bores.includes(bore)) continue;
      if (mesh) this.drop(mesh);
      this.linings.delete(bore);
    }
    for (const bore of bores) {
      if (this.linings.has(bore)) continue;
      const solid = lining(bore);
      const mesh = solid && solidMesh(solid, INK);
      if (mesh) this.group.add(mesh);
      this.linings.set(bore, mesh);
    }
  }

  private drop(mesh: THREE.Mesh): void {
    mesh.geometry.dispose();
    this.group.remove(mesh);
  }

  dispose(): void {
    this.patches.dispose();
    this.table?.mesh.geometry.dispose();
    this.grid?.lines?.geometry.dispose();
    for (const mesh of [...this.portals.values(), ...this.linings.values()]) mesh?.geometry.dispose();
  }
}

/** The ground that somebody has shaped, with the tunnels through it. */
function Shaped({ ground, board, ruled }: { ground: Ground; board: Board; ruled: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  const relief = useMemo(() => new Relief(), []);
  useLayoutEffect(() => {
    relief.show(ground, board, ruled);
    invalidate();
  }, [relief, ground, board, ruled, invalidate]);
  useEffect(() => () => relief.dispose(), [relief]);
  return <primitive object={relief.group} />;
}

/** The ground as it comes, which is one large plane. While everything on it is moved it is the table that has `gone` the other way, and its grid with it. */
function Level({ board, home, gone, ruled }: { board: Board; home: Board; gone: Way; ruled: boolean }) {
  const table = useMemo(() => tableTop(board), [board]);
  const grid = useMemo(() => (ruled ? gridLines(home) : null), [home, ruled]);
  useEffect(() => () => table.geometry.dispose(), [table]);
  useEffect(() => () => grid?.dispose(), [grid]);
  return (
    <>
      <primitive object={table} />
      {grid && <lineSegments geometry={grid} material={MAT.grid} position={[-gone.x, OVER, gone.y]} />}
    </>
  );
}

/** The ground on the table, and the grid on it while somebody builds. */
export function Terrain() {
  const ground = useGround();
  const board = useStore((s) => s.layout.board);
  const building = useStore(isBuilding);
  const carrying = useStore(carryingNow);
  const gone = carrying?.way ?? NOWHERE;
  useLayoutEffect(() => void GROUND_INK.uniforms.uGone.value.set(gone.x, 0, -gone.y), [gone]);
  if (ground.isLevel) return <Level board={board} home={carrying?.before.board ?? board} gone={gone} ruled={building} />;
  // between hills the grid would have to be made anew at every step
  return <Shaped ground={ground} board={board} ruled={building && !carrying} />;
}
