import { type Paint, paint } from '../../drawing/ink';
import { here } from './country';
import type { Site } from './site';

/** People, a finger's breadth high. They look at the viewer at turn 0. */

const SKIN = paint('#e3bd98', 'bare', 0.5);
const SHOE = paint('#4a4039', 'bare');
const HAIRS = { black: '#3b332d', brown: '#6b4c35', grey: '#b5ada0', white: '#e4ddcd' } as const;

export interface Figure {
  /** What they wear above, and below. */
  top: string;
  bottom: string;
  hair?: keyof typeof HAIRS;
  /** Hair down to the shoulders. */
  long?: boolean;
  /** A skirt instead of trousers. */
  skirt?: boolean;
  /** A part of the height of a grown-up. */
  tall?: number;
  hat?: { kind: 'brim' | 'cap' | 'helmet'; colour: string };
  /** Tied round the neck, its ends in front. */
  scarf?: string;
  holds?: 'case' | 'bag' | 'satchel' | 'flag' | 'parasol' | 'balloon' | 'stick' | 'camera' | 'hoe' | 'suitcase' | 'rucksack';
  /** What that is coloured in. */
  held?: string;
  /** One foot before the other. */
  walks?: boolean;
  /** On a seat, which is as high as the figure is put. */
  sits?: boolean;
}

/** Somebody at (u, w), standing `v` above the ground. */
export function figure(b: Site, u: number, w: number, look: Figure, turn = 0, v = 0): void {
  b.afar(1.4, () => dressed(b, u, w, look, turn, v), () => roughly(b, u, w, look, turn, v));
}

/** From further off there are only a few spots of colour to be seen of anybody. */
function roughly(b: Site, u: number, w: number, { top, bottom, hair = 'black', skirt, tall: k = 1, hat, holds, held = '#7a5a3f', sits }: Figure, turn: number, v: number): void {
  const [above, below, thing] = [paint(top, 'plain', 0.7), paint(bottom, 'plain', 0.7), paint(held, 'plain', 0.6)];
  const legs = skirt ? SKIN : below;
  b.at(u, sits ? v - 4.6 * k : v, w, () => b.dear(1.6, () => {
    if (sits) b.block(below, -1.3 * k, 1.3 * k, 4.4 * k, 5.7 * k, 0, 3.3 * k, false).block(legs, -1.2 * k, 1.2 * k, 1.7 * k, 4.4 * k, 2.3 * k, 3.3 * k, false);
    else {
      b.block(legs, -1.05 * k, 1.05 * k, 0, 4.8 * k, -0.6 * k, 0.6 * k, false);
      if (skirt) b.block(below, -1.4 * k, 1.4 * k, 2.7 * k, 4.9 * k, -1.2 * k, 1.2 * k, false);
    }
    b.block(above, -1.6 * k, 1.6 * k, 4.8 * k, 9.1 * k, -0.85 * k, 0.85 * k, k === 1);
    const h = 0.6 * k + 0.4;
    const wide = (hat?.kind === 'brim' ? 1.7 : 1.2) * h;
    b.ball(hat ? paint(hat.colour, 'plain', 0.6) : paint(HAIRS[hair], 'bare'), 0, 9.1 * k + 1.3 * h, 0, wide, 1.3 * h, wide, { round: 5, rows: 3 });
    if (holds === 'balloon') b.ball(thing, 2.7, 13, 0.4, 1.4, 1.7, 1.4, { round: 5, rows: 3 });
    if (holds === 'parasol') b.rod(thing, [0.85, 12.2, 0.3], [0.62, 14, 0.15], 3.9, { to: 0.15, sides: 6 });
  }), turn);
}

