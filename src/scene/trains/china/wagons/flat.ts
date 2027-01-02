import { box, shade } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { Site } from '../../../scenery/kit/site';
import { tractor } from '../../../scenery/kit/vehicles';
import { type Car, Half, M, handbrake, slabUp, underneath } from '../../kit';
import { CHINA, lashed, underCanvas } from '../../loads/army';
import { aboard } from '../../loads/cars';
import { bulldozer } from '../../loads/machines';
import { logs } from '../../loads/timber';
import { emblem } from '../coaches';
import { LETTERS, mark, notes } from './lettering';

/** NX17BT 5281203, a flat wagon that takes containers as well as anything that stands on wheels or tracks. */
const NX17 = { length: 96.2, half: 9.25, deck: 7.6 };
const BLACK = '#5d5851';

/** The wagon by itself, with stakes along its sides if they stand so high. */
function flat(stakes = 0): Car {
  const { length: L, half: hz, deck } = NX17;
  const half = new Half(L);
  const steel = paint(BLACK);
  // the sills are deeper between the bogies
  const sill: [number, number][] = [[-L / 2, deck], [-L / 2, 5.2], [-24, 5.2], [-18.5, 3.5], [18.5, 3.5], [24, 5.2], [L / 2, 5.2], [L / 2, deck]];
  half.add(steel, slabUp(sill, 0.4, hz - 0.4));
  half.wall(0.4, L - 0.4, 5.3, deck - 0.1, hz + 0.02, (pen) => {
    pen.fill(0, pen.width, 5, deck, BLACK);
    const mid = pen.width / 2;
    emblem(pen, mid - 13, 6.45, 0.78, LETTERS);
    mark(pen, 'NX', '17BT', mid - 11.6, 6.35, 1.5);
    pen.number('5281203', mid - 2, 6.35, 1.6, LETTERS, 6.8);
    notes(pen, ['载重 61t  自重 22t', '换长 1.5'], mid + 9.6, 6.85, 0.58, 0.75);
    pen.text('2', 2.4, 6.4, 0.9, LETTERS, undefined, 'hei');
  });
  for (const u of [7.6, 20.4, 33.2, 41.4, 54.8, 63, 75.8, 88.6]) half.plate(steel, u - 0.9, u + 0.9, deck - 2.1, deck - 0.4, hz, hz + 0.55);
  if (stakes) for (const u of [7.6, 20.4, 33.2, 41.4, 54.8, 63, 75.8, 88.6]) half.plate(steel, u - 0.35, u + 0.35, deck - 1, deck + stakes, hz - 0.3, hz + 0.45);
  half.ladder(L - 3.4, L - 1.2, 2.4, 5.4, hz, 2);

  const kit = half.whole();
  kit.add(paint('#9c8b75', 'planks'), box(L - 0.4, 0.4, 2 * hz - 0.9, 0, deck - 0.1, 0));
  for (const s of [-1, 1]) {
    // a low flap across each end, folded down onto the coupler's side when something is driven over it
    kit.add(steel, box(0.8, 2.6, 2 * hz, s * (L / 2 - 0.4), 6.2, 0), box(0.7, 1.5, 2 * hz - 2.4, s * (L / 2 + 0.3), deck + 0.2, 0));
    for (const z of [-6, -2, 2, 6]) kit.add(steel, box(0.5, 1.3, 0.6, s * (L / 2 + 0.85), deck + 0.2, z));
  }
  kit.add(paint(shade(BLACK, 1.12)), box(L - 8, 3.2, 2.8, 0, 5.8, 0));
  for (const z of [-4.6, 4.6]) kit.add(paint(shade(BLACK, 1.12)), box(50, 3.1, 0.8, 0, 5.85, z));
  underneath(kit, L, 4.6, 5.9);
  handbrake(kit, L / 2 - 0.4, 12.4, -7.4, deck);
  return kit;
}

const DECK = NX17.deck + 0.1;

export function timberFlat(): Car {
  const kit = flat(12);
  for (const x of [-23.6, 23.6]) {
    logs(kit, x, DECK + 0.8, 43, 16.4, 4);
    for (const d of [-13.4, 13.4]) kit.add(M.dark, box(1.4, 0.9, 16.6, x + d, DECK + 0.4, 0));
  }
  return kit;
}

/** Machines on their way to a building site and a farm. What is made for the scenery is a little larger than the trains of China. */
export function machineFlat(): Car {
  const kit = flat();
  const small = 0.9375;
  const machines: [x: number, make: (b: Site) => void][] = [
    [30, (b) => bulldozer(b, '#d9a02f')],
    [1, (b) => bulldozer(b, '#d9a02f')],
    [-20, (b) => tractor(b, '#b1493b')],
    [-37, (b) => tractor(b, '#5b7f9b')],
  ];
  for (const [x, make] of machines) {
    const b = new Site();
    make(b);
    kit.stand(b.model(), aboard(x, DECK, 0, [small, small, small]));
    for (const s of [-1, 1]) for (const z of [-5, 5]) kit.add(paint('#b08f63'), box(1.5, 1, 2.2, x + s * 8.6, DECK + 0.5, z));
  }
  return kit;
}

/** What it carries for the army. */
const ARMY: Record<string, (kit: Car) => void> = {
  tank: (kit) => {
    lashed(kit, 'tank59', 17, DECK, 40, 19.2, 0.9375);
    lashed(kit, 'jeepChina', -28, DECK, 23, 10.8, 0.9375);
  },
  carrier: (kit) => {
    lashed(kit, 'carrier63', 21, DECK, 35, 18.4, 0.9375);
    lashed(kit, 'carrier63', -21, DECK, 35, 18.4, 0.9375);
  },
  lorry: (kit) => {
    lashed(kit, 'lorryChina', 22, DECK, 47, 15.6, 0.9375);
    lashed(kit, 'howitzerChina', -21, DECK, 14, 14, 0.9375);
  },
  stores: (kit) => {
    const cloth = paint(CHINA.canvas);
    underCanvas(kit, 4, 45, 8, DECK, [12.6, 9, 9, 11], cloth);
    underCanvas(kit, -45, -2, 8, DECK, [8.6, 12.6, 12.6], cloth);
  },
};

export function armyFlat(load: string): Car {
  const kit = flat();
  ARMY[load](kit);
  return kit;
}
