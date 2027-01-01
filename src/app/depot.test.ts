import { describe, expect, it } from 'vitest';
import { pose } from '../core/math';
import { type Run, Stage, Track, placeOn } from '../core/samples/kit';
import { useStore } from './store';
import { drive, front, lay, moving, pass, touching, until } from './testing';

const s = () => useStore.getState();

/** Have a train put down where somebody clicks: in the middle of the n-th straight of a siding. */
const send = (siding: Run, n: number): void => {
  useStore.setState({ toast: null });
  s().putTrain({ piece: siding.laid[n].piece.id, path: 0, s: 140 });
};
const under = (id: number): string[] => moving(id).at.route.map(({ piece }) => piece);

describe('a depot laid by eye, one siding right beside the other', () => {
  /** So many lines, so far apart, and an electric train on the first of them. */
  const table = (count: number, apart: number, cars = 4): Run[] => {
    const track = new Track();
    const sidings = Array.from({ length: count }, (_, i) => track.line(pose(-700, apart * i), 'S280*5'));
    lay(new Stage(track.pieces, 0), [{ type: 'e233', livery: 'chuo', cars, at: placeOn(sidings[0], 4, 260) }]);
    return sidings;
  };

  it('has room for a train on every one of them, and each gets out without touching any other', () => {
    const sidings = table(5, 22);
    for (const [i, siding] of sidings.slice(1).entries()) {
      s().addTrain('e233');
      s().setCars(4);
      send(siding, 2);
      expect(s().toast, `siding ${i + 2}`).toBeNull();
      expect(under(i + 2)).toContain(siding.laid[2].piece.id);
    }
    expect(touching()).toBeNull();
    const start = front(3).x;
    drive(3, 1);
    until(() => !moving(3).v && Math.abs(front(3).x - start) > 100, 30, () => expect(touching()).toBeNull());
    drive(3, 1, -1);
    pass(6, () => expect(touching()).toBeNull());
    expect(s().waiting).toEqual({});
  });

  it('is told apart from one where two trains would touch', () => {
    // the first train is as long as the line, so there is nothing free further along the other one
    const [, second] = table(2, 19, 10);
    useStore.setState({ trains: [...s().trains, { id: 2, spec: { type: 'dd51', livery: 'jnr', cars: 1, load: [] }, throttle: 0, direction: 1 }], chosen: 2 });
    send(second, 2);
    expect(s().toast?.text).toContain('旁边那股上有车');
  });
});

describe('a siding that is too short for a train', () => {
  it('is not said to be taken: how much of the train there is room for is told instead', () => {
    const track = new Track();
    const lead = track.line(pose(-1100, 0), 'S280*3');
    const points = track.split('L', lead.end);
    const sidings = [track.line(points.off, 'S280*2 END'), track.line(points.on, 'S280*2 END')];
    lay(new Stage(track.pieces, 0), [
      { type: 'e233', livery: 'chuo', cars: 4, at: placeOn(sidings[0], 1, 200) },
      { type: 'e235', livery: 'yamanote', cars: 4, at: placeOn(lead, 2, 100) },
    ]);
    s().chooseTrain(2);
    s().setCars(6);
    send(sidings[1], 0);
    expect(s().toast?.text).toContain('空着的轨道太短');
    const [, most] = /减到 (\d+) 节/.exec(s().toast!.text)!;
    s().setCars(Number(most));
    send(sidings[1], 0);
    expect(s().toast).toBeNull();
    expect(under(2)).toContain(sidings[1].laid[1].piece.id);
  });
});
