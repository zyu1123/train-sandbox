import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import * as THREE from 'three';
import { useStore } from '../../app/store';
import { turning } from '../../app/turner';
import { portKey } from '../../core/layout';
import { compose, pose } from '../../core/math';
import { type PieceDef, getDef } from '../../core/pieces';
import { headingOf } from '../../core/turntable';
import { useCrowd } from '../crowds';
import { once, solidMesh } from '../drawing/build';
import { wash } from '../drawing/ink';
import { bridgeModel, pitOf, stubModel } from './turntable';

/**
 * The ground is drawn after everything that stands on it, and would cover the
 * pit. This lies over that and is not seen: it is only a little nearer than the
 * ground, which gives way to it.
 */
const LID = Object.assign(wash('#000000'), { colorWrite: false });
const lidOver = (def: PieceDef): THREE.BufferGeometry => once(`lid over a pit: ${def.id}`, () => new THREE.CircleGeometry(pitOf(def), 72).rotateX(-Math.PI / 2));

/** The bridge of a turntable, where it lies or as far as it has come. */
function Bridge({ id }: { id: string }) {
  const piece = useStore((s) => s.topo.pieces.get(id));
  const state = useStore((s) => s.switches[id]);
  const model = piece && bridgeModel(piece.def);
  const mesh = useMemo(() => model && solidMesh(model.geometry, model.material), [model]);
  useFrame(() => {
    if (piece && mesh) mesh.rotation.y = piece.pose.h + headingOf(getDef(piece.def), state) + (turning.get(id)?.off ?? 0);
  }, -2);
  if (!piece || !mesh) return null;
  const def = getDef(piece.def);
  const { x, y, z } = compose(piece.pose, pose(def.paths[0].len / 2, 0));
  return (
    <group position={[x, z, -y]}>
      <primitive object={mesh} />
      <mesh geometry={lidOver(def)} material={LID} position-y={0.35} renderOrder={0.5} />
    </group>
  );
}

/** What there is to a turntable besides its ring: the bridge, and rails wherever a line has been joined. */
export function Turntables() {
  const topo = useStore((s) => s.topo);
  const tables = useMemo(() => [...topo.pieces.values()].filter(({ def }) => getDef(def).places), [topo]);
  const stubs = useMemo(
    () =>
      tables.flatMap(({ id, def, pose: at }) =>
        getDef(def).ports.flatMap(({ pose: out }, place) =>
          topo.joints.has(portKey(id, place)) ? [{ id: `${id}:${place}`, pose: compose(at, { ...out, h: out.h + Math.PI }), model: stubModel(def), flat: true }] : [],
        ),
      ),
    [tables, topo],
  );
  return (
    <>
      <primitive object={useCrowd(stubs).group} />
      {tables.map(({ id }) => (
        <Bridge key={id} id={id} />
      ))}
    </>
  );
}
