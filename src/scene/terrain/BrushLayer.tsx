import { type ThreeEvent, flushSync, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { useStore } from '../../app/store';
import { type Board, holds } from '../../core/board';
import { clamp } from '../../core/math';
import { type Brush, SIZES, type Size, type Spot } from '../../core/terrain/brush';
import type { Ground } from '../../core/terrain/ground';
import { grainAt } from '../camera/framing';
import { ROOM, type Sight, sightOf } from '../sight';
import { Ring } from './ring';
import { useGround } from './useGround';

/** The ground is worked on no more often than after so many seconds, which is as smooth to look at, and on a slow computer for no more than this part of the time: the rest is for the picture. But nobody waits longer than that for something to happen. */
const STEP = 1 / 50;
const SHARE = 0.35;
const PATIENCE = 0.1;
/** A frame that took longer than this must not make a heap of what was to be a hill. */
const LONGEST = 0.05;
/** A mere click has as much come of it as if the button had been held for so long. */
const AT_ONCE = 0.1;
/** Of a river it is the water that is shown, which is so much wider than its bed. */
const BANKS = 7;
/** How thick the ring is, in pixels. */
const LINE = 3;

const reachOf = (brush: Brush, size: Size): number => (brush === 'river' ? SIZES[size].bed + BANKS : SIZES[size].reach);

/**
 * These change the ground under the mouse so much that it would point at
 * another spot all the time: a mountain would grow towards the viewer. They
 * work on the spot that is pointed at on the ground as it was before.
 */
const FROM_BEFORE: readonly Brush[] = ['raise', 'dig', 'river'];

/** While the button is down: the ground that is pointed at, unless it is always the one there is, the spot that has been reached, and the time since then. */
interface Work {
  on: Ground | null;
  at: Spot;
  time: number;
  /** How long to wait before the next step. */
  wait: number;
}

/** Where a line of sight meets the ground, but no further off the table than where the brush has nothing to do with it any more. */
function spotOn(ground: Ground, { west, east, south, north }: Board, { x, y, lean }: Sight, reach: number): Spot {
  const seen = ground.seenAt(x, y, lean);
  const off = 1.5 * reach;
  return { x: clamp(seen.x, west - off, east + off), y: clamp(seen.y, south - off, north + off) };
}

const middle = new THREE.Vector3();

/** What the ground is worked on with: a ring wherever the mouse points, which does its work for as long as the left button is down. The other buttons move the camera as ever. */
function Held({ brush }: { brush: Brush }) {
  const size = useStore((s) => s.brushSize);
  const board = useStore((s) => s.layout.board);
  const ground = useGround();
  const controls = useThree((s) => s.controls) as OrbitControls | null;
  const invalidate = useThree((s) => s.invalidate);
  const sight = useRef<Sight | null>(null);
  const work = useRef<Work | null>(null);
  const ring = useMemo(() => new Ring(), []);
  const reach = reachOf(brush, size);

  const go = (): void => {
    if (!work.current || !sight.current) return;
    const { on, at, time } = work.current;
    const to = spotOn(on ?? ground, board, sight.current, reach);
    const began = performance.now();
    // the picture that is about to be drawn shows it already, and all the work that comes of it is counted
    flushSync(() => useStore.getState().stroke(at, to, time));
    const took = (performance.now() - began) / 1000;
    Object.assign(work.current, { at: to, time: 0, wait: Math.min(Math.max(STEP, took / SHARE), PATIENCE) });
  };
  const letGo = (): void => {
    if (!work.current) return;
    if (work.current.time) go();
    work.current = null;
    useStore.getState().endStroke();
  };

  useEffect(() => {
    if (controls) controls.enablePan = false;
    return () => {
      if (controls) controls.enablePan = true;
    };
  }, [controls]);
  // whoever puts it down with the button still pressed has done with it as well
  useEffect(() => () => {
    work.current = null;
    useStore.getState().endStroke();
    ring.dispose();
  }, [ring]);

  const follow = (e: ThreeEvent<PointerEvent>): void => {
    sight.current = sightOf(e.ray);
    invalidate();
  };
  const press = (e: ThreeEvent<PointerEvent>): void => {
    if (e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey) return;
    follow(e);
    if (!sight.current) return;
    e.stopPropagation();
    (e.target as Element).setPointerCapture(e.pointerId);
    // whoever draws a river across the table begins before the edge of it
    work.current = { on: FROM_BEFORE.includes(brush) ? ground : null, at: spotOn(ground, board, sight.current, reach), time: AT_ONCE, wait: 0 };
  };

  useFrame(({ camera, size: { height } }, time) => {
    if (work.current) {
      work.current.time += Math.min(time, LONGEST);
      if (work.current.time >= work.current.wait) go();
      invalidate();
    }
    const at = sight.current && spotOn(work.current?.on ?? ground, board, sight.current, reach);
    ring.mesh.visible = !!at && holds(board, at.x, at.y, 1 - reach);
    if (!at || !ring.mesh.visible) return;
    ring.show(ground, board, at, reach, LINE * grainAt(camera as THREE.PerspectiveCamera, middle.set(at.x, 0, -at.y), height));
  }, -2);

  return (
    <>
      <mesh
        rotation-x={-Math.PI / 2}
        onPointerMove={follow}
        onPointerDown={press}
        onPointerUp={letGo}
        onLostPointerCapture={letGo}
        onPointerOut={() => {
          if (work.current) return;
          sight.current = null;
          invalidate();
        }}
      >
        <planeGeometry args={[ROOM, ROOM]} />
        <meshBasicMaterial visible={false} />
      </mesh>
      <primitive object={ring.mesh} />
    </>
  );
}

export function BrushLayer() {
  const brush = useStore((s) => (s.mode === 'build' && s.tool.type === 'terrain' ? s.tool.brush : null));
  return brush && <Held brush={brush} />;
}
