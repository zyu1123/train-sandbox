import { describe, expect, it } from 'vitest';
import { DEG, normAngle } from './math';
import { NO_PORT, pathPoseAt } from './path';
import { portPose, snapPose } from './layout';
import { BUFFER_DEPTH, PIECES, getDef, isPieceId } from './pieces';

describe('the parts box', () => {
  it('every path starts and ends exactly on the ports it names', () => {
    for (const def of PIECES) {
      for (const path of def.paths) {
        const a = def.ports[path.a].pose;
        const { start } = path.bends[0];
        expect(start.x).toBeCloseTo(a.x, 9);
        expect(start.y).toBeCloseTo(a.y, 9);
        // a port's heading points out of the piece; a path starts heading in
        expect(normAngle(start.h + Math.PI - a.h)).toBeCloseTo(0, 9);
        if (path.b === NO_PORT) continue; // it ends at a buffer stop
        const b = def.ports[path.b].pose;
        const end = pathPoseAt(path, path.len);
        expect(end.x).toBeCloseTo(b.x, 9);
        expect(end.y).toBeCloseTo(b.y, 9);
        expect(normAngle(end.h - b.h)).toBeCloseTo(0, 9);
      }
    }
  });

  it('the 541-15 turnout is as long as its diverging route reaches', () => {
    const diverging = getDef('PR541-15').ports[2].pose;
    expect(diverging.x).toBeCloseTo(140.02, 2);
    expect(diverging.y).toBeCloseTo(-18.43, 2);
    expect(diverging.h).toBeCloseTo(-15 * DEG, 9);
  });

  it('left and right turnouts mirror each other', () => {
    const left = getDef('PL541-15').ports[2].pose;
    const right = getDef('PR541-15').ports[2].pose;
    expect(left.x).toBeCloseTo(right.x, 9);
    expect(left.y).toBeCloseTo(-right.y, 9);
    expect(left.h).toBeCloseTo(-right.h, 9);
  });

  it('eight 45° curves turn a full circle', () => {
    const curve = getDef('C280-45');
    expect(curve.paths[0].len * 8).toBeCloseTo(2 * Math.PI * 280, 9);
  });

  it('the two tracks of a crossing meet at right angles in the middle of both', () => {
    const { paths, states } = getDef('X37-90');
    const [a, b] = paths.map((path) => pathPoseAt(path, path.len / 2));
    expect(a.x).toBeCloseTo(b.x, 9);
    expect(a.y).toBeCloseTo(b.y, 9);
    expect(Math.abs(normAngle(a.h - b.h))).toBeCloseTo(90 * DEG, 9);
    // there is nothing to switch, and no way from one to the other
    expect(states).toBeUndefined();
    expect(new Set(paths.flatMap((path) => [path.a, path.b])).size).toBe(4);
  });

  it('two short straights are as long as a crossing', () => {
    expect(getDef('S18.5').paths[0].len * 2).toBeCloseTo(getDef('X37-90').paths[0].len, 9);
  });

  it('a buffer stop has one end to join, and its track stops short of the buffers', () => {
    const { ports, paths } = getDef('E70');
    expect(ports).toHaveLength(1);
    expect(paths[0].b).toBe(NO_PORT);
    expect(paths[0].len).toBeCloseTo(70 - BUFFER_DEPTH, 9);
  });
});

