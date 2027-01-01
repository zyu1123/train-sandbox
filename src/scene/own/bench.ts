import type { Coat } from '../../core/own/coat';
import { apart, shellOf } from '../../core/own/gear';
import { type Said, make, onTrack, placed } from '../../core/own/made';
import { frontOf } from '../../core/own/nose';
import { LONGEST_ABOUT, type OwnModel, type OwnPart, type OwnWords, type Ride, type Role, newOwnId } from '../../core/own/model';
import { type Turn, QUARTER, both, boundsOf } from '../../core/own/soup';
import { standing, unitOf } from '../../core/own/upright';
import { tidyName } from '../../core/save';
import { DRAFT } from '../../core/scenery/own';
import { type TrainType, trainType } from '../../data/trains';
import { t } from '../../lang';
import { type Raw, type Tell, colourOf } from './raw';
import { dipInto, hexOf, keptSolid } from './solid';

/** Where a model that has been brought along is made into a train or into a thing for the table, by somebody who tells it what the file does not say. */

/** A part of it: what has been read, and what has been said about it so far. */
export interface PartAtWork {
  readonly raw: Raw;
  /** How it is turned. */
  readonly turn: Turn;
  /** How long the real vehicle is, or how high the real thing, in metres. */
  readonly metres: number;
  /** What it runs on, how far it is above the rails or the ground, and where trucks are that are not its own, if somebody has said that. */
  readonly ride?: Ride;
  readonly lift?: number;
  readonly ends?: number;
  /** What it is painted in if there are no colours in its file, and where its lamps are if they are not to be where they seem to be. */
  readonly coat?: Coat;
  readonly lamps?: Said['lamps'];
}

/** All of it, with what will be written on its card. */
export interface AtWork {
  readonly what: OwnWords['what'];
  readonly parts: Partial<Record<Role, PartAtWork>>;
  readonly name: string;
  readonly about: string;
  /** Of a train: which of ours it runs like, its highest speed if it is not the same, and whether it pulls the same wagons. */
  readonly like: string;
  readonly top?: number;
  readonly hauls: boolean;
  /** Of a thing: it may stand anywhere, on the track as well. */
  readonly free: boolean;
}

/** What stands beside the track is as large as everything else there. */
const SCALE = 150;
/** The lowest part of a body that has trucks under it is about so far above the rails: its lower edge, or what hangs under its floor. */
const LOWEST = { bare: 3.6, boxes: 2.2 };
/** And its trucks are so far from its ends, as a part of its length. */
const ENDS = 0.17;

/** How long, how high and how wide it is as it lies in its file, once it is turned. */
function sizeOf({ raw, turn }: Pick<PartAtWork, 'raw' | 'turn'>): number[] {
  const { min, max } = boundsOf(raw.soup);
  return [0, 1, 2].map((k) => Math.abs([0, 1, 2].reduce((sum, i) => sum + turn[3 * k + i] * (max[i] - min[i]), 0)));
}

/** How a vehicle stands on the track: the front of the first one points ahead, and that of the last one back. Where they look the same at both ends, whoever has made both has made them the same way round. */
function facing({ soup, up, isSure }: Raw, role: Role, long: number): Turn {
  const turn = onTrack(soup, long, up, isSure);
  const front = role === 'middle' ? 1 : frontOf(placed(soup, { turn, long, lift: 0 }));
  return (role === 'tail' ? front >= 0 : front < 0) ? both(turn, both(QUARTER.round, QUARTER.round)) : turn;
}

/** What has been read, turned and measured as is most likely. */
export function begun(raw: Raw, role: Role, like: string): PartAtWork {
  const isTrain = role !== 'thing';
  const scale = isTrain ? trainType(like).scale : SCALE;
  const longest = (raw.longest * unitOf(raw.longest, isTrain, scale)) / 1000;
  const turn = isTrain ? facing(raw, role, (longest * 1000) / scale) : standing(raw.up);
  const size = sizeOf({ raw, turn });
  return { raw, turn, metres: tidied((longest * size[isTrain ? 0 : 1]) / Math.max(...size)), ...(raw.isPlain && { coat: isTrain ? PRIMER : PLASTER }) };
}

/** What a model without any colours has on until somebody chooses others: a train, and a thing, of which nobody knows whether it has a roof. */
const PRIMER: Coat = { walls: [190, 181, 158], roof: [121, 115, 104], under: [78, 73, 66] };
const PLASTER: Coat = { walls: PRIMER.walls, roof: PRIMER.walls, under: PRIMER.walls };
/** Nobody has measured more than a tenth of a metre, but of something small it matters. */
export const tidied = (metres: number): number => +(metres < 3 ? metres.toFixed(2) : metres.toFixed(1));

/** The same with its front elsewhere. Its length is that along the track, so it has another one when it lies across. */
export function turned(part: PartAtWork, how: keyof typeof QUARTER, isTrain: boolean): PartAtWork {
  const next = { ...part, turn: both(part.turn, QUARTER[how]) };
  const [before, after] = [sizeOf(part), sizeOf(next)];
  const side = isTrain ? 0 : 1;
  return { ...next, metres: tidied((part.metres * after[side]) / before[side]) };
}

