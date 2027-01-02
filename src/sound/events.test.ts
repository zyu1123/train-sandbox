import { beforeEach, describe, expect, it } from 'vitest';
import { useStore } from '../app/store';
import { eventsOf } from './events';

const s = () => useStore.getState();

/** The names of all that is to be heard while something is done. */
function heard(act: () => void): string[] {
  const names: string[] = [];
  const stop = useStore.subscribe((now, before) => names.push(...eventsOf(now, before).map(({ name }) => name)));
  act();
  stop();
  return names;
}

describe('building', () => {
  beforeEach(() => {
    s().loadSample('start');
    s().clearTable();
    s().setMode('build');
  });

  const lay = (def: string, x: number, y: number): void => {
    s().pickPart(def);
    s().pointerAt(x, y);
    s().clickTable(x, y);
    s().cancel();
  };

  it('sounds like what is put down and taken away', () => {
    expect(heard(() => lay('S280', -300, 0))).toEqual(['pick', 'lay']);
    expect(heard(() => lay('TB280', -300, 300))).toEqual(['pick', 'laySteel']);
    expect(heard(() => lay('TN140', -300, -300))).toEqual(['pick', 'layBig']);
    expect(heard(() => s().undo())).toEqual(['unlay']);
    expect(heard(() => s().redo())).toEqual(['layBig']);
    const put = (kind: string, x: number): void => {
      s().pickScenery({ kind });
      s().pointerAt(x, -450);
      s().clickTable(x, -450);
      s().cancel();
    };
    expect(heard(() => put('tree', 300))).toEqual(['pick', 'plant']);
    expect(heard(() => put('house', 500))).toEqual(['pick', 'stand']);
    expect(heard(() => s().undo())).toEqual(['lift']);
  });

  it('has earth moving for as long as somebody works on the ground', () => {
    const stroke = (): void => {
      for (let i = 0; i < 3; i++) s().stroke({ x: 300, y: 300 }, { x: 300, y: 300 }, 0.1);
      s().endStroke();
    };
    expect(heard(() => s().pickBrush('raise'))).toEqual(['pick']);
    expect(heard(stroke)).toEqual(['earth', 'earth', 'earth']);
    expect(heard(() => s().undo())).toEqual(['earth']);
    s().redo();
    expect(heard(() => s().levelAll())).toEqual(['earth']);
  });

  it('says so when something does not fit', () => {
    lay('S280', -300, 0);
    // across the middle of it
    expect(heard(() => lay('X37-90', -160, 0))).toEqual(['pick', 'refuse']);
    expect(s().layout.pieces).toHaveLength(1);
  });

  it('sounds like one whole table if all of it changes at once', () => {
    expect(heard(() => s().loadSample('town'))).toEqual(['setUp']);
    expect(heard(() => s().clearTable())).toEqual(['sweep']);
    expect(heard(() => s().undo())).toEqual(['setUp']);
  });

  it('is not heard at every move of the hand', () => {
    s().pickPart('S280');
    expect(heard(() => [0, 5, 10, 200].forEach((x) => s().pointerAt(x, 300)))).toEqual([]);
    expect(heard(() => s().turn(1))).toEqual(['turn']);
  });
});

describe('running', () => {
  beforeEach(() => {
    s().loadSample('town');
    s().setMode('run');
    s().chooseTrain(1);
  });

  it('sounds like what is done to a train', () => {
    expect(heard(() => s().setTrainType('485'))).toEqual(['rerail']);
    expect(heard(() => s().setCars(s().trains[0].spec.cars - 1))).toEqual(['couple']);
    // and the same number of wagons, but others
    s().setTrainType('ef210');
    s().setLoad(['seki', 'yo']);
    expect(heard(() => s().setLoad(['army-tank', 'yo']))).toEqual(['couple']);
    expect(heard(() => s().setLoad(['army-tank', 'yo']))).toEqual([]);
    expect(heard(() => s().turnTrain())).toEqual(['rerail']);
    expect(heard(() => s().removeTrain())).toEqual(['unrail']);
    expect(heard(() => s().addTrain('103'))).toContain('rerail');
  });

  it('has the levers click, and only when they are moved', () => {
    expect(heard(() => s().setDirection(-1))).toEqual(['lever']);
    expect(heard(() => s().setDirection(-1))).toEqual([]);
    expect(heard(() => s().setThrottle(0.5))).toEqual(['notch']);
    expect(heard(() => s().setThrottle(0.51))).toEqual([]);
    expect(heard(() => s().setThrottle(0.6))).toEqual(['notch']);
    expect(heard(() => s().stopAll())).toEqual(['lever']);
    expect(heard(() => s().stopAll())).toEqual([]);
  });

  it('has the points fall over, and nothing that has none', () => {
    const plain = s().layout.pieces.find(({ def }) => def === 'S280')!;
    expect(heard(() => s().toggleSwitch(plain.id))).toEqual([]);
    expect(heard(() => s().toggleSwitch('s1'))).toEqual(['points']);
  });

  it('has a relay click when a signal is set by hand', () => {
    s().setMode('build');
    s().pickScenery({ kind: 'signal' });
    s().pointerAt(140, -250);
    expect(heard(() => s().clickTable(140, -250))).toEqual(['stand']);
    s().cancel();
    s().setMode('run');
    const [signal] = s().topo.signals;
    expect(heard(() => s().clickScenery(signal.id))).toEqual(['relay']);
    expect(s().held).toEqual([signal.id]);
    expect(heard(() => s().clickScenery(signal.id))).toEqual(['relay']);
  });

  it('has the pages and the drawers rustle', () => {
    expect(heard(() => s().toggleDrawer('shed'))).toEqual(['open']);
    expect(heard(() => s().toggleDrawer('shed'))).toEqual(['close']);
    expect(heard(() => s().setMode('build'))).toEqual(['page']);
  });
});

describe('the switch of a lamp', () => {
  it('clicks by itself, and nothing else is heard of it', () => {
    s().loadSample('town');
    s().setTrainType('ivh');
    for (const extra of ['fire', 'cab', 'saloon'] as const) {
      expect(heard(() => s().toggleExtra(extra)), extra).toEqual([]);
      expect(heard(() => s().toggleExtra(extra)), extra).toEqual([]);
    }
  });
});
