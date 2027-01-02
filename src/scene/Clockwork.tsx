import { advance, useStore as useScene } from '@react-three/fiber';
import { type ReactNode, useLayoutEffect, useState } from 'react';
import { expose } from '../app/debug';
import { gauges } from '../app/gauges';
import { useStore } from '../app/store';
import { takePicture, useFilm } from './film';
import { DRIPS, weather } from './drawing/fall';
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
    /** When there was last something new to see of what falls. */
    let dripped = 0;
    let held = false;
    /** There is nothing on the canvas any more, since it is of another size now. */
    let isBare = false;

    const refresh = (now: number): void => {
      next = 0;
      if (held) return;
      // should anything go wrong on the way, it is tried again
      next = requestAnimationFrame(refresh);
      // nothing has changed but the weather, and for that the last picture will do
      if (!wanted && !isBare) {
        follows = false;
        if (!weather.drip) {
          cancelAnimationFrame(next);
          next = 0;
        } else if (now - dripped > (document.hasFocus() ? DRIPS : 2 * DRIPS) - 4) {
          dripped = now;
          weather.drip();
        }
        return;
      }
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
      last = dripped = now;
      wanted = isBare = false;
      const begun = performance.now();
      advance(clock.elapsedTime + seconds, true, scene.getState());
      gauges.onPicture?.(gap, performance.now() - begun);
      // a film goes on while nothing moves
      if (takePicture(scene.getState().gl.domElement)) wanted = true;
      follows = wanted;
      if (wanted || weather.drip) return;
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
    // whoever moves the view, or is taken somewhere else, sees it go as evenly as the screen can show it
    const enliven = (ms: number): void => void (usePace.getState().pace.lively = performance.now() + ms);
    const moved = (e: Event): void => {
      if (!(e instanceof PointerEvent) || e.buttons) enliven(600);
    };
    const MOVES = ['wheel', 'pointermove', 'keydown'] as const;
    for (const move of MOVES) window.addEventListener(move, moved, { passive: true, capture: true });
    const went = useStore.subscribe((s, before) => {
      if (s.seat !== before.seat || s.car !== before.car || s.view !== before.view || s.shown !== before.shown) enliven(1500);
    });
    const leave = [changed, went, usePace.subscribe(invalidate), useFilm.subscribe(invalidate)];
    expose({ hold });
    setWound(true);
    return () => {
      for (const off of leave) off();
      for (const move of MOVES) window.removeEventListener(move, moved, { capture: true });
      cancelAnimationFrame(next);
    };
  }, [scene]);

  return wound && children;
}
