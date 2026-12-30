import { type ThreeEvent, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { isBuilding, useStore } from '../../app/store';
import { portPose } from '../../core/layout';
import { getDef } from '../../core/pieces';
import { piersUnder } from '../../core/piers';
import { groundOf } from '../../core/terrain/ground';
import { grainAt } from '../camera/framing';
import { CLICK_SLOP, LAYING_SLOP } from '../crowds';
import { MAT, through } from '../drawing/look';
import { ROOM, sightOf } from '../sight';
import { groundAt, useGround } from '../terrain/useGround';
import { pierModel } from './pierModel';
import { trackModel } from './trackModel';

const OPEN_END = new THREE.RingGeometry(6.5, 9.6, 32);
/** There are so many of them round a turntable that they are smaller there. */
const OPEN_PLACE = new THREE.RingGeometry(3.4, 5.4, 24);
const spot = new THREE.Vector3();

/** A marker at every end that has nothing joined to it yet. Those in a mountain show through it. */
function OpenEnds() {
  const free = useStore((s) => s.topo.freePorts);
  const buried = useStore((s) => {
    const ground = groundOf(s.layout);
    return ground.isLevel ? '' : s.topo.freePorts.map(({ pose }) => Number(ground.hides(pose.x, pose.y, pose.z))).join('');
  });
  const tables = useStore((s) => s.topo.pieces);
  return free.map(({ ref, pose }, i) => (
    <mesh
      key={`${ref.piece}:${ref.port}`}
      geometry={getDef(tables.get(ref.piece)!.def).places ? OPEN_PLACE : OPEN_END}
      material={buried[i] === '1' ? through(MAT.openEnd) : MAT.openEnd}
      position={[pose.x, pose.z + 0.4, -pose.y]}
      rotation-x={-Math.PI / 2}
    />
  ));
}

/** A pier this near to the end that is joined is there already, under the piece that it is joined to. */
const JOINED = 30;

/** The piece being held, shown where a click would put it, with the piers that would stand under it. */
function GhostPiece() {
  const ghost = useStore((s) => s.ghost);
  const port = useStore((s) => (s.tool.type === 'place' ? s.tool.port : 0));
  const ground = useGround();
  if (!ghost) return null;
  const { piece, snapped, blocked } = ghost;
  const material = blocked ? MAT.ghostBlocked : snapped ? MAT.ghostSnapped : MAT.ghostFree;
  const materials = ground.hidesPiece(piece) ? [material, through(material)] : [material];
  const { x, y, z, h } = piece.pose;
  const joint = portPose(piece, port);
  const piers = piersUnder([piece], groundAt(ground)).filter((pier) => !snapped || Math.hypot(pier.x - joint.x, pier.y - joint.y) > JOINED);
  return materials.map((wash, n) => (
    <group key={n}>
      <mesh geometry={trackModel(piece.def).shape} material={wash} position={[x, z + 0.5, -y]} rotation-y={h} />
      {piers.map((pier, i) => (
        <mesh key={i} geometry={pierModel(pier).geometry} material={wash} position={[pier.x, pier.foot, -pier.y]} rotation-y={pier.h} />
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
    const sight = sightOf(ray);
    if (sight) tell(sight.x, sight.y, sight.lean, grainAt(camera as THREE.PerspectiveCamera, spot.set(sight.x, 0, -sight.y), get().size.height));
  };
  const onPointerMove = (e: ThreeEvent<PointerEvent>) => pointed(e, pointerAt);
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    const { tool, placingTrain } = useStore.getState();
    const slop = tool.type === 'select' && !placingTrain ? CLICK_SLOP : LAYING_SLOP;
    if (e.delta <= slop) pointed(e, clickTable);
  };

  return (
    <>
      <mesh rotation-x={-Math.PI / 2} onPointerMove={onPointerMove} onClick={onClick}>
        <planeGeometry args={[ROOM, ROOM]} />
        <meshBasicMaterial visible={false} />
      </mesh>
      {building && <OpenEnds />}
      <GhostPiece />
    </>
  );
}
