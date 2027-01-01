import { type Stock, engine, pulling } from '../../stock';
import { coaches } from '../kit/coaches';
import { br103 } from './br103';
import { TRUCKS_103 } from './br103-truck';
import { ICE_1 } from './ice1';
import { TRUCK_TEE, compartment, open } from './tee';
import { diner } from './tee-diner';
import { domeCar } from './tee-dome';

const TEE = coaches({ compartment, open, diner, dome: domeCar });

export const GERMAN: Record<string, Stock> = {
  br103: { ...pulling(engine(br103, TRUCKS_103), TEE.load, () => TRUCK_TEE), alike: TEE.alike },
  ice1: ICE_1,
};
