import { Assembly, bar, box, rod } from '../drawing/build';
import { paint } from '../drawing/ink';
import type { Site } from '../scenery/kit/site';

/**
 * What masts, signals and signs stand on beside the track, whose foot is always
 * as high as that: the ground, a longer post where the line has only begun to
 * climb, or a bracket on the side of a viaduct.
 */
export type Stand = 'stone' | 'post' | 'bracket';

/** How far down such a post reaches. */
const BELOW = 12;
export const standOf = (height: number): Stand => (height >= BELOW ? 'bracket' : height > 0.5 ? 'post' : 'stone');

const POST = paint('#a9a598');
const IRON = paint('#7d7a72');
/** From under the bed of the track out to the post. Beside a sharp curve that stands further off, and the bracket has to reach under the bed there as well. */
const [INNER, OUTER] = [-14.7, 1.5];
const STRUT = { from: [0, -8.5, 0.4], to: [0, -0.7, -8.5] } as const;

/** Put a stand under something that is as high as the track. The rails are on the side of -z. */
export function standOn(stand: Stand, what: Assembly | Site): void {
  if (stand === 'stone') return;
  if (what instanceof Assembly) {
    if (stand === 'post') what.add(POST, rod(0.9, BELOW, 'y', 0, -BELOW / 2, 0, 9));
    else what.add(IRON, box(5, 0.7, OUTER - INNER, 0, -0.35, (INNER + OUTER) / 2), bar([...STRUT.from], [...STRUT.to], 0.8), rod(0.9, 9, 'y', 0, -4.5, 0, 8));
    return;
  }
  what.facing(0);
  if (stand === 'post') what.rod(POST, [0, -BELOW, 0], [0, 0, 0], 0.9, { sides: 9 });
  else what.block(IRON, -2.5, 2.5, -0.7, 0, INNER, OUTER).rod(IRON, [...STRUT.from], [...STRUT.to], 0.5).rod(IRON, [0, -9, 0], [0, 0, 0], 0.9, { sides: 8 });
}
