import { describe, expect, it } from 'vitest';
import { BOARD as board } from '../board';
import type { PlacedPiece, SceneryItem } from '../layout';
import { normAngle, pose, seenFrom } from '../math';
import { getDef } from '../pieces';
import {
  type Fitted,
  PLATFORM_GAP,
  PLATFORM_TOP,
  floorAt,
  getSceneryDef,
  handOf,
  isSceneryKind,
  loosePose,
  measuresOf,
  plainKind,
  platformBeside,
  sceneryConflict,
  toMeasure,
  trackHitsScenery,
} from '.';

const HIGH = 55;

/** A line of pieces of one kind along the x axis, so far to the north of it and so high up. */
const line = (def: string, y = 0, z = 0, count = 3): PlacedPiece[] =>
  Array.from({ length: count }, (_, i) => ({ id: `${def}:${y}:${i}`, def, pose: pose(i * getDef(def).paths[0].len, y, 0, z) }));
const put = ({ kind, pose: at, variant = 0.5 }: Fitted, id = kind): SceneryItem => ({ id, kind, pose: at, variant });
const at = (kind: string, pieces: PlacedPiece[], x: number, y: number, scenery: SceneryItem[] = [], turned = false) => platformBeside(kind, { pieces, scenery }, x, y, { turned })!;
const why = (item: SceneryItem, pieces: PlacedPiece[] = [], scenery: SceneryItem[] = []) => sceneryConflict(item, pieces, scenery, board);
const depthOf = (kind: string): number => (getSceneryDef(kind).footprint as { d: number }).d;

describe('a platform made to measure', () => {
  it('has its size in its name, unless that is the usual one', () => {
    expect(toMeasure('island', { wide: 31.9, level: HIGH })).toBe('island~31.9^55');
    expect(toMeasure('island-roof-cn', { wide: 42.4 })).toBe('island-roof~42.4-cn');
    expect(toMeasure('platform', { level: 110 })).toBe('platform^110');
    expect(toMeasure('island', { wide: 50.4, level: 0 })).toBe('island');
    for (const kind of ['island', 'island~31.9^55', 'island-stairs~24-cn', 'platform-roof^110-cn', 'house']) {
      const { plain, ...size } = measuresOf(kind);
      expect(toMeasure(plain, size), kind).toBe(kind);
    }
    expect(plainKind('island-stairs~31.9^55-cn')).toBe('island-stairs-cn');
  });

  it('is only what can be made', () => {
    for (const kind of ['island~24', 'island-end~92^20', 'platform-doors^55-cn', 'platform^165']) expect(isSceneryKind(kind), kind).toBe(true);
    for (const kind of ['island~12', 'island~93', 'platform~40', 'platform^10', 'platform^166', 'platform-wood^55', 'house~40', 'house^55', 'island~', 'island^55~40']) expect(isSceneryKind(kind), kind).toBe(false);
  });

  it('is as wide and as high as it says, and stands on its columns', () => {
    const { top, height, feet, trackside, footprint } = getSceneryDef('island~31.9^55');
    expect(footprint).toMatchObject({ w: 140, d: 31.9 });
    expect(top).toBeCloseTo(HIGH + PLATFORM_TOP, 6);
    expect(height).toBe(getSceneryDef('island').height + HIGH);
    expect(trackside!.offset).toBeCloseTo(PLATFORM_GAP + 31.9 / 2, 6);
    expect(feet!.on.every(({ w, d }) => w < 10 && d < 10)).toBe(true);
    // the stairs come down to the ground
    expect(getSceneryDef('island-stairs^55').feet!.on.some(({ w }) => w > 100)).toBe(true);
  });
});

describe('an island', () => {
  it('fills the room between two tracks, whichever of them it is held near', () => {
    for (const [apart, kind] of [[74, 'island'], [66, 'island~42.4'], [55.5, 'island~31.9']] as const) {
      const pieces = [...line('S280'), ...line('S280', apart)];
      for (const y of [apart * 0.3, apart * 0.7]) {
        const fitted = at('island', pieces, 300, y);
        expect(fitted.kind).toBe(kind);
        expect(fitted.pose.y).toBeCloseTo(apart / 2, 6);
        expect(why(put(fitted), pieces)).toBeNull();
      }
    }
  });

  it('has its usual width beside a single line, or where the next one is too near or too far off', () => {
    for (const other of [[], line('S280', 37), line('S280', 140)]) {
      const fitted = at('island-roof', [...line('S280', 0), ...other], 300, -20);
      expect(fitted.kind).toBe('island-roof');
      expect(fitted.pose.y).toBeCloseTo(-PLATFORM_GAP - depthOf('island-roof') / 2, 6);
    }
  });

  it('lies the same way round all along the line, until somebody turns it', () => {
    const pieces = [...line('S280'), ...line('S280', 74)];
    const ways = [10, 64].map((y) => at('island', pieces, 300, y).pose.h);
    expect(Math.abs(normAngle(ways[0] - ways[1]))).toBeLessThan(1e-6);
    expect(Math.abs(normAngle(at('island', pieces, 300, 10, [], true).pose.h - ways[0]))).toBeCloseTo(Math.PI, 6);
  });
});

