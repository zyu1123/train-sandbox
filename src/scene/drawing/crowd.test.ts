import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { pose } from '../../core/math';
import { Assembly, type Model, box } from './build';
import { Crowd, type Placed } from './crowd';
import { paint } from './ink';
import { Later } from './later';
import { View } from './view';

/** What has been made so far. */
let made: string[] = [];

const cube = (): Model => new Assembly().add(paint('#808080'), box(10, 10, 10)).model();

/** So many copies of a model that has not been made yet, at places along a road to the north. */
function several(name: string, ...ys: number[]): Placed[] {
  const model = new Later(() => {
    made.push(name);
    return cube();
  });
  return ys.map((y, i) => ({ id: `${name}${i}`, model, pose: pose(0, y, 0) }));
}

/** From the south, along the road. */
function northwards(): View {
  const camera = new THREE.PerspectiveCamera(30, 1, 10, 100_000);
  camera.position.set(0, 100, 1000);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  return new View().through(camera, 1000, 1);
}

describe('many things on a table', () => {
  it('come one after the other, the nearest first and what is not in the picture last', () => {
    made = [];
    const crowd = new Crowd();
    crowd.group.look(northwards());
    crowd.show([...several('behind', -3000), ...several('far', 4000), ...several('near', 5000, 0), ...several('between', 2000)]);
    expect(made).toEqual([]);
    while (crowd.more());
    expect(made).toEqual(['near', 'between', 'far', 'behind']);
    expect(['behind0', 'far0', 'near1', 'between0', 'near2'].map((id) => crowd.has(id))).toEqual([true, true, true, true, false]);
  });

  it('do not wait for one that has to be brought first', () => {
    made = [];
    let isThere = false;
    const late = new Later(
      () => {
        made.push('late');
        return cube();
      },
      () => (isThere ? null : cube()),
    );
    const crowd = new Crowd();
    crowd.show([{ id: 'late0', model: late, pose: pose(0, 0, 0) }, ...several('a', 0), ...several('b', 0)]);
    expect([crowd.more(), crowd.more(), crowd.more()]).toEqual([true, 'waiting', 'waiting']);
    expect([made, crowd.has('late0')]).toEqual([['a', 'b'], false]);
    isThere = true;
    expect(crowd.more()).toBe(false);
    expect([made, crowd.has('late0')]).toEqual([['a', 'b', 'late'], true]);
  });

  it('come as they are if nobody has looked yet', () => {
    made = [];
    const crowd = new Crowd();
    crowd.show([...several('a', 0), ...several('b', 0)]);
    expect([crowd.more(), crowd.more()]).toEqual([true, false]);
    expect(made).toEqual(['a', 'b']);
  });
});
