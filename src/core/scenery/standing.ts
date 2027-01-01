import type { Patch } from './catalogue';

/**
 * What stands about in open ground, each as seen from above in the frame of
 * the ground: a pier cannot be there. The models in `scene/scenery/models` have
 * these things in the same places.
 */

const about = (w: number, d: number, ...spots: readonly (readonly [x: number, y: number])[]): Patch[] => spots.map(([x, y]) => ({ x, y, w, d }));

/** Beans on their poles, among the vegetables. */
export const BEANS = about(33, 18, [18, -10.5]);

/** The fans that keep the frost off the tea. */
export const FANS = about(12, 10, [38, 14], [-34, -16]);

/** Three rows of fruit trees, and between them the ladder and the crates. */
export const FRUIT_TREES = [...[-32, 0, 32].flatMap((y) => about(17, 17, [-51, y], [-17, y], [17, y], [51, y])), ...about(8, 13, [8, 10.5]), ...about(12, 6, [-10.8, 12.2])];

/** The yard of a vineyard with its hut, and the cart and the people among the vines. */
export const VINTAGE = [...about(38, 38, [-49.5, -28.5]), ...about(9, 20, [-28, 3]), ...about(16, 14, [11.5, 29]), ...about(8, 8, [-14.6, 33.5], [54, 38.6])];

/** The cows and their tree, with the trough, the bales, and the farmer at the gate. */
export const HERD = [
  ...about(16, 14, [26, 20], [-2, 30], [52, 4], [-24, 4], [-13, 15.6], [36, -21], [14, -33]),
  ...about(26, 28, [46, -31]),
  ...about(12, 12, [-50, 22], [-44, -30], [-54.6, -26.6], [-51, -38.6]),
  ...about(12, 9, [-46, 42.4]),
  ...about(26, 5, [-26, 47.4]),
];

/** Bales of straw, where the wheat has been cut. */
export const BALES = about(11, 11, [48, -28], [10, -31], [-34, -26], [34, 6], [-8, 9], [-47, 14], [12, 34]);

/** Cars in their bays, and the sign at the way in. */
export const PARKED = [...about(12, 28, [-46.4, -18.6], [-23.2, -18.4], [-11.6, -18.4], [23.2, -18.6], [34.8, -18.4], [34.2, 20], [-45.8, 20]), ...about(14, 6, [-20.5, 31.6])];

/** Somebody on a jetty, with a rod. */
export const JETTY = about(10, 40, [-19, 18]);
