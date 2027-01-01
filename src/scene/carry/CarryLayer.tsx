import { type ThreeEvent, flushSync, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { carryingNow, useStore } from '../../app/store';
import { type Board, middleOf } from '../../core/board';
import { NOWHERE, type Way } from '../../core/carry';
import { contentsOf } from '../../core/resize';
import { CELL } from '../../core/terrain/field';
import { grainAt } from '../camera/framing';
import { useCrowd } from '../crowds';
import type { Placed } from '../drawing/crowd';
import { MAT } from '../drawing/look';
import { KNOB, LIFT, allWays, disc, under } from '../knobs';
import { buried } from '../shown/marks';
import { ROOM, sightOf } from '../sight';
import { useGround } from '../terrain/useGround';
import { tinted } from '../track/lying';
import { dashesRound } from './frame';

/** The dashes go round everything at such a distance, and are so many pixels wide. */
const [BESIDE, LINE] = [9, 2.6];
/** With Shift an arrow key moves everything by so much. */
const FAR = 10 * CELL;

const KEYS: Readonly<Record<string, readonly [right: number, away: number]>> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

/** A rectangle round all that stands on the table, which ends where that does. */
function roundAll(all: Board | null, board: Board): Board | null {
  if (!all) return null;
  return { west: Math.max(all.west - BESIDE, board.west), east: Math.min(all.east + BESIDE, board.east), south: Math.max(all.south - BESIDE, board.south), north: Math.min(all.north + BESIDE, board.north) };
}

/** What shows that everything is in hand: a dashed line round all of it, a tint over the track, and a knob in the middle. */
function Picked() {
  const { pieces, scenery, board } = useStore((s) => s.layout);
  const ground = useGround();
  const knob = useRef<THREE.Group>(null);
  const all = useMemo(() => contentsOf({ pieces, scenery }), [pieces, scenery]);
  const frame = useMemo(() => {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), MAT.openEnd);
    mesh.frustumCulled = false;
    return { mesh, of: '' };
  }, []);
  useEffect(() => () => void frame.mesh.geometry.dispose(), [frame]);

  const tint = useMemo(
    () =>
      pieces.flatMap((piece): Placed[] => {
        const { id, def, pose } = piece;
        const on: Placed = { id, pose, ...tinted('picked over', def, MAT.selected), flat: true };
        return ground.hidesPiece(piece) ? [on, buried(on)] : [on];
      }),
    [pieces, ground],
  );
  const crowd = useCrowd(tint);

  const round = roundAll(all, board);
  const [x, y] = middleOf(round ?? board);
  useFrame(({ camera, size }) => {
    if (!knob.current) return;
    const { position, scale } = knob.current;
    const grain = grainAt(camera as THREE.PerspectiveCamera, position, size.height);
    scale.setScalar(grain);
    position.y = LIFT + under(ground, position, KNOB * grain);
    if (!round) return;
    // the line is made again only if it has got a good deal too thick or too thin
    const wide = 1.15 ** Math.round(Math.log(LINE * grain) / Math.log(1.15));
    const of = [round.west, round.east, round.south, round.north, wide.toFixed(3)].join(' ');
    if (frame.of === of && frame.mesh.userData.ground === ground) return;
    frame.mesh.geometry.dispose();
    frame.mesh.geometry = dashesRound(ground, round, wide);
    frame.mesh.userData.ground = ground;
    frame.of = of;
  }, -1);

  return (
    <>
      {round && <primitive object={frame.mesh} />}
      <primitive object={crowd.group} renderOrder={1} />
      <group ref={knob} position={[x, LIFT, -y]} renderOrder={2}>
        <mesh geometry={disc()} material={MAT.knobAbove} />
        <mesh geometry={allWays()} material={MAT.knobMarkAbove} position-y={0.6} renderOrder={1} />
      </group>
    </>
  );
}

/** Everything on the table is in hand: pressed anywhere, the mouse draws it along, and so do the arrow keys. The other buttons move the camera as ever. */
function Held() {
  const controls = useThree((s) => s.controls) as OrbitControls | null;
  const page = useThree((s) => (s.events.connected as HTMLElement | undefined) ?? s.gl.domElement);
  const invalidate = useThree((s) => s.invalidate);
  /** Where the mouse is over the table, and where it would be if everything were back where it was when the button went down. */
  const mouse = useRef<Way | null>(null);
  const grip = useRef<Way | null>(null);

  /** What the mouse points at, for somebody who takes it that the table stands still. */
  const follow = ({ ray }: ThreeEvent<PointerEvent>): void => {
    const sight = sightOf(ray);
    const way = carryingNow(useStore.getState())?.way ?? NOWHERE;
    mouse.current = sight && { x: sight.x + way.x, y: sight.y + way.y };
    if (grip.current) invalidate();
  };
  /** Where everything is now is where it stands, and the camera is back where it was: in one and the same picture. */
  const setDown = (): void => flushSync(() => useStore.getState().setDown());
  const letGo = (): void => {
    if (!grip.current) return;
    grip.current = null;
    page.style.cursor = 'grab';
    setDown();
  };

  useEffect(() => {
    if (controls) controls.enablePan = false;
    page.style.cursor = 'grab';
    return () => {
      if (controls) controls.enablePan = true;
      page.style.cursor = '';
      // whoever puts everything down with the button still pressed has done with it as well
      useStore.getState().setDown();
    };
  }, [controls, page]);

  useEffect(() => {
    const ended = new AbortController();
    const { signal } = ended;
    window.addEventListener('keydown', (e) => {
      const key = KEYS[e.key];
      if (!key || grip.current || e.metaKey || e.ctrlKey || e.altKey || e.target instanceof HTMLInputElement) return;
      e.preventDefault();
      // away is away from the viewer, whichever side of the table that is
      const quarter = (Math.round((controls?.getAzimuthalAngle() ?? 0) / (Math.PI / 2)) * Math.PI) / 2;
      const [c, s, step] = [Math.round(Math.cos(quarter)), Math.round(Math.sin(quarter)), e.shiftKey ? FAR : CELL];
      const { carry } = useStore.getState();
      const way = carryingNow(useStore.getState())?.way ?? NOWHERE;
      carry({ x: way.x + (key[0] * c - key[1] * s) * step, y: way.y + (key[0] * s + key[1] * c) * step });
    }, { signal });
    // as long as a key is held it is all one move
    window.addEventListener('keyup', ({ key }) => key in KEYS && !grip.current && setDown(), { signal });
    return () => ended.abort();
  }, [controls]);

  useFrame(() => {
    if (!grip.current || !mouse.current) return;
    const way = { x: mouse.current.x - grip.current.x, y: mouse.current.y - grip.current.y };
    // the picture that is about to be drawn shows it already
    flushSync(() => useStore.getState().carry(way));
  }, -2);

  return (
    <mesh
      rotation-x={-Math.PI / 2}
      onPointerMove={follow}
      onPointerDown={(e) => {
        if (e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey) return;
        follow(e);
        if (!mouse.current) return;
        e.stopPropagation();
        (e.target as Element).setPointerCapture(e.pointerId);
        grip.current = mouse.current;
        page.style.cursor = 'grabbing';
      }}
      onPointerUp={letGo}
      onLostPointerCapture={letGo}
    >
      <planeGeometry args={[ROOM, ROOM]} />
      <meshBasicMaterial visible={false} />
    </mesh>
  );
}

export function CarryLayer() {
  const held = useStore((s) => s.mode === 'build' && s.tool.type === 'all');
  if (!held) return null;
  return (
    <>
      <Picked />
      <Held />
    </>
  );
}
