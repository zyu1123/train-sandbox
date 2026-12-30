import { describe, expect, it } from 'vitest';
import { type Topology, buildTopology } from '../layout';
import { pose } from '../math';
import { type Run, Stage, Track, placeOn } from '../samples/kit';
import { hasTrack } from '../signals';
import { placeTrain } from '../train';
import { type Runner, jamsIn, tightFor } from './trains';

/** A train of 100 mm with its front in the middle of the n-th piece of a run. */
function runner(topo: Topology, id: number, run: Run, n: number, { least = 0, easy, back = false }: { least?: number; easy?: number; back?: boolean } = {}): Runner {
  return { id, turning: { least, easy: easy ?? least }, direction: 1, at: placeTrain(topo, {}, placeOn(run, n, 105, back), 100)!.train };
}

describe('curves that are too tight', () => {
  const track = new Track();
  const ring = track.line(pose(-280, -280), 'S280 S140 L280*4 S280 S140 L243-45 L317*2 L243-45');
  // it does not close, which is of no matter here
  const siding = track.line(pose(-400, 500), 'S280*2 L177-60');
  const topo = buildTopology(track);
  const curvesOf = (def: string) => track.pieces.filter((piece) => piece.def === def).map(({ id }) => id);

  it('names them for each train that does not get round them', () => {
    const trains = [runner(topo, 1, ring, 1, { least: 280 }), runner(topo, 2, siding, 1, { least: 280 }), runner(topo, 3, ring, 0, { least: 243 })];
    expect(tightFor(topo, trains)).toEqual([
      { trains: [1], slowly: false, least: 280, radii: [243], pieces: curvesOf('C243-45') },
      { trains: [2], slowly: false, least: 280, radii: [177], pieces: curvesOf('C177-60') },
    ]);
    expect(tightFor(topo, [runner(topo, 4, ring, 1, { least: 317 })])[0].radii).toEqual([243, 280]);
  });

  it('tells those that it only has to creep round from those that it does not get round', () => {
    const trains = [runner(topo, 1, ring, 1, { least: 200, easy: 260 }), runner(topo, 2, ring, 2, { least: 260, easy: 300 })];
    expect(tightFor(topo, trains)).toEqual([
      { trains: [2], slowly: false, least: 260, radii: [243], pieces: curvesOf('C243-45') },
      { trains: [1], slowly: true, least: 260, radii: [243], pieces: curvesOf('C243-45') },
      { trains: [2], slowly: true, least: 300, radii: [280], pieces: curvesOf('C280-45') },
    ]);
  });

  it('takes trains together that have the same trouble', () => {
    const trains = [1, 2].map((id) => runner(topo, id, ring, id, { least: 280 }));
    expect(tightFor(topo, trains).map((tight) => tight.trains)).toEqual([[1, 2]]);
    expect(tightFor(topo, [])).toEqual([]);
  });

  it('minds the branch of points, and only that', () => {
    const line = new Track();
    const { on } = line.split('L', pose(), '280-30');
    const run = line.line(on, 'S280');
    const here = buildTopology(line);
    expect(tightFor(here, [runner(here, 1, run, 0, { least: 317 })])).toEqual([{ trains: [1], slowly: false, least: 317, radii: [280], pieces: ['s1'] }]);
    expect(tightFor(here, [runner(here, 1, run, 0, { least: 280 })])).toEqual([]);
  });
});

describe('a ring with a train in every block', () => {
  /** An oval with signals at the beginning of these pieces, for the trains that go round to the left. */
  function oval(...at: number[]) {
    const track = new Track();
    const run = track.line(pose(-420, -317), 'S280*3 L317*4 S280*3 L317*4');
    const stage = new Stage(track.pieces, 1);
    for (const n of at) stage.signal(run, n, 20);
    const topo = buildTopology(stage.layout);
    expect(topo.signals.every(({ id }) => hasTrack(topo, id))).toBe(true);
    return { topo, run, ids: topo.signals.map(({ id }) => id) };
  }

  it('has none to spare with as many trains as signals', () => {
    const { topo, run, ids } = oval(0, 7);
    const two = [runner(topo, 1, run, 2), runner(topo, 2, run, 9)];
    expect(jamsIn(topo, {}, two)).toEqual([{ signals: ids, trains: [1, 2], pieces: expect.arrayContaining(run.laid.map(({ piece }) => piece.id)) }]);
    expect(jamsIn(topo, {}, two.slice(0, 1))).toEqual([]);
    const three = oval(0, 5, 9);
    expect(jamsIn(three.topo, {}, [runner(three.topo, 1, three.run, 2), runner(three.topo, 2, three.run, 9)])).toEqual([]);
  });

  it('counts only the trains that the signals are for', () => {
    const { topo, run } = oval(0, 7);
    expect(jamsIn(topo, {}, [runner(topo, 1, run, 2), runner(topo, 2, run, 9, { back: true })])).toEqual([]);
    const turned = runner(topo, 2, run, 9, { back: true });
    expect(jamsIn(topo, {}, [runner(topo, 1, run, 2), { ...turned, direction: -1 }])).toHaveLength(1);
  });

  it('is none with a single signal, or without any', () => {
    for (const at of [[0], []]) {
      const { topo, run } = oval(...at);
      expect(jamsIn(topo, {}, [runner(topo, 1, run, 2), runner(topo, 2, run, 9)])).toEqual([]);
    }
  });
});
