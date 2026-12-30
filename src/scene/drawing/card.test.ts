import { describe, expect, it } from 'vitest';
import { Card, type Work } from './card';

const ROOM = 1000 / 60;

/** Show a card what another one takes for some pictures. Those that are too much for it come late. */
function watch(card: Card, pixel: number, triangle: number, pictures: Work[], any = 0): void {
  for (const work of pictures) {
    const time = any + pixel * work.pixels + triangle * work.triangles;
    if (time > ROOM) card.saw(work, time, ROOM);
    else card.saw(work, time);
  }
}

const work = (pixels: number, triangles: number): Work => ({ pixels, triangles });

describe('what is known of a graphics card', () => {
  it('is how long it will take for something else, whatever a triangle is worth to it', () => {
    for (const [pixel, triangle] of [[2, 1], [2, 6], [0.8, 10], [0.4, 12]]) {
      const card = new Card();
      watch(card, pixel, triangle, [work(5, 0.2), work(5, 0.9), work(3.4, 0.9), work(8, 0.3), work(9.5, 1.1), work(15, 0.6)], 0.5);
      for (const other of [work(6, 0.5), work(4, 1.2), work(12, 0.4)]) {
        const needs = 0.5 + pixel * other.pixels + triangle * other.triangles;
        expect(card.needs(other) / needs, `${pixel} ${triangle} for ${other.pixels} ${other.triangles}`).toBeGreaterThan(0.9);
        expect(card.needs(other) / needs).toBeLessThan(1.35);
      }
    }
  });

  it('is only what it can do at least, while nothing has been too much', () => {
    const card = new Card();
    expect(card.knows).toBe('guess');
    card.saw(work(5, 0.2), 8);
    expect(card.knows).toBe('least');
    // it slows down when there is little to do, and that does not make it any worse
    const { needs } = { needs: card.needs(work(5, 0.2)) };
    card.saw(work(1, 0.1), 8);
    expect(card.needs(work(5, 0.2))).toBe(needs);
    card.saw(work(9, 0.2), 20, ROOM);
    expect(card.knows).toBe('all');
  });

  it('remembers how much of its time it has for something else', () => {
    const card = new Card();
    card.saw(work(5, 0.2), 14.2, ROOM);
    expect(card.needs(work(5, 0.2))).toBeGreaterThan(1.03 * ROOM);
    expect(card.needs(work(4.2, 0.2))).toBeLessThan(ROOM);
  });

  it('is another matter when something else keeps it from its work', () => {
    const card = new Card();
    watch(card, 1, 3, [work(5, 0.2), work(8, 0.5)]);
    expect(card.isHeldUp).toBe(false);
    // another program is using it
    card.saw(work(8, 0.5), 30, ROOM);
    expect(card.isHeldUp).toBe(true);
    expect(card.needs(work(5, 0.2))).toBeGreaterThan(ROOM);
    // and now it is not, or only for a moment
    card.saw(work(5, 0.2), 14);
    expect(card.isBetter).toBe(false);
    card.saw(work(5, 0.2), 5.6);
    expect(card.isBetter).toBe(true);
    expect(card.needs(work(8, 0.5))).toBeGreaterThan(ROOM);
    card.relent();
    expect(card.isHeldUp).toBe(false);
    expect(card.needs(work(8, 0.5))).toBeLessThan(ROOM);
  });

  it('can be written down, and nothing is made of anything else', () => {
    const card = new Card();
    watch(card, 2, 1, [work(5, 0.2), work(9, 0.9), work(12, 0.2)]);
    const again = Card.from(String(card))!;
    expect(String(again)).toBe(String(card));
    expect(again.knows).toBe('all');
    expect(again.needs(work(7, 0.7)) / card.needs(work(7, 0.7))).toBeCloseTo(1, 2);
    // the versions before wrote down one number
    for (const text of [null, '', '7.9', '0.9', '0.9, ', '0.9, 5 0.2', '0.9, 5 x 3', 'x, 5.00 0.20 8.00', '0.9, 5.00 0.20 0.00', '0.9, 5.00 0.20 8.00, 0 0 0']) expect(Card.from(text), `${text}`).toBeNull();
    expect(Card.from('0.90, 5.00 0.20 8.00')?.knows).toBe('least');
  });
});
