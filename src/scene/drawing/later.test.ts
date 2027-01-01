import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INK } from './ink';
import { Later } from './later';

/** What has been made and thrown away so far. */
let log: string[] = [];
const all: Later[] = [];

/** A model of so many megabytes. */
function large(name: string, megabytes: number): Later {
  const model = new Later(() => {
    log.push(`${name} made`);
    const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Uint8Array(megabytes * 1e6), 4));
    geometry.addEventListener('dispose', () => log.push(`${name} gone`));
    return { geometry, material: INK };
  });
  all.push(model);
  return model;
}

/** Look at it once, and never mind any more. */
const look = (...models: Later[]): void => models.forEach((model) => void model.geometry);

describe('models that nobody shows', () => {
  beforeEach(() => {
    log = [];
    vi.useFakeTimers();
  });
  afterEach(() => {
    for (const model of all.splice(0)) model.forget();
    vi.runAllTimers();
    vi.useRealTimers();
  });

  it('are only made when somebody looks', () => {
    const model = large('a', 1);
    expect(model.missing).toBe(true);
    look(model, model);
    expect(model.missing).toBe(false);
    expect(log).toEqual(['a made']);
  });

  it('have something else in their place until there is what they are made of', () => {
    let isThere = false;
    const instead = { geometry: new THREE.BufferGeometry(), material: INK };
    const model = new Later(
      () => {
        log.push('made');
        return { geometry: new THREE.BufferGeometry(), material: INK };
      },
      () => (isThere ? null : instead),
    );
    all.push(model);
    expect(model.missing).toBe('waiting');
    expect(model.geometry).toBe(instead.geometry);
    expect(log).toEqual([]);
    isThere = true;
    expect(model.missing).toBe(true);
    expect(model.geometry).not.toBe(instead.geometry);
    expect([model.missing, log]).toEqual([false, ['made']]);
  });

  it('go when they are too many, those first that have been left alone the longest', () => {
    const [a, b, c] = [large('a', 6), large('b', 6), large('c', 6)];
    look(a, b, a, c);
    // not at once, for another table may need them
    expect(log).toEqual(['a made', 'b made', 'c made']);
    vi.advanceTimersByTime(3000);
    expect(log.slice(3)).toEqual(['b gone']);
    expect([a, b, c].map(({ missing }) => missing)).toEqual([false, true, false]);
    look(b);
    expect(log.at(-1)).toBe('b made');
  });

  it('stay for as long as anybody shows them, however large they are', () => {
    const [a, b, c] = [large('a', 30), large('b', 9), large('c', 9)];
    for (const model of [a, b]) model.hold();
    a.hold();
    look(a, b, c);
    a.letGo();
    vi.advanceTimersByTime(3000);
    expect(log).toEqual(['a made', 'b made', 'c made']);
    b.letGo();
    a.letGo();
    vi.advanceTimersByTime(3000);
    expect(log.slice(3).sort()).toEqual(['a gone', 'b gone', 'c gone']);
  });

  it('are not made only because somebody is done with them', () => {
    const model = large('a', 1);
    model.hold();
    model.letGo();
    model.forget();
    expect(log).toEqual([]);
  });
});