function dressed(b: Site, u: number, w: number, look: Figure, turn: number, v: number): void {
  const { top, bottom, hair = 'black', long, skirt, tall = 1, hat, scarf, holds, held = '#7a5a3f', walks, sits } = look;
  const k = tall;
  const [above, below, locks, thing] = [paint(top, 'plain', 0.7), paint(bottom, 'plain', 0.7), paint(HAIRS[hair], 'bare'), paint(held, 'plain', 0.6)];
  const hand = (side: number, up: number, out: number): void => {
    b.rod(above, [side * 1.35 * k, 8.5 * k, 0], [side * 1.85 * k, up * k, out * k], 0.42 * k, { to: 0.34 * k, sides: 5 });
    b.ball(SKIN, side * 1.9 * k, (up - 0.25) * k, (out + 0.05) * k, 0.36 * k, 0.4 * k, 0.36 * k, { round: 5, rows: 3 });
  };
  b.at(u, sits ? v - 4.6 * k : v, w, () => {
    const step = walks ? 0.95 * k : 0.1;
    if (sits) {
      for (const s of [-1, 1]) {
        const knee = [s * 0.75 * k, 5 * k, 2.7 * k] as const;
        b.rod(below, [s * 0.6 * k, 5.1 * k, 0], knee, 0.62 * k, { sides: 6 }).rod(skirt ? SKIN : below, knee, [s * 0.75 * k, 2.2 * k, 2.9 * k], 0.52 * k, { to: 0.42 * k, sides: 5 });
        b.block(SHOE, (s * 0.75 - 0.42) * k, (s * 0.75 + 0.42) * k, 1.7 * k, 2.3 * k, 2.4 * k, 3.8 * k, false);
      }
    } else for (const s of [-1, 1]) {
      b.rod(skirt ? SKIN : below, [s * 0.62 * k, 0.5 * k, s * step], [s * 0.55 * k, 5 * k, 0], 0.42 * k, { to: 0.58 * k, sides: 5 });
      b.block(SHOE, (s * 0.62 - 0.42) * k, (s * 0.62 + 0.42) * k, 0, 0.6 * k, s * step - 0.5 * k, s * step + 0.85 * k, false);
    }
    if (skirt && !sits) b.rod(below, [0, 2.7 * k, 0], [0, 5.6 * k, 0], 1.65 * k, { to: 1.05 * k, sides: 8 });
    b.prism(above, ([[-1.05, 4.7], [1.05, 4.7], [1.5, 8.4], [1.05, 9.1], [-1.05, 9.1], [-1.5, 8.4]] as const).map(([x, y]) => [x * k, y * k] as const), -0.78 * k, 0.78 * k, tall === 1);
    // the head keeps its size when the rest is small
    const h = 0.6 * k + 0.4;
    const up = 9.1 * k + 1.05 * h;
    b.ball(SKIN, 0, up, 0.1 * h, 0.95 * h, 1.05 * h, 0.95 * h, { round: 8, rows: 6 });
    b.ball(locks, 0, up + 0.32 * h, -0.28 * h, 1.05 * h, 0.95 * h, 1 * h, { round: 8, rows: 5 });
    if (long) b.ball(locks, 0, up - 0.7 * h, -0.55 * h, 0.95 * h, 1.3 * h, 0.6 * h, { round: 7, rows: 4 });
    if (scarf) b.rod(paint(scarf, 'bare'), [0, 8.6 * k, 0], [0, 9.4 * k, 0], 1.15 * k, { to: 0.75 * k, sides: 8 }).shape(paint(scarf, 'bare'), [[-0.5 * k, 6.6 * k], [0.6 * k, 6.4 * k], [0.3 * k, 8.8 * k], [-0.3 * k, 8.8 * k]], 1.02 * k);
    if (hat) {
      const felt = paint(hat.colour, 'plain', 0.6);
      if (hat.kind === 'brim') b.rod(felt, [0, up + 0.45 * h, 0], [0, up + 0.7 * h, 0], 2.05 * h, { to: 1.9 * h, sides: 12 }).ball(felt, 0, up + 0.7 * h, 0, 1.15 * h, 0.85 * h, 1.15 * h, { round: 9, rows: 4 });
      else b.ball(felt, 0, up + 0.55 * h, 0, 1.2 * h, 0.85 * h, 1.2 * h, { round: 9, rows: 4 }).block(felt, -0.85 * h, 0.85 * h, up + 0.35 * h, up + 0.6 * h, 0.7 * h, (hat.kind === 'cap' ? 1.9 : 1.5) * h, false);
    }
    switch (holds) {
      case 'case':
        b.block(thing, 1.45 * k, 2.35 * k, 2.9, 5, -1.5, 1.6, false);
        break;
      case 'bag':
        b.block(thing, 1.6 * k, 2.4 * k, 3.4, 5.2, -0.8, 1.1, false);
        break;
      case 'satchel':
        b.block(thing, -1.15 * k, 1.15 * k, 5.6 * k, 8.7 * k, -2 * k, -0.75 * k, false);
        break;
      case 'rucksack':
        b.ball(thing, 0, 7.2 * k, -1.5 * k, 1.35 * k, 1.9 * k, 1 * k, { round: 7, rows: 4 });
        break;
      case 'suitcase':
        b.block(thing, 1.7 * k, 3.4 * k, 0.4, 5, -1.3, 1.3, false).rod(SHOE, [2 * k, 5, -0.8], [2 * k, 6.4, -0.8], 0.14, { sides: 3 }).rod(SHOE, [2 * k, 5, 0.8], [2 * k, 6.4, 0.8], 0.14, { sides: 3 });
        break;
      case 'stick':
        b.rod(thing, [2.1 * k, 0, 1.3], [1.95 * k, 5.4 * k, 0.8], 0.17, { sides: 4 });
        break;
      case 'hoe':
        b.rod(thing, [2.2, 0.3, 1.6], [1.6, 12, 0.6], 0.2, { sides: 4 }).block(paint('#7f807a'), 1.6, 2.8, 0, 0.5, 1.4, 3, false);
        break;
      case 'flag':
        b.rod(SHOE, [1.9, 10.6, 1], [2.3, 13.2, 1.2], 0.14, { sides: 3 }).shape(thing, [[2.2, 12], [5, 12.4], [5, 14.2], [2.4, 13.6]], 1.2).at(0, 0, 0, () => b.shape(thing, [[-5, 12.4], [-2.2, 12], [-2.4, 13.6], [-5, 14.2]], -1.2), Math.PI);
        break;
      case 'balloon':
        b.rod(SHOE, [1.9 * k, 5.4 * k, (walks ? -0.85 : 0.4) * k], [2.6, 11.4, 0.4], 0.07, { sides: 3, open: true }).ball(thing, 2.7, 13, 0.4, 1.35, 1.6, 1.35, { round: 10, rows: 6 });
        break;
      case 'parasol':
        b.rod(SHOE, [1.7, 7.4, 1.1], [0.7, 14.2, 0.2], 0.13, { sides: 3 }).rod(thing, [0.85, 12.2, 0.3], [0.62, 14, 0.15], 3.9, { to: 0.15, sides: 10 });
        break;
      case 'camera':
        // on three legs, waiting for the train
        for (const [x, z] of [[-1.6, 2.2], [1.6, 2.2], [0, 5.2]]) b.rod(SHOE, [x, 0, z], [0, 7.4, 3.2], 0.17, { sides: 4 });
        b.block(paint('#3f3a36'), -1, 1, 7.4, 8.9, 2.4, 3.6, false).rod(paint('#3f3a36'), [0, 8.1, 3.6], [0, 8.1, 5.2], 0.62, { sides: 8 });
        break;
    }
    if (holds === 'camera') hand(-1, 7.8, 1.9);
    else hand(-1, 5.5, walks ? 0.9 : 0.35);
    if (holds === 'flag') hand(1, 10.6, 0.9);
    else if (holds === 'parasol') hand(1, 7.4, 1.1);
    else if (holds === 'camera') hand(1, 7.8, 1.9);
    else hand(1, 5.5, walks ? -0.9 : 0.35);
  }, turn);
}

