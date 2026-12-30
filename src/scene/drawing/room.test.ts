import { describe, expect, it } from 'vitest';
import { type Place, Room, closely } from './room';

const overlap = (a: Place, b: Place): boolean => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

describe('room on a sheet', () => {
  it('keeps things inside the sheet and apart from each other', () => {
    const room = new Room(2048, 1024);
    const places: Place[] = [];
    let seed = 5;
    const size = (most: number): number => {
      seed = (seed * 16807) % 2147483647;
      return 1 + (seed % most);
    };
    for (;;) {
      const place = room.take(size(600), size(200));
      if (!place) break;
      places.push(place);
    }
    expect(places.length).toBeGreaterThan(40);
    for (const { x, y, width, height } of places) {
      expect(x >= 0 && x + width <= 2048 && y >= 0 && y + height <= 1024).toBe(true);
    }
    for (const [i, a] of places.entries()) for (const b of places.slice(0, i)) expect(overlap(a, b)).toBe(false);
  });

  it('starts at the top, and goes on beside what is there', () => {
    const room = new Room(100, 100);
    expect(room.take(60, 30)).toMatchObject({ x: 0, y: 0 });
    expect(room.take(40, 10)).toMatchObject({ x: 60, y: 0 });
    expect(room.take(40, 20)).toMatchObject({ x: 60, y: 10 });
    expect(room.take(100, 70)).toMatchObject({ x: 0, y: 30 });
    expect(room.take(1, 1)).toBeNull();
  });

  it('has none for what is larger than the sheet', () => {
    expect(new Room(100, 100).take(101, 10)).toBeNull();
    expect(new Room(100, 100).take(10, 101)).toBeNull();
  });
});

describe('a sheet for a number of things', () => {
  /** The drawings on a few cars: two sides, two ends, plates and signs. */
  const CARS: [number, number][][] = [
    [[2092, 440], [2092, 440], [279, 372], [279, 372], [420, 96], [96, 33]],
    [[1886, 230], [1886, 230]],
    [[2366, 836], [2366, 836], [310, 420], [310, 420], [500, 44], [500, 44], [160, 64], [160, 64], [96, 33], [96, 33]],
    [[533, 172]],
  ];

  it('has room for all of them, each in its own place', () => {
    for (const sizes of CARS) {
      const { width, height, places } = closely(sizes);
      expect(places).toHaveLength(sizes.length);
      for (const [i, place] of places.entries()) {
        expect([place.width, place.height]).toEqual(sizes[i]);
        expect(place.x >= 0 && place.x + place.width <= width && place.y >= 0 && place.y + place.height <= height).toBe(true);
        for (const other of places.slice(0, i)) expect(overlap(place, other)).toBe(false);
      }
    }
  });

  it('leaves hardly any of it empty', () => {
    for (const sizes of CARS) {
      const { width, height } = closely(sizes);
      const covered = sizes.reduce((sum, [w, h]) => sum + w * h, 0);
      expect(covered / (width * height)).toBeGreaterThan(0.9);
    }
  });
});
