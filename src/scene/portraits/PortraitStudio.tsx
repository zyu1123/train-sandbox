import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { byDay } from '../drawing/air';
import { usePace } from '../drawing/pacing';
import { Studio } from './studio';

/**
 * Takes the pictures that the train shed and the parts box ask for, a little of
 * the work before each picture of the table. It uses the same graphics context
 * as the table does, so that every model has to be loaded only once.
 */
export function PortraitStudio() {
  const invalidate = useThree((s) => s.invalidate);
  const studio = useRef<Studio | null>(null);
  useEffect(() => {
    const open = new Studio(invalidate);
    studio.current = open;
    return () => {
      studio.current = null;
      open.dispose();
    };
  }, [invalidate]);
  useFrame(({ gl }) => {
    const { current: open } = studio;
    if (!open || !byDay(() => open.work(gl))) return;
    usePace.getState().pace.excuse();
    invalidate();
  }, -1);
  return null;
}
