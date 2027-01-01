/** A corner of a part of a face: how much there is in it of each of the corners of the whole, and where on the picture it is. */
export interface Share {
  of: readonly [a: number, b: number, c: number];
  u: number;
  v: number;
}

/** So far beyond its edge is still on the picture. */
const EDGE = 2e-3;
/** A face with more pictures side by side on it than this gets the colour of them all instead. */
const MOST = 80;

const between = (a: Share, b: Share, t: number): Share => ({
  of: [0, 1, 2].map((k) => a.of[k] + t * (b.of[k] - a.of[k])) as [number, number, number],
  u: a.u + t * (b.u - a.u),
  v: a.v + t * (b.v - a.v),
});

/** What there is of a flat shape on one side of a line. */
function cut(shape: Share[], beyond: (corner: Share) => number): Share[] {
  return shape.flatMap((a, i) => {
    const b = shape[(i + 1) % shape.length];
    const [from, to] = [beyond(a), beyond(b)];
    return [...(from >= 0 ? [a] : []), ...(from < 0 !== to < 0 && from !== to ? [between(a, b, from / (from - to))] : [])];
  });
}

const lie = (v: number): number => Math.min(Math.max(v, 0), 1);

/**
 * The parts of a face on which a picture comes again and again, as windows do
 * along a coach: each of them has no more than one of these on it, and is
 * there as faces. Null if there are too many.
 */
export function tiled(uvs: readonly [number, number][]): Share[][] | null {
  const whole = uvs.map(([u, v], i): Share => ({ of: [Number(i === 0), Number(i === 1), Number(i === 2)], u, v }));
  const [us, vs] = [uvs.map(([u]) => u), uvs.map(([, v]) => v)];
  const range = (values: number[]): [number, number] => {
    const from = Math.floor(Math.min(...values) + EDGE);
    return [from, Math.max(Math.ceil(Math.max(...values) - EDGE), from + 1)];
  };
  const [[left, right], [top, bottom]] = [range(us), range(vs)];
  if (!((right - left) * (bottom - top) <= MOST)) return null;
  const parts: Share[][] = [];
  for (let i = left; i < right; i++) {
    const column = right - left === 1 ? whole : cut(cut(whole, ({ u }) => u - i), ({ u }) => i + 1 - u);
    for (let j = top; j < bottom; j++) {
      const shape = bottom - top === 1 ? column : cut(cut(column, ({ v }) => v - j), ({ v }) => j + 1 - v);
      const own = shape.map(({ of, u, v }): Share => ({ of, u: lie(u - i), v: lie(v - j) }));
      for (let k = 1; k + 1 < own.length; k++) parts.push([own[0], own[k], own[k + 1]]);
    }
  }
  return parts;
}
