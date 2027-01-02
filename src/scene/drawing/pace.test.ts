import { describe, expect, it } from 'vitest';
import { Card } from './card';
import { Pace } from './pace';
import { CHOICES, type Choice, GRADES, ladder, shareOf } from './quality';

interface Computer {
  /** Milliseconds that its graphics card takes for a million pixels, for a million triangles, and for any picture whatever is in it. */
  each: number;
  triangle?: number;
  any?: number;
  /** How often the screen shows something new, in times a second. */
  hertz?: number;
  /** Whether the card slows down when there is little to do. */
  saves?: boolean;
  /** Whether it can be timed. */
  timed?: boolean;
  /** Whether the next picture is begun while one that is not ready in time still waits for the screen. */
  queues?: boolean;
  /** Something is made for every picture. */
  excused?: boolean;
  /** Milliseconds that the page itself has something else to do for a picture at that time. */
  stops?: (now: number) => number;
}

interface Scene {
  page?: [width: number, height: number];
  /** Millions of triangles after so many milliseconds, in the finest grade. */
  triangles?: (now: number) => number;
}

/** How late it is for each of them: the next time goes on from there. */
const clocks = new WeakMap<Pace, number>();

/** Have pictures drawn on a page for some seconds. Gives how many came each second in the last five, which part of them was late, and how often something about them has changed in all. */
function play(pace: Pace, computer: Computer, seconds = 60, { page: [width, height] = [1920, 1080], triangles = () => 0 }: Scene = {}) {
  const { each, triangle = 0, any = 1, hertz = 60, saves = false, timed = true, queues = false, excused = false, stops = () => 0 } = computer;
  const tick = 1000 / hertz;
  const start = clocks.get(pace) ?? 0;
  const end = start + seconds * 1000;
  let speed = 1;
  let now = start;
  let last = start;
  let done = start;
  let changes = 0;
  const gaps: number[] = [];
  pace.fit(width, height, 1);
  let { step } = pace;
  while (now < end) {
    let next = now + tick;
    if (pace.due(now, now > start)) {
      if (pace.step !== step) changes++;
      ({ step } = pace);
      const drawn = triangles(now - start) * shareOf(step);
      const time = (any + (each * width * height * step.fineness ** 2) / 1e6 + triangle * drawn) / speed;
      if (timed) pace.took(time);
      pace.weigh(drawn * 1e6);
      if (excused) pace.excuse();
      if (now > end - 5000) gaps.push(now - last);
      const busy = time / Math.max(now - last, 1);
      last = now;
      if (saves) speed = busy > 0.8 ? Math.min(speed * 1.2, 1) : busy < 0.6 ? Math.max(speed * 0.95, 0.35) : speed;
      const begun = now + stops(now);
      done = Math.max(done, begun) + time;
      next = Math.max(next, Math.ceil(Math.max(queues ? done - tick : done, begun) / tick - 1e-6) * tick);
    }
    now = next;
  }
  clocks.set(pace, now);
  const usual = gaps.slice().sort((a, b) => a - b)[gaps.length >> 1];
  return { pictures: Math.round(gaps.length / 5), late: gaps.filter((gap) => gap > 1.5 * usual).length / gaps.length, changes };
}

const fine = { grade: 'fine', fineness: 2, rate: 60 };

