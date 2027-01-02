import * as THREE from 'three';
import { gauges } from '../../app/gauges';
import { fetchModel, modelNow } from '../../app/own/known';
import { type Livery, type TrainType, type Unit, type Words, countryOf, isEngine, liveryOf, mateOf, plainModel, roleOf, trainType, unlit, worded, wordsOf } from '../../data/trains';
import { discard, drawnAgain, share, sheetOf, shareAlso } from '../drawing/build';
import type { Sheet } from '../drawing/sheets';
import { workshop } from '../drawing/workshop';
import { type Crate, bytesIn, unpacked } from './crate';
import { orders } from './orders';
import { stockOf } from './stocks';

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

/** What a train wears, and what somebody has written on it. */
export interface Worn {
  livery: string;
  words?: Words;
}

/** Not all vehicles belong to the type of the train that they are in: another one may be coupled to it, and one that somebody has brought along pulls wagons of ours. */
export function ownerOf(type: TrainType, { livery: liveryId, words }: Worn, { of, mate, nth, model }: Unit): Owner {
  const its = of ? trainType(of.type) : type;
  if (its.like !== undefined && !roleOf(plainModel(model))) return ownerOf(trainType(its.like), { livery: '' }, { model, nth } as Unit);
  const plain = liveryOf(its, of ? of.livery : liveryId);
  const livery = words && !of ? worded(plain, words) : plain;
  return { type: its, livery: mate ? mateOf(its, livery) : nth ? { ...livery, nth } : livery };
}

/** What is written on a coach and is not the same on every one of its kind. */
const coachWords = ({ from = '', to = '', service = '', home = '', nth = 0 }: Livery): string => [from, to, service, home, nth].join(':');

/** What is written on an engine or a multiple unit and may be something else on another one in the same colours. */
const writtenOn = ({ type, livery }: Owner, kind: string): string => {
  const { number, depot } = livery;
  return wordsOf(type).length && isEngine(kind) ? `${number}:${depot}` : `${number}`;
};

/** What tells a body from the others. A wagon or a coach is the same behind every engine of its country. */
const nameOf = ({ type, livery }: Owner, kind: string): string =>
  !type.goods || isEngine(kind) ? `${type.id}:${livery.id}:${writtenOn({ type, livery }, kind)}:${kind}` : `${countryOf(type)}:${type.goods.coaches ? coachWords(livery) : ''}:${kind}`;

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

/** Which body a vehicle gets: where the computer has enough to do, what is behind its windows is only drawn if it can be. */
export const bodyFor = ({ type }: Owner, model: string, thrifty: boolean): string => (thrifty && stockOf(type).drawn?.(model)) || model;

/** Whose drawings there are on a vehicle. */
const drawnOn = ({ type, livery }: Owner, kind: string): string => nameOf({ type, livery }, stockOf(type).alike?.[kind] ?? unlit(kind));

/** Snow lies on the roof of a vehicle, and nowhere further down. */
const ROOF = 19;
const snowOn = (sheet: Sheet | null): void => {
  if (sheet) sheet.material.uniforms.uRoof.value = ROOF;
};

/** The sheet of those with the same drawings, if there is one. */
function sheetWith(drawn: string): Sheet | null {
  for (const { sheet, drawn: theirs } of bodies.values()) if (sheet && theirs === drawn) return sheet;
  return null;
}

/** What draws a vehicle again when somebody comes near. */
const again = ({ type, livery }: Owner, kind: string): Parameters<Sheet['comesFrom']>[0] => (by) =>
  orders.areTaken ? orders.drawings({ type: type.id, kind, livery, by }) : drawnAgain(() => stockOf(type).body(kind, livery));

function build(owner: Owner, kind: string): Body {
  const model = stockOf(owner.type).body(kind, owner.livery);
  const drawn = drawnOn(owner, kind);
  const bytes = bytesOf(model);
  const theirs = sheetWith(drawn);
  if (theirs) {
    share(model, theirs);
    return { model, sheet: theirs, users: 0, bytes, drawn };
  }
  const sheet = sheetOf(model);
  // what somebody has brought along knows by itself where its pictures come from
  if (owner.type.like === undefined) sheet?.comesFrom(again(owner, kind));
  snowOn(sheet);
  return { model, sheet, users: 0, bytes: bytes + (sheet?.bytes ?? 0), drawn };
}

/** Take in a body that has been made beside the page, unless there is one like it by now because somebody could not wait. */
function receive(owner: Owner, kind: string, crate: Crate): void {
  if (bodies.has(nameOf(owner, kind))) return;
  const drawn = drawnOn(owner, kind);
  const theirs = sheetWith(drawn);
  // it has been sent without its drawings because there were others with the same, who are gone in the meantime
  if (!theirs && !crate.drawn && crate.parts.some(({ wears }) => wears === 'drawing')) return;
  const { model, sheet } = unpacked(crate, theirs);
  if (theirs) shareAlso(theirs);
  else sheet?.comesFrom(again(owner, kind));
  snowOn(sheet);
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

/** Is somebody still reading the file that this is in? */
function isBeingRead({ type: { id, like } }: Owner): boolean {
  if (like === undefined || modelNow(id) !== undefined) return false;
  void fetchModel(id).then(workshop.ring);
  return true;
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
 * a time, for those who have something else to do in between. All of them are
 * made here if it has to be done `now`.
 */
export function* prepare(type: TrainType, units: Unit[], worn: Worn, thrifty = false, now = false): Generator<'waiting' | undefined, void> {
  const needed = new Map(units.map((unit) => {
    const owner = ownerOf(type, worn, unit);
    const kind = bodyFor(owner, unit.model, thrifty);
    return [nameOf(owner, kind), { owner, kind }];
  }));
  const [asked, held] = [new Set<string>(), new Set<Body>()];
  try {
    for (const [name, { owner, kind }] of needed) {
      if (now || bodies.has(name) || !orders.areTaken || owner.type.like !== undefined) continue;
      ask(name, owner, kind);
      asked.add(name);
    }
    for (const [name, { owner, kind }] of needed) {
      while ((!now && coming.has(name)) || (!bodies.has(name) && isBeingRead(owner))) yield 'waiting';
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
