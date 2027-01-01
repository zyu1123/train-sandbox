import { tableOf } from '../board';
import { DEG, pose } from '../math';
import { LEVEL } from '../pieces';
import { EAST, type Sample, Stage, Track, WEST, placeOn, spaced } from './kit';

/** A line that winds up a hill: twice round the table, over itself on the way up and through the hill on the way down. */
export const pass: Sample = {
  id: 'pass',
  name: '翻山的盘山线',
  about: '一米八长的桌子上，一条线盘了两圈，中间从自己头上跨过去。上山走高架、上承桁架桥和拱桥，下山钻弯道隧道。前进型拉着货车慢慢爬坡，东风 4B 带着绿皮车正往山下走。',

  build() {
    const board = tableOf(1800, 900);
    const track = new Track();
    // where the line passes over itself; the bridge lies askew
    const [cx, cy] = [-140, -245];
    const askew = 15 * DEG;
    const from = (h: number, z: number) => pose(cx - 140 * Math.cos(h), cy - 140 * Math.sin(h), h, z);
    // from the bridge over the arches, down round the inner circle and through the hill
    const down = track.line(from(askew, LEVEL), 'TB280 HR541 AR140*2 AR70 L280-*4 S280-*2 S140- S99*2 S72.5 L280*2 TL280*2 S70');
    // under the bridge, past the halt and up round the outer one
    const up = track.line(down.end, 'R541 S280 L541 S140*2 S70 L354+*4 S280+ S99+ S72.5+ HS99 DT280 HS140 HL354*4 AR70 HL541');

    const stage = new Stage(track.pieces, 81, { board, region: 'china' });
    // ---- along the front: the halt, and the road past it
    const { x: haltX, y: haltY } = up.laid[4].piece.pose;
    stage.platforms([[haltX, haltY - 22]]);
    stage.put('halt-cn', pose(haltX, haltY - 57, WEST));
    const road = haltY - 104;
    stage.row('road', spaced(-630, 630, 140), road, EAST);
    stage.row('house', [-60, 0, 60, 120, 390, 450].map((x) => x + 20), road + 40, WEST);
    stage.row('building', [204, 346], road + 42, WEST, [0.34, 0.46]);

    // ---- in the valley: a hamlet on its road, and fields as far as they go
    const lane = 90;
    stage.row('road', spaced(-560, 560, 140), lane, EAST);
    const row = spaced(-189, 189, 54);
    stage.row('house', row, lane + 39, WEST);
    stage.row('house', row, lane - 39, EAST);
    stage.row('house', [-162, -54, 0, 108], lane + 96, WEST);
    for (const y of [lane + 67, lane + 167, lane - 67, lane - 167]) {
      const near = Math.abs(y - lane) < 100 ? 286 : 76;
      stage.row('field', spaced(near, near + 420, 140), y, EAST);
      stage.row('field', spaced(-near, -near - 140, 140), y, EAST);
    }
    stage.woods([-190, 190], [lane + 130, lane + 160], 6, 0.3);
    stage.woods([-190, 190], [lane - 150, lane - 80], 7, 0.2);

    // ---- woods all round, and thicker towards the hill
    stage.woods([-690, -520], [-140, 280], 34, 0.7);
    stage.woods([560, 730], [-60, 260], 12, 0.5);
    stage.woods([-440, 640], [300, 345], 14, 0.6);
    stage.woods([-890, -640], [-440, -280], 16, 0.7);
    stage.woods([690, 890], [-440, -250], 11, 0.5);
    for (const side of [-1, 1]) stage.woods([side * 760, side * 890], [330, 440], 10, 0.7);
    stage.woods([-420, 100], [-345, -335], 6, 0.5);
    // and along the road, but not before the halt
    for (const [from, to, clumps] of [[-600, 130, 6], [400, 600, 3]]) stage.woods([from, to], [road - 30, road - 25], clumps, 0.4);

    return {
      layout: stage.layout,
      trains: [
        // climbing round the outer circle, and on its way down from the bridge. Both go the same way
        { type: 'qj', livery: '6200', cars: 7, at: placeOn(up, 9, 200) },
        { type: 'df4bk', livery: 'orange', cars: 4, at: placeOn(down, 3, 100) },
      ],
    };
  },
};
