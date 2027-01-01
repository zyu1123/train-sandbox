import { describe, expect, it } from 'vitest';
import { besideCourse, courseOf, onCourse } from './course';

const round = (count: number, r: number, part = 1) => Array.from({ length: count }, (_, i) => ({ x: r * Math.cos((2 * Math.PI * part * i) / (count - 1)), y: r * Math.sin((2 * Math.PI * part * i) / (count - 1)) }));

describe('the course of a road', () => {
  it('is straight between two spots, and through any that lie on a line', () => {
    const { len, tightest, count } = courseOf([{ x: 0, y: 0 }, { x: 60, y: 80 }]);
    expect(len).toBeCloseTo(100);
    expect(tightest).toBe(Infinity);
    expect(count).toBe(4);
    expect(courseOf([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 200, y: 0 }]).len).toBeCloseTo(200);
  });

  it('is a circle if its spots lie on one', () => {
    for (const count of [4, 5, 9]) {
      const { x, y, tightest, len } = courseOf(round(count, 100, 0.75));
      x.forEach((_, i) => expect(Math.abs(Math.hypot(x[i], y[i]) - 100), `${count} ${i}`).toBeLessThan(count > 4 ? 0.2 : 1.5));
      expect(Math.abs(len - 1.5 * Math.PI * 100)).toBeLessThan(5);
      expect(tightest).toBeGreaterThan(80);
    }
  });

  it('leads through all its spots, and sets out the way it has to', () => {
    const spots = [{ x: 0, y: 0, h: Math.PI / 2 }, { x: 100, y: 100 }, { x: 260, y: 40 }, { x: 300, y: 200 }];
    const course = courseOf(spots);
    for (const { x, y } of spots) expect(besideCourse(course, x, y).dist).toBeLessThan(1e-6);
    expect(course.h[0]).toBe(Math.PI / 2);
    // to the first spot it goes round in a quarter of a circle, more or less
    expect(Math.abs(Math.hypot(course.x[8] - 100, course.y[8]) - 100)).toBeLessThan(6);
  });

  it('knows which spot of it is nearest, on which side, and what lies past its ends', () => {
    const course = courseOf([{ x: 0, y: 0 }, { x: 100, y: 0 }]);
    expect(besideCourse(course, 40, 7)).toMatchObject({ s: 40, dist: 7, aside: 7, past: 0 });
    expect(besideCourse(course, 40, -7)).toMatchObject({ aside: -7 });
    expect(besideCourse(course, 103, 4)).toMatchObject({ s: 100, dist: 5, past: 3 });
    expect(besideCourse(course, -3, 4)).toMatchObject({ s: 0, dist: 5, past: 3 });
    expect(onCourse(course, 25)).toEqual({ x: 25, y: 0, h: 0 });
    expect(onCourse(course, 999).x).toBeCloseTo(100);
  });
});
