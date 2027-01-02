import { describe, expect, it } from 'vitest';
import type { Aspect } from '../core/interlocking';
import { trainType } from '../data/trains';
import { SIGNALS, colourOf, describeAspect, describeLoad, trainName } from './labels';

describe('a goods train', () => {
  it('is called after its wagons', () => {
    const goods = trainType('ef210').goods!;
    expect(describeLoad(goods, ['container-0', 'container-1'])).toBe('集装箱列车');
    expect(describeLoad(goods, ['army-tank', 'yo', 'seki'])).toBe('自编列车');
    expect(describeLoad(goods, [])).toBe('单机');
  });
});

describe('a train', () => {
  it('is called after its type, or after both that it is made up of', () => {
    const e6 = { type: 'e6', livery: '', cars: 7 };
    expect([trainName({ type: 'e5' }), trainName({ type: 'e5' }, true)]).toEqual(['E5系新干线', 'E5系']);
    expect(trainName({ type: 'e5', behind: e6 })).toBe('E5系＋E6系');
    const two = { type: 'cr400af', behind: { type: 'cr400af', livery: '', cars: 8 } };
    expect([trainName(two), trainName(two, true)]).toEqual(['CR400AF 重联', 'CR400AF×2']);
    expect(trainName({ type: 'd51', double: true })).toBe('D51 双机');
  });

  it('is called after its engines if somebody has coupled it together, and after its wagons without any', () => {
    const [d51, hxd1, yo, hoki, coach] = ['d51:brown/engine+tender', 'hxd1:daqin/half-a+half-b', 'ef210/yo', 'ef210/hoki', 'd51:brown/coach'];
    const called = (...row: string[]) => trainName({ type: row[0].split(/[:/]/)[0], row }, true);
    expect([called(d51, yo), called(d51, yo, d51), called(d51, yo, hxd1), called(d51, yo, hxd1, d51)]).toEqual(['D51', 'D51 双机', 'D51＋HXD1', 'D51 等 3 台机车']);
    expect(trainName({ type: 'hxd1', row: [`<${d51}`, yo, hxd1] })).toBe('HXD1＋D51');
    expect([called(yo, yo), called(yo, hoki), called(coach, coach), called(coach, yo)]).toEqual(['守车', '混编车厢', '葡萄色座席车', '混编车厢']);
  });

  it('has the colour of its engine, and none of its own without one', () => {
    const spec = { type: 'd51', livery: 'brown', cars: 1 };
    expect(colourOf({ ...spec, row: ['d51:brown/engine+tender', 'd51:brown/coach'] })).toBe(colourOf(spec));
    expect(colourOf({ ...spec, row: ['d51:brown/coach'] })).not.toBe(colourOf(spec));
  });
});

describe('the signals', () => {
  it('are those that TOMIX makes', () => {
    expect(SIGNALS.map(({ kind, model }) => [kind, model])).toEqual([['signal', '5564'], ['signal-home', '5562']]);
  });
});

describe('what a signal says', () => {
  const said = (kind: string) => (['stop', 'slow', 'caution', 'clear'] as Aspect[]).map((aspect) => describeAspect(kind, aspect));

  it('is something else for each of its lamps', () => {
    expect(new Set(said('signal-home')).size).toBe(4);
    expect(said('signal-home').map((text) => text.split('（')[0])).toEqual(['红灯', '双黄灯', '黄灯', '绿灯']);
  });

  it('counts the free blocks, which one of three lamps does only up to two', () => {
    expect(describeAspect('signal', 'caution')).toContain('一个区间');
    expect(describeAspect('signal-home', 'caution')).toContain('两个区间');
    expect(describeAspect('signal', 'clear')).toContain('两个以上');
    expect(describeAspect('signal-home', 'clear')).toContain('三个以上');
  });
});
