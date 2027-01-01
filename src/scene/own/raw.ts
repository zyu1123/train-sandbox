import { Simpler } from '../../core/own/simpler';
import { type Soup, AS_IT_IS, boundsOf, facesIn, moved, welded } from '../../core/own/soup';
import type { KeptSheet } from '../../core/own/model';
import type { Axis } from '../../core/own/upright';
import { t } from '../../lang';
import { laid } from './atlas';
import { flatten } from './flatten';
import { Unreadable, read } from './read';
import { dipInto, hexOf, keptSheet } from './solid';

/** A model as somebody has brought it along: all that is in its file, but with no more faces than the table can bear. It still lies as it does in there. */
export interface Raw {
  /** From one end of it to the other it is `LONG`, whatever it is in the file. */
  soup: Soup;
  /** What is drawn on it. Its density is that for a model as large as the soup. */
  sheet: KeptSheet | null;
  /** The axis that points up in files of this kind: always, or only as a rule. */
  up: Axis;
  isSure: boolean;
  /** Nobody has given it any colours. */
  isPlain: boolean;
  /** The colour that there is the most of on it. */
  colour: string;
  /** How long it is in the units of its file, and how many faces there are in there. */
  longest: number;
  faces: number;
}

/** So long is what has been read, at its longest. */
const LONG = 100;
/** Corners no further from each other than this are at one place. */
const NEAR = 0.002;
/** With more faces than this nobody can work on it here. */
const TOO_MANY = 3_000_000;

/** What is being done just now, for whoever is waiting. */
export type Tell = (what: string) => void;
/** Let the page draw what has been said before the next piece of work. */
const pause = (): Promise<void> => new Promise((done) => setTimeout(done, 20));

/** How many pixels of the sheet there are to a millimetre of what they are drawn on. */
function densityOf({ position, uv, order }: Soup, { width, height }: { width: number; height: number }): number {
  let [pixels, area] = [0, 0];
  for (let i = 0; i < order.length; i += 3) {
    const [a, b, c] = [order[i], order[i + 1], order[i + 2]];
    if (uv![2 * a] < 0) continue;
    const across = (list: ArrayLike<number>, each: number, p: number, q: number): number =>
      (list[each * b + p] - list[each * a + p]) * (list[each * c + q] - list[each * a + q]) - (list[each * b + q] - list[each * a + q]) * (list[each * c + p] - list[each * a + p]);
    pixels += Math.abs(across(uv!, 2, 0, 1)) * width * height;
    area += Math.hypot(across(position, 3, 0, 1), across(position, 3, 1, 2), across(position, 3, 2, 0));
  }
  return Math.sqrt(pixels / (area || 1)) || 1;
}

/** Colours that agree in so many of their bits are taken for one. */
const ALIKE = 0xf0;
/** So high above the rails the sides of a vehicle begin. */
const SIDES = 8;
/** What there is the most of on a model, as somebody sees it who does not look at it closely, or on the `sides` of a vehicle that stands on the rails. */
export function colourOf({ position, paint, uv, order }: Soup, sheet: KeptSheet | null, sides = false): string {
  const seen = new Map<number, [area: number, r: number, g: number, b: number]>();
  const dip = sheet && dipInto(sheet);
  for (let i = 0; i < order.length; i += 3) {
    const [a, b, c] = [order[i], order[i + 1], order[i + 2]];
    const [u, v] = [[0, 1, 2].map((k) => position[3 * b + k] - position[3 * a + k]), [0, 1, 2].map((k) => position[3 * c + k] - position[3 * a + k])];
    const across = u[0] * v[1] - u[1] * v[0];
    const area = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], across);
    if (sides && (Math.abs(across) < 0.7 * area || Math.min(position[3 * a + 1], position[3 * b + 1], position[3 * c + 1]) < SIDES)) continue;
    const drawn = uv && dip && uv[2 * a] >= 0 ? dip((uv[2 * a] + uv[2 * b] + uv[2 * c]) / 3, (uv[2 * a + 1] + uv[2 * b + 1] + uv[2 * c + 1]) / 3) : [255, 255, 255];
    const colour = drawn.map((part, k) => (part * paint[4 * a + k]) / 255);
    const key = colour.reduce((sum, part) => sum * 256 + (part & ALIKE), 0);
    const sum = seen.get(key) ?? [0, 0, 0, 0];
    seen.set(key, sum);
    sum[0] += area;
    colour.forEach((part, k) => (sum[k + 1] += area * part));
  }
  if (sides && !seen.size) return colourOf({ position, paint, uv, order } as Soup, sheet);
  const [area, ...most] = [...seen.values()].sort((a, b) => b[0] - a[0])[0];
  return hexOf(most.map((part) => part / (area || 1)));
}

/** Read a model, and take away what is too much of it. `most` faces are left. */
export async function bring(files: readonly File[], most: number, tell: Tell): Promise<Raw> {
  tell(t('正在读文件…'));
  const { model, up, isSure } = await read(files);
  await pause();
  const flat = flatten(model);
  const faces = facesIn(flat.soup);
  if (!faces) throw new Unreadable(t('这个文件里没有能看见的面'));
  if (faces > TOO_MANY) throw new Unreadable(t('这个模型有 {n} 万个面，太多了。请先在建模软件里减一减', { n: Math.round(faces / 10_000) }));
  tell(t('正在整理贴图…'));
  await pause();
  const { soup: own, sheet: canvas } = laid(flat);
  const { min, max } = boundsOf(own);
  const longest = Math.max(...max.map((far, k) => far - min[k]));
  if (!(longest > 0)) throw new Unreadable(t('这个文件里没有能看见的面'));
  let soup = welded(moved(own, AS_IT_IS, LONG / longest));
  if (facesIn(soup) > most) {
    await pause();
    const simpler = new Simpler(soup, NEAR);
    for (const left of simpler.shrink(Infinity, most)) {
      tell(t('正在减面，还有 {n} 个…', { n: left }));
      await pause();
    }
    soup = welded({ ...simpler.all, order: simpler.order });
  }
  const sheet = canvas && (await keptSheet(canvas, densityOf(soup, canvas)));
  return { soup, sheet, up, isSure, isPlain: flat.isPlain, colour: colourOf(soup, sheet), longest, faces };
}
