import { shade } from '../../../drawing/build';
import { type Paint, paint } from '../../../drawing/ink';

/** What the two liveries of the Crocodile are painted, and what else tells them apart. */
export interface Coat {
  /** The hoods and the cab, as a colour to draw with and as a paint. */
  body: string;
  skin: Paint;
  /** Boards, buffers, steps and whatever is below the boards; and the frames, deep in the shade behind the wheels. */
  iron: Paint;
  deep: Paint;
  /** The wheels: their tyres, their spokes, and what is seen between those. */
  tyre: Paint;
  spoke: Paint;
  gap: Paint;
  /** The rods, and the grooves in them. */
  rod: Paint;
  groove: Paint;
  /** The hand rails, and what the lamps are made of. */
  rail: Paint;
  lamp: Paint;
  rim: Paint;
  /** What the hand rails at the corners are: posts with a knob, or hoops. */
  corner: 'posts' | 'hoops';
  /** A plate to walk on from one engine to the next stands upright in front of the hood, whose doors have slats. */
  plate: boolean;
}

const coat = (body: string, others: Omit<Coat, 'body' | 'skin'>): Coat => ({ body, skin: paint(body), ...others });

const BLACK = '#56524e';
const GREY = '#aeada3';
const YELLOW = paint('#dcae35');

/** After 14253 as it runs today, brown and black, and after 14270 as it stood in Erstfeld, green with everything below the boards in grey. */
const COATS: Record<string, Coat> = {
  brown: coat('#974f39', {
    iron: paint(BLACK),
    deep: paint('#45423f'),
    tyre: paint('#8d8172', 'bare'),
    spoke: paint('#54504c'),
    gap: paint('#33312f', 'bare'),
    rod: paint('#aaa498'),
    groove: paint('#4b4844', 'bare'),
    rail: paint('#4a4744'),
    lamp: paint(BLACK),
    rim: paint('#c9a14c'),
    corner: 'posts',
    plate: true,
  }),
  green: coat('#50675b', {
    iron: paint(GREY),
    deep: paint('#6d6c65'),
    tyre: paint('#bbb9ae', 'bare'),
    spoke: paint(GREY),
    gap: paint('#4b4a46', 'bare'),
    rod: paint(shade(GREY, 1.08)),
    groove: paint('#8b8a81', 'bare'),
    rail: YELLOW,
    lamp: paint(GREY),
    rim: paint('#8d8c84'),
    corner: 'hoops',
    plate: false,
  }),
};

export const coatOf = (liveryId: string): Coat => COATS[liveryId];

/** What is written on them, and the cocks of the brakes. */
export const GOLD = '#d9b04a';
export const SCARLET = paint('#b5453b');
