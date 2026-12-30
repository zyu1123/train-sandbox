import type { ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { isBuilding, useStore } from '../../app/store';
import { useTaste } from '../../app/taste';
import { getDef } from '../../core/pieces';
import { piersUnder } from '../../core/piers';
import { groundOf } from '../../core/terrain/ground';
import { tableAt } from '../../core/turntable';
import { pointing, useCrowd } from '../crowds';
import { type Model, once } from '../drawing/build';
import { MAT, through } from '../drawing/look';
import { RIBBON } from '../drawing/ribbon';
import { sightOf } from '../sight';
import { groundAt, useGround } from '../terrain/useGround';
import { pierModel } from './pierModel';
import { stripesOf } from './stripes';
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
  const building = useStore(isBuilding);
  const { bores } = useGround().tunnels;
  const pieces = useMemo(() => {
    const inside = new Set(building ? bores.flatMap(({ parts }) => parts.map(({ way }) => way.piece)) : []);
    return [...inside].map(({ id, def, pose }) => ({ id, pose, model: buriedModel(def), flat: true }));
  }, [building, bores]);
  return <primitive object={useCrowd(pieces).group} />;
}

/** The stripes that show which way the points are set. Whoever only looks at the table sees it without them. */
function Stripes() {
  const pieces = useStore((s) => s.layout.pieces);
  const switches = useStore((s) => s.switches);
  const admiring = useStore((s) => s.admiring);
  const bold = useTaste((s) => s.boldPoints);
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
  if (s.mode === 'build') return s.tool.type === 'select';
  const piece = s.topo.pieces.get(id);
  return s.placingTrain || !!(piece && (getDef(piece.def).states || tableAt(s.topo, id, 0, 0)));
}

/** Where on a piece the mouse is. In the pit of a turntable that is on the bridge above, which lets it through. */
function spotOf({ ray, point }: ThreeEvent<MouseEvent>): [x: number, y: number] {
  const sight = point.y < 0 ? sightOf(ray) : null;
  return sight ? [sight.x + sight.lean.x * DECK, sight.y + sight.lean.y * DECK] : [point.x, -point.z];
}
const DECK = 3;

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
  const handlers = useMemo(() => pointing(crowd, active, (id, e) => useStore.getState().clickPiece(id, ...spotOf(e))), [crowd]);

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
