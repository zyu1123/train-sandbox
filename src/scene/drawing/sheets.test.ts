import type * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { Sheet, sheets } from './sheets';

/** A graphics card that does not mind what is drawn on it. */
const gl = { setRenderTarget: () => {}, render: () => {} } as unknown as THREE.WebGLRenderer;
const canvas = (width = 1600, height = 640): HTMLCanvasElement => ({ width, height }) as HTMLCanvasElement;

const made: Sheet[] = [];
/** One with twelve pixels to a millimetre, and how often it has been drawn again. */
function sheet(width?: number, height?: number): { one: Sheet; times: () => number } {
  const one = new Sheet(canvas(width, height), 12);
  let times = 0;
  one.comesFrom(() => (times++, canvas(width, height)));
  made.push(one);
  return { one, times: () => times };
}

/** How many pixels wide what is shown at the moment is. */
const width = ({ material }: Sheet): number => {
  const { image } = material.uniforms.uSheet.value as THREE.Texture<{ width: number }>;
  return image.width;
};

/** A picture in which each of these is seen from where a pixel takes in so many millimetres. */
function picture(...seen: [Sheet, number][]): void {
  sheets.draw();
  sheets.settle(gl);
  for (const [one, speck] of seen) one.seen(speck);
}

afterEach(() => {
  for (const one of made.splice(0)) one.dispose();
  sheets.finest = 1;
  sheets.onWanted = null;
});

describe('the drawings on a model', () => {
  it('stay in a small copy, unless somebody is near', () => {
    const { one, times } = sheet();
    expect(width(one)).toBe(1600);
    picture([one, 1]);
    picture([one, 1]);
    expect(width(one)).toBe(400);
    expect(one.bytes).toBeCloseTo((400 * 160 * 4 * 4) / 3, 3);

    let asked = 0;
    sheets.onWanted = () => asked++;
    picture([one, 0.3]);
    picture([one, 0.3]);
    expect([asked, times()]).toEqual([0, 0]); // no more than a little stretched
    picture([one, 0.1]);
    expect([asked, times(), width(one)]).toEqual([1, 0, 400]); // not in the middle of a picture
    picture([one, 0.1]);
    expect([times(), width(one)]).toEqual([1, 1600]);
    for (let i = 0; i < 5; i++) picture([one, 0.1]);
    expect([asked, times(), width(one)]).toEqual([1, 1, 1600]);
  });

  it('are not drawn again for somebody who has gone', () => {
    const { one, times } = sheet();
    picture([one, 1]);
    picture([one, 0.1]);
    sheets.settle(gl); // a picture without it
    expect(sheets.draw()).toBe(false);
    expect([times(), sheets.wanted]).toEqual([0, false]);
  });

  it('are there for the nearest of all that they are on, however far off the others are', () => {
    const { one, times } = sheet();
    picture([one, 1]);
    picture([one, 0.1], [one, 5]);
    picture([one, 5], [one, 0.1]);
    expect([times(), width(one)]).toEqual([1, 1600]);
  });

  it('come one by one, the nearest first', () => {
    const [a, b] = [sheet(), sheet()];
    const both = (): void => picture([a.one, 0.2], [b.one, 0.1]);
    picture([a.one, 1], [b.one, 1]);
    both();
    both();
    expect([a.times(), b.times()]).toEqual([0, 1]);
    both();
    expect([a.times(), b.times()]).toEqual([1, 1]);
  });

  it('are never more than half as large where memory is short', () => {
    const { one, times } = sheet();
    picture([one, 0.1]);
    picture([one, 0.1]);
    expect(width(one)).toBe(1600);
    sheets.finest = 2;
    picture([one, 0.1]);
    expect([times(), width(one)]).toEqual([0, 800]);
    // half of it is enough for some way off, but not for as near as this
    sheets.finest = 1;
    picture([one, 0.2]);
    picture([one, 0.2]);
    expect([times(), width(one)]).toEqual([0, 800]);
    picture([one, 0.1]);
    picture([one, 0.1]);
    expect([times(), width(one)]).toEqual([1, 1600]);
  });

  it('stay for a while where somebody has been, but only so many of them', () => {
    const many = Array.from({ length: 12 }, () => sheet(2048, 512).one); // nearly six megabytes each
    const shown = (): number => many.filter((one) => width(one) === 2048).length;
    for (const one of many) one.seen(0.1);
    picture(...many.map((one): [Sheet, number] => [one, 0.1]));
    expect(shown()).toBe(12); // all of them, for as long as they are needed
    for (let i = 0; i < 2; i++) picture(...many.map((one): [Sheet, number] => [one, 2]));
    expect(shown()).toBe(5);
  });

  it('are left alone if nobody can draw them again', () => {
    const one = new Sheet(canvas(), 12);
    made.push(one);
    for (let i = 0; i < 3; i++) picture([one, 3]);
    expect(width(one)).toBe(1600);
  });
});
