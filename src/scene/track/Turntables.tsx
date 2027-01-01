import { useFrame } from '@react-three/fiber';
import { useCallback, useMemo } from 'react';
import * as THREE from 'three';
import { tableSeen, useStore } from '../../app/store';
import { turning } from '../../app/turner';
import { type PlacedPiece, portKey } from '../../core/layout';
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
function Bridge({ piece }: { piece: PlacedPiece }) {
  const { id } = piece;
  const state = useStore((s) => s.switches[id]);
  const model = bridgeModel(piece.def);
  const mesh = useMemo(() => solidMesh(model.geometry, model.material), [model]);
  useFrame(() => {
    mesh.rotation.y = piece.pose.h + headingOf(getDef(piece.def), state) + (turning.get(id)?.off ?? 0);
  }, -2);
  const def = getDef(piece.def);
  const { x, y, z } = compose(piece.pose, pose(def.paths[0].len / 2, 0));
  return (
    <group position={[x, z, -y]}>
      <primitive object={mesh} />
      <mesh geometry={lidOver(def)} material={LID} position-y={0.35} renderOrder={0.5} />
    </group>
  );
}

/** What there is to the turntables among these pieces besides their rings: the bridges, and rails wherever a line has been joined, as `isJoined` tells of a port. */
export function Bridges({ pieces, isJoined }: { pieces: readonly PlacedPiece[]; isJoined: (port: string) => boolean }) {
  const tables = useMemo(() => pieces.filter(({ def }) => getDef(def).places), [pieces]);
  const stubs = useMemo(
    () =>
      tables.flatMap(({ id, def, pose: at }) =>
        getDef(def).ports.flatMap(({ pose: out }, place) =>
          isJoined(portKey(id, place)) ? [{ id: `${id}:${place}`, pose: compose(at, { ...out, h: out.h + Math.PI }), model: stubModel(def), flat: true }] : [],
        ),
      ),
    [tables, isJoined],
  );
  return (
    <>
      <primitive object={useCrowd(stubs).group} />
      {tables.map((piece) => (
        <Bridge key={piece.id} piece={piece} />
      ))}
    </>
  );
}

/** Those on the table. */
export function Turntables() {
  const { layout: { pieces }, topo } = useStore(tableSeen);
  const isJoined = useCallback((port: string) => topo.joints.has(port), [topo]);
  return <Bridges pieces={pieces} isJoined={isJoined} />;
}
