import './paper';
import type { Livery } from '../../data/trains';
import { discard, drawnAgain } from '../drawing/build';
import { type Print, printOf } from '../drawing/print';
import { STOCK } from '../trains';
import { type Crate, contentsOf, packed } from './crate';

/** What can be asked for: the body of a vehicle, or only what is drawn on it. */
export type Order = { type: string; kind: string; livery: Livery } & (
  | { what: 'body'; /** Has it to come with its drawings on it? */ isDrawn: boolean }
  | { what: 'drawings'; /** So many times smaller along a side. */ by: 1 | 2 }
);
export type Made = Crate | Print;

/** This runs beside the page, which never stands still for it. It does what it is asked for in the order in which it has been asked. */
onmessage = ({ data: order }: MessageEvent<Order>) => {
  const { type, kind, livery } = order;
  const { [type]: stock } = STOCK;
  if (order.what === 'drawings') {
    const drawings = drawnAgain(() => stock.body(kind, livery));
    const print = printOf(drawings, order.by);
    drawings.width = drawings.height = 0;
    postMessage(print satisfies Made, { transfer: [print.pixels.buffer] });
  } else {
    const body = stock.body(kind, livery);
    const crate = packed(body, order.isDrawn);
    discard(body);
    postMessage(crate satisfies Made, { transfer: contentsOf(crate) });
  }
};
