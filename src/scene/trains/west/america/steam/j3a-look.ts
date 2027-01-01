import { paint } from '../../../../drawing/ink';
import type { SidePen } from '../../../kit';

/**
 * The colours of the grey train between New York and Chicago as it was new in June 1938, and its band: dark grey with an edge of blue above and
 * below and two lines of aluminium along its middle. It begins behind the cab and goes on at one height to the round end of the last car. The
 * widths are those of the works' drawing of the stripes, the height was measured on photographs of the tender.
 */

export const LIGHT = '#b1b7ba';
export const DEEP = '#626a71';
export const BLUE = '#3f74b5';
export const ALUMINIUM = '#e2e3dc';
/** Joints in the light grey, which are no more than a shade darker. */
export const SEAM = 'rgba(52, 58, 60, 0.42)';

export const COAT = {
  light: paint(LIGHT),
  seam: paint('#8a9194', 'bare'),
  deep: paint('#666d72'),
  under: paint('#5a6065'),
  dark: paint('#52575b', 'bare'),
  fin: paint('#d9dad4'),
  bright: paint('#cdd0cd', 'bare'),
  rail: paint('#dcddd6', 'bare'),
};

/** The height of the middle of the band and half its width, how wide its blue edges are, and where each of its two bright lines begins and ends. */
export const BAND = { middle: 15.1, half: 2.78, edge: 0.4, line: [0.24, 0.84] as const };

/** The band along a side, or a part of it. */
export function band(pen: SidePen, x0 = 0, x1 = pen.width): void {
  const { middle, half, edge, line } = BAND;
  pen.fill(x0, x1, middle - half, middle + half, DEEP);
  pen.fill(x0, x1, middle + half - edge, middle + half, BLUE);
  pen.fill(x0, x1, middle - half, middle - half + edge, BLUE);
  pen.fill(x0, x1, middle + line[0], middle + line[1], ALUMINIUM);
  pen.fill(x0, x1, middle - line[1], middle - line[0], ALUMINIUM);
  // four thin lines so near together stay paint: outlined in ink they would run into one
  pen.quiet(x0, x1, middle - half + 0.1, middle + half - 0.1);
}
