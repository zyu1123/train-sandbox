import { type Middles, type Order, picked } from '../kinds';

/**
 * What the trains of the Shinkansen are made up of between their driving cars,
 * car 2 first. In the lengths that they really had every car is where it was;
 * a shorter or a longer one has as much of that as there is room for. `motor`
 * is always a car with a pantograph, and `plain` one with neither that nor
 * anything else that makes it different.
 */

/** Trains of up to eight have a pantograph on the second car from either end, or a single one if they are very short. */
const short: Middles = (count) => Array.from({ length: count - 2 }, (_, i) => (i === 0 || (i === count - 3 && count > 5) ? 'motor' : 'plain'));

/** Short ones like that, and longer ones in an order of their own. */
const grown = (order: Order): Middles => (count) => (count > 8 ? picked(order, count) : short(count));

/** Twelve cars as in 1964, and sixteen with a dining car as from 1974 on. */
const S0_1964 = ['motor', 'plain', 'motor', 'buffet', 'motor', 'green', 'green-motor', 'buffet', 'motor', 'plain'];
const S0_1974 = ['motor', 'plain', 'motor', 'plain', 'motor', 'plain', 'diner', 'buffet', 'motor', 'green', 'green-motor', 'plain', 'motor', 'plain'];

export const MIDDLES = {
  // every other car of the oldest one has a pantograph
  s0: (count) => (count > 8 && count <= 12 ? S0_1964 : S0_1974).slice(0, count - 2),
  // of the sixteen cars that some of them had later, two were double-deckers in the livery of the others
  s200: (count) => picked([
    ['motor', 3], ['plain', 4], ['motor', 5], ['plain', 6], ['motor', 7], ['plain', 8], ['motor', 9], ['deck-green', 13],
    ['deck', 14], ['plain', 10], ['motor', 11], ['plain', 12], ['motor', 15], ['plain', 16],
  ], count),
  s100: (count) => picked([
    ['motor', 3], ['plain', 8], ['plain', 13], ['plain', 12], ['motor', 10], ['plain', 9], ['diner', 4], ['green', 5],
    ['plain', 15], ['plain', 11], ['motor', 6], ['plain', 7], ['plain', 14], ['plain', 16],
  ], count),
  s300: (count) => picked([
    ['trailer', 16], ['trailer', 14], ['trailer', 12], ['mate', 3], ['motor', 4], ['plain', 5], ['green', 6], ['green', 10],
    ['green', 11], ['mate', 7], ['motor', 8], ['plain', 9], ['trailer', 13], ['trailer', 15],
  ], count),
  s500: grown([
    ['plain', 16], ['plain', 14], ['plain', 12], ['motor', 9], ['plain', 9], ['plain', 9], ['<green', 9], ['green-mid', 10],
    ['green', 11], ['plain', 9], ['plain', 9], ['motor', 9], ['plain', 13], ['plain', 15],
  ]),
  // cars 8 to 10 are green on all the trains between Tokyo and Hakata, the first of them turned towards the others,
  // and the pantographs are on 5 and 12
  tokaido: grown([
    ['plain', 15], ['plain', 13], ['plain', 11], ['motor', 9], ['plain', 9], ['plain', 9], ['<green', 9], ['green-mid', 9],
    ['green', 10], ['plain', 9], ['motor', 9], ['plain', 12], ['plain', 14], ['plain', 16],
  ]),
  e2: (count) => picked([['plain', 6], ['mate', 3], ['motor', 4], ['mate', 7], ['motor', 8], ['plain', 9], ['plain', 10], ['green', 5]], count),
  e4: (count) => picked([['plain', 8], ['plain', 7], ['motor', 3], ['plain', 4], ['motor', 5], ['plain', 6]], count),
  e5: grown([['plain', 10], ['motor', 9], ['plain', 9], ['plain', 9], ['plain', 9], ['motor', 9], ['plain', 9], ['green', 9]]),
  e7: grown([
    ['plain', 12], ['motor', 9], ['plain', 9], ['plain', 9], ['plain', 10], ['motor', 9], ['plain', 9], ['plain', 11], ['plain', 9], ['green', 9],
  ]),
  short,
} satisfies Record<string, Middles>;
