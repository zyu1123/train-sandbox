import { compose, pose } from '../math';
import { EAST, NORTH, type Sample, Stage, Track, WEST, placeOn, shaped, spaced, winding } from './kit';

/** A single line round two mountains and over the river between them, twice. */
export const valley: Sample = {
  id: 'valley',
  name: '两山一河',
  about: '两座山夹着一条河。单线从山脚的小镇出发，过红色桁架桥，钻山，出洞就是第二座桥，过了河又钻进另一座山。山和河都是用“地形”堆出来、挖出来的，拿起“堆山”或“挖河”就能接着改。',

  build() {
    const near = -410;
    const track = new Track();
    const front = track.line(pose(-371, near, EAST), 'S280*2 S140 TB280 S140 S70');
    const right = track.line(front.end, 'L317*4');
    const back = track.line(right.end, 'S280 S140 TB280-green S70 R317 L317 S280 S140');
    const left = track.line(back.end, 'L317*4 R317 L317');

    // it is narrower where the roads cross it
    const water = winding([[130, 650], [185, 430], [259, 224], [288, 60], [250, -90], [257, -183], [345, -300], [469, near], [467, near - 157], [480, -660]]);
    const terrain = shaped([
      // the mountain on the right, and the one on the left
      { brush: 'raise', size: 2, seconds: 2.3, way: [[640, 255], [960, 240]] },
      { brush: 'raise', size: 2, seconds: 2.4, way: [[720, 460], [1100, 420]] },
      { brush: 'raise', size: 2, seconds: 1.8, way: [[1060, 90], [1080, 270]] },
      { brush: 'raise', size: 2, seconds: 2.4, way: [[-360, 420], [-860, 430]] },
      { brush: 'raise', size: 2, seconds: 1.8, way: [[-1000, 350], [-1080, 250]] },
      { brush: 'raise', size: 2, seconds: 2, way: [[-440, 560], [-760, 570]] },
      // a hill in the fields, for a shrine
      { brush: 'raise', size: 1, seconds: 1.1, way: [[-335, 248], [-305, 248]] },
      // the river between them
      { brush: 'river', size: 1, way: water },
      { brush: 'river', size: 2, way: water.slice(0, 20) },
      { brush: 'river', size: 2, way: water.slice(27, 35) },
    ]);
    const stage = new Stage(track.pieces, 77, { terrain });

    // ---- signals for the way that both trains go: behind the station, before either mountain, and on the way back
    stage.signal(front, 2, 22);
    stage.signal(right, 1, 100);
    stage.signal(back, 3, 35);
    stage.signal(left, 3, 200, { home: true });

    // ---- the station, with a square before it, and the road along the front that crosses the river as well
    const [lane, road, street] = [-320, near - 157, near + 227];
    stage.platforms([-161, -21, 119].map((x) => [x, near - 22]));
    stage.put('station', pose(-21, near - 64, WEST), 0.5);
    stage.put('crossing', pose(lane, near, NORTH));
    stage.put('road-short', pose(lane, near - 105, NORTH));
    stage.put('road-tee', pose(lane, road, WEST));
    stage.row('road', [...spaced(-1107, -407, 140), ...spaced(-233, 327, 140)], road, EAST);
    stage.put('road-bridge', pose(467, road, EAST));
    stage.row('road', spaced(607, 1027, 140), road, EAST);
    stage.row('building', [-250, -188, -126, 108, 170], road + 42, WEST, [0.34, 0.5, 0.17, 0.28, 0.76]);
    stage.row('house', [234, 296, 358], road + 40, WEST);
    stage.put('bus-stop', pose(56, road + 26, WEST), 0.5);
    stage.row('flower-bed', [-50, 0], road + 25, EAST);
    stage.row('people', [-60, 12], road + 47, WEST);
    for (const x of [-190, -110, -60, 20, 90, 160]) stage.stand('person', x, near - 28, EAST);
    for (const x of [-140, 60]) stage.stand('people', x, near - 24, EAST);

    // ---- the village behind the line: a street that leads over the river, and a lane to the shrine
    stage.put('road', pose(lane, near + 140, NORTH));
    stage.put('road-cross', pose(lane, street, EAST));
    stage.row('road', [-687, -547, -407, -233, -93, 47], street, EAST);
    stage.put('road-short', pose(152, street, EAST));
    stage.put('road-bridge', pose(257, street, EAST));
    stage.row('road', spaced(397, 957, 140), street, EAST);
    stage.column('road', lane, [street + 87, street + 227], NORTH);
    stage.put('torii', pose(lane, street + 306, WEST), 0.5);
    stage.put('shrine', pose(lane, street + 425, WEST), 0.5);
    stage.row('building', [-371, -269], street + 42, WEST, [0.63, 0.21]);
    stage.row('house', [...spaced(-742, -432, 62), -208, -146, -84, 40, 102], street + 40, WEST);
    stage.row('house', [-616, -554, -492, -430, -368, -272, -210, -148, 162], street - 40, EAST);
    stage.put('school', pose(-190, near + 72, WEST), 0.5);
    stage.put('park', pose(30, street - 62, EAST), 0.5);

    // ---- fields on both sides of the lane, before the line on the left, and across the river
    stage.row('field', [...spaced(-860, -440, 140), -220, -80, 60], -62, EAST);
    stage.row('field', [...spaced(-1000, -440, 140), -220, -80, 60], 38, EAST);
    stage.row('field', [-860, -720, -580, -80, 60], 138, EAST);
    for (const [y, xs] of [[-272, [-540, -470, -400]], [-322, [-470, -400]]] as const) stage.row('vegetables', xs, y, EAST);
    stage.row('field', spaced(-1107, -407, 140), road + 69, EAST);
    stage.row('field', [-1107, -967, -687], road + 169, EAST);
    stage.row('field', [-1107, -967], road + 269, EAST);
    stage.put('thatched-house', pose(-852, road + 158, WEST), 0.4);
    stage.put('storehouse', pose(-790, road + 150, WEST), 0.4);
    stage.row('field', spaced(470, 890, 140), street - 69, EAST);
    stage.row('orchard', [640, 780, 920], road + 69, EAST);
    stage.row('thatched-house', [440, 530], street + 51, WEST);
    stage.put('barn', pose(630, street + 47, WEST), 0.5);
    stage.put('water-mill', pose(345, -96, EAST), 0.5);
    for (const y of [-50, 50]) stage.row('tea', [760, 900], y, EAST);
    stage.row('flowers', [470, 610], -42, EAST, [0.3, 0.6]);
    stage.row('greenhouse', [460, 564], 46, EAST);

    // ---- a temple on the slope with maples round it, and by the river a camp, boats, and what grows there
    stage.put('temple', pose(-660, 290, WEST), 0.5);
    stage.put('five-storey-pagoda', pose(-540, 285, WEST), 0.5);
    for (const [x, y] of [[-730, 262], [-722, 330], [-596, 256], [-590, 318], [-492, 268], [-500, 310]]) stage.put('maple', pose(x, y, EAST));
    stage.put('camp', pose(400, 330, EAST), 0.5);
    /** So far to the left of the way that the river flows, from one of its spots to another. */
    const along = (kind: string, off: number, from: number, to: number, step: number): void => {
      for (let i = from; i < to; i += step) {
        const [[x, y], [on, down]] = [water[i], water[i + 1]];
        stage.put(kind, compose(pose(x, y, Math.atan2(down - y, on - x)), pose(20 * stage.random(), off, -Math.PI / 2)));
      }
    };
    for (const [i, off] of [[3, -12], [9, 14], [15, -10], [19, 12], [30, -8]]) along('rowing-boat', off, i, i + 1, 1);
    for (const side of [-1, 1]) {
      along('reeds', side * 37, 1 + side, 20, 3);
      along('rocks', side * 42, 2, 20, 4);
      along('willow', side * 68, 3 + side, 20, 3);
      along('reeds', side * 36, 28, 35, 3);
    }
    along('cherry', -68, 25, 33, 1);

    // ---- on the roads
    stage.traffic('bus', [[30, road + 7]]);
    stage.traffic('car', [[-560, road - 7], [250, road - 7], [-120, street + 7], [480, street - 7], [-620, street - 7]]);
    stage.traffic('taxi', [[-40, road + 7]]);
    stage.traffic('kei-truck', [[-900, road + 7], [700, street + 7]]);
    stage.traffic('truck', [[760, road - 7]]);

    // ---- woods on the mountains and round the table
    stage.woods([-1180, -260], [300, 590], 64, 0.75);
    stage.woods([-1190, -1150], [100, 300], 5, 0.75);
    for (const side of [-1, 1]) stage.clump(lane + side * 72, street + 440, 8, 34, 0.9);
    stage.woods([500, 1190], [150, 590], 60, 0.75);
    stage.woods([1120, 1190], [-120, 150], 8, 0.6);
    stage.woods([-150, 70], [370, 580], 12, 0.5);
    stage.woods([300, 520], [390, 580], 12, 0.5);
    stage.woods([1010, 1185], [-580, -350], 12, 0.4);
    stage.woods([-1190, -1150], [-240, 100], 5, 0.4);

    return {
      layout: stage.layout,
      trains: [
        // over the bridge and on its way to the first tunnel, and coming down to the station
        { type: 'kiha85', livery: 'hida', cars: 4, at: placeOn(right, 0, 200) },
        { type: 'c62', livery: 'niseko', cars: 5, at: placeOn(left, 2, 100) },
      ],
    };
  },
};
