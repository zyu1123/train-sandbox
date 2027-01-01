import type { SidePen } from '../../kit';
import { Brush, SILVER } from './brush';
import { RED, YELLOW, silks } from './dragon';
import { jiangnan, sportsmen } from './jiangnan';
import { snow } from './snow';

export { FLOOR } from './brush';

/** What the trains with the flat nose from Changchun are painted with. Every car wears its own part of a pattern that is the same from either end of the train. */
export interface Coat {
  draw(pen: SidePen, kind: string): void;
  /** What is painted over the windows. */
  over?(pen: SidePen, kind: string): void;
  /** The line round the black on the nose. */
  rim: string;
  /** Doors that the pattern leaves out. */
  door?: string;
}

const painted = (draw: (brush: Brush, kind: string) => void) => (pen: SidePen, kind: string): void => draw(new Brush(pen), kind);

/** By the ids of the liveries. */
export const COATS: Record<string, Coat> = {
  dragon: { draw: painted(silks(RED)), rim: RED.main },
  jiangnan: { draw: painted(jiangnan), over: painted(sportsmen), rim: '#9a6cca', door: SILVER },
  snow: { draw: painted(snow), rim: '#3a6fc0' },
  inspection: { draw: painted(silks(YELLOW)), rim: YELLOW.main },
};
