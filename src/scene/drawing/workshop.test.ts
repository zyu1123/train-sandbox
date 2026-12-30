import { afterEach, describe, expect, it, vi } from 'vitest';
import { workshop } from './workshop';

/** A clock that only goes on while somebody works. */
let now = 0;
vi.spyOn(performance, 'now').mockImplementation(() => now);

const done: string[] = [];
const calls: (() => void)[] = [];
/** A job of so many steps, each of which takes so long. */
function take(name: string, steps: number, ms: number, isShort = false): void {
  calls.push(
    workshop.take(() => {
      now += ms;
      done.push(name);
      return --steps > 0;
    }, isShort),
  );
}

afterEach(() => {
  for (const callOff of calls.splice(0)) callOff();
  workshop.work();
  done.length = 0;
});

describe('the workshop', () => {
  it('does no more before a picture than there is time for', () => {
    take('a', 5, 5);
    expect(done).toEqual(['a', 'a', 'a']);
    take('b', 1, 1);
    expect(done.length).toBe(3); // that has to wait for its turn
    expect([workshop.work(), done.join('')]).toEqual([false, 'aaaaab']);
    expect(workshop.busy).toBe(false);
  });

  it('goes on with others while something waits, and asks for no picture for that alone', () => {
    let isThere = false;
    calls.push(
      workshop.take(() => {
        if (!isThere) return 'waiting';
        done.push('train');
        return false;
      }, true),
    );
    take('a', 5, 5);
    expect([workshop.work(), workshop.work(), workshop.busy]).toEqual([false, false, true]);
    expect(done.join()).toBe('a,a,a,a,a');
    take('b', 5, 5);
    isThere = true;
    done.length = 0;
    expect(workshop.work()).toBe(false);
    expect(done).toEqual(['train', 'b', 'b']);
  });

  it('forgets what has been called off', () => {
    take('a', 5, 5);
    calls.splice(0)[0]();
    expect([workshop.busy, workshop.work()]).toEqual([false, false]);
  });
});
