import * as THREE from 'three';
import { gauges } from '../../app/gauges';
import { type Livery, type TrainType, type Unit, countryOf, liveryOf, mateOf, trainType, wagonOf } from '../../data/trains';
import { discard, drawnAgain, share, sheetOf, shareAlso } from '../drawing/build';
import type { Sheet } from '../drawing/sheets';
import { workshop } from '../drawing/workshop';
import { STOCK } from '../trains';
import { type Crate, bytesIn, unpacked } from './crate';
import { orders } from './orders';

/** The bodies of the vehicles. Each kind is made once, however many of it there are on the table. */

export interface Body {
  model: THREE.Group;
  /** What is drawn on it. */
  sheet: Sheet | null;
  /** How many vehicles are using it. */
  users: number;
  /** Bytes that it takes up. */
  bytes: number;
  /** Whose drawings it has on it. */
  drawn: string;
}

/** All of them, the longest unused first. */
const bodies = new Map<string, Body>();
gauges.stores.bodies = () => [...bodies.values()].map(({ bytes, users }) => ({ bytes, idle: !users }));
/** Those that are being made beside the page, and how many wait for each of them. */
const coming = new Map<string, { waiting: number; drawn: string }>();
/** Those that nobody uses are kept in case they are wanted again, for as long as they do not take up more bytes than this. */
const SPARE = 16e6;

/** Whose a vehicle is, and what it wears. */
export interface Owner {
  type: TrainType;
  livery: Livery;
}

/** Not all vehicles belong to the type of the train that they are in: another one may be coupled to it. */
export function ownerOf(type: TrainType, liveryId: string, { of, mate }: Unit): Owner {
  const its = of ? trainType(of.type) : type;
  const livery = liveryOf(its, of ? of.livery : liveryId);
  return { type: its, livery: mate ? mateOf(its, livery) : livery };
}

/** What tells a body from the others. A goods wagon is the same behind every engine of its country. */
const nameOf = ({ type, livery }: Owner, kind: string): string =>
  type.goods && wagonOf(type.goods, kind) ? `${countryOf(type.family)}:${kind}` : `${type.id}:${livery.id}:${livery.number}:${kind}`;

/** What a model takes up, which is there twice: on the graphics card, and beside it for the mouse to find. */
function bytesOf(model: THREE.Object3D): number {
  let sum = 0;
  model.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    const { index, attributes } = part.geometry as THREE.BufferGeometry;
    for (const { array } of [index!, ...Object.values(attributes)]) sum += 2 * array.byteLength;
  });
  return sum;
}

/** Whose drawings there are on a vehicle. */
const drawnOn = ({ type, livery }: Owner, kind: string): string => nameOf({ type, livery }, STOCK[type.id].alike?.[kind] ?? kind);

/** The sheet of those with the same drawings, if there is one. */
function sheetWith(drawn: string): Sheet | null {
  for (const { sheet, drawn: theirs } of bodies.values()) if (sheet && theirs === drawn) return sheet;
  return null;
}

/** What draws a vehicle again when somebody comes near. */
const again = ({ type, livery }: Owner, kind: string): Parameters<Sheet['comesFrom']>[0] => (by) =>
  orders.areTaken ? orders.drawings({ type: type.id, kind, livery, by }) : drawnAgain(() => STOCK[type.id].body(kind, livery));

function build(owner: Owner, kind: string): Body {
  const model = STOCK[owner.type.id].body(kind, owner.livery);
  const drawn = drawnOn(owner, kind);
  const bytes = bytesOf(model);
  const theirs = sheetWith(drawn);
  if (theirs) {
    share(model, theirs);
    return { model, sheet: theirs, users: 0, bytes, drawn };
  }
  const sheet = sheetOf(model);
  sheet?.comesFrom(again(owner, kind));
  return { model, sheet, users: 0, bytes: bytes + (sheet?.bytes ?? 0), drawn };
}

/** Take in a body that has been made beside the page. */
function receive(owner: Owner, kind: string, crate: Crate): void {
  const drawn = drawnOn(owner, kind);
  const theirs = sheetWith(drawn);
  // it has been sent without its drawings because there were others with the same, who are gone in the meantime
  if (!theirs && !crate.drawn && crate.parts.some(({ wears }) => wears === 'drawing')) return;
  const { model, sheet } = unpacked(crate, theirs);
  if (theirs) shareAlso(theirs);
  else sheet?.comesFrom(again(owner, kind));
  bodies.set(nameOf(owner, kind), { model, sheet, users: 0, bytes: bytesIn(crate), drawn });
}

/** Have a body made beside the page, unless somebody has asked for it already. */
function ask(name: string, owner: Owner, kind: string): void {
  const others = coming.get(name);
  if (others) return void others.waiting++;
  const drawn = drawnOn(owner, kind);
  const isDrawn = !sheetWith(drawn) && ![...coming.values()].some((one) => one.drawn === drawn);
  const mine = { waiting: 1, drawn };
  coming.set(name, mine);
  void orders.body({ type: owner.type.id, kind, livery: owner.livery, isDrawn }, () => mine.waiting > 0).then((crate) => {
    coming.delete(name);
    if (crate) receive(owner, kind, crate);
    workshop.ring();
  });
}

/** The body of a vehicle, which is made now if there is none. */
export function fetchBody(owner: Owner, kind: string): Body {
  const name = nameOf(owner, kind);
  const body = bodies.get(name) ?? build(owner, kind);
  bodies.delete(name);
  bodies.set(name, body);
  return body;
}

/** Throw away what has not been used for long, once there is too much of it. */
export function clearOut(): void {
  let spare = 0;
  for (const [name, { model, users, bytes }] of [...bodies].reverse()) {
    if (users) continue;
    spare += bytes;
    if (spare <= SPARE) continue;
    bodies.delete(name);
    discard(model);
  }
}

/**
 * See to it that all the bodies are there that a train is going to need, and
 * that they stay until it has been put together. As a rule there is nothing to
 * do for that but to wait. Where they have to be made here, that is done one at
 * a time, for those who have something else to do in between.
 */
export function* prepare(type: TrainType, units: Unit[], liveryId: string): Generator<'waiting' | undefined, void> {
  const needed = new Map(units.map((unit) => [nameOf(ownerOf(type, liveryId, unit), unit.model), { owner: ownerOf(type, liveryId, unit), kind: unit.model }]));
  const [asked, held] = [new Set<string>(), new Set<Body>()];
  try {
    for (const [name, { owner, kind }] of needed) {
      if (bodies.has(name) || !orders.areTaken) continue;
      ask(name, owner, kind);
      asked.add(name);
    }
    for (const [name, { owner, kind }] of needed) {
      while (coming.has(name)) yield 'waiting';
      const isThere = bodies.has(name);
      const body = fetchBody(owner, kind);
      body.users++;
      held.add(body);
      if (!isThere) yield;
    }
  } finally {
    for (const name of asked) if (coming.has(name)) coming.get(name)!.waiting--;
    for (const body of held) body.users--;
  }
}