describe('the pace of drawing', () => {
  it('gets as fine as can be on a fast computer, within a few seconds', () => {
    const pace = new Pace();
    expect(play(pace, { each: 0.8 }, 8)).toMatchObject({ pictures: 60, late: 0 });
    expect(pace.step).toEqual(fine);
  });

  it('gets coarser where pictures come late, and then they do not any more', () => {
    const pace = new Pace();
    const { pictures, late } = play(pace, { each: 3.6, any: 3 });
    expect(pace.step).toEqual({ grade: 'balanced', fineness: 1.25, rate: 60 });
    expect(pictures).toBeGreaterThan(57);
    expect(late).toBeLessThan(0.05);
  });

  it('is not content when one picture in ten is late', () => {
    const pace = new Pace();
    expect(play(pace, { each: 5, any: 8, queues: true })).toMatchObject({ pictures: 60, late: 0 });
    expect(pace.step.fineness).toBe(0.8);
  });

  it('knows a slower screen from a slower card', () => {
    const pace = new Pace();
    expect(play(pace, { each: 1.6, hertz: 50, saves: true })).toMatchObject({ pictures: 50, late: 0 });
    expect(pace.step).toEqual(fine);
  });

  it('does not take a card that saves power for a slow one', () => {
    const pace = new Pace();
    expect(play(pace, { each: 1.6, saves: true })).toMatchObject({ pictures: 60, late: 0 });
    expect(pace.step).toEqual(fine);
  });

  it('is content with thirty pictures a second when nothing else helps, but they come evenly', () => {
    const pace = new Pace();
    expect(play(pace, { each: 12, any: 12 }, 100)).toMatchObject({ pictures: 30, late: 0 });
    expect(pace.step).toEqual({ grade: 'smooth', fineness: 0.8, rate: 30 });
    const slower = new Pace();
    expect(play(slower, { each: 30, any: 20 }, 100)).toMatchObject({ pictures: 20, late: 0 });
    expect(slower.step.fineness).toBe(0.6);
  });

  it('has fewer pictures on a fast screen rather than coarser ones', () => {
    const pace = new Pace();
    expect(play(pace, { each: 1.1, hertz: 144 })).toMatchObject({ pictures: 72, late: 0 });
    expect(pace.step).toEqual(fine);
    // nor more than an eye needs where it could have them: they would only heat the computer
    const swift = new Pace();
    expect(play(swift, { each: 0.5, hertz: 144 })).toMatchObject({ pictures: 72, late: 0 });
  });

  it('does something about it even where a picture takes half a second', () => {
    const pace = new Pace();
    expect(play(pace, { each: 100, any: 5 }, 10).pictures).toBeGreaterThan(9);
    expect(pace.step.fineness).toBe(0.6);
  });

  it('does not mind when only now and then something moves', () => {
    const pace = new Pace();
    pace.fit(1920, 1080, 1);
    const { step } = pace;
    for (let i = 0; i < 100; i++) pace.due(i * 300, false);
    expect(pace.step).toBe(step);
  });

  it('makes do without a clock in the card', () => {
    const pace = new Pace();
    expect(play(pace, { each: 6, any: 3, timed: false }).late).toBeLessThan(0.05);
    expect(pace.step.fineness).toBeLessThan(1.25);
  });

  it('starts with what it knows, for a page of any size', () => {
    const pace = new Pace();
    play(pace, { each: 5 });
    const later = new Pace(Card.from(String(pace.card))!);
    later.fit(1920, 1080, 1);
    expect(later.step).toEqual(pace.step);
    later.fit(800, 500, 1);
    expect(later.step).toEqual(fine);
    later.fit(2560, 1440, 1);
    expect(later.step.fineness).toBeLessThan(pace.step.fineness);
  });

  it('waits until the page has settled while somebody pulls at the edge of the window', () => {
    const pace = new Pace(new Card(2.9));
    pace.fit(1000, 600, 1, 0);
    const { step } = pace;
    expect(step).toEqual(fine);
    // by and by it gets too large for this computer
    for (let i = 1; i <= 30; i++) pace.fit(1000 + 5 * i, 600 + 3 * i, 1, 1000 + 16 * i);
    expect(pace.step).toBe(step);
    pace.fit(1150, 690, 1, 1500);
    expect(pace.step).toBe(step);
    pace.fit(1150, 690, 1, 1800);
    expect(pace.step.fineness).toBeLessThan(step.fineness);
    // that is another matter
    pace.fit(600, 400, 1, 1816);
    expect(pace.step).toEqual(fine);
  });

  it('is not misled by what else is done for a picture', () => {
    const pace = new Pace();
    pace.fit(1920, 1080, 1);
    const { step } = pace;
    for (let i = 0; i < 200; i++) {
      pace.excuse();
      pace.due(i * 50, true);
      pace.took(45);
    }
    expect(pace.step).toBe(step);
  });

  it('knows at once what to do when a great deal more comes on to the table', () => {
    const pace = new Pace();
    const slow = { each: 3, triangle: 9, any: 2 };
    play(pace, slow, 40, { triangles: () => 0.2 });
    const before = pace.step;
    pace.weigh(3e6);
    expect(pace.step.rate).toBe(30);
    expect(play(pace, slow, 30, { triangles: () => 3 }).late).toBeLessThan(0.05);
    // it is not in a hurry to try more again, unless there is something else on the table
    pace.renew();
    play(pace, slow, 10, { triangles: () => 0.2 });
    expect(pace.step).toEqual(before);
  });

  it('does not go up and down all the time', () => {
    // just too slow for one step or the other, or slower now and then, as when the camera comes near to something
    for (const each of [1.9, 2.2, 3, 3.6, 4.4, 5.5, 7, 9, 12, 16])
      for (const queues of [false, true]) expect(play(new Pace(), { each, any: 2, queues }, 600).changes, `${each} ms`).toBeLessThan(16);
    const now = { each: 3, triangle: 6, any: 2 };
    expect(play(new Pace(), now, 600, { triangles: (t) => (t % 30_000 < 6000 ? 1.6 : 0.4) }).changes).toBeLessThan(6);
  });

  it('gets finer again at once when there is something lighter on the table', () => {
    const pace = new Pace();
    const weak = { each: 3, triangle: 9, any: 2 };
    // it has been too much a few times, and nothing is tried for minutes
    play(pace, weak, 300, { triangles: (t) => (t % 10_000 < 3000 ? 3 : 1) });
    expect(pace.step.rate).toBe(30);
    const { step } = pace;
    pace.renew();
    play(pace, weak, 0.1, { triangles: () => 0.1 });
    expect(pace.step.rate).toBe(60);
    play(pace, weak, 5, { triangles: () => 0.1 });
    expect(pace.step.fineness).toBeGreaterThan(step.fineness);
  });

  it('does not get coarser because the card is still busy with what has just come on to the table', () => {
    for (const hertz of [60, 120])
      for (const queues of [false, true]) {
        const pace = new Pace();
        play(pace, { each: 0.6, hertz, queues }, 10, { triangles: () => 0.2 });
        for (let i = 0; i < 4; i++) {
          pace.renew();
          // while the models are made, every picture is late, and right after that there is a lot to do for the card
          play(pace, { each: 6, any: 40, hertz, queues, excused: true }, 1.2, { triangles: (t) => t / 1500 });
          play(pace, { each: 6, any: 8, hertz, queues }, 0.45, { triangles: () => 0.8 });
          expect(play(pace, { each: 0.6, hertz, queues }, 8, { triangles: () => 0.8 }).changes, `${hertz} Hz`).toBe(0);
          expect(pace.step).toEqual(fine);
        }
      }
  });

  it('does not get coarser for a late picture now and then', () => {
    const pace = new Pace();
    // the page has something else to do three times a second, and the card needs most of the time that there is
    expect(play(pace, { each: 1.5, any: 2, queues: true, stops: (now) => (now % 333 < 17 ? 14 : 0) }, 60).changes).toBeLessThan(2);
    expect(pace.step).toEqual(fine);
  });

  it('has the right step from the beginning for a layout that is too much, once it knows the card', () => {
    const slow = { each: 1.7, triangle: 5, any: 1, queues: true };
    const pace = new Pace();
    const tables = [0.2, 1, 0.3, 0.9, 0.1, 0.6];
    for (const some of tables) play(pace, slow, 20, { triangles: () => some });
    let changes = 0;
    for (const some of [...tables, ...tables]) {
      pace.renew();
      play(pace, { ...slow, excused: true }, 0.3, { triangles: () => some });
      const { late, changes: more } = play(pace, slow, 20, { triangles: () => some });
      changes += more;
      expect(late, `${some}`).toBeLessThan(0.05);
    }
    // it may change with the first picture that shows everything, and never after that
    expect(changes).toBeLessThanOrEqual(2);
  });

  it('comes back when something else has kept the card from its work for a while', () => {
    const pace = new Pace();
    const good = { each: 0.8, queues: true };
    play(pace, good, 30);
    play(pace, { each: 3.2, queues: true }, 40);
    expect(pace.step.fineness).toBeLessThan(2);
    play(pace, good, 60);
    expect(pace.step).toEqual(fine);
  });

  it('comes back from the last step as well, however long the card has been kept from its work', () => {
    for (const hertz of [60, 144]) {
      const pace = new Pace();
      const good = { each: 0.6, triangle: 2, any: 1, hertz };
      const much = { triangles: () => 2 };
      play(pace, good, 30, much);
      const { step } = pace;
      play(pace, { each: 12, triangle: 100, any: 20, hertz }, 60, much);
      expect(pace.step.fineness).toBeLessThan(1);
      play(pace, good, 180, much);
      expect(pace.step, `${hertz} Hz`).toEqual(step);
      expect(play(pace, good, 10, much).pictures, `${hertz} Hz`).toBeGreaterThan(55);
    }
  });

  it('goes along when the window is moved to another screen', () => {
    for (const [from, to] of [[144, 60], [165, 60], [120, 60], [60, 144], [75, 60]]) {
      const pace = new Pace();
      // it needs most of the time that there is on either of them
      const room = Math.min(...[from, to].map((hertz) => (Math.floor(hertz / 58) * 1000) / hertz));
      const card = { each: (0.88 * room - 1) / 8.3, any: 1 };
      play(pace, { ...card, hertz: from }, 30);
      const { late, changes } = play(pace, { ...card, hertz: to }, 60);
      expect(changes, `${from} to ${to} Hz`).toBeLessThan(2);
      expect(late, `${from} to ${to} Hz`).toBeLessThan(0.05);
      expect(pace.step, `${from} to ${to} Hz`).toEqual(fine);
      // and gets finer there as well as it would on any other
      play(pace, { each: 9, any: 6, hertz: to }, 30);
      expect(pace.step.fineness).toBeLessThan(2);
      play(pace, { ...card, hertz: to }, 120);
      expect(pace.step, `${from} to ${to} Hz, later`).toEqual(fine);
    }
  });

  it('keeps nothing in mind of all that is drawn while another window is in use', () => {
    const pace = new Pace();
    play(pace, { each: 1 }, 10);
    pace.resting = true;
    play(pace, { each: 1 }, 600);
    expect((pace as unknown as { times: number[] }).times.length).toBeLessThan(3);
  });

  it('has thirty pictures a second for whoever wants it to run lightly', () => {
    for (const [hertz, pictures] of [[50, 50], [60, 30], [75, 37], [120, 30], [144, 36]]) {
      const pace = new Pace(undefined, 'smooth');
      expect(play(pace, { each: 0.5, hertz }).pictures, `${hertz} Hz`).toBe(pictures);
      expect(pace.step).toEqual({ grade: 'smooth', fineness: 1, rate: 30 });
    }
  });

  it('keeps to what somebody has chosen', () => {
    const pace = new Pace(undefined, 'balanced');
    expect(play(pace, { each: 0.5, hertz: 144 })).toMatchObject({ pictures: 72, late: 0 });
    expect(pace.step).toEqual({ grade: 'balanced', fineness: 1.5, rate: 60 });
    pace.choose('fine');
    play(pace, { each: 0.5 }, 10);
    expect(pace.step).toEqual(fine);
    // as fine as can be, even if there are fewer pictures for it
    const slow = new Pace(undefined, 'fine');
    expect(play(slow, { each: 3.4 }, 100)).toMatchObject({ pictures: 30, late: 0 });
    expect(slow.step).toEqual({ grade: 'fine', fineness: 2, rate: 30 });
  });

  it('has half as many pictures while another window is in use', () => {
    const pace = new Pace();
    play(pace, { each: 0.8 }, 10);
    pace.resting = true;
    expect(play(pace, { each: 0.8 }, 10)).toMatchObject({ pictures: 30, late: 0, changes: 0 });
    pace.resting = false;
    expect(play(pace, { each: 0.8 }, 10)).toMatchObject({ pictures: 60, late: 0, changes: 0 });
  });
});

