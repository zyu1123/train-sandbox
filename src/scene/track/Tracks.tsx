import { useMemo } from 'react';
import { useStore } from '../../app/store';
import { getDef } from '../../core/pieces';
import { piersUnder } from '../../core/piers';
import { groundOf } from '../../core/terrain/ground';
import { pointing, useCrowd } from '../crowds';
import { type Model, once } from '../drawing/build';
import { MAT, through } from '../drawing/look';
import { groundAt, useGround } from '../terrain/useGround';
import { pierModel } from './pierModel';
import { trackModel } from './trackModel';

/** A wash over the piece of track that is picked out, and over the mountain if it is in there. */
function Marked({ id, material }: { id: string | null; material: typeof MAT.hover }) {
  const piece = useStore((s) => (id ? s.topo.pieces.get(id) : undefined));
  const buried = useStore(({ topo, layout }) => {
    const one = id ? topo.pieces.get(id) : undefined;
    return !!one && groundOf(layout).hidesPiece(one);
  });
  if (!piece) return null;
  const { x, y, z, h } = piece.pose;
  return (buried ? [material, through(material)] : [material]).map((wash, i) => (
    <mesh key={i} geometry={trackModel(piece.def).shape} material={wash} position={[x, z, -y]} rotation-y={h} renderOrder={1} />
  ));
}

const buriedModel = (def: string): Model => once(`track in a tunnel: ${def}`, () => ({ geometry: trackModel(def).line, material: through(MAT.buried) }));

/** All the track that is in a tunnel, as it shows through the mountain while somebody builds: they have to know where to go on. */
function Buried() {
  const building = useStore((s) => s.mode === 'build');
  const { bores } = useGround().tunnels;
  const pieces = useMemo(() => {
    const inside = new Set(building ? bores.flatMap(({ parts }) => parts.map(({ way }) => way.piece)) : []);
    return [...inside].map(({ id, def, pose }) => ({ id, pose, model: buriedModel(def), flat: true }));
  }, [building, bores]);
  return <primitive object={useCrowd(pieces).group} />;
}

/** Stripes between the rails of a set of points. Near the toe they overlap, and those for the way it is set lie on top. */
export function Points({ id }: { id: string }) {
  const piece = useStore((s) => s.topo.pieces.get(id));
  const state = useStore((s) => s.switches[id] ?? 0);
  const open = piece && getDef(piece.def).states?.[state];
  if (!open) return null;
  const { x, y, z, h } = piece.pose;
  return (
    <group position={[x, z, -y]} rotation-y={h}>
      {trackModel(piece.def).ways.map((way, i) => (
        <mesh key={i} geometry={way} material={open.includes(i) ? MAT.routeSet : MAT.routeIdle} position-y={open.includes(i) ? 0.15 : 0} />
      ))}
    </group>
  );
}

/**
 * What a click on a piece of track would act on: any piece while building with
 * nothing in hand or while putting the train down, and points while running.
 */
function active(id: string): boolean {
  const s = useStore.getState();
  if (s.drawer === 'size') return false;
  if (s.mode === 'build') return s.tool.type === 'select';
  const piece = s.topo.pieces.get(id);
  return s.placingTrain || !!(piece && getDef(piece.def).states);
}

/** One pier under every joint that lies above the ground. They are apart from the track, which stays as it is while somebody works on the ground. */
function Piers() {
  const pieces = useStore((s) => s.layout.pieces);
  const ground = useGround();
  const piers = useCrowd(useMemo(() => piersUnder(pieces, groundAt(ground)).map((pier, i) => ({ id: `pier${i}`, pose: { ...pier, z: pier.foot }, model: pierModel(pier) })), [pieces, ground]));
  return <primitive object={piers.group} />;
}

export function Tracks() {
  const pieces = useStore((s) => s.layout.pieces);
  const selected = useStore((s) => s.selected);
  const hovered = useStore((s) => s.hovered);
  // with something in hand nobody looks for what the mouse is over
  const busy = useStore((s) => s.mode === 'build' && s.tool.type !== 'select');

  const crowd = useCrowd(useMemo(() => pieces.map(({ id, def, pose }) => ({ id, pose, model: trackModel(def).model })), [pieces]));
  const handlers = useMemo(() => pointing(crowd, active, (id, { point }) => useStore.getState().clickPiece(id, point.x, -point.z)), [crowd]);

  return (
    <>
      <primitive object={crowd.group} {...(busy ? {} : handlers)} />
      <Piers />
      <Buried />
      {pieces.map((piece) => getDef(piece.def).states && <Points key={piece.id} id={piece.id} />)}
      <Marked id={selected} material={MAT.selected} />
      <Marked id={hovered === selected ? null : hovered} material={MAT.hover} />
    </>
  );
}
