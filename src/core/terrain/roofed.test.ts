import { expect, it } from 'vitest';
import { type Roof, VAULT, isRoofed } from './roofed';

it('is dry in a tunnel, and nowhere beside it, above it or in front of it', () => {
  const roofs: Roof[] = [{ from: [0, 0], to: [100, 0], z: 10, half: 15 } as unknown as Roof];
  expect(isRoofed(roofs, 50, 5, 20)).toBe(true);
  expect(isRoofed(roofs, 50, 30, 20)).toBe(false);
  expect(isRoofed(roofs, -20, 0, 20)).toBe(false);
  expect(isRoofed(roofs, 50, 0, 10 + VAULT + 5)).toBe(false);
});
