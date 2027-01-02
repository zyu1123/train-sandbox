/** Where the cab of a steam engine is, for whoever sits in it and for whoever looks into it. Those of the IV h and the Big Boy are their own. */
export interface Footplate {
  /** The front and the rear wall, half the width, the floor and the eaves. */
  front: number;
  rear: number;
  half: number;
  floor: number;
  eaves: number;
  /** The boiler: its axis and how thick it is. */
  axis: number;
  r: number;
  /** The windows in front, from side to side and from bottom to top, and the one in either side wall. */
  ahead: readonly [z0: number, z1: number, y0: number, y1: number];
  beside: readonly [x0: number, x1: number, y0: number, y1: number];
  /** The wall in front is not square to the boiler, or has windows of a shape of their own. These are only painted. */
  skewed?: true;
  /** The driver is on the right. */
  right?: boolean;
  wall?: string;
  /** Its own front wall is closed, and it is left out with everything else of the engine: what one sees past it is a boiler so long, and the boards beside that, so wide and so high. */
  long?: number;
  board?: readonly [half: number, y: number];
  colour?: string;
}

export const FOOTPLATES: Record<string, Footplate> = {
  qj: { front: -36.47, rear: -52, half: 9.8, floor: 12.5, eaves: 23.7, axis: 19.35, r: 6.9, ahead: [7.35, 9.45, 17.9, 22.9], beside: [-49.5, -40.5, 17.4, 22.4] },
  rm: { front: -30.39, rear: -42, half: 9.45, floor: 12, eaves: 22.8, axis: 18.17, r: 6.35, ahead: [6.6, 8.8, 18, 21.8], beside: [-40.5, -33, 17.4, 21.8] },
  d51: { front: -30.1, rear: -40.5, half: 9, floor: 11.4, eaves: 21.4, axis: 16.95, r: 5.4, ahead: [5.9, 8.5, 16.6, 20.6], beside: [-38.2, -32.1, 16.6, 20.9] },
  a3: { skewed: true, front: -32.7, rear: -44.4, half: 8.3, floor: 9.4, eaves: 22.4, axis: 18.9, r: 6.7, ahead: [6.35, 7.9, 20, 22.5], beside: [-41.05, -33.95, 17.8, 21.85], wall: '#6f9a55', long: 74, board: [9.1, 13.1] },
  a4: { skewed: true, front: -31.9, rear: -43.8, half: 9.2, floor: 9.4, eaves: 22.6, axis: 18.9, r: 6.9, ahead: [7, 8.85, 20, 22.6], beside: [-40.3, -32.8, 17.6, 21.5], wall: '#4b6d9c', long: 62, board: [9.2, 12.4] },
  j3a: { front: -39.45, rear: -50.25, half: 9.75, floor: 11.8, eaves: 22.9, axis: 19.5, r: 7.1, ahead: [7.8, 9.4, 17.6, 20.5], beside: [-49.15, -42.25, 17.2, 21.3], right: true, wall: '#5f7a68', long: 84, board: [9.9, 16.9] },
  gs4: { front: -45.15, rear: -58.55, half: 10, floor: 13.3, eaves: 25.2, axis: 19.9, r: 7.4, ahead: [7.9, 9.5, 20.6, 24], beside: [-55.65, -49.95, 18.8, 23.2], right: true, wall: '#5f7a68', long: 92, board: [10.1, 17.8], colour: '#3c3b39' },
  c62: { front: -32.6, rear: -46, half: 9.2, floor: 11, eaves: 22.9, axis: 17.5, r: 6.3, ahead: [6.95, 8.75, 18.2, 21.4], beside: [-40.3, -33.7, 17.4, 21.8] },
};
FOOTPLATES.tsubame = FOOTPLATES.c62;
