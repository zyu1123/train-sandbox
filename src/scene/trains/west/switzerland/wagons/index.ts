import type { BogieStyle, Car } from '../../../kit';
import { barrelWagon } from './barrels';
import { beerWagon } from './beer';
import { covered } from './covered';
import { AXLE, SPOKED } from './frame';
import { openWagon } from './open';
import { tankWagon } from './tank';
import { timberWagon } from './timber';
import { van } from './van';

/** The goods wagons of Switzerland by the names of their models, and the axles that each of them runs on. */
const WAGONS: Record<string, [build: () => Car, axle: BogieStyle]> = {
  covered: [() => covered(false), AXLE],
  'covered-alloy': [() => covered(true), AXLE],
  'open-coal': [() => openWagon('coal'), AXLE],
  'open-stone': [() => openWagon('stone'), AXLE],
  timber: [timberWagon, SPOKED],
  tank: [tankWagon, AXLE],
  barrels: [barrelWagon, AXLE],
  beer: [beerWagon, AXLE],
  van: [van, AXLE],
};

export const wagon = (model: string): Car => WAGONS[model][0]();
export const wagonAxle = (model: string): BogieStyle => WAGONS[model][1];
