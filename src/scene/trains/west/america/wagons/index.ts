import type { BogieStyle, Car } from '../../../kit';
import { boxcar } from './boxcar';
import { caboose } from './caboose';
import { hopper } from './hopper';
import { TRUCK_50, TRUCK_70 } from './parts';
import { reefer } from './reefer';
import { tankCar } from './tank';

/** The goods wagons of America in the last years of steam by the names of their models, and what each of them runs on. */
const WAGONS: Record<string, [build: () => Car, truck: BogieStyle]> = {
  'us-reefer': [reefer, TRUCK_50],
  'us-boxcar-red': [() => boxcar('red'), TRUCK_50],
  'us-boxcar-green': [() => boxcar('green'), TRUCK_50],
  'us-hopper': [hopper, TRUCK_70],
  'us-tank': [tankCar, TRUCK_50],
  'us-caboose': [caboose, TRUCK_50],
};

export const usWagon = (model: string): Car => WAGONS[model][0]();
export const usTruck = (model: string): BogieStyle => WAGONS[model][1];
