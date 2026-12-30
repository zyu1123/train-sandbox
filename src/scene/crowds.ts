import { type ThreeEvent, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo } from 'react';
import { useStore } from '../app/store';
import { groundOf } from '../core/terrain/ground';
import { Crowd, type Placed } from './drawing/crowd';
import { workshop } from './drawing/workshop';
import { sightOf } from './sight';

/** A click that moved further than this many pixels was a drag of the camera, not a click. A hand that is putting something down is given more. */
export const CLICK_SLOP = 8;
export const LAYING_SLOP = 14;

/** Shows these things for as long as the component is there, each as soon as there is a model of it. The list should be a new one only if anything about it has changed. */
export function useCrowd(things: Placed[]): Crowd {
  const crowd = useMemo(() => new Crowd(), []);
  const invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    crowd.show(things);
    invalidate();
    return workshop.take(() => crowd.more());
  }, [crowd, things, invalidate]);
  useEffect(() => () => crowd.dispose(), [crowd]);
  return crowd;
}

/** The mouse may be this far under the ground, and still be on it. */
const ON = 2;

/** Is there a hill before the spot that the mouse is over? Track in a tunnel can be pointed at all the same while somebody builds, for it shows through the mountain. */
function isBehindHill({ ray, point }: ThreeEvent<MouseEvent>): boolean {
  const { layout, mode } = useStore.getState();
  const ground = groundOf(layout);
  const sight = ground.isLevel ? null : sightOf(ray);
  // it may look down into the pit of a turntable, which the ground knows nothing about
  if (!sight || ground.seenAt(sight.x, sight.y, sight.lean).z <= Math.max(point.y, 0) + ON) return false;
  return mode !== 'build' || !ground.hides(point.x, -point.z, point.y);
}

/** What the mouse does to the things of a crowd, or of anything else that can tell which of them it is over: those that it may act on are picked out, and can be clicked. */
export function pointing(crowd: Pick<Crowd, 'owner' | 'has'>, active: (id: string) => boolean, click: (id: string, e: ThreeEvent<MouseEvent>) => void) {
  const { hover } = useStore.getState();
  const under = (e: ThreeEvent<MouseEvent>): string | null => {
    const id = crowd.owner(e.object, e.instanceId);
    return id !== null && active(id) && !isBehindHill(e) ? id : null;
  };
  return {
    onPointerMove: (e: ThreeEvent<PointerEvent>) => {
      const id = under(e);
      if (id === null) return;
      e.stopPropagation();
      hover(id);
    },
    onPointerOut: () => {
      const { hovered } = useStore.getState();
      // the mouse may have gone straight on to something else, which is hovered by now
      if (hovered !== null && crowd.has(hovered)) hover(null);
    },
    onClick: (e: ThreeEvent<MouseEvent>) => {
      const id = under(e);
      if (id === null || e.delta > CLICK_SLOP) return;
      e.stopPropagation();
      click(id, e);
    },
  };
}