describe('platforms in a row', () => {
  it('run on from each other, even where the pieces are no multiple of their length', () => {
    const pieces = line('KS248', 0, 0, 4);
    const first = put(at('platform', pieces, 450, 20), 'first');
    const next = put(at('platform-roof', pieces, first.pose.x + 120, 20, [first]), 'next');
    expect(next.pose.x).toBeCloseTo(first.pose.x + 140, 6);
    const last = put(at('platform-end', pieces, first.pose.x - 90, 20, [first, next]), 'last');
    expect(last.pose.x).toBeCloseTo(first.pose.x - 105, 6);
    for (const [one, others] of [[next, [first]], [last, [first, next]]] as const) expect(why(one, pieces, [...others])).toBeNull();
    // on the other side of the line there is none to run on from
    expect(at('platform', pieces, first.pose.x + 120, -20, [first]).pose.x).not.toBeCloseTo(first.pose.x + 140, 1);
  });

  it('end with one that falls away from the others', () => {
    const pieces = [...line('S280'), ...line('S280', 74)];
    // seen from the track: the front of this one looks to the south
    const first = put(at('platform', pieces, 280, 95), 'first');
    for (const [x, hand] of [[375, 'right'], [185, 'left']] as const) {
      expect(handOf(at('platform-end', pieces, x, 95, [first]).variant!), hand).toBe(hand);
      expect(handOf(at('platform-end', pieces, x, 95, [first], true).variant!)).not.toBe(hand);
    }
    // the ramp of an island is at its own right
    const island = put(at('island', pieces, 280, 37), 'island');
    for (const x of [375, 185]) {
      const end = at('island-end', pieces, x, 37, [island]);
      expect(Math.sign(seenFrom(end.pose, island.pose.x, island.pose.y).x)).toBe(-1);
      expect(why(put(end), pieces, [island])).toBeNull();
    }
  });
});

describe('beside a viaduct', () => {
  it('a platform is as high as the line, and stands on the ground', () => {
    for (const def of ['HS280', 'KS248V', 'KS248VPC', 'KWS248V', 'HDS280']) {
      const pieces = line(def, 0, HIGH);
      for (const y of [-45, 45]) {
        for (const kind of ['platform', 'platform-roof', 'platform-stairs', 'platform-doors', 'platform-end', 'island']) {
          const fitted = at(kind, pieces, 300, y);
          expect(fitted.kind, `${kind} by ${def}`).toBe(`${kind}^55`);
          expect(fitted.pose.z).toBe(0);
          expect(why(put(fitted), pieces), `${kind} by ${def}`).toBeNull();
        }
      }
    }
  });

  it('an island lies between two of them, with single or with double track', () => {
    // the second track of a double one is to the right of the first
    for (const [def, off, kind, middle] of [['HS280', 74, 'island-stairs^55', 37], ['KS248V', 66, 'island-stairs~42.4^55', 33], ['KWS248V', 120, 'island-stairs~63.4^55', 43.5]] as const) {
      const pieces = [...line(def, 0, HIGH), ...line(def, off, HIGH)];
      const fitted = at('island-stairs', pieces, 300, middle - 5);
      expect(fitted.kind).toBe(kind);
      expect(fitted.pose.y).toBeCloseTo(middle, 6);
      expect(why(put(fitted), pieces)).toBeNull();
    }
  });

  it('there is none of boards, and none beside a bridge, a slope, or in a hill', () => {
    expect(platformBeside('platform-wood', { pieces: line('HS280', 0, HIGH), scenery: [] }, 300, 30)).toBeNull();
    for (const [def, z] of [['GB140', HIGH], ['TN280', 0], ['S280^10', 0], ['TT160', 0]] as const) {
      expect(platformBeside('platform', { pieces: [{ id: 'one', def, pose: pose(0, 0, 0, z) }], scenery: [] }, 100, 30), def).toBeNull();
    }
    // too low for the arms under it, or higher than anybody would build one
    for (const z of [15, 200]) expect(platformBeside('platform', { pieces: line('HS280', 0, z), scenery: [] }, 300, 30)).toBeNull();
  });

  const pieces = line('HS280', 0, HIGH);
  const raised = put(at('platform-roof', pieces, 210, 25), 'raised');

  it('things and tracks go under it, but not through its columns', () => {
    const [x, y] = [raised.pose.x, raised.pose.y];
    const thing = (kind: string, dx: number, dy: number): SceneryItem => ({ id: 'thing', kind, pose: pose(x + dx, y + dy), variant: 0.5 });
    expect(why(thing('bicycles', 0, 4), pieces, [raised])).toBeNull();
    expect(why(thing('bicycles', -35, 6), pieces, [raised])).toBe('scenery');
    // a pole for wires is too high for it
    expect(why(thing('power-pole', 0, 4), pieces, [raised])).toBe('scenery');
    expect(why(thing('power-pole', 0, 14), pieces, [raised])).toBeNull();
    // a line runs across under it, half way between two of its columns, and not beside one
    const across = (px: number): PlacedPiece => ({ id: 'across', def: 'S280', pose: pose(px, y - 140, Math.PI / 2) });
    expect(trackHitsScenery(across(x), [raised])).toBe(false);
    expect(trackHitsScenery(across(x + 25), [raised])).toBe(true);
  });

  it('people stand on it as high up as it is', () => {
    const def = getSceneryDef('people');
    const { x, y } = raised.pose;
    expect(floorAt(def, x, y, [raised])).toBeCloseTo(HIGH + PLATFORM_TOP, 6);
    const who: SceneryItem = { id: 'who', kind: 'people', variant: 0.5, pose: loosePose(def, { scenery: [raised] }, x, y, 0) };
    expect(who.pose.z).toBeCloseTo(HIGH + PLATFORM_TOP, 6);
    expect(why(who, pieces, [raised])).toBeNull();
  });
});