/** Dressed for what they do. */
export const FOLK = {
  clerk: { top: '#4b5866', bottom: '#434c57', holds: 'case', walks: true },
  pupil: { top: '#ece5d3', bottom: '#3f5069', skirt: true, long: true, holds: 'bag', held: '#5b4331' },
  grandmother: { top: '#8f7a98', bottom: '#6d6258', hair: 'white', skirt: true, holds: 'stick' },
  photographer: { top: '#7f8a5c', bottom: '#6a5f50', hat: { kind: 'cap', colour: '#5f6b7a' }, holds: 'camera' },
  stationmaster: { top: '#38465a', bottom: '#38465a', hat: { kind: 'cap', colour: '#b0382a' }, holds: 'flag', held: '#4f9166' },
  child: { top: '#dfe1d2', bottom: '#4c6d86', tall: 0.68, hat: { kind: 'brim', colour: '#e3b83f' }, holds: 'satchel', held: '#b8392f', walks: true },
  parasol: { top: '#e6d3c0', bottom: '#b9705f', skirt: true, long: true, hair: 'brown', holds: 'parasol', held: '#efe6d2' },
  farmer: { top: '#8aa3ae', bottom: '#5b6b7c', hat: { kind: 'brim', colour: '#d3b978' }, holds: 'hoe', held: '#a08056' },
  worker: { top: '#d98a35', bottom: '#55606c', hat: { kind: 'helmet', colour: '#e3bd45' } },
  father: { top: '#6f8f83', bottom: '#7a6a55' },
  mother: { top: '#d08a72', bottom: '#efe6d2', skirt: true, long: true, holds: 'bag', held: '#8a5f3f' },
  boy: { top: '#d9a13a', bottom: '#5f7080', tall: 0.62, holds: 'balloon', held: '#c4483a' },
  girl: { top: '#c9687a', bottom: '#c9687a', skirt: true, long: true, tall: 0.64 },
  traveller: { top: '#5f7a94', bottom: '#8d7b62', hair: 'brown', holds: 'suitcase', held: '#a8503a' },
  hiker: { top: '#b0603f', bottom: '#6f6a50', hat: { kind: 'brim', colour: '#8f8a62' }, holds: 'rucksack', held: '#5f7a5a', walks: true },
  grandfather: { top: '#a59a84', bottom: '#6d6a62', hair: 'grey', hat: { kind: 'cap', colour: '#8a7a62' }, holds: 'stick' },
} satisfies Record<string, Figure>;
export type Folk = keyof typeof FOLK;

