import { tableOf } from '../board';
import { pose } from '../math';
import { EAST, NORTH, SOUTH, type Sample, Stage, Track, WEST, placeOn, shaped, spaced, winding } from './kit';

/** A small town in the American West between a canyon and the desert, on a double line that crosses the river on one great bridge. */
export const redRock: Sample = {
  id: 'red-rock',
  name: '红岩小镇',
  about: '美国西部的复线绕着小镇走。大男孩拖着长长的冷藏车开上一跨过河的弓形大桥，战帽涂装的流线型客车停在木板小站前；后场的两台 SD70 拉着粮食漏斗车等信号，岔线通到谷物升降塔，左边的荒漠里有红岩、仙人掌和抽油机。',

  build() {
    const track = new Track();
    const near = -548.5;
    const inner = near + 37;
    // the inner line from the great bridge on, past the depot, where the engines have a track of their own for coal, and round to the bridge at the back; behind the town a loop, and off that a siding for the grain elevator
    const lead = track.line(pose(-910, inner, EAST), 'S280 DTB560 S280*2 S140*2');
    const engines = track.merge('R', lead.end);
    const bend = track.line(engines.on, 'L354*4 S140');
    const coal = track.line(engines.off, 'S70 L541 S70 END');
    const points = track.split('L', bend.end);
    const back = track.line(points.on, 'S280*4');
    const joint = track.merge('R', back.end);
    const home = track.line(joint.on, 'DTB280 L354*4');
    const mill = track.split('L', track.line(points.off, 'R541').end);
    const loop = track.line(mill.on, 'S140 S280*2 R541');
    const spur = track.line(mill.off, 'R541 S280 S140 END');
    // the outer one, in two parts between the bridges
    const east = track.line(pose(-70, near, EAST), 'S280*3 S140 L391*4 S280*5 S140');
    track.line(pose(-910, near + 782, WEST), 'L391*4 S280');

    const [loopY, spurY] = [loop, spur].map(({ laid }) => laid[1].piece.pose.y);
    const canyon = winding([[-850, 680], [-838, 560], [-792, 420], [-772, 300], [-770, 215], [-760, 130], [-690, 50], [-560, 10], [-440, -30], [-392, -90], [-387, -147], [-383, -210], [-360, -330], [-350, inner], [-350, near], [-356, -680]]);
    const terrain = shaped([
      // the rocks on either side of the canyon, flat on top, one step above the other
      { brush: 'level', size: 2, seconds: 3, high: 62, way: [[-1330, 400], [-1240, 430], [-1010, 400]] },
      { brush: 'level', size: 2, seconds: 3, high: 118, way: [[-1330, 560], [-1200, 540], [-1010, 570]] },
      { brush: 'level', size: 1, seconds: 3, high: 40, way: [[-960, 340], [-930, 330]] },
      { brush: 'level', size: 2, seconds: 3, high: 84, way: [[-660, 520], [-560, 500], [-480, 560]] },
      { brush: 'level', size: 1, seconds: 3, high: 46, way: [[-640, 370], [-520, 360], [-450, 390]] },
      { brush: 'level', size: 2, seconds: 3, high: 126, way: [[-330, 560], [-130, 580]] },
      { brush: 'level', size: 2, seconds: 3, high: 70, way: [[-300, 430], [-90, 440], [40, 480]] },
      { brush: 'level', size: 1, seconds: 3, high: 34, way: [[110, 380], [170, 420]] },
      // hills with a wood on them behind the farm
      { brush: 'raise', size: 2, seconds: 1.5, way: [[420, 520], [820, 540], [1300, 500]] },
      { brush: 'raise', size: 2, seconds: 1.3, way: [[1120, 420], [1340, 330]] },
      { brush: 'river', size: 1, way: canyon },
      { brush: 'river', size: 2, way: canyon.slice(0, 9) },
      { brush: 'river', size: 2, way: canyon.slice(-9) },
    ]);
    const stage = new Stage(track.pieces, 31, { board: tableOf(2800, 1200), region: 'west', terrain });

    // ---- signals for the inner line, which two trains share: before the bridge at the back, at the end of the loop on either track, and past the depot
    stage.signal(home, 1, 60, { back: true, home: true });
    stage.signal(back, 0, 120, { back: true });
    stage.signal(loop, 0, 20, { back: true });
    stage.signal(lead, 2, 30, { back: true });

    // ---- the road from the front over both lines, along the desert, over the river and through the town to the farm
    const [low, high, upper] = [-391, -147, 27];
    const [desert, first, second, third, farm] = [-770, -20, 294, 608, 938];
    stage.put('crossing-2', pose(desert, (near + inner) / 2, NORTH));
    stage.column('road', desert, [-390, -250], NORTH);
    stage.put('road-bend', pose(desert + 8, high - 8, NORTH));
    stage.row('road', [-667, -527, -247, -107, 67, 207, 381, 521, 695, 835], high, EAST);
    stage.put('road-bridge', pose(-387, high, EAST));
    stage.row('road-cross', [first, second, third], high, EAST);
    stage.put('road-bend', pose(farm - 8, high + 8, SOUTH));
    stage.column('road', farm, [-44, 96], NORTH);
    // one street before the depot and one behind the town, and three that lead from the one to the other
    stage.row('road-tee', [first, second, third], low, WEST);
    stage.row('road', [67, 207, 381, 521, 695], low, EAST);
    stage.row('road-tee', [first, second, third], upper, EAST);
    stage.row('road', [-107, 67, 207, 381, 521, 695], upper, EAST);
    stage.put('road-short', pose(-212, upper, EAST));
    for (const x of [first, second, third]) {
      stage.put('road', pose(x, low + 87, NORTH));
      stage.put('road-walk', pose(x, low + 192, NORTH));
      stage.put('road', pose(x, high + 87, NORTH));
    }

    // ---- the depot
    for (const x of [70, 210, 350]) stage.put('platform-wood', pose(x, inner + 26.8, WEST));
    stage.put('depot-west', pose(210, low - 43, EAST), 0.5);
    stage.put('water-tank-west', pose(-30, inner + 33, WEST), 0.5);
    for (const x of [30, 120, 176, 250, 316, 398]) stage.stand('person', x, inner + 22, WEST);
    for (const x of [92, 228, 372]) stage.stand('people', x, inner + 24, WEST);
    stage.traffic('taxi', [[150, low + 7]]);

    // ---- Main Street, and houses along the other streets
    const [trades, pictures] = [0.002, 0];
    stage.row('main-street-west', [58, 166, 372], low + 42, WEST, [trades, pictures, trades]);
    stage.put('post-office', pose(476, low + 43, WEST), 0.5);
    for (const y of [high - 50, upper - 50]) stage.row('farmhouse-west', [48, 137, 226, 362, 451, 540], y, EAST);
    stage.column('farmhouse-west', first - 50, [low + 181, low + 97, low + 13], SOUTH);
    stage.column('farmhouse-west', third + 50, [high - 68, high + 72], NORTH);
    stage.put('diner-west', pose(56, high + 43, WEST), 0.5);
    stage.put('gas-station', pose(196, high + 51, WEST), 0.5);
    stage.put('motel-west', pose(384, high + 55, WEST), 0.5);
    stage.row('farmhouse-west', [534], high + 50, WEST);
    stage.put('fire-station', pose(268, upper + 46, WEST), 0.5);
    stage.put('school', pose(410, upper + 50, WEST), 0.5);
    stage.row('farmhouse-west', [545], upper + 50, WEST);
    stage.put('water-tower-west', pose(668, low + 60, WEST), 0.5);
    // the green, with somebody's statue on it
    stage.put('fountain', pose(96, upper + 46, EAST), 0.5);
    stage.put('statue', pose(38, upper + 44, WEST), 0.5);
    for (const x of [62, 130, 156]) stage.put('bench', pose(x, upper + 32, EAST));
    for (const [x, y] of [[12, 30], [14, 62], [66, 66], [128, 66], [172, 36], [176, 70], [208, 40], [212, 78]]) stage.put('tree', pose(x, upper + y, EAST));
    stage.row('people', [142, 192], upper + 52, WEST);
    stage.row('vegetables', [110, 240, 400, 505], low + 112, EAST);
    for (const y of [low + 84, high - 96]) for (const x of [70, 180, 340, 420, 560]) stage.clump(x + 20 * stage.random(), y, 2, 26, 0.1);

    // ---- where the engines get their coal
    const under = coal.laid[2].piece.pose;
    stage.put('coaling-tower-west', pose(under.x - 38, under.y, NORTH), 0.5);

    // ---- the elevator, where the lorries bring the grain to
    stage.put('grain-elevator-west', pose(-70, spurY - 37.8, EAST), 0.5);
    stage.put('silos', pose(-190, spurY - 42, EAST), 0.5);
    stage.traffic('truck', [[-130, upper - 7], [20, upper + 7]], 0.001);

    // ---- the farm, and its fields on both sides of the town
    const [wheat, maize, bales] = [0.002, 0.001, 0];
    stage.put('farmhouse-west', pose(877, 2, SOUTH), 0.5);
    stage.put('red-barn-west', pose(1000, 4, NORTH), 0.5);
    stage.put('wind-pump-west', pose(984, 88, WEST), 0.5);
    stage.row('wheat-west', [700, 840], loopY - 60, EAST, [wheat, wheat]);
    stage.row('wheat-west', [772], high + 87, EAST, [bales]);
    stage.row('pasture-west', [1112], -30, EAST);
    stage.row('orchard', [1036], high + 15, EAST, [0.001]);
    stage.put('pond', pose(1168, high + 13, EAST), 0.5);
    stage.row('wheat-west', [800, 940, 1080], high - 90, EAST, [maize, bales, wheat]);
    stage.row('wheat-west', [940, 1080], high - 190, EAST, [bales, wheat]);
    stage.column('vegetables', 803, [high - 165, high - 215], EAST);
    stage.row('vegetables', [905, 979, 1053], -418, EAST);
    for (const y of [-306, -330, -354, -378]) stage.put('poplar', pose(855, y, EAST));
    stage.stand('combine-west', 1050, high - 140, NORTH, 0.002);
    stage.stand('tractor', 930, high - 84, NORTH);
    stage.traffic('pickup-west', [[farm - 7, 40], [farm + 7, 96]]);

    // ---- the desert
    const [butte, arch] = [0.002, 0];
    stage.put('mesa-west', pose(-1070, -50, EAST), butte);
    stage.put('mesa-west', pose(-895, 95, EAST), arch);
    for (const [x, y] of [[-1110, -260], [-1030, -300], [-1080, -340], [-950, -330], [-880, -270]]) stage.put('oil-pump-west', pose(x, y, EAST + 0.4));
    for (const [x, y] of [[-880, -60], [-900, -190], [-960, -240], [-840, -350], [-700, -80], [-690, -260], [-600, -230], [-520, -260], [-640, -330], [-1150, -150], [-980, -160], [-820, -20], [-560, -400], [-470, -330], [-880, -420], [-820, -110], [-730, 40], [-640, 90], [-1180, -20], [-1000, -400], [-700, -440], [-590, -460], [-980, 130]]) stage.put('cactus-west', pose(x, y, 6 * stage.random()));
    for (const [x, y] of [[-920, -120], [-840, -230], [-720, -170], [-620, -280], [-1040, -190], [-540, -350], [-930, -400], [-1130, -210], [-760, 100], [-680, 10], [-1010, 60]]) stage.put('rocks', pose(x, y, 6 * stage.random()));
    for (const [x, y] of [[-860, -160], [-940, -60], [-660, -210], [-580, -320], [-1000, -350], [-800, -300], [-480, -230], [-1060, -400], [-700, 90], [-620, 130]]) stage.put('bush', pose(x, y, EAST), 0.002);
    stage.put('billboard', pose(-640, high - 32, WEST), 0.002);
    stage.put('billboard', pose(-826, -420, NORTH), 0.004);
    // a camp by the river
    stage.put('camp', pose(-560, -70, EAST), 0.5);
    stage.put('camper-west', pose(-640, -96, EAST), 0.5);
    stage.row('people', [-600], -108, WEST);
    for (const x of spaced(-715, -475, 80)) stage.put('power-pole', pose(x, high + 24, EAST));
    for (const x of spaced(-300, -140, 80)) stage.put('power-pole', pose(x, high - 24, EAST));

    // ---- on the roads: those who wait for the freight train, and everybody else
    const [across, back1] = [desert + 7, desert - 7];
    stage.traffic('pickup-west', [[back1, -440], [-250, high - 7], [450, low + 7]]);
    stage.traffic('car', [[back1, -398], [back1, -300], [across, -330], [-560, high + 7], [120, high - 7], [470, high + 7], [330, low - 7], [560, upper + 7], [first + 7, -300], [third - 7, -60]]);
    stage.traffic('truck', [[-160, high + 7]], 0.002);
    stage.traffic('school-bus-west', [[250, upper - 7]]);
    stage.traffic('bus', [[560, low - 7]]);
    stage.traffic('fire-engine', [[330, upper + 7]]);
    stage.traffic('camper-west', [[-690, high - 7]]);

    // ---- cottonwoods along the river and firs on the hills
    for (const [x, y] of [[-700, 140], [-640, 60], [-470, 40], [-420, 10], [-340, -40], [-330, -100], [-350, -200], [-320, -260], [-300, -330], [-290, -400], [-300, -450], [-440, -200], [-450, -290], [-440, -420]]) stage.put('poplar', pose(x, y, EAST));
    stage.woods([-330, -120], [-90, 40], 5, 0.1);
    stage.woods([-310, -130], [-440, -190], 9, 0.1);
    stage.woods([330, 1380], [430, 590], 46, 0.85);
    stage.woods([1130, 1380], [270, 430], 12, 0.85);
    stage.woods([690, 880], [-440, -380], 4, 0.2);
    stage.woods([1200, 1390], [-590, -470], 6, 0.3);
    for (const x of spaced(150, 1100, 66)) stage.put('bush', pose(x, near - 30, EAST), 0.002);

    return {
      layout: stage.layout,
      trains: [
        // over the great bridge; before the depot; and waiting in the loop
        { type: 'bigboy', livery: '4014', cars: 13, at: placeOn(east, 0, 120) },
        { type: 'f7', livery: 'red', cars: 5, at: placeOn(lead, 2, 95, true) },
        { type: 'sd70', livery: 'yellow', cars: 5, load: Array<string>(3).fill('modern-covered'), at: placeOn(loop, 0, 65, true) },
      ],
    };
  },
};
