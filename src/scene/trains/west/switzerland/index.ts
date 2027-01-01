import { type Stock, engine, pulling } from '../../stock';
import { coaches } from '../kit/coaches';
import { CROC } from './croc';
import { ge44iii } from './ge44iii';
import { TRUCKS_GE44 } from './ge44iii-truck';
import { TRUCK_PANORAMA, class1, class2, service } from './glacier';
import { wagon, wagonAxle } from './wagons';

const PANORAMA = coaches({ class1, class2, service });

export const SWISS: Record<string, Stock> = {
  croc: pulling(CROC, wagon, wagonAxle),
  glacier: { ...pulling(engine(ge44iii, TRUCKS_GE44), PANORAMA.load, () => TRUCK_PANORAMA), alike: PANORAMA.alike },
};