/** What children go to school in is not the same in China: a track suit, and the little ones wear a red scarf with it. */
const PUPILS: Partial<Record<Folk, Figure>> = {
  pupil: { top: '#e9e4d6', bottom: '#46658c', long: true, holds: 'rucksack', held: '#4c6d86' },
  child: { top: '#e9e4d6', bottom: '#b8432f', tall: 0.68, scarf: '#c5372a', holds: 'satchel', held: '#4c7391', walks: true },
};

/** In Europe and America they go in what they like. */
const PUPILS_WEST: Partial<Record<Folk, Figure>> = {
  pupil: { top: '#4f7a6a', bottom: '#5f6f86', long: true, hair: 'brown', holds: 'rucksack', held: '#c0703a' },
  child: { top: '#d9a13a', bottom: '#4c6d86', tall: 0.68, hair: 'brown', holds: 'satchel', held: '#b8392f', walks: true },
};

/** Somebody dressed as people are who do that in this part of the world. */
export const folk = (who: Folk): Figure => here(FOLK[who], PUPILS[who] ?? FOLK[who], PUPILS_WEST[who] ?? FOLK[who]);

export function dog(b: Site, u: number, w: number, colour: string, turn = 0, v = 0): void {
  const coat: Paint = paint(colour, 'plain', 0.6);
  b.at(u, v, w, () => {
    b.block(coat, -0.7, 0.7, 1.5, 3, -2, 1.6, false).ball(coat, 0, 3.7, 2, 0.8, 0.8, 0.9, { round: 7, rows: 4 }).block(coat, -0.35, 0.35, 3.1, 3.7, 2.6, 3.4, false);
    for (const x of [-0.45, 0.45]) {
      for (const z of [-1.7, 1.2]) b.rod(coat, [x, 0, z], [x, 1.7, z], 0.24, { sides: 4 });
      b.block(coat, x - 0.2, x + 0.2, 4.2, 4.9, 1.7, 2, false);
    }
    b.rod(coat, [0, 2.8, -1.9], [0, 4.3, -2.6], 0.24, { sides: 4 });
  }, turn);
}
