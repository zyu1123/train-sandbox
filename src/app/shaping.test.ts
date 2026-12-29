import { beforeEach, describe, expect, it } from 'vitest';
import { pose } from '../core/math';
import { Track } from '../core/samples/kit';
import { WATER } from '../core/terrain/field';
import { groundOf } from '../core/terrain/ground';
import { useStore } from './store';
import { saveOf, tableFrom } from './store/saved';

const s = () => useStore.getState();
const said = () => s().toast?.text ?? '';
const ground = () => groundOf(s().layout);

/** Track as it is laid from west to east across the middle of an empty table. */
function lay(plan: string): void {
  const track = new Track();
  track.line(pose(-840, 0), plan);
  s().layAll(track.pieces.map(({ def, pose: at }) => ({ def, pose: at })));
}

/** Put something down where a click on level ground would. */
function put(kind: string, x: number, y: number): void {
  s().pickScenery({ kind });
  s().pointerAt(x, y);
  s().clickTable(x, y);
  s().cancel();
}

/** Press, go from one place to the other, and let go. */
function stroke(x0: number, y0: number, x1: number, y1: number, seconds = 1): void {
  const steps = Math.round(seconds * 30);
  const spot = (i: number) => ({ x: x0 + ((x1 - x0) * i) / steps, y: y0 + ((y1 - y0) * i) / steps });
  for (let i = 0; i < steps; i++) s().stroke(spot(i), spot(i + 1), 1 / 30);
  s().endStroke();
}

const raise = (x: number, y0: number, y1: number): void => {
  s().pickBrush('raise');
  s().setBrushSize(2);
  stroke(x, y0, x, y1, 6);
  stroke(x, y1, x, y0, 6);
  s().cancel();
};
const river = (x: number): void => {
  s().pickBrush('river');
  s().setBrushSize(1);
  stroke(x, -700, x, 700);
  s().cancel();
};

beforeEach(() => {
  s().loadSample('start');
  s().clearTable();
  s().setMode('build');
  s().setBrushSize(1);
  s().dismissToast(s().toast?.id ?? 0);
  useStore.setState({ past: [], future: [] });
});

describe('working on the ground', () => {
  it('is one step for every stroke, however long it is', () => {
    s().pickBrush('raise');
    stroke(0, 0, 200, 0, 2);
    expect(s().past).toHaveLength(1);
    expect(ground().at(100, 0)).toBeGreaterThan(40);
    const made = s().layout.terrain;
    s().undo();
    expect(s().layout.terrain).toBeUndefined();
    s().redo();
    expect(s().layout.terrain).toBe(made);
  });

  it('is nothing for the wrong hand, nor while the trains run', () => {
    stroke(0, 0, 200, 0);
    s().pickBrush('raise');
    s().setMode('run');
    stroke(0, 0, 200, 0);
    expect(s().layout.terrain).toBeUndefined();
    expect(s().past).toHaveLength(0);
  });

  it('takes no step if nothing comes of it', () => {
    s().pickBrush('clear');
    stroke(0, 0, 200, 0);
    expect(s().past).toHaveLength(0);
  });

  it('puts the brush down by the same button, and makes it larger as other things are turned', () => {
    s().pickBrush('dig');
    s().turn(1);
    expect(s().brushSize).toBe(2);
    s().turn(1);
    expect(s().brushSize).toBe(0);
    s().pickBrush('dig');
    expect(s().tool).toEqual({ type: 'select' });
  });

  it('can be flattened all at once, and that undone', () => {
    raise(0, -100, 100);
    const made = s().layout.terrain;
    s().levelAll();
    expect(s().layout.terrain).toBeUndefined();
    s().undo();
    expect(s().layout.terrain).toBe(made);
  });

  it('is there still when it is put up again', () => {
    raise(-300, -100, 100);
    river(400);
    const again = tableFrom(saveOf(s())).layout;
    for (const [x, y] of [[-300, 0], [-230, 60], [400, 0], [0, 0]]) expect(groundOf(again).at(x, y)).toBeCloseTo(ground().at(x, y), 0);
  });

  it('leaves nothing behind when the table is cleared', () => {
    raise(0, 0, 0);
    s().clearTable();
    expect(s().layout.terrain).toBeUndefined();
    s().undo();
    expect(s().layout.terrain).toBeDefined();
  });
});

