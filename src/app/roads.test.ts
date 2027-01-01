import { beforeEach, describe, expect, it } from 'vitest';
import { besideCourse } from '../core/roads/course';
import { courseFor, isDrawn, middleOfRoad, openEnds, spotsOf } from '../core/roads/drawn';
import { strandsOf } from '../core/roads/strands';
import { compose } from '../core/math';
import { namesWithin } from '../core/moving';
import { getSceneryDef } from '../core/scenery';
import { useStore } from './store';
import { saveOf, tableFrom } from './store/saved';

const s = () => useStore.getState();
const said = () => s().toast?.text ?? '';
const roads = () => s().layout.scenery.filter(isDrawn);
const only = () => {
  expect(roads()).toHaveLength(1);
  return roads()[0];
};
const strands = () => strandsOf(s().layout.scenery);

/** Point somewhere, and click there. */
function click(x: number, y: number): void {
  s().pointerAt(x, y);
  s().clickTable(x, y);
}

/** Draw a road through these spots, and leave it at the last of them. */
function draw(kind: string, ...spots: [x: number, y: number][]): void {
  s().pickScenery({ kind });
  for (const [x, y] of spots) click(x, y);
  s().cancel();
  s().cancel();
}

/** Put something down, as if it had been turned to face that way. */
function put(kind: string, x: number, y: number): void {
  s().pickScenery({ kind });
  click(x, y);
  s().cancel();
}

beforeEach(() => {
  s().loadSample('start');
  s().clearTable();
  s().setMode('build');
  s().dismissToast(s().toast?.id ?? 0);
  useStore.setState({ past: [], future: [], tool: { type: 'select' }, selected: null });
});

