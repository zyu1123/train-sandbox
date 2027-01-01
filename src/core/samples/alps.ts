import { compose, pose } from '../math';
import { EAST, NORTH, type Sample, SOUTH, Stage, Track, WEST, placeOn, shaped, spaced, winding } from './kit';

/** A valley in the Alps: a main line all round it, and inside a mountain railway that winds up over itself to a hamlet on a terrace. */
export const alps: Sample = {
  id: 'alps',
  name: '阿尔卑斯山谷',
  about: '外圈是干线，穿过三面的山；里圈是登山铁路，出站就过河，绕一圈从自己头上跨过去，再沿石拱桥爬上高台的牧场。两条线在山下的车站隔着一个站台换乘。',

  build() {
    const track = new Track();
    // far enough apart for one platform between them
    const near = -545;
    const low = near + 74;
    // the main line, anticlockwise from the station
    const main = track.line(pose(-700, near, 0), 'S280*2 TB280 S280*2 L391*2 S280 S18.5 L391*2 S280*5 L391*2 S280 S18.5 L391*2');
    // the mountain railway: west from the station, once round and over itself, round the head of the valley, and back along the terrace
    const up = track.line(pose(560, low, WEST), 'S140 S280 TB280 S140 R280 R280+ S140+ R280+*6 HS140 HR317*4');
    const down = track.line(up.end, 'AR140*4 S280 S280- R317-*2 S140- R317-*2 S140-');
    const high = up.end.y;

    const water = winding([[-150, 660], [-120, 545], [-96, 440], [-70, high], [30, 190], [90, 60], [78, -90], [66, -230], [66, -330], [20, -420], [4, low], [0, near], [2, -583], [4, -660]]);
    const terrain = shaped([
      // the mountains along the back, over the main line, and those on the left
      { brush: 'raise', size: 2, seconds: 2.4, way: [[250, 535], [620, 545], [1000, 520]] },
      { brush: 'raise', size: 2, seconds: 2.1, way: [[380, 575], [900, 570]] },
      { brush: 'raise', size: 2, seconds: 1.7, way: [[1000, 480], [1120, 330]] },
      { brush: 'raise', size: 2, seconds: 2.6, way: [[-330, 550], [-660, 540], [-1000, 520]] },
      { brush: 'raise', size: 2, seconds: 2.2, way: [[-900, 420], [-1080, 220]] },
      { brush: 'raise', size: 2, seconds: 2.2, way: [[-960, 60], [-1000, -190]] },
      // the terrace with the pastures, and lower ones that lead down from it
      { brush: 'level', size: 2, seconds: 3, high: 55, way: [[262, 330], [470, 300], [640, 330], [690, 350]] },
      { brush: 'level', size: 1, seconds: 3, high: 55, way: [[212, 250], [330, 222], [450, 236], [560, 214], [700, 262]] },
      { brush: 'level', size: 0, seconds: 3, high: 28, way: [[240, 128], [340, 112], [470, 134], [590, 116], [690, 150]] },
      { brush: 'smooth', size: 1, seconds: 0.35, way: [[190, 190], [330, 158], [470, 170], [600, 152], [760, 200], [800, 300]] },
      // the hill of the castle
      { brush: 'raise', size: 2, seconds: 0.8, way: [[700, -40], [760, -30]] },
      { brush: 'level', size: 1, seconds: 2, high: 44, way: [[700, -34], [760, -34]] },
      { brush: 'smooth', size: 1, seconds: 0.3, way: [[610, -60], [660, -130], [780, -130], [850, -60]] },
      { brush: 'river', size: 1, way: water },
    ]);
    const stage = new Stage(track.pieces, 12, { region: 'west', terrain });

    // ---- signals for both lines, each for the way that its trains go
    for (const [n, along] of [[4, 262], [7, 170], [12, 230], [16, 60], [20, 100]] as const) stage.signal(main, n, along);
    stage.signal(main, 0, 60, { home: true });
    stage.signal(up, 1, 268);
    stage.signal(up, 9, 100);
    stage.signal(up, 15, 100);
    stage.signal(down, 4, 262);
    stage.signal(down, 8, 70, { home: true });

    // ---- the station: one platform for both lines, and one more behind it. The building has its front to the town.
    const between = (near + low) / 2;
    stage.row('island-roof', [230], between, EAST);
    stage.row('island-stairs', [370], between, EAST);
    stage.put('island-end', pose(475, between, WEST));
    stage.platforms([[350, low + 22], [490, low + 22]]);
    const [street, hill] = [-330, 293];
    stage.put('station-west', pose(392, street + 17 - 88, EAST), 0.5);
    for (const x of [180, 240, 330, 420]) stage.stand('person', x, between - 16, WEST);
    for (const x of [210, 300, 440]) stage.stand('people', x, between + 14, EAST);
    for (const x of [320, 400, 520]) stage.stand('person', x, low + 20, WEST);

    // ---- the road along the front, and the street of the town, which leads over the river to the sawmill and up under the mountain railway to a farm
    const front = near - 38;
    stage.row('road', [...spaced(-1120, -140, 140), ...spaced(140, 1120, 140)], front, EAST);
    stage.put('road-bridge', pose(0, front, EAST));
    stage.put('road-bridge', pose(66, street, EAST));
    stage.row('road', [206, 380, 520, 660, 800], street, EAST);
    stage.put('road-tee', pose(hill, street, WEST));
    stage.column('road', hill, [street + 87, street + 227], NORTH);
    stage.put('road', pose(-74, street, EAST));
    stage.put('road-bend', pose(-169, street + 8, WEST));
    stage.column('road', -177, [-227, -87], NORTH);
    stage.put('timber-yard', pose(-270, -400, EAST), 0.5);

    // ---- the town: the gate over the way up to the church, shops along the street, the market beside the station
    const [shops, homes] = [street + 41, street + 39];
    stage.put('gate-west', pose(hill, street + 75, EAST), 0.5);
    stage.row('building-west', [165, 225], shops, WEST, [0.1, 0.5]);
    stage.put('town-hall-west', pose(376, street + 48, WEST), 0.5);
    stage.row('building-west', [456, 516, 576], shops, WEST, [0.3, 0.7, 0.9]);
    stage.row('house-west', [632, 686, 740, 794], homes, WEST, [0.1, 0.9, 0.3, 0.6]);
    stage.row('building-west', [510, 570], street - 41, EAST, [0.6, 0.2]);
    stage.row('house-west', [628, 682, 736], street - 39, EAST, [0.4, 0.8, 0.2]);
    stage.put('market-west', pose(236, street - 50, EAST), 0.5);
    stage.row('people', [150, 170], street - 40, EAST);
    stage.put('church-west', pose(410, -190, EAST), 0.5);
    stage.column('house-west', hill - 40, [-190, -134, -78], SOUTH);
    stage.column('house-west', hill + 40, [-124, -68], NORTH);
    stage.put('fountain', pose(hill, -6, EAST), 0.5);
    for (const [x, y] of [[352, -228], [468, -228], [352, -150], [470, -150], [262, -28], [324, -30], [262, 24], [326, 26]]) stage.put('tree', pose(x, y, EAST));

    // ---- the castle over its vineyards, and a windmill in the corn
    stage.put('castle-west', pose(730, -34, EAST), 0.5);
    stage.row('vineyard-west', [570, 710, 850], -215, EAST);
    stage.row('vineyard-west', [520], -60, EAST);
    stage.row('pasture-west', [410], 44, EAST);
    stage.put('windmill-west', pose(934, 96, WEST), 0.5);
    stage.row('wheat-west', [906], 10, EAST, [0.002]);
    stage.row('wheat-west', [906], -92, EAST, [0]);

    // ---- the hamlet on the terrace
    stage.put('platform-wood', pose(290, high + 26.8, EAST));
    for (const x of [262, 318]) stage.stand('person', x, high + 22, EAST);
    stage.row('house-west', [390, 450, 510, 570], high + 60, WEST, [0.2, 0.2, 0.2, 0.2]);
    stage.row('house-west', [220, 640], high - 60, WEST, [0.2, 0.2]);
    stage.row('pasture-west', [330, 470], high - 74, EAST);
    stage.row('vegetables', [270, 342, 414, 486, 558], 136, EAST);

    // ---- inside the loop of the mountain railway: a farm, its cows, and a pond
    stage.column('house-west', -240, [-60, -114], SOUTH);
    stage.put('red-barn-west', pose(-110, -80, NORTH), 0.5);
    stage.row('pasture-west', [-404, -264], 60, EAST);
    stage.row('pasture-west', [-362], -140, EAST);
    stage.column('vegetables', -124, [8, 60], EAST);
    stage.put('pond', pose(-300, 160, EAST), 0.5);
    stage.traffic('tractor', [[-184, -200]]);

    // ---- fields between the lines
    stage.row('wheat-west', [-640, -780], -430, EAST, [0.002, 0.001]);
    stage.row('wheat-west', [-660], -328, EAST, [0]);
    stage.row('pasture-west', [-802], -328, EAST);
    stage.stand('combine-west', -640, -432, EAST, 0);

    // ---- on the roads
    stage.traffic('car', [[-900, front - 7], [-300, front + 7], [420, front - 7], [880, front + 7], [180, street - 7], [660, street + 7], [hill + 7, -150], [-110, street + 7]]);
    stage.traffic('bus', [[330, street - 7]], 0.002);
    stage.traffic('van', [[540, street + 7]], 0.002);
    stage.traffic('truck', [[-620, front - 7]], 0.001);

    // ---- along the river, and woods on the mountains
    /** So far to the left of the way that the river flows, from one of its spots to another. */
    const along = (kind: string, off: number, from: number, to: number, step: number): void => {
      for (let i = from; i < to; i += step) {
        const [[x, y], [on, below]] = [water[i], water[i + 1]];
        stage.put(kind, compose(pose(x, y, Math.atan2(below - y, on - x)), pose(20 * stage.random(), off, -Math.PI / 2)));
      }
    };
    along('rowing-boat', -8, 13, 20, 5);
    for (const side of [-1, 1]) {
      along('reeds', side * 34, 4 + side, 24, 4);
      along('willow', side * 62, 6 + side, 22, 3);
      along('rocks', side * 40, 1, 24, 3);
    }
    stage.woods([170, 1160], [420, 590], 58, 0.85);
    stage.woods([1010, 1170], [200, 420], 14, 0.85);
    stage.woods([-1180, -230], [430, 590], 52, 0.85);
    stage.woods([-1170, -830], [-280, 420], 40, 0.85);
    stage.woods([-790, -600], [330, 430], 9, 0.7);
    stage.woods([600, 780], [-130, 60], 9, 0.5);
    stage.woods([640, 830], [90, 230], 7, 0.6);
    stage.woods([-540, -440], [-280, -140], 4, 0.4);
    stage.woods([-460, -330], [-300, -210], 5, 0.4);
    stage.woods([-150, 140], [380, 500], 9, 0.7);
    stage.woods([140, 220], [-230, -10], 7, 0.1);
    stage.woods([770, 900], [-440, -300], 6, 0.3);
    for (const side of [-1, 1]) stage.woods([side * 1060, side * 1180], [-540, -360], 6, 0.5);
    stage.masts(main, 'right');
    stage.masts(up, 'right');
    stage.masts(down, 'right');

    return {
      layout: stage.layout,
      trains: [
        // at the platform and behind the first mountain; and on the mountain railway, one on its way up and one coming down
        { type: 'br103', livery: 'red', cars: 7, at: placeOn(main, 4, 90) },
        { type: 'ice1', livery: 'original', cars: 8, at: placeOn(main, 14, 90) },
        { type: 'croc', livery: 'green', cars: 11, at: placeOn(up, 8, 100) },
        { type: 'glacier', livery: 'red', cars: 7, at: placeOn(down, 4, 200) },
      ],
    };
  },
};
