import { keyOf, tileAt } from './field';

const NOTHING: readonly never[] = [];

/** Things by the tiles of the ground that they have to do with. */
export class Cells<T> {
  private readonly lists = new Map<number, T[]>();

  /** It has to do with all that is no further than so many millimetres from a spot, to either side. */
  add(thing: T, x: number, y: number, far: number): void {
    for (let column = tileAt(x - far); column <= tileAt(x + far); column++) {
      for (let row = tileAt(y - far); row <= tileAt(y + far); row++) {
        const key = keyOf(column, row);
        const list = this.lists.get(key);
        if (list) list.push(thing);
        else this.lists.set(key, [thing]);
      }
    }
  }

  in(key: number): readonly T[] {
    return this.lists.get(key) ?? NOTHING;
  }

  at(x: number, y: number): readonly T[] {
    return this.in(keyOf(tileAt(x), tileAt(y)));
  }

  keys(): Iterable<number> {
    return this.lists.keys();
  }
}
