import { advance, useStore as useScene } from '@react-three/fiber';
import { type ReactNode, useLayoutEffect, useState } from 'react';
import { expose } from '../app/debug';
import { gauges } from '../app/gauges';
import { usePace } from './drawing/pacing';

/** After a picture that took ages, everything goes on from where it was, and by no more than so many seconds. */
const LONGEST = 0.25;

/**
 * Says when there is a new picture. Somebody has to ask for it, because
 * something has changed or moves by itself, and it comes as soon as the pace
 * allows. In between nothing is worked out at all, however often the screen
 * could show something new, and while nothing moves there are no pictures.
 */
export function Clockwork({ children }: { children: ReactNode }) {
  const scene = useScene();
  const [wound, setWound] = useState(false);

  useLayoutEffect(() => {
    /** The next time that the screen is ready for something new, if there is any need to know. */
    let next = 0;
    let wanted = false;
    /** The last picture has already asked for this one. */
    let follows = false;
    let last = 0;
    let held = false;
    /** There is nothing on the canvas any more, since it is of another size now. */
    let isBare = false;

    const refresh = (now: number): void => {
      next = 0;
      if (held) return;
      // should anything go wrong on the way, it is tried again
      next = requestAnimationFrame(refresh);
      const { size, clock, setDpr } = scene.getState();
      const { pace, step, settle } = usePace.getState();
      pace.resting = !document.hasFocus();
      pace.fit(size.width, size.height, window.devicePixelRatio, now);
      if (!pace.due(now, follows) && !isBare) return;
      // a canvas is empty once its size has changed, so that has to be done just before it is drawn on
      if (step !== pace.step) {
        setDpr([0.5, pace.step.fineness]);
        settle();
      }
      const gap = follows ? now - last : null;
      const seconds = gap === null ? pace.interval / 1000 : Math.min(gap / 1000, LONGEST);
      last = now;
      wanted = isBare = false;
      const begun = performance.now();
      advance(clock.elapsedTime + seconds, true, scene.getState());
      gauges.onPicture?.(gap, performance.now() - begun);
      follows = wanted;
      if (wanted) return;
      cancelAnimationFrame(next);
      next = 0;
    };
    const invalidate = (): void => {
      wanted = true;
      next ||= requestAnimationFrame(refresh);
    };
    const hold = (on: boolean): void => {
      held = on;
      if (!on) invalidate();
    };

    usePace.getState().meet(scene.getState().gl.getContext());
    scene.setState({ invalidate });
    const changed = scene.subscribe(({ size, viewport }, before) => {
      if (size !== before.size || viewport.dpr !== before.viewport.dpr) isBare = true;
      invalidate();
    });
    const leave = [changed, usePace.subscribe(invalidate)];
    expose({ hold });
    setWound(true);
    return () => {
      for (const off of leave) off();
      cancelAnimationFrame(next);
    };
  }, [scene]);

  return wound && children;
}
