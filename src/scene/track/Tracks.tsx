import type { ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { Matrix4 } from 'three';
import { canPick, isBuilding, tableSeen, useStore } from '../../app/store';
import { useTaste } from '../../app/taste';
import { getDef } from '../../core/pieces';
import { groundOf } from '../../core/terrain/ground';
import { tableAt } from '../../core/turntable';
import { pointing, useCrowd } from '../crowds';
import { useFilm } from '../film';
import { type Model, once } from '../drawing/build';
import { MAT, through } from '../drawing/look';
import { RIBBON } from '../drawing/ribbon';
import { sightOf } from '../sight';
import { useGround } from '../terrain/useGround';
import { Piers } from './Piers';
import { stripesOf } from './stripes';
import { lying, trackLook } from './lying';
import { trackModel } from './trackModel';

const UPRIGHT = new Matrix4();

/** A wash over the piece of track that is picked out, and over the mountain if it is in there. */
function Marked({ id, material }: { id: string | null; material: typeof MAT.hover }) {
  const piece = useStore((s) => (id ? tableSeen(s).topo.pieces.get(id) : undefined));
  const buried = useStore((s) => {
    const { topo, layout } = tableSeen(s);
    const one = id ? topo.pieces.get(id) : undefined;
    return !!one && groundOf(layout).hidesPiece(one);
  });
  if (!piece) return null;
  const { x, y, z, h } = piece.pose;
  const { of, fit = UPRIGHT } = lying(piece.def);
  return (
    <group position={[x, z, -y]} rotation-y={h}>
      {(buried ? [material, through(material)] : [material]).map((wash, i) => (
        <mesh key={i} geometry={trackModel(of).shape} material={wash} matrix={fit} matrixAutoUpdate={false} renderOrder={1} />
      ))}
    </group>
  );
}

const buriedModel = (def: string): Model => once(`track in a tunnel: ${def}`, () => ({ geometry: trackModel(def).line, material: through(MAT.buried) }));

/** All the track that is in a tunnel, as it shows through the mountain while somebody builds: they have to know where to go on. */
function Buried() {
  const building = useStore(isBuilding);
  const { bores } = useGround().tunnels;
  const pieces = useMemo(() => {
    const inside = new Set(building ? bores.flatMap(({ parts }) => parts.map(({ way }) => way.piece)) : []);
    return [...inside].map(({ id, def, pose }) => ({ id, pose, model: buriedModel(lying(def).of), fit: lying(def).fit, flat: true }));
  }, [building, bores]);
  return <primitive object={useCrowd(pieces).group} />;
}

/** The stripes that show which way the points are set. Whoever only looks at the table sees it without them. */
function Stripes() {
  const pieces = useStore((s) => tableSeen(s).layout.pieces);
  const switches = useStore((s) => s.switches);
  const admiring = useStore((s) => s.admiring);
  const filming = useFilm((s) => s.since !== null);
  // in a film the points look like points
  const bold = useTaste((s) => s.boldPoints) && !filming;
  const stripes = useMemo(() => (admiring ? null : stripesOf(pieces, switches, bold)), [pieces, switches, admiring, bold]);
  useEffect(() => () => stripes?.dispose(), [stripes]);
  return stripes && <mesh geometry={stripes} material={RIBBON} frustumCulled={false} />;
}

/**
 * What a click on a piece of track would act on: any piece while building with
 * nothing in hand or while putting the train down, and while running points, a
 * turntable and whatever leads to one.
 */
function active(id: string): boolean {
  const s = useStore.getState();
  if (s.drawer === 'size') return false;
  if (s.mode === 'build') return canPick(s);
  const piece = s.topo.pieces.get(id);
  return s.placingTrain || !!(piece && (getDef(piece.def).states || tableAt(s.topo, id, 0, 0)));
}

/** How high the edge of its pit is, if a piece has one. */
function edgeOf(id: string): number {
  const piece = useStore.getState().topo.pieces.get(id);
  return piece && getDef(piece.def).pit ? piece.pose.z : 0;
}

/** Where on a piece the mouse is. In the pit of a turntable that is on the bridge above, which lets it through. */
function spotOf(id: string, { ray, point }: ThreeEvent<MouseEvent>): [x: number, y: number] {
  const edge = edgeOf(id);
  const sight = point.y < edge ? sightOf(ray) : null;
  return sight ? [sight.x + sight.lean.x * (edge + DECK), sight.y + sight.lean.y * (edge + DECK)] : [point.x, -point.z];
}
const DECK = 3;

export function Tracks() {
  const pieces = useStore((s) => tableSeen(s).layout.pieces);
  const selected = useStore((s) => s.selected);
  const hovered = useStore((s) => s.hovered);
  const shaping = useStore((s) => s.shaping);
  // with something in hand nobody looks for what the mouse is over
  const busy = useStore((s) => s.mode === 'build' && !canPick(s));

  const crowd = useCrowd(useMemo(() => pieces.map(({ id, def, pose }) => ({ id, pose, ...trackLook(def, shaping) })), [pieces, shaping]));
  const handlers = useMemo(() => pointing(crowd, active, (id, e) => useStore.getState().clickPiece(id, ...spotOf(id, e)), edgeOf), [crowd]);

  return (
    <>
      <primitive object={crowd.group} {...(busy ? {} : handlers)} />
      <Piers />
      <Buried />
      <Stripes />
      <Marked id={selected} material={MAT.selected} />
      <Marked id={hovered === selected ? null : hovered} material={MAT.hover} />
    </>
  );
}
