import type { Lit } from '../../../../../data/trains/kinds';
import type { BogieStyle, Car } from '../../../kit';
import { autorack } from './autorack';
import { beam } from './beam';
import { coal } from './coal';
import { covered } from './covered';
import { LOW_TRUCK, TRUCK } from './parts';
import { tank } from './tank';

/** The goods wagons of America today by the names of their models. The last one of a train has a lamp on its coupler. */
export const MODERN: Record<string, (lit: Lit) => Car> = {
  'modern-covered': covered,
  'modern-coal': coal,
  'modern-tank': tank,
  'modern-autorack': autorack,
  'modern-beam': beam,
};

/** And what each of them runs on. */
export const modernTruck = (model: string): BogieStyle => (model.startsWith('modern-autorack') ? LOW_TRUCK : TRUCK);
