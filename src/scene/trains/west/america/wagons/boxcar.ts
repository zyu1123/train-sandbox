import { shade } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { type Car, type Half, type SidePen, mirroredAt, slabUp } from '../../../kit';
import { LENGTH, house } from './house';
import { WHITE, onSide, rising, rivets, stencils } from './parts';

/** A boxcar of 40 feet with doors of 8, built in 1953: 4393, after a photograph of it from beside the track. */
const [WIDE, SOLE, EAVES] = [8.97, 6.5, 27.2];
const DOOR = [32.4, 47.8] as const;

const COATS = {
  red: { body: '#96493c', number: '4393', built: 'BLT 3-53' },
  green: { body: '#5f7566', number: '5164', built: 'BLT 5-56' },
};

function side(pen: SidePen, { body, number, built }: (typeof COATS)[keyof typeof COATS]): void {
  pen.fill(0, LENGTH, SOLE, EAVES, body);
  pen.modelling(0.16);
  rivets(pen, shade(body, 0.62), mirroredAt(LENGTH, [0.5, 8.4, 16.4, 24.4]), [SOLE, EAVES], [SOLE + 0.4, EAVES - 0.6]);
  pen.fill(DOOR[0] - 0.4, DOOR[1] + 0.4, SOLE, EAVES - 0.4, shade(body, 0.5));
  pen.text(number, 14, 13.3, 1.9, WHITE, undefined, 'latin');
  stencils(pen, ['CAPY 110000', 'LD LMT 124800', 'LT WT 45200'], 14, 11.2, 0.72);
  stencils(pen, ['EX W 10-5 H 13-7', 'EW 9-5 H 14-4', 'IL 40-6', 'IW 9-2', 'IH 10-5', 'CU FT 3860'], 69.4, 13.1, 0.66);
  stencils(pen, [built], 65.2, 7.8, 0.6);
}

/** What stands out from a side: the door of ribbed steel between its rails, along which it runs to the right, and the sill under the floor. */
function door(half: Half, body: string): void {
  const [coat, dark] = [paint(body), paint(shade(body, 0.78))];
  const [d0, d1] = DOOR;
  half.plate(coat, d0, d1, 6.8, 26.2, WIDE - 0.1, WIDE + 0.4);
  half.wall(d0, d1, 6.8, 26.2, WIDE + 0.42, (pen) => {
    pen.fill(0, pen.width, 6.8, 26.2, body);
    for (const y of rising(7.7, 1.08, 17)) {
      pen.fill(0.5, pen.width - 0.4, y - 0.3, y - 0.08, shade(body, 0.62));
      pen.fill(0.5, pen.width - 0.4, y - 0.08, y + 0.2, shade(body, 1.13));
    }
    pen.fill(2.9, 7.6, 15.7, 18.7, shade(body, 0.92));
    pen.seam(2.9, 7.6, 15.7, 18.7, shade(body, 0.5));
    pen.line([[0.3, 6.8], [0.3, 26.2]], 0.16, shade(body, 0.6));
    pen.line([[pen.width - 0.2, 6.8], [pen.width - 0.2, 26.2]], 0.16, shade(body, 0.6));
  });
  const on = onSide(half, dark, WIDE);
  on(29.8, 65.6, 26.35, 26.8, -0.1, 0.55);
  on(29.8, 65.6, 6.1, 6.6, -0.4, 0.5);
  on(d0 - 1.6, d0 + 0.8, 11, 11.5, -0.05, 0.6);
  on(d1 - 0.5, d1 - 0.25, 7.4, 24, 0.3, 0.6);
  half.add(dark, slabUp([[-25.5, 5.2], [-16.5, 3.65], [16.5, 3.65], [25.5, 5.2], [25.5, 6.9], [-25.5, 6.9]], 0.15, WIDE - 0.4));
}

export function boxcar(which: keyof typeof COATS): Car {
  const { body } = COATS[which];
  const coat = paint(body);
  return house(
    { wide: WIDE, sole: SOLE, eaves: EAVES, ridge: 28.3, sides: coat, ends: coat, roof: paint(shade(body, 0.86)), ribs: rising(8, 1.75, 11), rungs: rising(6.9, 3.05, 7), bay: 6.35 },
    (pen) => side(pen, COATS[which]),
    (half) => door(half, body),
  );
}