describe('drawing a road from spot to spot', () => {
  it('begins with a click, and is one step longer with every further one', () => {
    s().pickScenery({ kind: 'road-own' });
    s().pointerAt(-300, 0);
    expect(s().prop).toMatchObject({ snapped: false, blocked: null, road: { step: 'begin' } });
    s().clickTable(-300, 0);
    expect(roads()).toHaveLength(0);
    expect(s().prop?.road?.step).toBe('stay');

    s().pointerAt(0, 90);
    expect(s().prop?.road?.step).toBe('go');
    s().clickTable(0, 90);
    expect(spotsOf(only())).toHaveLength(2);
    expect(s().prop?.road?.step).toBe('end');
    click(200, 60);
    click(300, -140);
    expect(spotsOf(only())).toHaveLength(4);
    for (const { x, y } of spotsOf(only())) expect(besideCourse(courseFor(only()), x, y).dist).toBeLessThan(1e-6);
    expect(s().past).toHaveLength(3);

    // another click where it has got to is the end of it
    s().clickTable(300, -140);
    expect(s().tool).toMatchObject({ type: 'scenery', kind: 'road-own' });
    expect(s().tool).not.toHaveProperty('begun');
    click(-300, 300);
    click(0, 300);
    expect(roads()).toHaveLength(2);
  });

  it('is shorter again by one spot after an undo, and goes on from there', () => {
    s().pickScenery({ kind: 'lane-own' });
    for (const [x, y] of [[-300, 0], [-100, 50], [100, -40]]) click(x, y);
    s().undo();
    expect(spotsOf(only())).toHaveLength(2);
    s().undo();
    expect(roads()).toHaveLength(0);
    click(-120, 60);
    const [from, to] = spotsOf(only());
    expect([from.x, from.y]).toEqual([-300, 0]);
    expect(Math.hypot(to.x + 120, to.y - 60)).toBeLessThan(8);
  });

  it('ends with Escape, which keeps it, and after another one there is nothing in the hand', () => {
    s().pickScenery({ kind: 'path-own' });
    click(-100, 0);
    click(100, 30);
    s().cancel();
    expect(s().tool).toMatchObject({ type: 'scenery' });
    expect(s().prop).toBeNull();
    only();
    s().cancel();
    expect(s().tool).toEqual({ type: 'select' });
    // and with Enter as well
    s().pickScenery({ kind: 'path-own' });
    click(-100, 100);
    s().endRoad();
    expect(s().tool).not.toHaveProperty('begun');
    only();
  });

  it('goes straight if it is pointed about that way, and stays so where it bends further on', () => {
    s().pickScenery({ kind: 'road-own' });
    for (const [x, y] of [[-400, 0], [-200, 4]]) click(x, y);
    expect(spotsOf(only())[1].y).toBeCloseTo(0, 9);
    s().pointerAt(-50, 3);
    expect(s().prop).toMatchObject({ item: { way: [{}, {}, { y: 0 }] } });
    s().clickTable(-50, 3);
    // a gentle turn is a bend that begins there
    click(150, 70);
    const course = courseFor(only());
    for (const x of [-380, -200, -60]) expect(Math.abs(besideCourse(course, x, 0).aside)).toBeLessThan(1e-6);
    expect(spotsOf(only())).toHaveLength(4);
  });

  it('has a round corner where it turns off from a straight stretch', () => {
    draw('road-own', [-300, 0], [0, 0], [0, 250]);
    const spots = spotsOf(only());
    expect(spots).toHaveLength(4);
    const [, into, out, end] = spots;
    expect(into).toMatchObject({ y: 0, h: 0 });
    expect(into.x).toBeCloseTo(-48);
    expect(out.x).toBeCloseTo(0);
    expect(out.y).toBeCloseTo(48);
    expect(end.h).toBeCloseTo(Math.PI / 2);
    const { tightest, len } = courseFor(only());
    expect(tightest).toBeGreaterThan(42);
    expect(len).toBeCloseTo(300 + 250 - 2 * 48 + (Math.PI / 2) * 48, 0);
  });

  it('closes to a ring', () => {
    s().pickScenery({ kind: 'lane-own' });
    for (const [x, y] of [[0, 100], [-97, 13], [20, -97], [98, 18]]) click(x, y);
    s().pointerAt(6, 93);
    expect(s().prop).toMatchObject({ snapped: true, blocked: null });
    s().clickTable(6, 93);
    expect(s().tool).not.toHaveProperty('begun');
    expect(strands()).toMatchObject([{ ends: ['ring', 'ring'] }]);
    const { x, y, len } = courseFor(only());
    x.forEach((at, i) => expect(Math.abs(Math.hypot(at, y[i]) - 100)).toBeLessThan(5));
    expect(Math.abs(len - 200 * Math.PI)).toBeLessThan(12);
  });

  it('begins where another one ends, and the two of them are one', () => {
    draw('road-own', [-300, 0], [0, 0]);
    s().pickScenery({ kind: 'road-own' });
    s().pointerAt(9, 7);
    expect(s().prop).toMatchObject({ snapped: true });
    s().clickTable(9, 7);
    click(200, 60);
    expect(spotsOf(roads()[1])[0]).toMatchObject({ x: 0, y: 0, h: 0 });
    expect(strands()).toMatchObject([{ ends: ['dead', 'dead'] }]);
  });

  it('runs into the side of another one at a right angle, and that is the end of it', () => {
    draw('road-own', [-300, 0], [300, 0]);
    s().pickScenery({ kind: 'lane-own' });
    click(-60, 250);
    s().pointerAt(20, 12);
    expect(s().prop).toMatchObject({ snapped: true, blocked: null });
    s().clickTable(20, 12);
    expect(s().tool).not.toHaveProperty('begun');
    const [, lane] = roads();
    const end = spotsOf(lane).at(-1)!;
    expect(end).toMatchObject({ y: 0 });
    expect(end.x).toBeCloseTo(20);
    expect(end.h).toBeCloseTo(-Math.PI / 2);
    expect(strands()).toMatchObject([{ ends: ['dead', 'dead'] }, { ends: ['dead', 'into'] }]);

    // and out of its side it goes in the same way
    s().pointerAt(500, 300);
    s().pointerAt(150, -5);
    s().clickTable(150, -5);
    click(140, -200);
    expect(spotsOf(roads()[2])[0].h).toBeCloseTo(-Math.PI / 2);
  });

  it('runs into itself', () => {
    draw('lane-own', [-300, 0], [0, 0], [120, 70], [40, 180], [-60, 100], [-100, 4]);
    expect(strands()).toMatchObject([{ ends: ['dead', 'into'] }, { ends: ['into', 'into'] }]);
  });

  it('goes on from a road that has been laid', () => {
    put('road', 0, 0);
    const [laid] = s().layout.scenery;
    const end = { x: 70 * Math.cos(laid.pose.h), y: 70 * Math.sin(laid.pose.h) };
    s().pickScenery({ kind: 'road-own' });
    s().pointerAt(end.x + 5, end.y + 8);
    expect(s().prop).toMatchObject({ snapped: true, blocked: null });
    s().clickTable(end.x + 5, end.y + 8);
    s().pointerAt(2.6 * end.x, 60);
    expect(s().prop).toMatchObject({ blocked: null, road: { step: 'go' } });
  });

  it.each(['field', 'river', 'hedge'])('does not take the edge of a %s for a road that it could go on from', (kind) => {
    put(kind, 0, 0);
    const [{ pose: at }] = s().layout.scenery;
    for (const end of getSceneryDef(kind).links!.ends) {
      const { x, y } = compose(at, { ...end, x: end.x + 12 * Math.cos(end.h), y: end.y + 12 * Math.sin(end.h) });
      s().pickScenery({ kind: 'path-own' });
      s().pointerAt(x, y);
      expect(s().prop).toMatchObject({ snapped: false, item: { pose: { x, y } }, road: { step: 'begin' } });
      s().cancel();
    }
  });

  it('has the trees go that are in its way, and nothing else', () => {
    put('tree', 0, 4);
    put('house', 200, 0);
    expect(s().layout.scenery).toHaveLength(2);
    s().pickScenery({ kind: 'road-own' });
    click(-200, 0);
    s().pointerAt(100, 0);
    expect(s().prop).toMatchObject({ blocked: null, road: { clears: [s().layout.scenery[0].id] } });
    s().pointerAt(300, 0);
    expect(s().prop).toMatchObject({ blocked: 'scenery' });
    s().clickTable(300, 0);
    expect(said()).toContain('别的场景');
    expect(s().layout.scenery).toHaveLength(2);
    click(100, 0);
    expect(s().layout.scenery.map(({ kind }) => kind)).toEqual(['house', 'road-own']);
    s().undo();
    expect(s().layout.scenery.map(({ kind }) => kind)).toEqual(['tree', 'house']);
  });

  it('comes back as it was from a file', () => {
    draw('dirt-own', [-300, 0], [-100, 60], [100, -40]);
    const table = tableFrom(JSON.parse(JSON.stringify(saveOf(s()))));
    expect(table?.layout.scenery).toEqual(s().layout.scenery);
  });
});

