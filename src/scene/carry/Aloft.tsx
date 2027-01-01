import { useCallback, useMemo } from 'react';
import { type Lifted, type Aloft as Now, liftedNow, useStore } from '../../app/store';
import { footings } from '../../core/footing';
import { piersUnder } from '../../core/piers';
import { isDrawn } from '../../core/roads/drawn';
import { useCrowd } from '../crowds';
import type { Placed } from '../drawing/crowd';
import { MAT } from '../drawing/look';
import { wholeLook } from '../scenery/looks';
import { buried, plateMark, washed } from '../shown/marks';
import { groundAt, useGround } from '../terrain/useGround';
import { Bridges } from '../track/Turntables';
import { tinted, trackLook } from '../track/lying';
import { pierParts } from '../track/pierModel';

/** What it is coloured with, by what would come of it if it were let go: the track itself, and the ground under everything else. */
const COLOURS = {
  fits: { over: MAT.selected, under: MAT.plateSnapped },
  free: { over: MAT.aloftFree, under: MAT.plateFree },
  blocked: { over: MAT.aloftBlocked, under: MAT.plateBlocked },
};
type State = keyof typeof COLOURS;

/** A pier so near to one that stands on the table is that one. */
const JOINED = 30;

function InHand({ held, now: { pieces, items, heights, snapped, against } }: { held: Lifted; now: Now }) {
  const ground = useGround();
  const { part, rides, layout } = held;
  const standing = useMemo(() => piersUnder(layout.pieces), [layout.pieces]);

  const [things, washes] = useMemo((): [Placed[], Placed[]] => {
    // what is in the way of it is seen by what it hits
    const stateOf = (id: string): State => (against.has(id) ? 'blocked' : snapped && !against.size ? 'fits' : 'free');
    const track = pieces.map(({ id, def, pose }): Placed => ({ id, pose, ...trackLook(def) }));
    const own = piersUnder(pieces, groundAt(ground)).filter(({ x, y }) => !standing.some((pier) => Math.hypot(pier.x - x, pier.y - y) < JOINED));
    const all = { board: layout.board, pieces: [...layout.pieces, ...pieces], scenery: [...layout.scenery, ...items] };
    const piers = footings(all, groundAt(ground), own).flatMap((pier, i) => pierParts(pier, `pier${i}`));
    // the roads among them that are drawn lie there with those that they come to, in roads/
    const others = items.flatMap((item, i): Placed[] => (isDrawn(item) ? [] : [{ id: item.id, pose: { ...item.pose, z: heights[i] }, ...wholeLook(item, ground.under(item.pose)) }]));
    const kinds = new Map(items.map(({ id, kind }) => [id, kind]));
    return [
      [...track, ...piers, ...others],
      [
        ...pieces.flatMap((piece): Placed[] => {
          const { id, def, pose } = piece;
          const as = stateOf(id);
          const wash: Placed = { id, pose, ...tinted(`aloft ${as}`, def, COLOURS[as].over), flat: true };
          return ground.hidesPiece(piece) ? [wash, buried(wash)] : [wash];
        }),
        // what stands on something else has that under it
        ...others.flatMap(({ id, pose }): Placed[] => {
          const [as, kind] = [stateOf(id), kinds.get(id)!];
          return rides.has(id) ? [] : [{ id, pose, model: plateMark(`aloft ${as} on`, kind, COLOURS[as].under), flat: true }];
        }),
        ...others.flatMap((thing) => (against.has(thing.id) ? [washed(thing, MAT.blockedAll)] : [])),
      ],
    ];
  }, [pieces, items, heights, snapped, against, ground, rides, standing, layout]);

  const joined = useCallback((port: string): boolean => {
    const other = useStore.getState().topo.joints.get(port);
    return !!other && part.pieces.some(({ id }) => id === other.piece);
  }, [part]);

  return (
    <>
      <primitive object={useCrowd(things).group} />
      <Bridges pieces={pieces} isJoined={joined} />
      <primitive object={useCrowd(washes).group} renderOrder={1} />
    </>
  );
}

/** What has been picked up off the table, as it would lie there if it were let go now. */
export function Aloft() {
  const held = useStore(liftedNow);
  const now = useStore((s) => s.aloft);
  return held && now && <InHand held={held} now={now} />;
}
