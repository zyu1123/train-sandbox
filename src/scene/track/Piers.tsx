import { useMemo } from 'react';
import { type State, tableSeen, useStore } from '../../app/store';
import { footings } from '../../core/footing';
import type { SceneryItem } from '../../core/layout';
import { piersUnder } from '../../core/piers';
import { makeRoom } from '../../core/scenery';
import { useCrowd } from '../crowds';
import { groundAt, useGround } from '../terrain/useGround';
import { pierParts } from './pierModel';

/** What somebody holds over the table that the piers will make room for. They do so before it is put down, so that it is seen what comes of it. */
const NOTHING: readonly SceneryItem[] = [];
const held = new WeakMap<object, readonly SceneryItem[]>();
function roomFor({ prop, aloft }: State): readonly SceneryItem[] {
  const now = prop ?? aloft;
  if (!now) return NOTHING;
  let items = held.get(now);
  if (!items) {
    const all = prop ? (prop.blocked ? [] : [prop.item]) : aloft!.items.filter(({ id }) => !aloft!.against.has(id));
    const fine = all.filter(({ kind }) => makeRoom(kind));
    held.set(now, (items = fine.length ? fine : NOTHING));
  }
  return items;
}

/** The piers under all that lies above the table. */
export function Piers() {
  const { board, pieces, scenery } = useStore((s) => tableSeen(s).layout);
  const inHand = useStore(roomFor);
  const ground = useGround();
  const usual = useMemo(() => piersUnder(pieces, groundAt(ground)), [pieces, ground]);
  const parts = useMemo(() => {
    const things = inHand.length ? [...scenery.filter(({ id }) => !inHand.some((item) => item.id === id)), ...inHand] : scenery;
    return footings({ board, pieces, scenery: things }, groundAt(ground), usual).flatMap((pier, i) => pierParts(pier, `pier${i}`));
  }, [board, pieces, scenery, inHand, ground, usual]);
  return <primitive object={useCrowd(parts).group} />;
}
