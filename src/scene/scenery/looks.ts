import type * as THREE from 'three';
import type { SceneryItem } from '../../core/layout';
import { getSceneryDef, isFlat, japaneseOf, regionOf } from '../../core/scenery';
import { isOwn } from '../../core/scenery/own';
import { type Assembly, type Model, drawnAgain, once } from '../drawing/build';
import { Later } from '../drawing/later';
import { Sheet } from '../drawing/sheets';
import { editionNow, ownLook, ownThing } from '../own/things';
import { signal } from '../signals/model';
import { standOf, standOn } from '../signals/stands';
import { asIn } from './kit/country';
import { forPicture } from './kit/sheet';
import { type Kinds, type Site, choose, pick } from './kit/site';
import { CHINA } from './models/china';
import { CIVIC } from './models/civic';
import { COUNTRY } from './models/country';
import { woodenStation } from './models/country-station';
import { crossing } from './models/crossing';
import { DRAWN } from './models/drawn';
import { HOUSES, houseFor } from './models/houses';
import { LEISURE } from './models/leisure';
import { GROWTH, LEAVES, NEEDLES, PLANTS, conifer, grown, tree } from './models/plants';
import { platform } from './models/platforms';
import { RAILWAY } from './models/railway';
import { ROADS } from './models/roads';
import { SACRED } from './models/sacred';
import { SHOPS, shopFor } from './models/shops';
import { station } from './models/station';
import { STREET_FURNITURE } from './models/street';
import { TOWERS, TOWERS_ABROAD, towerFor } from './models/towers';
import { VEHICLES } from './models/vehicles';
import { WATERS } from './models/water';
import { AMERICA } from './models/west-america';
import { EUROPE } from './models/west-europe';
import { FIELDS } from './models/west-fields';
import { WORKS } from './models/works';

/** What an item looks like, and how it is stretched and turned about its origin, if at all. */
export interface Look {
  model: Model;
  fit?: THREE.Matrix4;
  /** Too thin for a shadow of its own to show. */
  flat: boolean;
}

/** Make something as it is in the part of the world that this kind belongs to. */
export const atHome = <T>(kind: string, make: () => T): T => asIn(regionOf(kind), make);

/** Where the tracks run through something that they do run through. */
export const tracksOf = (kind: string): readonly number[] => getSceneryDef(kind).through?.at ?? [];

/** Those kinds whose looks come up equally often. One from abroad that is not here looks like the same thing in Japan, but for what is made of it there. */
const MODELS: Kinds = {
  station: { '': station },
  'station-wood': { '': woodenStation },
  // the barriers go up and down, and are drawn by themselves
  crossing: { '': () => crossing(tracksOf('crossing')) },
  'crossing-2': { '': () => crossing(tracksOf('crossing-2')) },
  ...RAILWAY,
  ...DRAWN,
  ...ROADS,
  ...CIVIC,
  ...SACRED,
  ...LEISURE,
  ...WORKS,
  ...WATERS,
  ...TOWERS_ABROAD,
  ...CHINA,
  ...COUNTRY,
  ...EUROPE,
  ...AMERICA,
  ...FIELDS,
  ...PLANTS,
  ...STREET_FURNITURE,
  ...VEHICLES,
};

/** What tells one look from the others of its kind, and how it is made. */
interface Making {
  name: string;
  make: () => Assembly | Site;
}

/** The same on a stand, if it belongs beside the track and the ground there is so far below it. */
function raised(making: Making, kind: string, above: number): Making {
  const stand = getSceneryDef(kind).trackside?.hangs ? standOf(above) : 'stone';
  if (stand === 'stone') return making;
  const make = (): Assembly | Site => {
    const made = making.make();
    standOn(stand, made);
    return made;
  };
  return { name: `${making.name}:${stand}`, make };
}