describe('points and crossings', () => {
  const end = (id: string, port: number) => {
    const { x, y, h } = getDef(id).ports[port].pose;
    return [x, y, h / DEG].map((v) => +v.toFixed(2));
  };

  it('end where those of TOMIX do', () => {
    expect(end('PL280-30', 1)).toEqual([140, 0, 0]);
    expect(end('PL280-30', 2)).toEqual([140, 37.51, 30]);
    expect(end('PR140-30', 2)).toEqual([70, -18.76, -30]);
    expect(end('PY280-15', 1)).toEqual([72.47, 9.54, 15]);
    expect(end('PY280-15', 2)).toEqual([72.47, -9.54, -15]);
    expect(end('PRL541/280-15', 2)).toEqual([140.02, -18.43, -15]);
    expect(end('PRL541/280-15', 3)).toEqual([140.02, 18.43, 15]);
    expect(end('PLR541/280-15', 2)).toEqual([140.02, 18.43, 15]);
    expect(end('CPR317/280-45', 1)).toEqual([224.15, -92.85, -45]);
    expect(end('CPR317/280-45', 2)).toEqual([197.99, -82.01, -45]);
    expect(end('PX280', 3)).toEqual([280, -37, 0]);
    expect(end('XR140-15', 2)).toEqual([0, 18.76, 165]);
    expect(end('PXR140-15', 3)).toEqual([140, -18.76, -15]);
    expect(getDef('XL140-15').paths[1].len).toBeCloseTo(144.94, 2);
  });

  it('run smoothly from one stretch into the next', () => {
    for (const { id, paths } of PIECES) {
      for (const path of paths) {
        for (const { from } of path.bends.slice(1)) {
          const [before, after] = [pathPoseAt(path, from - 1e-6), pathPoseAt(path, from + 1e-6)];
          expect(Math.hypot(before.x - after.x, before.y - after.y), id).toBeLessThan(1e-5);
          expect(Math.abs(normAngle(before.h - after.h)), id).toBeLessThan(1e-5);
        }
      }
    }
  });

  it('lead somewhere from every end, however they lie, unless they have to be thrown first', () => {
    for (const { id, states, paths, ports, form } of PIECES) {
      if (!states) continue;
      // every way is open in one of the states, and two that are open at once have no end in common
      expect(new Set(states.flat()).size, id).toBe(paths.length);
      for (const open of states) {
        const ends = open.flatMap((i) => [paths[i].a, paths[i].b]);
        expect(new Set(ends).size, id).toBe(ends.length);
      }
      // the whole of a slip or of a double crossover can be run through in either state
      if (states[0].length > 1 && form !== 'crossover') for (const open of states) expect(open.length * 2, id).toBe(ports.length);
    }
  });

  it('take a line over to the next track', () => {
    // a small turnout and a small curve back; a sharp one and two short curves
    for (const [points, back, count, apart] of [['PL140-30', 'C140-30', 1, 37.51], ['PL280-30', 'C280-15', 2, 75.03]] as const) {
      let at = getDef(points).ports[2].pose;
      for (let i = 0; i < count; i++) {
        const piece = { id: 'c', def: back, pose: snapPose(getDef(back), 1, at) };
        at = portPose(piece, 0);
      }
      expect(at.y).toBeCloseTo(apart, 2);
      expect(at.h).toBeCloseTo(0, 9);
    }
  });
});

describe('the catalogue', () => {
  it('has a name for every part, and a number for all that somebody makes', () => {
    expect(new Set(PIECES.map(({ id }) => id)).size).toBe(PIECES.length);
    for (const { id, model, frame, made, system } of PIECES) {
      if (frame === 'tunnel' || made) expect(model, id).toBeUndefined();
      else expect(model?.no, id).toMatch(system === 'k' ? /^20-\d{3}$/ : /^\d{4}$/);
    }
    expect(PIECES.length).toBeGreaterThan(120);
  });

  it('keeps every part there ever was, or old tables could not be read', () => {
    const first = ['S280', 'S140', 'S70', 'S18.5', 'C280-45', 'C317-45', 'C541-15', 'PL541-15', 'PR541-15', 'X37-90', 'E70'];
    const second = ['HS280', 'HS140', 'HC280-45', 'HC317-45', 'HC541-15', 'TB280', 'GB140', 'TN280', 'TN140', 'TN280-2'];
    for (const id of [...first, ...second]) expect(isPieceId(id), id).toBe(true);
  });

  it('bends the two tracks of a double curve round one middle, 37 mm apart', () => {
    for (const id of ['DC317-45', 'DC465-45', 'DC539-22.5-SL', 'TC317-45-2']) {
      const { paths, ports } = getDef(id);
      expect(1 / paths[1].bends[0].k - 1 / paths[0].bends[0].k, id).toBeCloseTo(37, 9);
      const [a, b] = [ports[1].pose, ports[3].pose];
      expect(Math.hypot(a.x - b.x, a.y - b.y), id).toBeCloseTo(37, 9);
      expect(a.h, id).toBeCloseTo(b.h, 9);
    }
  });
});