describe('pulling a road another way', () => {
  it('moves one of its spots, in one step', () => {
    draw('lane-own', [-300, 0], [-100, 60], [100, -40], [300, 30]);
    const { id } = only();
    const { past } = s();
    for (const y of [70, 80, 90]) s().pullRoad(id, 1, -100, y);
    expect(spotsOf(only())[1].y).toBeCloseTo(60);
    expect(s().prop).toMatchObject({ item: { id }, road: { step: 'pull' } });
    s().setRoadDown();
    expect(spotsOf(only())[1]).toEqual({ x: -100, y: 90 });
    expect(s().prop).toBeNull();
    expect(s().past).toHaveLength(past.length + 1);
  });

  it('joins an end of it to another one, whichever that is', () => {
    draw('road-own', [-300, 0], [300, 0]);
    draw('lane-own', [-100, 100], [0, 135], [100, 100]);
    const [, { id }] = roads();
    s().pullRoad(id, 0, -103, 9);
    expect(s().prop).toMatchObject({ snapped: true, blocked: null });
    s().setRoadDown();
    s().pullRoad(id, 2, 120, -6);
    s().setRoadDown();
    expect(strands()).toMatchObject([{ ends: ['dead', 'dead'] }, { ends: ['into', 'into'] }]);
    expect(spotsOf(roads()[1])).toHaveLength(3);
  });

  it('stays where it was if there is no room', () => {
    draw('lane-own', [-300, 0], [-100, 0], [100, 0]);
    const { id } = only();
    s().pullRoad(id, 2, 100, 9000);
    expect(s().prop).toMatchObject({ blocked: 'outside' });
    s().setRoadDown();
    expect(said()).toContain('桌面');
    expect(spotsOf(only())[2]).toMatchObject({ x: 100, y: 0 });
  });
});