describe('what there is to choose from', () => {
  const screens = [0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 3, 3.5, 4, 5];
  const pages = [[1040, 660], [1920, 1080], [2560, 1440], [3840, 2160], [7680, 4320], [0, 0]];

  it('is never nothing, nor more than the choice allows, whatever the screen', () => {
    for (const choice of CHOICES)
      for (const screen of screens)
        for (const [width, height] of pages) {
          const steps = ladder(choice, { width, height, screen });
          expect(steps.length, `${choice} ${width} × ${height} @ ${screen}`).toBeGreaterThan(0);
          for (const { grade, fineness } of steps) {
            expect(fineness).toBeGreaterThan(0);
            expect(fineness).toBeLessThanOrEqual(GRADES[grade].finest);
            expect((width * height * fineness ** 2) / 1e6).toBeLessThanOrEqual(GRADES[grade].most + 1e-6);
          }
        }
  });

  it('goes far enough down for a slow computer, also on a very fine screen', () => {
    for (const choice of CHOICES)
      for (const screen of screens) {
        const steps = ladder(choice, { width: 1440, height: 900, screen });
        expect(steps.at(-1)!.fineness, `${choice} @ ${screen}`).toBeLessThan(0.7);
        expect(steps[0].fineness, `${choice} @ ${screen}`).toBeGreaterThan(GRADES[steps[0].grade].finest / 1.2);
      }
  });

  it('is fewer pictures rather than coarser ones for whoever wants them fine', () => {
    for (const screen of screens) {
      const [first, second, ...others] = ladder('fine', { width: 1440, height: 900, screen });
      expect(second).toEqual({ ...first, rate: 30 });
      for (const { rate } of others) expect(rate).toBe(30);
    }
  });

  it('is made of the pixels of the screen where that is possible', () => {
    const at = (screen: number, choice: Choice = 'fine') => ladder(choice, { width: 1440, height: 900, screen }).map(({ fineness }) => fineness);
    expect(at(1)[0]).toBe(2);
    expect(at(1.25)[0]).toBe(1.875);
    expect(at(1.75)[0]).toBe(1.75);
    expect(at(2, 'auto').slice(0, 4)).toEqual([2, 1.6, 1.5, 1.2]);
    expect(at(3)[0]).toBe(1.7999999999999998);
    expect(at(1, 'smooth')).toEqual([1, 0.8, 0.6]);
  });

  it('has a picture at every refresh while somebody moves the view, if the card is quick enough', () => {
    const quick = { each: 0.5, hertz: 120 };
    const pace = new Pace();
    expect(play(pace, quick).pictures).toBe(60);
    pace.lively = Infinity;
    expect(play(pace, quick, 20).pictures).toBe(120);
    pace.lively = -Infinity;
    expect(play(pace, quick, 20).pictures).toBe(60);
    const slow = new Pace();
    slow.lively = Infinity;
    expect(play(slow, { each: 4, hertz: 120 }).pictures).toBeLessThanOrEqual(60);
  });
});
