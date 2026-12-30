import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { useStore } from '../app/store';
import { type Edge, withEdge } from '../core/resize';
import { groundOf } from '../core/terrain/ground';
import { grainAt } from './camera/framing';
import { MAT } from './drawing/look';
import { GRASP, KNOB, LIFT, disc, twoWays, under } from './knobs';

/** While the size of the table is being set there is a knob in the middle of each of its edges, to draw it out or push it in by. */

const EDGES: readonly Edge[] = ['west', 'east', 'south', 'north'];

/** How many pixels there are between a knob and the measure written beyond it. */
const BEYOND = 9;
/** The edges move in steps of this many millimetres. */
const STEP = 10;

const TABLE_TOP = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const hit = new THREE.Vector3();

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
      <mesh geometry={disc()} material={MAT.knob} />
      <mesh geometry={twoWays()} material={MAT.knobMark} position-y={0.6} />
      <mesh
        geometry={disc(GRASP)}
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
