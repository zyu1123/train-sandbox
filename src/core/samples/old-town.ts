import { pose } from '../math';
import { getSceneryDef, tracksidePose } from '../scenery';
import { EAST, NORTH, type Sample, Stage, Track, WEST, placeOn, spaced } from './kit';

/** A small walled town in China with the railway all round it: two level crossings, a goods yard behind, and an army train on its way. */
export const oldTown: Sample = {
  id: 'old-town',
  name: '古城货场',
  about: '铁路绕着一座小城走一圈：城里有城门楼、牌楼、四合院和砖塔，城后是货场。军列正开向道口，车队在栏杆外等着；石油列车停在货场里，等信号放行。',

  build() {
    const track = new Track();
    // the main line, anticlockwise from the south-west corner
    const west = track.split('L', pose(-840, -320, EAST));
    const main = track.line(west.on, 'S280*5');
    const east = track.merge('R', main.end);
    const back = track.line(east.on, 'L280*2 S33 L280*2 S280*5');
    const throat = track.merge('L', back.end);
    const home = track.line(throat.on, 'S140 L280*2 S33 L280*2');
    // the passing loop, inside the oval
    const loop = track.line(west.off, 'R541 S280*4 R541');
    // the yard, outside it: two sidings, with room between them for one leg of the crane
    const points = track.split('R', throat.off);
    const oil = track.line(points.off, 'S280*4 END');
    const boxes = track.line(points.on, 'S70 R541 S280*3 S140 END');

    const stage = new Stage(track.pieces, 88, { region: 'china' });
    const [mainY, loopY, farY, boxesY] = [main.laid[0], loop.laid[1], back.laid[5], boxes.laid[2]].map(({ piece }) => piece.pose.y);

    // ---- signals for the way that all the trains go. Those before the station find a train the track that is free.
    stage.signal(home, 5, 110, { home: true });
    stage.signal(main, 4, 105);
    stage.signal(loop, 4, 245);
    stage.signal(back, 5, 70);
    stage.signal(back, 9, 105);
    stage.signal(oil, 0, 60, { back: true });
    stage.signal(boxes, 2, 35, { back: true });

    // ---- the roads. The avenue comes in from the front, over both tracks of the station and through the gate of the town.
    const [avenue, second, third, lane] = [-400, 54, 508, -800];
    const middle = (mainY + loopY) / 2;
    const [front, lower, upper] = [middle - 227, middle + 157, middle + 331];
    stage.put('crossing-2', pose(avenue, middle, NORTH));
    stage.put('road', pose(avenue, middle - 140, NORTH));
    stage.put('road-short', pose(avenue, middle + 105, NORTH));
    stage.row('road-cross', [avenue], front, EAST);
    stage.row('road-cross', [avenue, second, third], lower, EAST);
    stage.row('road-cross', [second, third], upper, EAST);
    stage.put('road-tee', pose(avenue, upper, EAST));
    for (const x of [avenue, second, third]) stage.put('road', pose(x, middle + 244, NORTH));
    stage.row('road', [...spaced(-1047, -487, 140), ...spaced(-313, 1087, 140)], front, EAST);
    stage.row('road', [...spaced(-907, -487, 140), -313, -173, -33, 141, 281, 421, 595, 735], lower, EAST);
    stage.row('road', [-627, -487, -313, -173, -33, 141, 281, 421, 595], upper, EAST);
    // the lane to the yard, over the line on the far side
    stage.put('road-short', pose(-732, upper, EAST));
    stage.put('road-bend', pose(lane + 8, upper + 8, WEST));
    stage.put('road', pose(lane, upper + 103, NORTH));
    stage.put('crossing', pose(lane, farY, NORTH));
    stage.put('road', pose(lane, farY + 140, NORTH));
    const depot = farY + 227;
    stage.put('road-tee', pose(lane, depot, EAST));
    stage.row('road', [-1027, -887, ...spaced(-713, 827, 140)], depot, EAST);

    // ---- the station with a stone lion on either side of its door, and the square before it
    const platforms = [-140, 0, 140, 280, 420];
    stage.platforms(platforms.map((x) => [x, mainY - 22]));
    stage.platforms(platforms.map((x) => [x, loopY + 22]));
    stage.put('station-cn', pose(140, mainY - 68, WEST), 0.5);
    stage.row('stone-lion-cn', [112, 168], mainY - 112, WEST);
    stage.row('flower-bed', [80, 140, 200], front + 52, EAST);
    stage.put('news-stand-cn', pose(262, front + 40, WEST), 0.5);
    stage.put('bus-stop', pose(20, front + 26, WEST), 0.5);
    stage.row('people', [108, 172, 236], front + 34, WEST);
    for (const x of [-160, -40, 90, 230, 330, 460]) stage.stand('person', x, mainY - 28, EAST);
    for (const x of [-100, 60, 200, 380]) stage.stand('people', x, loopY + 24, WEST);

    // ---- the town: the gate over the avenue with the pagoda behind it, shops along the street below, courtyards along the one above
    stage.put('archway-cn', pose(avenue, middle - 140, WEST), 0.5);
    stage.put('gate-tower-cn', pose(avenue, middle + 244, WEST), 0.5);
    stage.put('pagoda-cn', pose(avenue, upper + 90, WEST), 0.5);
    stage.row('shops-cn', [-270, -168, -66, 123, 225, 327, 429], lower + 41, WEST);
    stage.row('row-house-cn', [-283, -195, -107, -19, 115, 203, 291, 379], upper - 39, EAST);
    stage.row('courtyard-cn', [-700, -580, -290, -170, -50, 390], upper + 75, WEST);
    stage.row('row-house-cn', [-706, -618, -530], lower + 40, WEST);
    stage.row('row-house-cn', [-330, -242], lower - 40, EAST);
    // before the gate, on this side of the line
    stage.row('courtyard-cn', [-640, -520, -285, -165], front + 75, WEST);
    stage.row('row-house-cn', [-1014, -926, -838, -750], front + 40, WEST);
    stage.row('shops-cn', [340, 444, 548], front + 41, WEST);
    stage.row('row-house-cn', [650, 738, 826], front + 40, WEST);
    // the park: a pond with a pavilion beside it, and willows
    stage.put('pond', pose(215, upper + 85, EAST), 0.5);
    stage.put('pavilion-cn', pose(105, upper + 90, EAST), 0.5);
    for (const [x, y] of [[60, 50], [66, 128], [140, 142], [180, 146], [262, 144], [286, 112], [288, 52], [150, 40]]) stage.put('willow', pose(x, upper + y, EAST));
    for (const x of [84, 128]) stage.stand('people', x, upper + 42, WEST);

    // ---- fields inside both bends, where the town ends
    stage.row('orchard', [-960, -820], lower + 69, EAST, [0.13, 0.13]);
    stage.row('vegetables', spaced(-955, -465, 70), lower - 44, EAST);
    stage.row('flowers', [-930], upper + 70, EAST, [0]);
    stage.row('field', [610, 750, 890], lower + 88, EAST);
    stage.row('field', [610, 750, 890], upper + 90, EAST);
    stage.row('vegetables', spaced(600, 880, 70), lower - 44, EAST);
    stage.row('greenhouse', [610, 712], upper + 180, EAST);
    stage.put('water-tower-cn', pose(530, upper + 170, WEST), 0.5);
    stage.row('vegetables', [...spaced(-1080, -520, 70), ...spaced(640, 1060, 70)], front - 45, EAST);

    // ---- the yard: a camp of the army, tanks of oil, a shed, the crane with its boxes, and a shed for engines
    stage.row('army-tank', spaced(-745, -605, 28), depot - 98, WEST);
    stage.row('army-carrier', spaced(-570, -486, 28), depot - 90, WEST);
    stage.row('army-truck', spaced(-745, -605, 28), depot - 42, WEST);
    stage.row('howitzer', spaced(-570, -470, 25), depot - 38, WEST);
    for (const x of [-70, 70]) stage.put('goods-shed', tracksidePose(track.pieces, x, boxesY + 30, getSceneryDef('goods-shed'), 40));
    stage.put('gantry', pose(300, boxesY + 40, NORTH));
    for (const y of [41, 78]) stage.row('containers', spaced(190, 480, 58), boxesY + y, EAST);
    stage.put('engine-shed', pose(720, boxesY, NORTH));
    stage.put('coal-stage', pose(600, boxesY + 60, WEST));
    stage.row('oil-tank', spaced(-560, -362, 66), depot + 50, EAST);
    stage.row('warehouse', [-250, -125, 0], depot + 44, WEST);
    stage.row('flats-cn', [150, 290, 430, 570], depot + 42, WEST);
    stage.put('chimney', pose(690, depot + 50, EAST));

    // ---- on the roads: a column of the army that waits for the train at the crossing, and everybody else
    const [northbound, eastbound] = [avenue + 7, front - 7];
    stage.traffic('army-jeep', [[northbound, middle - 78]]);
    stage.traffic('army-truck', [[northbound, middle - 122], [-446, eastbound], [-542, eastbound]]);
    stage.traffic('howitzer', [[northbound, middle - 167], [-491, eastbound], [-587, eastbound]]);
    stage.traffic('bus', [[0, front + 7], [250, lower - 7]]);
    stage.traffic('taxi', [[70, front + 7], [104, front + 7], [-60, lower + 7]]);
    stage.traffic('car', [[330, front - 7], [640, front + 7], [-820, front + 7], [-200, lower - 7], [360, lower + 7], [120, upper - 7], [-560, upper + 7]]);
    stage.traffic('truck', [[820, front - 7], [-330, depot - 7], [60, depot + 7], [420, depot - 7]], 0.03);
    stage.traffic('trailer', [[250, depot + 7], [780, depot - 7]]);

    // ---- hills behind, and trees
    stage.put('hill', pose(1090, 480, EAST), 0.01);
    stage.put('hill', pose(-1070, 380, EAST), 0.13);
    for (const x of spaced(-180, 480, 66)) stage.put('ginkgo', pose(x, lower - 26, EAST));
    for (const x of spaced(-740, 480, 61)) stage.put('poplar', pose(x, farY - 28, EAST));
    for (const x of [...spaced(-360, 16, 47), ...spaced(298, 580, 47)]) stage.put('poplar', pose(x, front - 30, EAST));
    stage.woods([-1160, -900], [340, 570], 5);
    stage.woods([860, 1160], [300, 570], 8);
    for (const side of [-1, 1]) stage.woods([side * 1100, side * 1170], [-560, 250], 5);
    stage.woods([900, 1120], [-560, -340], 5);
    stage.woods([-1160, -700], [-440, -350], 5);
    stage.woods([-1040, -860], [-240, 240], 4);
    stage.woods([860, 1050], [-240, 240], 5);

    return {
      layout: stage.layout,
      trains: [
        // coming round to the crossing before the station; at the platform; and in the yard, by the tanks
        { type: 'df4b', livery: 'green', cars: 7, load: ['army-coach', 'army-tank', 'army-tank', 'army-carrier', 'army-lorry', 'caboose'], at: placeOn(home, 5, 90) },
        { type: 'rm', livery: '1257', cars: 5, at: placeOn(main, 4, 85) },
        { type: 'qj', livery: '6200', cars: 7, load: Array<string>(5).fill('tank'), at: placeOn(oil, 0, 75, true) },
      ],
    };
  },
};
