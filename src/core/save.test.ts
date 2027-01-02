import { describe, expect, it } from 'vitest';
import { BOARD } from './board';
import { SAMPLES } from './samples';
import { LONGEST_NAME, type SaveData, fileNameOf, parseFile, parseSave, serializeFile, serializeSave, tidyName } from './save';
import { keyOf, tileOf } from './terrain/field';

/** A hill of 20 mm at one corner of a tile, and a hole of 5 mm. */
const near = new Map([[keyOf(-2, 1), tileOf(Int16Array.from({ length: 256 }, (_, i) => (i === 40 ? 20 * 64 : i === 90 ? -5 * 64 : 0)))!]]);

describe('saving', () => {
  const { layout } = SAMPLES[0].build();

  it('reads back what it wrote', () => {
    const signal = { id: 'g1', kind: 'signal', pose: { x: 0, y: -261.5, z: 0, h: Math.PI }, variant: 0.5 };
    const data = {
      board: { west: -900, east: 1500, south: -450, north: 450 },
      pieces: layout.pieces,
      scenery: [...layout.scenery, signal],
      switches: { s1: 1 },
      held: ['g1'],
      trains: [
        { id: 1, route: [{ piece: 's13', path: 0, dir: 1 as const }], front: 150, direction: 1 as const, spec: { type: '103', livery: 'yamanote', cars: 4 } },
        { id: 4, route: [{ piece: 's3', path: 0, dir: -1 as const }], front: 250, direction: -1 as const, spec: { type: 'df4b', livery: 'green', cars: 3, load: ['tank', 'army-tank'], double: true as const } },
        { id: 5, route: [{ piece: 's5', path: 0, dir: 1 as const }], front: 20, direction: 1 as const, spec: { type: 'e5', livery: 'hayabusa', cars: 10, behind: { type: 'e6', livery: 'komachi', cars: 7 } } },
      ],
      chosen: 4,
      boxed: { type: 'd51', livery: 'blue', cars: 6 },
    };
    expect(parseSave(serializeSave(data))).toEqual(data);
    expect(parseSave(serializeSave({ ...data, terrain: near }))).toEqual({ ...data, terrain: near });
  });

  it('can still be read by the versions before, as long as there is nothing on it that they do not know', () => {
    const data: SaveData = { ...layout, switches: {}, held: [], trains: [], chosen: null, boxed: { type: 'd51', livery: 'blue', cars: 6 } };
    expect(JSON.parse(serializeSave(data)).version).toBe(5);
    expect(JSON.parse(serializeSave({ ...data, terrain: near })).version).toBe(6);
    // and one of that version has none
    expect(parseSave(serializeSave(data))).not.toHaveProperty('terrain');
    const at = { x: 0, y: 900, z: 0, h: 0 };
    const versionWith = (def: string): number => JSON.parse(serializeSave({ ...data, pieces: [...data.pieces, { id: 'new', def, pose: at }] })).version;
    expect(['S280^10', 'C317-45-PC', 'HS280', 'E70-PC', 'TN280'].map(versionWith)).toEqual([5, 5, 5, 5, 5]);
    expect(['KS248', 'KS62J', 'S280-WP', 'V70', 'V70~81.5', 'OS123', 'AP140', 'TT160', 'ES160', 'E40-WP'].map(versionWith)).toEqual(Array(10).fill(7));
    const standing = (kind: string): number => JSON.parse(serializeSave({ ...data, scenery: [...data.scenery, { id: 'new', kind, pose: at, variant: 0.5 }] })).version;
    expect(['platform', 'platform-roof-cn', 'station', 'tree'].map(standing)).toEqual([5, 5, 5, 5]);
    expect(['platform-stairs', 'platform-wood-cn', 'platform^55', 'island', 'island-roof~50-cn'].map(standing)).toEqual([7, 7, 7, 7, 7]);
  });

  it('keeps trains that somebody has put together, which no version before can read', () => {
    const at = (piece: string) => ({ route: [{ piece, path: 0, dir: 1 as const }], front: 100, direction: 1 as const });
    const data: SaveData = {
      ...layout, switches: {}, held: [], chosen: 1, boxed: { type: 'd51', livery: 'blue', cars: 6 },
      trains: [
        { id: 1, ...at('s3'), spec: { type: 'd51', livery: 'brown', cars: 3, row: ['ef210/yo', '<d51:brown/engine+tender'] } },
        { id: 101, ...at('s5'), spec: { type: 'ef210', livery: 'momotaro', cars: 1, row: ['ef210/hoki'] } },
      ],
    };
    expect(JSON.parse(serializeSave(data)).version).toBe(8);
    expect(parseSave(serializeSave(data))).toEqual(data);
    // whatever is in there that is no name is left out
    const odd = JSON.parse(serializeSave(data));
    odd.trains[1].spec.row = [7, 'ef210/hoki', null];
    expect(parseSave(JSON.stringify(odd))!.trains[1].spec.row).toEqual(['ef210/hoki']);
  });

  it('has the usual table where none was written down, or none that there can be', () => {
    const board = (saved: unknown) => parseSave(JSON.stringify({ version: 4, pieces: [], board: saved }))?.board;
    expect(board({ west: -300, east: 300, south: -200, north: 250 })).toEqual({ west: -300, east: 300, south: -200, north: 250 });
    for (const odd of [undefined, 'large', { west: -300, east: 300 }, { west: 0, east: 90, south: 0, north: 400 }, { west: 0, east: 9000, south: 0, north: 400 }, { west: 1e8, east: 1e8 + 900, south: 0, north: 400 }]) {
      expect(board(odd)).toEqual(BOARD);
    }
  });

  it('still reads a table with the one train there could be before', () => {
    const route = [{ piece: 's13', path: 0, dir: 1 }];
    const spec = { type: '115', livery: 'shonan', cars: 3 };
    const text = (train: unknown) => JSON.stringify({ version: 2, pieces: layout.pieces, scenery: [], switches: {}, train, trainSpec: spec });
    expect(parseSave(text({ route, front: 150 }))).toMatchObject({
      trains: [{ id: 1, route, front: 150, direction: 1, spec }],
      chosen: 1,
      boxed: spec,
    });
    // it was in its box
    expect(parseSave(text(null))).toMatchObject({ trains: [], chosen: null, boxed: spec });
  });

  it('takes nothing but names for the wagons of a train', () => {
    const boxed = (load: unknown) => parseSave(JSON.stringify({ version: 5, pieces: [], boxed: { type: 'df4b', livery: 'green', cars: 3, load } }))?.boxed;
    expect(boxed(['tank', 7, null, 'boxcar'])?.load).toEqual(['tank', 'boxcar']);
    expect(boxed(Array.from({ length: 5000 }, () => 'tank'))?.load).toHaveLength(200);
    for (const odd of [undefined, null, 'tank', { length: 3 }]) expect(boxed(odd)).toEqual({ type: 'df4b', livery: 'green', cars: 3 });
  });

  it('takes nothing but a train for what is coupled to one', () => {
    const boxed = (more: object) => parseSave(JSON.stringify({ version: 5, pieces: [], boxed: { type: 'e5', livery: 'hayabusa', cars: 10, ...more } }))?.boxed;
    expect(boxed({ behind: { type: 'e6', livery: 7, cars: 'all', behind: { type: 'e5' } } })?.behind).toEqual({ type: 'e6', livery: '', cars: 0 });
    for (const odd of [{ behind: 'e6' }, { behind: null }, { behind: ['e6'] }, { double: 1 }, { double: 'yes' }]) expect(boxed(odd)).toEqual({ type: 'e5', livery: 'hayabusa', cars: 10 });
  });

  it('still reads a layout saved before there was scenery', () => {
    const old = JSON.stringify({ version: 1, pieces: layout.pieces, switches: {}, train: null });
    const read = parseSave(old);
    expect(read?.pieces).toHaveLength(21);
    expect(read?.scenery).toEqual([]);
  });

  it('refuses text that is not a layout', () => {
    expect(parseSave('')).toBeNull();
    expect(parseSave('{"version":1}')).toBeNull();
    expect(parseSave('{"version":9,"pieces":[]}')).toBeNull();
    expect(parseSave('{"version":2,"pieces":[{"id":"a","def":"S999","pose":{"x":0,"y":0,"z":0,"h":0}}]}')).toBeNull();
    expect(parseSave('{"version":2,"pieces":[{"id":"a","def":"S280","pose":{"x":0,"y":null,"z":0,"h":0}}]}')).toBeNull();
  });

  it('keeps the track when only the extras are damaged', () => {
    const text = JSON.stringify({
      version: 2,
      pieces: layout.pieces,
      scenery: [
        layout.scenery[0],
        { id: 'x1', kind: 'volcano', pose: { x: 0, y: 0, z: 0, h: 0 }, variant: 0.5 },
        { id: 'x2', kind: 'tree', pose: { x: 'left', y: 0, z: 0, h: 0 }, variant: 0.5 },
        { id: 's1', kind: 'tree', pose: { x: 900, y: 500, z: 0, h: 0 }, variant: 0.5 },
        { id: 'x3', kind: 'tree', pose: { x: 900, y: 500, z: 0, h: 0 }, variant: 7 },
      ],
      switches: { s1: 'left', nobody: 1, s5: 1 },
      held: ['x3', 'nobody'],
      train: { route: [{ piece: 's13', path: 0, dir: 2 }], front: 150 },
    });
    const read = parseSave(text);
    expect(read?.pieces).toHaveLength(21);
    // the unknown kind, the bad pose and the id already used by a piece are dropped
    expect(read?.scenery.map((s) => s.id)).toEqual([layout.scenery[0].id, 'x3']);
    expect(read?.scenery[1].variant).toBe(1);
    expect(read?.switches).toEqual({ s5: 1 });
    // nobody can keep a tree at red
    expect(read?.held).toEqual([]);
    expect(read?.trains).toEqual([]);
    expect(read?.boxed).toEqual({ type: '', livery: '', cars: 0 });
  });

  it('remembers what has been put out in an engine', () => {
    const route = [{ piece: 'p1', path: 0, dir: 1 }];
    const text = (dark: unknown) => JSON.stringify({ version: 3, pieces: [], trains: [{ id: 1, route, front: 9, direction: 1, spec: {}, dark }] });
    expect(parseSave(text(['fire', 7]))?.trains[0]?.dark).toEqual(['fire']);
    expect(parseSave(text('fire'))?.trains[0]?.dark).toBeUndefined();
  });

  it('leaves out the trains that are damaged, and one that has the number of another', () => {
    const route = [{ piece: 's13', path: 0, dir: 1 }];
    const spec = { type: '103', livery: 'yamanote', cars: 4 };
    const read = parseSave(
      JSON.stringify({
        version: 3,
        pieces: layout.pieces,
        switches: {},
        trains: [
          { id: 1, route: [], front: 150, direction: 1, spec },
          { id: 2, route, front: 150, direction: 0, spec: 'red' },
          { id: 2, route, front: 20, direction: 1, spec },
          { id: 0, route, front: 20, direction: 1, spec },
          { id: 3, route, front: 'far', direction: 1, spec },
          null,
        ],
        chosen: 3,
      }),
    );
    expect(read?.trains).toEqual([{ id: 2, route, front: 150, direction: 1, spec: { type: '', livery: '', cars: 0 } }]);
    expect(read?.chosen).toBe(2);
  });
});