/** What a part is like that nobody has said anything about yet. */
export interface Understood extends Required<Pick<PartAtWork, 'ride' | 'lift' | 'ends'>> {
  /** It has trucks of its own that can be told from the rest. */
  hasTrucks: boolean;
}

function saidOf(part: PartAtWork, scale: number, isTrain: boolean): Pick<Said, 'turn' | 'long'> {
  const [long, high] = sizeOf(part);
  return { turn: part.turn, long: ((part.metres * 1000) / scale) * (isTrain ? 1 : long / (high || 1)) };
}

function understand(part: PartAtWork, scale: number): Understood {
  const all = placed(part.raw.soup, { ...saidOf(part, scale, true), lift: 0 });
  const hasTrucks = apart(all).trucks.length > 1;
  const shell = shellOf(all);
  const likely = hasTrucks ? 'found' : shell ? 'ours' : 'whole';
  const ride = part.ride === 'found' && !hasTrucks ? likely : (part.ride ?? likely);
  return { hasTrucks, ride, lift: part.lift ?? (ride === 'ours' ? LOWEST[shell ?? 'bare'] : 0), ends: part.ends ?? ENDS };
}

/** The ends at which the vehicles of a train are coupled to the others. */
const COUPLED: Record<Role, readonly (1 | -1)[]> = { head: [-1], middle: [1, -1], tail: [1], thing: [] };

function partOf(part: PartAtWork, role: Role, scale: number, like: Understood | null, isDraft: boolean): OwnPart {
  const { soup, sheet, colour } = part.raw;
  const { coat, lamps: spots } = part;
  const said = { ...saidOf(part, scale, !!like), lift: like?.lift ?? part.lift ?? 0, coat, lamps: spots };
  const { size, body, trucks, lamps } = make(soup, said, { as: like ? 'vehicle' : 'thing', hasTrucks: like?.ride === 'found', isDraft, coupled: COUPLED[role] }, sheet && dipInto(sheet));
  return {
    size,
    colour: coat ? hexOf(coat.walls) : like && !isDraft ? colourOf(placed(soup, said), sheet, true) : colour,
    lamps,
    ride: like?.ride ?? 'whole',
    ends: like?.ends ?? ENDS,
    trucks: trucks.map(({ frame, pair, ...truck }) => ({ ...truck, frame: frame && keptSolid(frame), pair: pair && keptSolid(pair) })),
    body: keptSolid(body),
    sheet: sheet && { ...sheet, density: (sheet.density * sizeOf(part)[0]) / said.long },
  };
}

/** What has been made of a part to look at, for as long as nothing else is said about it. */
interface Seen {
  scale: number;
  like: Understood | null;
  part: OwnPart;
}
const seen = new WeakMap<PartAtWork, Seen>();

const scaleOf = ({ what, like }: AtWork): number => (what === 'train' ? trainType(like).scale : SCALE);

function look(work: AtWork, role: Role): Seen {
  const [part, scale] = [work.parts[role]!, scaleOf(work)];
  const known = seen.get(part);
  if (known?.scale === scale) return known;
  const like = work.what === 'train' ? understand(part, scale) : null;
  const mine = { scale, like, part: partOf(part, role, scale, like, true) };
  seen.set(part, mine);
  return mine;
}

/** What a vehicle is like, as far as nobody has said that it is not. */
export const understood = (work: AtWork, role: Role): Understood | null => (work.parts[role] ? look(work, role).like : null);

/** Whether a train of ours has wagons that one of these could pull. */
export const canHaul = ({ goods }: TrainType): boolean => !!goods;

const rolesOf = ({ parts }: AtWork): Role[] => Object.keys(parts) as Role[];

function wordsOf(work: AtWork): Omit<OwnWords, 'id' | 'time' | 'parts'> {
  const { what, name, about, like, top, hauls, free } = work;
  const type = trainType(like);
  return {
    what,
    name: tidyName(name) || (what === 'train' ? t('我的列车') : t('我的模型')),
    about: about.trim().slice(0, LONGEST_ABOUT),
    ...(what === 'train' ? { train: { like: type.id, scale: type.scale, top: top ?? type.maxSpeedKmh, hauls: hauls && canHaul(type) } } : free && { free }),
  };
}

/** The time of the last draft, for each has to have another one. */
let last = 0;

/** What it looks like so far. */
export function draftOf(work: AtWork): OwnModel {
  last = Math.max(Date.now(), last + 1);
  return { ...wordsOf(work), id: DRAFT, time: last, parts: Object.fromEntries(rolesOf(work).map((role) => [role, look(work, role).part])) };
}

/** Make it for good, with ways to draw it for when it is seen from further off. That takes a while. */
export async function finished(work: AtWork, tell: Tell): Promise<OwnModel> {
  const parts: OwnModel['parts'] = {};
  for (const role of rolesOf(work)) {
    tell(t('正在做成模型…'));
    // let the page say so first
    await new Promise((done) => setTimeout(done, 20));
    parts[role] = partOf(work.parts[role]!, role, scaleOf(work), look(work, role).like, false);
  }
  return { ...wordsOf(work), id: newOwnId(), time: Date.now(), parts };
}
