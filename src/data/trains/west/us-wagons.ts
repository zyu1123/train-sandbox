import { type MakeUp, type Wagon, block, ranked } from '../goods';

/** The goods wagons of America in the last years of steam. Lengths are those of the bodies, and all their couplers leave the same between them. */
const gap = 4.5;
export const US_WAGONS: Wagon[] = [
  { name: '冷藏车', detail: '加冰 · 水果', siding: '货车', models: ['us-reefer'], shape: { length: 80, width: 19.2, insets: [10.75, 10.75], gap } },
  { name: '棚车', detail: '40 英尺', siding: '货车', models: ['us-boxcar-red', 'us-boxcar-green'], shape: { length: 80, width: 19.1, insets: [10.75, 10.75], gap } },
  { name: '漏斗车', detail: '70 吨 · 煤', siding: '货车', models: ['us-hopper'], shape: { length: 71.5, width: 19.6, insets: [8.3, 8.3], gap } },
  { name: '罐车', detail: '一万加仑 · 石油', siding: '货车', models: ['us-tank'], shape: { length: 70, width: 18.9, insets: [10.3, 10.3], gap } },
  { name: '守车', detail: '车顶有瞭望阁', siding: '货车', models: ['us-caboose'], shape: { length: 68.6, width: 20.2, insets: [14.5, 14.5], gap }, closes: true },
];

/** What a Big Boy pulled over the mountains of Wyoming, the fruit of the west first. */
export const US_MAKE_UPS: MakeUp[] = [
  block('水果快运', ['us-reefer'], 'us-caboose'),
  ranked('混编列车', [
    ['us-boxcar-red', 1], ['us-tank', 4], ['us-boxcar-green', 3], ['us-boxcar-red', 9], ['us-reefer', 5], ['us-reefer', 10], ['us-hopper', 6], ['us-hopper', 11], ['us-tank', 12], ['us-tank', 13],
    ['us-boxcar-red', 7], ['us-reefer', 14], ['us-boxcar-green', 8], ['us-boxcar-red', 15], ['us-hopper', 16],
  ], ['us-caboose', 2]),
  block('运煤列车', ['us-hopper'], 'us-caboose'),
  block('石油列车', ['us-tank'], 'us-caboose'),
];