describe('a layout as a file', () => {
  const { layout } = SAMPLES[0].build();
  const data: SaveData = { ...layout, switches: { s1: 1 }, held: [], trains: [], chosen: null, boxed: { type: 'd51', livery: 'blue', cars: 6 } };
  /** The same with something else about it. */
  const file = (changes: object): string => JSON.stringify({ ...JSON.parse(serializeFile({ name: '江边', time: 5, data })), ...changes });

  it('has a name to it, and all that a saved table has', () => {
    expect(parseFile(serializeFile({ name: '江边的小镇', time: 1_798_350_000_000, data }))).toEqual({ name: '江边的小镇', time: 1_798_350_000_000, data });
    expect(parseFile(serializeFile({ name: '', time: 0, spare: true, data }))).toEqual({ name: '', time: 0, spare: true, data });
    expect(JSON.parse(file({})).app).toBe('train-sandbox');
    expect(parseFile(serializeFile({ name: '山', time: 5, data: { ...data, terrain: near } }))).toEqual({ name: '山', time: 5, data: { ...data, terrain: near } });
  });

  it('is read from the table of an earlier version as well, which had no name', () => {
    expect(parseFile(JSON.stringify({ version: 1, pieces: layout.pieces, switches: {}, train: null }))).toMatchObject({ name: '', time: 0, data: { pieces: layout.pieces } });
  });

  it('is refused, and why', () => {
    expect(parseFile(file({ version: 99 }))).toBe('newer');
    for (const text of ['', 'not a layout', '[]', '{"version":4}', file({ version: 0 }), file({ pieces: 'many' })]) expect(parseFile(text), text.slice(0, 40)).toBe('broken');
    const [piece] = layout.pieces;
    const with_ = (pose: object): string => file({ pieces: [...layout.pieces, { ...piece, id: 'far', pose: { ...piece.pose, ...pose } }] });
    expect(parseFile(with_({ x: 1e7 }))).toBe('broken');
    expect(parseFile(with_({ z: 1e6 }))).toBe('broken');
    expect(parseFile(with_({ y: 500 }))).toMatchObject({ name: '江边' });
  });

  it('never has a name that breaks the page', () => {
    expect(tidyName('  山\n线\t \u0007 图  ')).toBe('山 线 图');
    expect(tidyName('长'.repeat(200))).toHaveLength(LONGEST_NAME);
    // a picture is two letters long, and half of one is nothing
    expect(tidyName(`${'长'.repeat(LONGEST_NAME - 1)}🚂`)).toBe('长'.repeat(LONGEST_NAME - 1));
    expect(parseFile(file({ name: { toString: 'no' } }))).toMatchObject({ name: '' });
    expect(parseFile(file({ time: 'yesterday', spare: 'yes' }))).toMatchObject({ time: 0 });
  });

  it('keeps the id that the application has given it, and no other', () => {
    expect(parseFile(serializeFile({ id: 'kmjq1x2ab3cd', name: '江边', time: 5, data }))).toEqual({ id: 'kmjq1x2ab3cd', name: '江边', time: 5, data });
    // the samples are called like that
    for (const id of ['town', '', 7, null]) expect(parseFile(file({ id }))).not.toHaveProperty('id');
  });

  it('is read whatever an editor has put in front of it', () => {
    expect(parseFile(`\uFEFF${file({})}`)).toMatchObject({ name: '江边' });
  });

  it('is called like the layout, as far as every system allows that', () => {
    expect(['江边的小镇', 'a/b: 山线?', '..山线.. ', '1.5 倍', 'CON', 'con.2', 'console', '???'].map(fileNameOf)).toEqual(['江边的小镇', 'a_b_ 山线_', '_山线_', '1.5 倍', 'CON_', 'con_.2', 'console', '_']);
  });
});
