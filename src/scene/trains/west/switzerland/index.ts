import { type Stock, engine, pulling } from '../../stock';
import { lampsOfRoom } from '../../kit';
import { coaches } from '../kit/coaches';
import { CROC } from './croc';
import { ge44iii } from './ge44iii';
import { TRUCKS_GE44 } from './ge44iii-truck';
import { PANORAMAS, TRUCK_PANORAMA, drawnOf } from './glacier';
import { ROOMS_GLACIER } from './glacier-inside';
import { wagon, wagonAxle } from './wagons';

for (const { name, lamps } of ROOMS_GLACIER) lampsOfRoom(name, lamps, { hue: '#ffe4b8', each: 0.95 });

const PANORAMA = coaches(PANORAMAS);

export const SWISS: Record<string, Stock> = {
  croc: pulling(CROC, wagon, wagonAxle),
  glacier: {
    ...pulling(engine(ge44iii, TRUCKS_GE44), PANORAMA.load, () => TRUCK_PANORAMA),
    alike: { ...PANORAMA.alike, ...Object.fromEntries(Object.keys(PANORAMAS).filter((kind) => drawnOf(kind) !== kind).map((kind) => [drawnOf(kind), kind])) },
    drawn: (kind) => (/^(class|service)/.test(kind) ? drawnOf(kind) : null),
  },
};
