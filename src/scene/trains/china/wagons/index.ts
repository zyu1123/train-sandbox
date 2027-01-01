import type { BogieStyle, Car } from '../../kit';
import { coach, coachBogie } from '../coaches';
import { boxcar } from './boxcar';
import { BOGIE_C80, c80 } from './c80';
import { caboose } from './caboose';
import { containers } from './containers';
import { armyFlat, machineFlat, timberFlat } from './flat';
import { gondola } from './gondola';
import { hopper } from './hopper';
import { tankWagon } from './tank';
import { thickOil } from './thickOil';

/** What they run on: a frame cast in one piece on each side, with the springs in its middle. */
const FREIGHT_BOGIE: BogieStyle = { base: 10.94, wheel: 2.625, frame: 'freight' };
/** Under the wagons for 23 tonnes on an axle. */
const HEAVY_BOGIE: BogieStyle = { ...FREIGHT_BOGIE, base: 11.44 };

/** The goods wagons of China by the names of their models, and what each of them runs on. */
const WAGONS: Record<string, [build: () => Car, bogie: BogieStyle]> = {
  gondola: [gondola, FREIGHT_BOGIE],
  c80: [() => c80(), BOGIE_C80],
  boxcar: [boxcar, FREIGHT_BOGIE],
  'flat-0': [() => containers('flat-0'), HEAVY_BOGIE],
  'flat-1': [() => containers('flat-1'), HEAVY_BOGIE],
  'flat-2': [() => containers('flat-2'), HEAVY_BOGIE],
  tank: [tankWagon, HEAVY_BOGIE],
  'hopper-blue': [() => hopper('blue'), HEAVY_BOGIE],
  'hopper-black': [() => hopper('black'), FREIGHT_BOGIE],
  'tank-black': [() => thickOil('black'), FREIGHT_BOGIE],
  'tank-silver': [() => thickOil('silver'), FREIGHT_BOGIE],
  timber: [timberFlat, FREIGHT_BOGIE],
  machines: [machineFlat, FREIGHT_BOGIE],
  caboose: [caboose, FREIGHT_BOGIE],
  'army-coach': [() => coach('green22-seat'), coachBogie('green22-seat')],
  'army-tank': [() => armyFlat('tank'), FREIGHT_BOGIE],
  'army-carrier': [() => armyFlat('carrier'), FREIGHT_BOGIE],
  'army-lorry': [() => armyFlat('lorry'), FREIGHT_BOGIE],
  'army-stores': [() => armyFlat('stores'), FREIGHT_BOGIE],
};

export const wagon = (model: string): Car => WAGONS[model][0]();
export const wagonBogie = (model: string): BogieStyle => WAGONS[model][1];
