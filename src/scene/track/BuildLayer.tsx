import { type ThreeEvent, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { isBuilding, tableSeen, useStore } from '../../app/store';
import { portPose } from '../../core/layout';
import { getDef } from '../../core/pieces';
import { footings } from '../../core/footing';
import type { Pose } from '../../core/math';
import { piersUnder } from '../../core/piers';
import { groundOf } from '../../core/terrain/ground';
import { CLICK_SLOP, LAYING_SLOP } from '../crowds';
import { MAT, through } from '../drawing/look';
import { presses } from '../presses';
import { ROOM, pointedAt } from '../sight';
import { groundAt, useGround } from '../terrain/useGround';
import { pierParts } from './pierModel';
import { lying } from './lying';
import { trackModel } from './trackModel';

const OPEN_END = new THREE.RingGeometry(6.5, 9.6, 32);
/** There are so many of them round a turntable that they are smaller there. */
const OPEN_PLACE = new THREE.RingGeometry(3.4, 5.4, 24);
/** A marker at every end that has nothing joined to it yet. Those in a mountain show through it. */
function OpenEnds() {
  const { freePorts, pieces } = useStore((s) => tableSeen(s).topo);
  const buried = useStore((s) => {
    const { layout, topo } = tableSeen(s);
    const ground = groundOf(layout);
    return ground.isLevel ? '' : topo.freePorts.map(({ pose }) => Number(ground.hides(pose.x, pose.y, pose.z))).join('');
  });
  return freePorts.map(({ ref, pose }, i) => (
    <mesh
      key={`${ref.piece}:${ref.port}`}
      geometry={getDef(pieces.get(ref.piece)!.def).places ? OPEN_PLACE : OPEN_END}
      material={buried[i] === '1' ? through(MAT.openEnd) : MAT.openEnd}
      position={[pose.x, pose.z + 0.4, -pose.y]}
      rotation-x={-Math.PI / 2}
    />
  ));
}

const UPRIGHT = new THREE.Matrix4();

/** Part of what is held, stretched or tilted as it will be when it lies there. */
function Part({ geometry, material, fit = UPRIGHT, at }: { geometry: THREE.BufferGeometry; material: THREE.Material; fit?: THREE.Matrix4; at: Pose }) {
  return (
    <group position={[at.x, at.z, -at.y]} rotation-y={at.h}>
      <mesh geometry={geometry} material={material} matrix={fit} matrixAutoUpdate={false} />
    </group>
  );
}

/** A pier this near to the end that is joined is there already, under the piece that it is joined to. */
const JOINED = 30;

/** The piece being held, shown where a click would put it, with the piers that would stand under it. */
function GhostPiece() {
  const ghost = useStore((s) => s.ghost);
  const port = useStore((s) => (s.tool.type === 'place' ? s.tool.port : 0));
  const layout = useStore((s) => s.layout);
  const ground = useGround();
  if (!ghost) return null;
  const { piece, snapped, blocked } = ghost;
  const material = blocked ? MAT.ghostBlocked : snapped ? MAT.ghostSnapped : MAT.ghostFree;
  const materials = ground.hidesPiece(piece) ? [material, through(material)] : [material];
  const { x, y, z, h } = piece.pose;
  const joint = portPose(piece, port);
  const piers = piersUnder([piece], groundAt(ground)).filter((pier) => !snapped || Math.hypot(pier.x - joint.x, pier.y - joint.y) > JOINED);
  const parts = footings({ ...layout, pieces: [...layout.pieces, piece] }, groundAt(ground), piers).flatMap((pier, i) => pierParts(pier, `${i}`));
  const { of, fit } = lying(piece.def);
  return materials.map((wash, n) => (
    <group key={n}>
      <Part geometry={trackModel(of).shape} fit={fit} material={wash} at={{ x, y, z: z + 0.5, h }} />
      {parts.map(({ id, pose: at, model, fit: own }) => (
        <Part key={id} geometry={model.geometry} fit={own} material={wash} at={at} />
      ))}
    </group>
  ));
}

/** Everything that turns the mouse into track on the table. */
export function BuildLayer() {
  const building = useStore(isBuilding);
  const pointerAt = useStore((s) => s.pointerAt);
  const clickTable = useStore((s) => s.clickTable);
  const get = useThree((s) => s.get);

  // The mouse is followed on the plane of the table top, whatever it is over.
  const pointed = ({ ray, camera }: ThreeEvent<MouseEvent>, tell: typeof pointerAt): void => {
    const at = pointedAt(ray, camera, get().size.height);
    if (at) tell(at.x, at.y, at.lean, at.grain);
  };
  const onPointerMove = (e: ThreeEvent<PointerEvent>) => pointed(e, pointerAt);
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    const { tool, placingTrain } = useStore.getState();
    const isLaying = tool.type === 'place' || tool.type === 'scenery' || placingTrain;
    if (e.delta <= (isLaying ? LAYING_SLOP : CLICK_SLOP) && !presses.spent) pointed(e, clickTable);
  };

  return (
    <>
      <mesh rotation-x={-Math.PI / 2} onPointerMove={onPointerMove} onPointerDown={(e) => presses.tell(null, e)} onClick={onClick}>
        <planeGeometry args={[ROOM, ROOM]} />
        <meshBasicMaterial visible={false} />
      </mesh>
      {building && <OpenEnds />}
      <GhostPiece />
    </>
  );
}