/** `variant` (0–1) picks among the looks that a kind can have. */
function making({ kind, variant }: Pick<SceneryItem, 'kind' | 'variant'>, above: number): Making {
  switch (kind) {
    case 'house': {
      const [name, second] = houseFor(variant);
      return { name: second ? `${name}-2` : name, make: () => HOUSES[name](second) };
    }
    case 'building': {
      const name = shopFor(variant);
      return { name, make: SHOPS[name] };
    }
    case 'tower': {
      const name = towerFor(variant);
      return { name, make: TOWERS[name] };
    }
    case 'tree': {
      const [shape, leaves] = [Math.floor(pick(variant, 1) * 3), choose(LEAVES, variant, 2)];
      return { name: `${shape}:${leaves}`, make: () => tree(shape, leaves) };
    }
    case 'conifer': {
      const needles = choose(NEEDLES, variant, 2);
      return { name: needles, make: () => conifer(needles) };
    }
    case 'signal':
    case 'signal-home': {
      const stand = standOf(above);
      return { name: stand, make: () => signal(kind, stand) };
    }
    default: {
      if (getSceneryDef(kind).sort === 'platform') return platform(kind, variant);
      const looks = MODELS[kind] ?? MODELS[japaneseOf(kind)];
      if (!looks) throw new Error(`no model for ${kind}`);
      const name = choose(Object.keys(looks), variant, 1);
      return raised({ name, make: looks[name] }, kind, above);
    }
  }
}

/** A model that says where the drawings on it come from, for they need not be there all the time. */
function remade(make: () => Model): Model {
  const model = make();
  const sheet = Sheet.of(model.material);
  sheet?.comesFrom(() => drawnAgain(make));
  // unlike a train, it stands there in every season
  if (sheet) sheet.material.uniforms.uOpen.value = 1;
  return model;
}

/** What an item looks like. A mast or a signal so high above the ground hangs on the side of a viaduct. */
export function sceneryLook(item: Omit<SceneryItem, 'id'>, above = item.pose.z): Look {
  if (isOwn(item.kind)) return ownLook(item.kind);
  const { name, make } = making(item, above);
  const size = GROWTH[item.kind];
  return {
    model: once(`look:${item.kind}:${name}`, () => new Later(() => remade(() => atHome(item.kind, make).model()))),
    fit: size && grown(item.variant, ...size),
    flat: isFlat(item.kind),
  };
}

/** How it is made if what moves by itself on the table is a part of it. Undefined if there is nothing like that about it. */
function makingWhole({ kind }: Pick<SceneryItem, 'kind'>): Making['make'] | undefined {
  const { through } = getSceneryDef(kind);
  return through?.level ? () => crossing(through.at, true) : undefined;
}

/** The same for one that is in hand: what moves by itself on the table is a part of it. */
export function wholeLook(item: Omit<SceneryItem, 'id'>, above?: number): Look {
  const look = sceneryLook(item, above);
  const make = makingWhole(item);
  return make ? { ...look, model: once(`whole:${item.kind}`, () => new Later(() => atHome(item.kind, make).model())) } : look;
}

/**
 * The same for a picture. Somebody who goes through the parts box gets to see
 * hundreds of things that never come on the table. So if there is no model of
 * it yet, there is one for as long as the picture is being taken, and `clear`
 * throws it away.
 */
export function sitterLook(item: Omit<SceneryItem, 'id'>): Look & { clear(): void } {
  const look = wholeLook(item);
  if (!look.model.missing) return { ...look, clear: () => undefined };
  const model = new Later(() => {
    if (isOwn(item.kind)) return ownThing(item.kind);
    const make = makingWhole(item) ?? making(item, item.pose.z).make;
    return forPicture(() => atHome(item.kind, make).model());
  });
  return { ...look, model, clear: () => model.forget() };
}

/** The name of the look that an item has. Something that a player has brought along has only the one, which has another name whenever it has been changed. */
export const lookName = (kind: string, variant: number): string => (isOwn(kind) ? editionNow(kind) : making({ kind, variant }, 0).name);

const variants = new Map<string, ReadonlyMap<string, number>>();
/** So many tries find every look that a kind has. */
const TRIES = 1000;

/** A variant for each of the looks that a kind can have, by their names. */
export function variantsOf(kind: string): ReadonlyMap<string, number> {
  if (isOwn(kind)) return new Map([[editionNow(kind), 0]]);
  let known = variants.get(kind);
  if (!known) {
    const found = new Map<string, number>();
    for (let i = 0; i < TRIES; i++) {
      const [variant, name] = [i / TRIES, lookName(kind, i / TRIES)];
      if (!found.has(name)) found.set(name, variant);
    }
    variants.set(kind, (known = found));
  }
  return known;
}
