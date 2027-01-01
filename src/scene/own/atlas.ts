import type { Soup } from '../../core/own/soup';
import { type Share, tiled } from '../../core/own/tiles';
import { pack } from '../drawing/build';
import type { Flat, Picture } from './flatten';

/**
 * Everything that is drawn on a thing of ours is on one sheet, and only once.
 * On models from elsewhere there are any number of pictures, of which often
 * no more than a corner is used, or which are there again and again. Where
 * there is only one colour of a picture on a face, the face is painted in it,
 * and needs no picture any more.
 */

/** So many pixels there may be on the sheet, */
const MOST = 2048 * 2048;
/** and so many along either of its sides, with the margins. */
const LONGEST = 4000;
/** No picture is looked at more closely than this. */
const FINE = 2048;
/** Colours that are no further from each other than this are the same to anybody. */
const SAME = 12;
/** Where a picture is this much see-through there is nothing. */
const CLEAR = 110;

/** The pixels of a picture. */
interface Print {
  width: number;
  height: number;
  data: Uint8ClampedArray;
  canvas: HTMLCanvasElement;
}

function printed({ image }: Picture): Print {
  const by = Math.min(1, FINE / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [Math.max(Math.round(image.width * by), 1), Math.max(Math.round(image.height * by), 1)];
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const data = (image as unknown as { data?: ArrayLike<number> }).data;
  if (data && !('getContext' in image)) {
    // some loaders unpack pictures by themselves
    const own = document.createElement('canvas');
    [own.width, own.height] = [image.width, image.height];
    own.getContext('2d')!.putImageData(new ImageData(Uint8ClampedArray.from(data), image.width, image.height), 0, 0);
    ctx.drawImage(own, 0, 0, canvas.width, canvas.height);
  } else ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return { width: canvas.width, height: canvas.height, data: ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas };
}

type Colour = [r: number, g: number, b: number, a: number];

function pixel({ width, height, data }: Print, u: number, v: number): Colour {
  const [x, y] = [Math.min(Math.floor(u * width), width - 1), Math.min(Math.floor(v * height), height - 1)];
  const at = 4 * (Math.max(y, 0) * width + Math.max(x, 0));
  return [data[at], data[at + 1], data[at + 2], data[at + 3]];
}

/** Places all over a triangle, as parts of its corners. */
const SPOTS: readonly (readonly [number, number, number])[] = (() => {
  const steps = 7;
  const spots: [number, number, number][] = [];
  for (let i = 0; i < steps; i++) for (let j = 0; j < steps - i; j++) spots.push([i, j, steps - 1 - i - j].map((n) => (n + 1 / 3) / steps) as [number, number, number]);
  return spots;
})();

/** The colour of all of a triangle, if it is one: the mean of it, and whether it is the same everywhere. */
function colourOf(print: Print, corners: readonly Pick<Share, 'u' | 'v'>[]): { mean: Colour; isOne: boolean } {
  const sum: Colour = [0, 0, 0, 0];
  const [low, high] = [[255, 255, 255, 255], [0, 0, 0, 0]];
  for (const [a, b, c] of SPOTS) {
    const colour = pixel(print, a * corners[0].u + b * corners[1].u + c * corners[2].u, a * corners[0].v + b * corners[1].v + c * corners[2].v);
    colour.forEach((part, k) => {
      sum[k] += part / SPOTS.length;
      low[k] = Math.min(low[k], part);
      high[k] = Math.max(high[k], part);
    });
  }
  return { mean: sum, isOne: high.every((part, k) => part - low[k] <= SAME) };
}

/** What a picture looks like as a whole. */
function meanOf({ data }: Print): Colour {
  const sum: Colour = [0, 0, 0, 0];
  const step = 4 * Math.max(Math.floor(data.length / 4 / 4000), 1);
  let count = 0;
  for (let i = 0; i < data.length; i += step, count++) for (let k = 0; k < 4; k++) sum[k] += data[i + k];
  return sum.map((part) => part / count) as Colour;
}

/** The model with all that is drawn on it on one sheet. */
export interface Laid {
  soup: Soup;
  sheet: HTMLCanvasElement | null;
}

export function laid({ soup, pictures, of }: Flat): Laid {
  if (!of.some((picture) => picture >= 0)) return { soup: { ...soup, uv: null }, sheet: null };
  const prints = pictures.map(printed);
  const means = prints.map(meanOf);
  const [position, normal, paint, uv, order]: number[][] = [[], [], [], [], []];
  /** Which picture each of the new corners has, or -1. */
  const from: number[] = [];
  /** What part of each picture is needed. */
  const used = prints.map(() => ({ left: 1, top: 1, right: 0, bottom: 0 }));

  const put = (corners: readonly number[], share: Share, picture: number, tint?: Colour): void => {
    const mix = (list: ArrayLike<number>, each: number, k: number): number => share.of.reduce((sum, part, i) => sum + (part ? part * list[each * corners[i] + k] : 0), 0);
    order.push(position.length / 3);
    position.push(mix(soup.position, 3, 0), mix(soup.position, 3, 1), mix(soup.position, 3, 2));
    const facing = [0, 1, 2].map((k) => mix(soup.normal, 3, k));
    const long = Math.hypot(...facing) || 1;
    normal.push(...facing.map((part) => part / long));
    for (let k = 0; k < 3; k++) paint.push(tint ? (soup.paint[4 * corners[0] + k] * tint[k]) / 255 : soup.paint[4 * corners[0] + k]);
    paint.push(soup.paint[4 * corners[0] + 3]);
    uv.push(share.u, share.v);
    from.push(picture);
  };
  const plain: Share[] = [{ of: [1, 0, 0], u: -1, v: -1 }, { of: [0, 1, 0], u: -1, v: -1 }, { of: [0, 0, 1], u: -1, v: -1 }];

  of.forEach((picture, face) => {
    const corners = [0, 1, 2].map((k) => soup.order[3 * face + k]);
    if (picture < 0) {
      for (const share of plain) put(corners, share, -1);
      return;
    }
    const print = prints[picture];
    const parts = tiled(corners.map((corner) => [soup.uv![2 * corner], soup.uv![2 * corner + 1]]));
    if (!parts) {
      for (const share of plain) put(corners, share, -1, means[picture]);
      return;
    }
    const looks = parts.map((part) => colourOf(print, part));
    if (looks.every(({ mean }) => mean[3] < CLEAR && mean[3] < 255) && looks.every(({ isOne }) => isOne)) return;
    // one colour all over it, however often the picture is there
    if (looks.every(({ isOne, mean }) => isOne && mean.every((part, k) => Math.abs(part - looks[0].mean[k]) <= SAME))) {
      for (const share of plain) put(corners, share, -1, looks[0].mean);
      return;
    }
    parts.forEach((part, i) => {
      if (looks[i].isOne) {
        if (looks[i].mean[3] >= CLEAR) for (const { of: own } of part) put(corners, { of: own, u: -1, v: -1 }, -1, looks[i].mean);
        return;
      }
      const area = used[picture];
      for (const share of part) {
        area.left = Math.min(area.left, share.u);
        area.right = Math.max(area.right, share.u);
        area.top = Math.min(area.top, share.v);
        area.bottom = Math.max(area.bottom, share.v);
        put(corners, share, picture);
      }
    });
  });

  const areas = used.map(({ left, top, right, bottom }, i) => {
    if (right <= left || bottom <= top) return null;
    const { width, height } = prints[i];
    const [x, y] = [Math.max(Math.floor(left * width) - 1, 0), Math.max(Math.floor(top * height) - 1, 0)];
    return { x, y, width: Math.min(Math.ceil(right * width) + 1, width) - x, height: Math.min(Math.ceil(bottom * height) + 1, height) - y };
  });
  const all = areas.reduce((sum, area) => sum + (area ? area.width * area.height : 0), 0);
  const longest = Math.max(...areas.map((area) => (area ? Math.max(area.width, area.height) : 0)));
  const by = Math.min(1, Math.sqrt((0.86 * MOST) / (all || 1)), LONGEST / (longest || 1));
  const drawings = areas.map((area, i) => {
    if (!area) return null;
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [Math.max(Math.round(area.width * by), 1), Math.max(Math.round(area.height * by), 1)];
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(prints[i].canvas, area.x, area.y, area.width, area.height, 0, 0, canvas.width, canvas.height);
    return canvas;
  });
  const there = drawings.filter((drawing) => !!drawing);
  const made: Soup = { position: Float32Array.from(position), normal: Float32Array.from(normal), paint: Uint8Array.from(paint, Math.round), uv: null, order: Uint32Array.from(order) };
  if (!there.length) return { soup: made, sheet: null };

  const { canvas, at } = pack(there);
  const spots = new Float32Array(uv.length).fill(-1);
  from.forEach((picture, corner) => {
    if (picture < 0) return;
    const [area, drawing, { width, height }] = [areas[picture]!, drawings[picture]!, prints[picture]];
    const [u, v, du, dv] = at.get(drawing)!;
    spots[2 * corner] = u + ((uv[2 * corner] * width - area.x) / area.width) * du;
    spots[2 * corner + 1] = v + (1 - (uv[2 * corner + 1] * height - area.y) / area.height) * dv;
  });
  for (const drawing of [...there, ...prints.map((print) => print.canvas)]) drawing.width = drawing.height = 0;
  return { soup: { ...made, uv: spots }, sheet: canvas };
}
