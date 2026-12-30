import type { Print } from '../drawing/print';
import type { Crate } from './crate';
import type { Made, Order } from './maker';

/**
 * Bodies take their time: the largest of them longer than there is between
 * several pictures. So they are made beside the page, by workers, and all that
 * is left to do here is to take them in.
 */

/** So many of them there are at the most. Each takes up some fifty megabytes, and has a processor to itself. */
const MOST = (globalThis.navigator?.hardwareConcurrency ?? 1) < 8 ? 1 : 2;
/** Orders that each of them has at a time: they never have to wait for the next one, and all the others can still be called off. */
const AHEAD = 2;
/** When there has been nothing to do for so many milliseconds they go, and all the memory with them that they have used. */
const REST = 10_000;

/** What somebody waits for. */
interface Ticket {
  order: Order;
  isWanted: () => boolean;
  done: (made: Made | null) => void;
}

/** Somebody who makes things, and what he has been asked for. He answers in the same order. */
interface Maker {
  worker: Worker;
  has: Ticket[];
}

const waiting: Ticket[] = [];
let makers: Maker[] = [];
let isShut = typeof Worker === 'undefined';
let rest = 0;

function leave(): void {
  for (const { worker } of makers) worker.terminate();
  makers = [];
}

/** It does not work here. Everybody has to see for himself how he gets what he wants. */
function giveUp(): void {
  isShut = true;
  const all = [...makers.flatMap(({ has }) => has), ...waiting.splice(0)];
  leave();
  for (const { done } of all) done(null);
}

function another(): Maker {
  const maker: Maker = { worker: new Worker(new URL('./maker.ts', import.meta.url), { type: 'module' }), has: [] };
  maker.worker.onmessage = ({ data }: MessageEvent<Made>) => {
    maker.has.shift()!.done(data);
    send();
  };
  maker.worker.onerror = giveUp;
  makers.push(maker);
  return maker;
}

/** Whoever has the least to do. If all have something and there may be more of them, that is somebody new. */
function next(): Maker | null {
  const [idlest] = [...makers].sort((a, b) => a.has.length - b.has.length);
  if (idlest && (!idlest.has.length || (makers.length === MOST && idlest.has.length < AHEAD))) return idlest;
  return makers.length < MOST ? another() : null;
}

function send(): void {
  while (waiting.length) {
    if (!waiting[0].isWanted()) {
      waiting.shift()!.done(null);
      continue;
    }
    const maker = next();
    if (!maker) break;
    const ticket = waiting.shift()!;
    maker.has.push(ticket);
    maker.worker.postMessage(ticket.order);
  }
  clearTimeout(rest);
  if (makers.length && makers.every(({ has }) => !has.length)) rest = window.setTimeout(leave, REST);
}

export const orders = {
  /** Is there anybody to take them? */
  get areTaken(): boolean {
    return !isShut;
  },
  /** Have a body made, if somebody still wants it when its turn comes. Null is what comes back if not, or if it could not be made. */
  body(order: Omit<Extract<Order, { what: 'body' }>, 'what'>, isWanted: () => boolean): Promise<Crate | null> {
    return new Promise((done) => {
      waiting.push({ order: { what: 'body', ...order }, isWanted, done: done as Ticket['done'] });
      send();
    });
  },
  /** Have the drawings on it made again. Somebody is near, so that comes first. */
  drawings(order: Omit<Extract<Order, { what: 'drawings' }>, 'what'>): Promise<Print | null> {
    return new Promise((done) => {
      waiting.unshift({ order: { what: 'drawings', ...order }, isWanted: () => true, done: done as Ticket['done'] });
      send();
    });
  },
};
