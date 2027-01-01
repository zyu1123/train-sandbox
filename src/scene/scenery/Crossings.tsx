import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { tableSeen, useStore } from '../../app/store';
import { crossingsOf } from '../../core/crossings';
import { BLINK, Barriers } from './barriers';

/** The barriers and the lamps of the level crossings, which follow the trains. */
export function Crossings() {
  const invalidate = useThree((s) => s.invalidate);
  const barriers = useMemo(() => new Barriers(), []);
  const next = useRef(0);
  useEffect(
    () => () => {
      window.clearTimeout(next.current);
      barriers.crowd.dispose();
    },
    [barriers],
  );

  useFrame((_, dt) => {
    const { closed } = useStore.getState();
    const crossings = crossingsOf(tableSeen(useStore.getState()).layout);
    if (!crossings.length && !barriers.crowd.group.children.length) return;
    const now = performance.now() / 1000;
    const moving = barriers.step(crossings, closed, dt, now);
    window.clearTimeout(next.current);
    if (moving) invalidate();
    // between two blinks there is nothing to draw
    else if (closed.length) next.current = window.setTimeout(invalidate, (BLINK - (now % BLINK)) * 1000 + 5);
  }, -1);

  return <primitive object={barriers.crowd.group} />;
}
