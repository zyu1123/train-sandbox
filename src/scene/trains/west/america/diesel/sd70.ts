import type { Livery } from '../../../../../data/trains';
import { Car } from '../../../kit';
import { front, platform } from './sd70-front';
import { face, sides, tail } from './sd70-paint';
import { railings } from './sd70-rails';
import { boxes, rearEnd, roof } from './sd70-roof';
import { HALF_TURN, LOOKS, walls } from './sd70-shape';
import { under } from './sd70-under';

/** The number of the second engine of a train, which another one of the same batch had. */
const SECOND: Record<string, number> = { yellow: 8461, orange: 9004 };

/** SD70ACe diesel locomotive, which hauls the freight trains of today. */
export function sd70(kind: string, livery: Livery): Car {
  const p = LOOKS[livery.id] ?? LOOKS.yellow;
  const number = String(kind === 'second' ? SECOND[livery.id] : livery.number);
  const kit = new Car();
  const drawn = sides(p, number);
  walls(kit, p, drawn, face(p), tail(p, number));
  boxes(kit, p, drawn);
  roof(kit, p);
  under(kit, p);
  railings(kit, p);
  front(kit, p, number);
  const end = new Car();
  platform(end, p, false);
  kit.include(end, HALF_TURN);
  rearEnd(kit, p);
  return kit;
}
