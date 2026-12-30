/**
 * What can be read off while the sandbox is running. Whatever has much to do
 * in it, or keeps much, says here how that is found out. Nobody asks but the
 * monitor (see ui/monitor), so nothing is counted before somebody has opened
 * it.
 */

/** What there was to do for the last picture. */
export interface Drawn {
  /** What had to be drawn one after the other, with the shadows, and all the triangles in it. */
  calls: number;
  triangles: number;
  /** Pixels that were worked out. */
  width: number;
  height: number;
  /** How many of them there are on the graphics card. */
  geometries: number;
  textures: number;
}

/** Something that is kept, and whether anybody needs it at the moment. */
export interface Kept {
  bytes: number;
  idle: boolean;
}

export type Store = 'bodies' | 'models' | 'sheets' | 'portraits' | 'sounds';

export const gauges = {
  drawn: null as (() => Drawn) | null,
  /** The name of the graphics card. */
  card: null as (() => string) | null,
  stores: {} as Partial<Record<Store, () => Kept[]>>,
  /** Told after every picture how many milliseconds it came after the one before, unless nothing had moved in between, and for how many the page has worked on it. */
  onPicture: null as ((gap: number | null, work: number) => void) | null,
};
