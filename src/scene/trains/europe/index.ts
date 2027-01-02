import type { Livery } from '../../../data/trains';
import { lampsOfRoom } from '../kit';
import { type Stock, pulling } from '../stock';
import { IVH } from './ivh';
import { GOERLITZ, TABLE_LAMPS, coachOf } from './rheingold';

for (const [room, lamps] of Object.entries(TABLE_LAMPS)) lampsOfRoom(room, lamps);

/** The coaches are violet and cream behind an engine of any colour. */
const VIOLET: Livery = { id: 'violet', name: '紫色 奶油色', body: '#4f3a78', number: 1013 };
const RHEINGOLD: Stock = pulling(IVH, (kind) => coachOf(kind, VIOLET), () => GOERLITZ);

/** How the trains of Europe are built, by the id of their type. */
export const EUROPEAN: Record<string, Stock> = {
  ivh: RHEINGOLD,
};
