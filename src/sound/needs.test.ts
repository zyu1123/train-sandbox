import { beforeEach, describe, expect, it } from 'vitest';
import { useAir } from '../app/air';
import { useStore } from '../app/store';
import { SAMPLES } from '../core/samples';
import { needsOf } from './needs';
import { KEYS } from './sounds';

const s = () => useStore.getState();
/** What a table needs, whichever one it is of several that sound alike. */
const names = (): string[] => [...new Set(needsOf(s(), useAir.getState()).map((key) => key.split(':')[0]))];

beforeEach(() => {
  useAir.setState({ season: 'summer', hour: 'day', weather: 'fair' });
  s().loadSample('town');
  s().setMode('run');
});

describe('the sounds that a table needs', () => {
  it('are some of those that there are, and never all of them', () => {
    for (const { id } of SAMPLES) {
      s().loadSample(id);
      const keys = needsOf(s(), useAir.getState());
      expect(new Set(keys).size, id).toBe(keys.length);
      expect(keys.every((key) => KEYS.includes(key)), id).toBe(true);
      expect(keys.length, id).toBeLessThan(0.9 * KEYS.length);
    }
  });

  it('are those of its trains above all', () => {
    s().loadSample('shinkansen');
    expect(names()).not.toContain('steam');
    s().addTrain('d51');
    expect(names()).toContain('steam');
    expect(names().indexOf('steam')).toBeLessThan(names().indexOf('press'));
  });

  it('are those of building only as long as somebody builds', () => {
    expect(names()).not.toContain('lay');
    s().setMode('build');
    expect(names()).toContain('lay');
  });

  it('have what stands around in them, and the wheels under the floor for somebody who sits in a train', () => {
    expect(names()).toContain('leaves');
    expect(names()).not.toContain('below');
    s().setSeat('cab');
    expect(names()).toContain('below');
    s().clearTable();
    expect(names()).not.toContain('leaves');
  });

  it('go by the season, the hour and the weather', () => {
    expect(names()).toContain('sparrow');
    expect(names()).not.toContain('rain');
    useAir.setState({ hour: 'night' });
    expect(names()).not.toContain('sparrow');
    expect(names()).toContain('owl');
    useAir.setState({ season: 'autumn' });
    expect(names()).toContain('bellCricket');
    useAir.setState({ season: 'winter', weather: 'rain' });
    expect(names()).toEqual(expect.arrayContaining(['rain', 'wind', 'wetCar']));
    for (const gone of ['car', 'bellCricket', 'thunder']) expect(names()).not.toContain(gone);
    s().clearTable();
    expect(names()).toContain('rain');
  });
});