describe('a road that is picked up again', () => {
  /** Press on something at a spot of it, draw it so far away, and let go. */
  function move(id: string, [x, y]: [number, number], dx: number, dy: number, turns = 0): void {
    const at = (mx: number, my: number) => ({ x: mx, y: my, lean: { x: 0, y: 0 }, grain: 1 });
    expect(s().lift(id, at(x, y), 0)).toBe(true);
    s().pointerAt(x + dx, y + dy, { x: 0, y: 0 }, 1);
    for (let i = 0; i < turns; i++) s().turn(1);
    s().putDown(true);
  }

  it('goes with the mouse as it is, and what is on it goes along', () => {
    draw('road-own', [-300, 0], [0, 90], [200, 60]);
    const middle = middleOfRoad(only());
    put('car', middle.x, middle.y);
    const [road, car] = [only(), s().layout.scenery.find(({ kind }) => kind === 'car')!];
    const { past } = s();
    move(road.id, [0, 90], 60, -200);
    expect(said()).toBe('');
    spotsOf(only()).forEach(({ x, y }, i) => {
      expect(x).toBeCloseTo(spotsOf(road)[i].x + 60, 9);
      expect(y).toBeCloseTo(spotsOf(road)[i].y - 200, 9);
    });
    const after = s().layout.scenery.find(({ id }) => id === car.id)!.pose;
    expect(after.x).toBeCloseTo(car.pose.x + 60, 9);
    expect(after.y).toBeCloseTo(car.pose.y - 200, 9);
    expect(after.h).toBeCloseTo(car.pose.h, 9);
    expect(s().past).toHaveLength(past.length + 1);
    s().undo();
    expect(only()).toEqual(road);
  });

  it('turns about the spot that the mouse has hold of', () => {
    draw('lane-own', [-200, 0], [0, 0]);
    move(only().id, [0, 0], 0, 100, 6);
    const [a, b] = spotsOf(only());
    expect(b.x).toBeCloseTo(0, 9);
    expect(b.y).toBeCloseTo(100, 9);
    expect(a.x).toBeCloseTo(0, 9);
    expect(a.y).toBeCloseTo(-100, 9);
  });

  it('goes on from the end of another one that it comes near to', () => {
    put('road', 100, 200);
    draw('road-own', [-400, -200], [-200, -200]);
    const [, last] = spotsOf(only());
    const west = openEnds(s().layout.scenery.find(({ kind }) => kind === 'road')!).reduce((a, b) => (a.x < b.x ? a : b));
    move(only().id, [-200, -200], west.x - last.x + 9, west.y - last.y - 7);
    const end = spotsOf(only())[1];
    expect(end.x).toBeCloseTo(west.x, 6);
    expect(end.y).toBeCloseTo(west.y, 6);
    // both of them are one road there
    expect(strands().every(({ mains }) => mains.every((main) => !main))).toBe(true);
  });

  it('is put back if there is no room for it', () => {
    draw('road-own', [-300, 0], [0, 0]);
    put('house', 0, 260);
    const { layout } = s();
    move(only().id, [0, 0], 0, 250);
    expect(s().layout).toBe(layout);
    expect(said()).not.toBe('');
  });

  it('is in a frame if its middle is', () => {
    draw('road-own', [-300, 0], [0, 90], [200, 60]);
    const { layout } = s();
    const { x, y } = middleOfRoad(only());
    const within = (cx: number, cy: number): string[] => namesWithin(layout, () => 0, (a, b) => Math.hypot(a - cx, b - cy) < 5);
    expect(within(x, y)).toEqual([only().id]);
    expect(within(-300, 0)).toEqual([]);
  });
});
