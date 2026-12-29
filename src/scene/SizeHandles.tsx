import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { useStore } from '../app/store';
import { type Edge, withEdge } from '../core/resize';
import { type Ground, groundOf } from '../core/terrain/ground';
import { grainAt } from './camera/framing';
import { once } from './drawing/build';
import { MAT } from './drawing/look';

/** While the size of the table is being set there is a knob in the middle of each of its edges, to draw it out or push it in by. */

const EDGES: readonly Edge[] = ['west', 'east', 'south', 'north'];

/** The knobs are as large on the page wherever the camera is: these are pixels. */
const KNOB = 15;
/** Near enough to take hold of one. */
const GRASP = 23;
/** How much room there is between a knob and the measure written beyond it. */
const BEYOND = 9;
/** The edges move in steps of this many millimetres. */
const STEP = 10;

/** They lie so high above the table. */
const LIFT = 1.5;

/** The highest ground under a knob that reaches so far round a spot of the scene. */
function under(ground: Ground, { x, z }: THREE.Vector3, r: number): number {
  let top = 0;
  if (!ground.isLevel) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]]) top = Math.max(top, ground.at(x + a * r, b * r - z));
  return top;
}

const TABLE_TOP = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const hit = new THREE.Vector3();
const flat = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateX(-Math.PI / 2);

/** An arrow with a head at either end, lying along x. */
function arrows(): THREE.BufferGeometry {
  const [tip, neck, wide, thin] = [10.5, 4.6, 5.2, 1.3];
  const right: [number, number][] = [[neck, -thin], [neck, -wide], [tip, 0], [neck, wide], [neck, thin]];
  const outline = [...right, ...right.map(([x, y]): [number, number] => [-x, -y])];
  return flat(new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)))));
}

/** The measures written beside the knobs, which are part of the page: how wide the table is by the edge in front, and how deep by the one on the right. */
export const measures = new Map<Edge, HTMLElement>();

function Knob({ edge }: { edge: Edge }) {
  const board = useStore((s) => s.layout.board);
  const controls = useThree((s) => s.controls) as OrbitControls | null;
  const page = useThree((s) => (s.events.connected as HTMLElement | undefined) ?? s.gl.domElement);
  const knob = useRef<THREE.Group>(null);
  /** How far from the edge it was taken hold of, while it is held. */
  const held = useRef<number | null>(null);
  const sideways = edge === 'west' || edge === 'east';
  const { west, east, south, north } = board;
  const spot: [number, number, number] = sideways ? [board[edge], LIFT, -(south + north) / 2] : [(west + east) / 2, LIFT, -board[edge]];

  /** Dragging draws the edge along, and not the whole table. */
  const grab = (on: boolean): void => {
    if (controls) controls.enablePan = !on;
    page.style.cursor = on ? 'grab' : '';
  };
  // whoever closes the slip with the mouse on a knob can drag the table again
  useEffect(() => () => {
    if (controls) controls.enablePan = true;
    page.style.cursor = '';
  }, [controls, page]);

  const reached = (e: ThreeEvent<PointerEvent>): number | null => (e.ray.intersectPlane(TABLE_TOP, hit) ? (sideways ? hit.x : -hit.z) : null);
  const letGo = (): void => {
    if (held.current === null) return;
    held.current = null;
    page.style.cursor = 'grab';
    const { layout, setBoard } = useStore.getState();
    setBoard(layout.board, true);
  };

  useFrame(({ camera, size }) => {
    if (!knob.current) return;
    const grain = grainAt(camera as THREE.PerspectiveCamera, knob.current.position, size.height);
    knob.current.scale.setScalar(grain);
    knob.current.position.y = LIFT + under(groundOf(useStore.getState().layout), knob.current.position, KNOB * grain);
    const measure = measures.get(edge);
    if (!measure) return;
    // out from the middle of the table, as seen on the page
    camera.updateMatrixWorld();
    const [half, middle] = [new THREE.Vector2(size.width / 2, -size.height / 2), new THREE.Vector3((west + east) / 2, 0, -(south + north) / 2).project(camera)];
    const at = knob.current.position.clone().project(camera);
    const out = new THREE.Vector2(at.x - middle.x, at.y - middle.y).multiply(half).normalize();
    const [x, y] = [
      (at.x + 1) * half.x + out.x * (KNOB + BEYOND + measure.offsetWidth / 2),
      (at.y - 1) * half.y + out.y * (KNOB + BEYOND + measure.offsetHeight / 2),
    ];
    measure.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
    measure.style.visibility = 'visible';
  });

  return (
    <group ref={knob} position={spot} rotation-y={sideways ? 0 : Math.PI / 2}>
      <mesh geometry={once('knob', () => flat(new THREE.CircleGeometry(KNOB, 40)))} material={MAT.knob} />
      <mesh geometry={once('knob arrows', arrows)} material={MAT.knobMark} position-y={0.6} />
      <mesh
        geometry={once('knob grasp', () => flat(new THREE.CircleGeometry(GRASP, 20)))}
        position-y={0.7}
        onPointerOver={(e) => {
          e.stopPropagation();
          grab(true);
        }}
        onPointerOut={() => held.current === null && grab(false)}
        onPointerDown={(e) => {
          const at = e.button === 0 ? reached(e) : null;
          if (at === null) return;
          e.stopPropagation();
          (e.target as Element).setPointerCapture(e.pointerId);
          held.current = at - useStore.getState().layout.board[edge];
          page.style.cursor = 'grabbing';
        }}
        onPointerMove={(e) => {
          if (held.current === null) return;
          e.stopPropagation();
          const at = reached(e);
          if (at === null) return;
          const { layout, setBoard } = useStore.getState();
          setBoard(withEdge(layout, edge, Math.round((at - held.current) / STEP) * STEP), false);
        }}
        onPointerUp={letGo}
        onLostPointerCapture={letGo}
      >
        <meshBasicMaterial visible={false} />
      </mesh>
    </group>
  );
}

export function SizeHandles() {
  const open = useStore((s) => s.drawer === 'size');
  return open ? EDGES.map((edge) => <Knob key={edge} edge={edge} />) : null;
}
