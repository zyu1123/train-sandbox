import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { isBuilding, useStore } from '../../app/store';
import { isDrawn, spotsOf } from '../../core/roads/drawn';
import { groundOf } from '../../core/terrain/ground';
import { grainAt } from '../camera/framing';
import { MAT } from '../drawing/look';
import { LIFT, disc, under } from '../knobs';
import { sightOf } from '../sight';

/** A drawn road that is picked out has a knob at each of the spots that it leads through, to pull it another way by. */

/** They are smaller than those of the table: there may be many of them. In pixels, as those are. */
const [KNOB, GRASP] = [8, 15];
const spot = new THREE.Vector3();

function Knob({ id, which }: { id: string; which: number }) {
  const controls = useThree((s) => s.controls) as OrbitControls | null;
  const page = useThree((s) => (s.events.connected as HTMLElement | undefined) ?? s.gl.domElement);
  const get = useThree((s) => s.get);
  const knob = useRef<THREE.Group>(null);
  const held = useRef(false);

  const grab = (on: boolean): void => {
    if (controls) controls.enablePan = !on;
    page.style.cursor = on ? 'grab' : '';
  };
  // the road may be gone with the mouse on one of its knobs
  useEffect(() => () => {
    if (controls) controls.enablePan = true;
    page.style.cursor = '';
  }, [controls, page]);

  const letGo = (): void => {
    if (!held.current) return;
    held.current = false;
    page.style.cursor = 'grab';
    useStore.getState().setRoadDown();
  };

  useFrame(({ camera, size }) => {
    const { layout, prop } = useStore.getState();
    const road = prop?.item.id === id ? prop.item : layout.scenery.find((item) => item.id === id);
    if (!knob.current || !road || !isDrawn(road)) return;
    const spots = spotsOf(road);
    // the one that is held may have come to be another one, for corners take two of them
    const at = spots[Math.min(which, spots.length - 1)];
    knob.current.position.set(at.x, 0, -at.y);
    const grain = grainAt(camera as THREE.PerspectiveCamera, knob.current.position, size.height);
    knob.current.scale.setScalar(grain);
    knob.current.position.y = LIFT + under(groundOf(layout), knob.current.position, KNOB * grain);
  });

  return (
    <group ref={knob}>
      <mesh geometry={disc(KNOB)} material={MAT.knob} />
      <mesh geometry={disc(KNOB / 2.6)} material={MAT.knobMark} position-y={0.6} />
      <mesh
        geometry={disc(GRASP)}
        position-y={0.7}
        onPointerOver={(e) => {
          e.stopPropagation();
          grab(true);
        }}
        onPointerOut={() => !held.current && grab(false)}
        onPointerDown={(e) => {
          if (e.button) return;
          e.stopPropagation();
          (e.target as Element).setPointerCapture(e.pointerId);
          held.current = true;
          page.style.cursor = 'grabbing';
        }}
        onPointerMove={(e: ThreeEvent<PointerEvent>) => {
          if (!held.current) return;
          e.stopPropagation();
          const sight = sightOf(e.ray);
          if (sight) useStore.getState().pullRoad(id, which, sight.x, sight.y, sight.lean, grainAt(e.camera as THREE.PerspectiveCamera, spot.set(sight.x, 0, -sight.y), get().size.height));
        }}
        onPointerUp={letGo}
        onLostPointerCapture={letGo}
        // whatever is under it is not what is clicked
        onClick={(e) => e.stopPropagation()}
      >
        <meshBasicMaterial visible={false} />
      </mesh>
    </group>
  );
}

export function RoadKnobs() {
  const road = useStore((s) => (isBuilding(s) && s.tool.type === 'select' && s.selected ? s.layout.scenery.find(({ id }) => id === s.selected) : undefined));
  if (!road || !isDrawn(road)) return null;
  const { way } = road;
  const last = way[way.length - 1];
  // a ring has one knob where it closes
  const isRing = way.length > 3 && Math.hypot(last.x - way[0].x, last.y - way[0].y) < 1;
  return way.slice(isRing ? 1 : 0).map((_, i) => <Knob key={i} id={road.id} which={isRing ? i + 1 : i} />);
}
