import { useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import { canPick, isFixed, tableSeen, useStore } from '../../app/store';
import type { State } from '../../app/store/state';
import { type SceneryItem, isSignal } from '../../core/layout';
import { type Block, blockOf, hasTrack } from '../../core/signals';
import { pointing, useCrowd } from '../crowds';
import { lightAt } from '../drawing/lights';
import { MAT } from '../drawing/look';
import { sceneryLook } from '../scenery/looks';
import { useGround } from '../terrain/useGround';
import { chevrons } from './chevrons';
import { Handles } from './handles';
import { lampsLit } from './model';

/** A signal can be picked out by somebody who builds and has nothing else in hand, and set by hand while the trains run. */
function active(): boolean {
  const s = useStore.getState();
  return s.drawer !== 'size' && !s.placingTrain && !isFixed(s.seat) && (s.mode === 'run' || canPick(s));
}

/** The way that the lamps of a signal look. */
const AHEAD = new THREE.Vector3(1, 0, 0);

/** The lamps that are lit. They are apart from the signals, which stay as they are while the trains go by. */
function Lamps({ signals }: { signals: readonly SceneryItem[] }) {
  const aspects = useStore((s) => s.aspects);
  const lamps = useMemo(
    () =>
      signals.flatMap(({ id, kind, pose }) => {
        const aspect = aspects[id];
        return aspect ? lampsLit(kind, aspect).map(({ model, hue, up, out }) => ({ id, model, hue, pose, fit: new THREE.Matrix4().makeTranslation(out, up, 0), flat: true })) : [];
      }),
    [signals, aspects],
  );
  const { group } = useCrowd(lamps);
  useLayoutEffect(() => void (group.userData.lights = lamps.map((lamp) => lightAt(lamp, lamp.hue, AHEAD))), [group, lamps]);
  return <primitive object={group} />;
}

/** The signal whose block is to be seen: the one that the mouse is over, or else the one that is selected. */
const pickedOut = (s: State): string | null => {
  const { hovered, selected } = s;
  const { topo } = tableSeen(s);
  const isOne = (id: string | null): boolean => id !== null && topo.signals.some((signal) => signal.id === id) && hasTrack(topo, id);
  return isOne(hovered) ? hovered : isOne(selected) ? selected : null;
};

/** Arrows along the track that a signal guards, the way that the trains go which it is for. */
function Guarded() {
  const topo = useStore((s) => tableSeen(s).topo);
  const switches = useStore((s) => s.switches);
  const picked = useStore(pickedOut);
  const held = useStore((s) => picked !== null && s.held.includes(picked));
  // the one in hand counts as if it stood there already
  const inHand = useStore(({ prop, aloft }) => {
    const [item, fits] = prop ? [prop.item, prop.snapped && !prop.blocked] : aloft?.items.length === 1 && !aloft.pieces.length ? [aloft.items[0], aloft.snapped && !aloft.against.size] : [null, false];
    return item && fits && isSignal(item) ? item : null;
  });
  const [kind, x, y, h] = inHand ? [inHand.kind, inHand.pose.x, inHand.pose.y, inHand.pose.h] : [null, 0, 0, 0];
  const block = useMemo((): Block | null => {
    if (picked !== null) return blockOf(topo, switches, picked);
    if (!inHand) return null;
    const item: SceneryItem = inHand;
    const tried = { ...topo, signals: [...topo.signals, item] };
    return hasTrack(tried, item.id) ? blockOf(tried, switches, item.id) : null;
  }, [topo, switches, picked, kind, x, y, h]);

  const arrows = useMemo(() => block && chevrons(block.track), [block]);
  useEffect(() => () => arrows?.dispose(), [arrows]);
  return arrows && <mesh geometry={arrows} material={held ? MAT.closed : MAT.guarded} renderOrder={1} />;
}

export function Signals() {
  const all = useStore((s) => tableSeen(s).topo.signals);
  const ground = useGround();
  // there are none in a tunnel
  const signals = useMemo(() => (ground.isLevel ? all : all.filter((signal) => !ground.covers(signal))), [all, ground]);
  const height = useThree((s) => s.size.height);
  const crowd = useCrowd(useMemo(() => signals.map((signal) => ({ id: signal.id, pose: signal.pose, ...sceneryLook(signal, ground.under(signal.pose)) })), [signals, ground]));
  const handles = useMemo(() => new Handles(), []);
  const handlers = useMemo(() => pointing(handles, active, useStore.getState().clickScenery), [handles]);
  useLayoutEffect(() => void Object.assign(handles, { signals, height }), [handles, signals, height]);
  return (
    <>
      <primitive object={crowd.group} />
      <primitive object={handles} {...handlers} />
      <Lamps signals={signals} />
      <Guarded />
    </>
  );
}