describe('what is on the table already', () => {
  it('goes up with a hill, and comes to no harm', () => {
    put('house', 0, 200);
    put('tree', 60, -160);
    raise(0, -300, 300);
    expect(s().layout.scenery).toHaveLength(2);
    for (const item of s().layout.scenery) expect(ground().standing(item)).toBeGreaterThan(30);
  });

  it('is taken away where there is a river now, and comes back with one step', () => {
    put('house', 0, 200);
    put('tree', 0, -200);
    put('tree', 300, -200);
    const { scenery } = s().layout;
    river(0);
    expect(s().layout.scenery).toEqual([scenery[2]]);
    expect(said()).toContain('有 2 样场景没地方站了');
    s().undo();
    expect(s().layout.scenery).toEqual(scenery);
    expect(s().layout.terrain).toBeUndefined();
  });

  it('is a tunnel where it is track, and a dam in a river unless it is a bridge', () => {
    lay('S280*2 TB280 S280*2');
    raise(-560, -100, 100);
    expect(ground().tunnels.bores).toHaveLength(1);
    expect(s().toast?.text ?? '').not.toContain('路堤');
    river(-140);
    expect(said()).not.toContain('路堤');
    expect(ground().at(-140, 0)).toBeLessThan(WATER);
    river(300);
    expect(said()).toContain('换成铁路桥');
    expect(ground().at(300, 0)).toBe(0);
    // it is not told again of what has been there before
    s().dismissToast(s().toast!.id);
    s().pickBrush('raise');
    stroke(-600, 400, -580, 400, 0.3);
    expect(said()).toBe('');
  });
});

describe('on ground that is not level', () => {
  /** Straight down on a spot, as if from high above. */
  const click = (x: number, y: number): void => {
    s().pointerAt(x, y);
    s().clickTable(x, y);
  };

  it('things stand on the slope that is pointed at, and none but boats in the water', () => {
    raise(0, -200, 200);
    river(500);
    put('house', 0, 0);
    put('tree', 90, 40);
    const [house, tree] = s().layout.scenery;
    expect(ground().standing(house)).toBeGreaterThan(80);
    expect(Math.abs(ground().standing(tree) - ground().at(90, 40))).toBeLessThan(6);
    put('tree', 500, 0);
    expect(said()).toContain('这里是水');
    expect(s().layout.scenery).toHaveLength(2);
    put('rowing-boat', 500, 0);
    expect(ground().standing(s().layout.scenery[2])).toBe(WATER);
  });

  it('a line of sight that leans meets the slope and not the table behind it', () => {
    raise(0, -200, 200);
    s().pickScenery({ kind: 'tree' });
    // seen from the south, half way down: what is 100 mm high hides what is as far behind it
    s().pointerAt(0, 60, { x: 0, y: -1 });
    const { x, y } = s().prop!.item.pose;
    expect([x, y < 0]).toEqual([0, true]);
    expect(ground().at(x, y)).toBeCloseTo(60 - y, 0);
  });

  it('track goes on through a mountain, and what stands in its way is told', () => {
    lay('S280*2');
    raise(0, -200, 200);
    s().pickPart('S280');
    for (let i = 0; i < 4; i++) click(-280 + 280 * i, 0);
    s().cancel();
    expect(s().layout.pieces).toHaveLength(6);
    expect(ground().tunnels.bores).toHaveLength(1);
    expect(ground().tunnels.gates).toHaveLength(2);
  });

  it('a house over a tunnel stays above it, and one that would open it cannot be put there', () => {
    lay('S280*6');
    raise(0, -200, 200);
    put('house', 0, 0);
    expect(said()).toBe('');
    const [house] = s().layout.scenery;
    expect(ground().standing(house)).toBeGreaterThan(80);
    expect(ground().tunnels.bores).toHaveLength(1);
  });
});
