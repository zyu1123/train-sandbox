import type * as THREE from 'three';
import type { TrainType } from '../../data/trains';
import { Assembly, box } from '../drawing/build';
import type { Paint } from '../drawing/ink';
import { M, prism, rounded } from '../trains/kit';

/** What is seen between two trains that are coupled. It stands on the track half way between them. */

/** How high above the rails the couplers of the fast trains are, and how far into either nose they reach. */
const HIGH = 6.25;
const INTO = 1.5;

/** How high they are on other trains, which have them in front for everyone to see, and how far behind the end of the car, if they do not come out of it. */
const COUPLERS: Record<string, readonly [high: number, into: number]> = {
  103: [5.3, 0],
  115: [5.3, 0],
  485: [5.3, 0],
  583: [5.2, 0],
  285: [5, 0],
  e353: [5.7, 0.5],
  e233: [5.6, 0.5],
  mei7000: [5.7, 0],
  kiha85: [5.35, 2.5],
};

/** The ways from one train into the other: half their width, their lower and upper edge, how far behind the end of the car the bellows round them begin, and what those are made of. */
const WAYS: Record<string, readonly [half: number, low: number, top: number, into: number, skin: Paint]> = {
  115: [3.6, 7.9, 21.1, 0.5, M.bellows],
  e353: [3.7, 8.2, 19.8, 1.2, M.black],
  kiha85: [2.85, 7.25, 21.05, 2.3, M.black],
};

/** Bellows, and how far it is from one of their folds to the next. */
const FOLD = 1.1;
function bellows(kit: Assembly, gap: number, [half, low, top, into, skin]: (typeof WAYS)[string]): void {
  const long = gap + 2 * into;
  const skins = (less: number, x0: number, x1: number): void => void kit.add(skin, prism(rounded(-half + less, half - less, low + less, top - less, 1.1 - less), x0, x1));
  skins(0.25, -long / 2, long / 2);
  const folds = Math.round(gap / FOLD);
  for (let i = 0; i < folds; i++) {
    const x = ((i + 0.5) / folds - 0.5) * gap;
    skins(0, x - 0.25, x + 0.25);
  }
}

/** The couplers that hold two trains together, and the bellows round the way from one into the other where there is one. */
export function linkBetween(front: TrainType, rear: TrainType, gap: number): THREE.Mesh | null {
  const kit = new Assembly();
  const [one, other] = [front.couples?.nose, rear.couples?.nose];
  if (one && other) {
    const back = Math.max(one[2] ?? 0, other[2] ?? 0);
    return kit.add(M.grille, box(gap + 2 * (back + INTO), 1.5, 1.8, 0, HIGH, 0)).add(M.dark, box(2.4, 2.6, 2.9, 0, HIGH, 0)).mesh();
  }
  const coupler = COUPLERS[front.id];
  if (!coupler) return null;
  const [high, into] = coupler;
  kit.add(M.grille, box(gap + 2 * into, 1, 1.4, 0, high, 0)).add(M.dark, box(1.9, 1.8, 2.5, 0, high, 0));
  if (front.couples?.through) bellows(kit, gap, WAYS[front.id]);
  return kit.mesh();
}
