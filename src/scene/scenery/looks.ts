import type * as THREE from 'three';
import type { SceneryItem } from '../../core/layout';
import { getSceneryDef, isChinese, isFlat, japaneseOf } from '../../core/scenery';
import { type Assembly, type Model, drawnAgain, once } from '../drawing/build';
import { Later } from '../drawing/later';
import { Sheet } from '../drawing/sheets';
import { signal, standOf } from '../signals/model';
import { inChina } from './kit/country';
import { forPicture } from './kit/sheet';
import { type Kinds, type Site, choose, pick } from './kit/site';
import { CHINA } from './models/china';
import { CIVIC } from './models/civic';
import { COUNTRY } from './models/country';
import { woodenStation } from './models/country-station';
import { crossing } from './models/crossing';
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
import { TOWERS, TOWERS_CN, towerFor } from './models/towers';
import { VEHICLES } from './models/vehicles';
import { WATERS } from './models/water';
import { WORKS } from './models/works';

/** What an item looks like, and how it is stretched and turned about its origin, if at all. */
export interface Look {
  model: Model;
  fit?: THREE.Matrix4;
  /** Too thin for a shadow of its own to show. */
  flat: boolean;
}

/** Make something as it is in the country that this kind belongs to. */
export const atHome = <T>(kind: string, make: () => T): T => (isChinese(kind) ? inChina(make) : make());

/** Where the tracks run through something that they do run through. */
export const tracksOf = (kind: string): readonly number[] => getSceneryDef(kind).through?.at ?? [];

/** Those kinds whose looks come up equally often. One of China that is not here looks like the same thing in Japan, but for what the country makes of it. */
const MODELS: Kinds = {
  station: { '': station },
  'station-wood': { '': woodenStation },
  // the barriers go up and down, and are drawn by themselves
  crossing: { '': () => crossing(tracksOf('crossing')) },
  'crossing-2': { '': () => crossing(tracksOf('crossing-2')) },
  ...RAILWAY,
  ...ROADS,
  ...CIVIC,
  ...SACRED,
  ...LEISURE,
  ...WORKS,
  ...WATERS,
  ...TOWERS_CN,
  ...CHINA,
  ...COUNTRY,
  ...PLANTS,
  ...STREET_FURNITURE,
  ...VEHICLES,
};

/** What tells one look from the others of its kind, and how it is made. */
interface Making {
  name: string;
  make: () => Assembly | Site;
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
      return { name, make: looks[name] };
    }
  }
}

/** A model that says where the drawings on it come from, for they need not be there all the time. */
function remade(make: () => Model): Model {
  const model = make();
  Sheet.of(model.material)?.comesFrom(() => drawnAgain(make));
  return model;
}

/** What an item looks like. A signal so high above the ground hangs on the side of a viaduct. */
export function sceneryLook(item: Omit<SceneryItem, 'id'>, above = item.pose.z): Look {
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
  const make = makingWhole(item) ?? making(item, item.pose.z).make;
  const model = new Later(() => forPicture(() => atHome(item.kind, make).model()));
  return { ...look, model, clear: () => model.forget() };
}

/** The name of the look that an item has. */
export const lookName = (kind: string, variant: number): string => making({ kind, variant }, 0).name;

const variants = new Map<string, ReadonlyMap<string, number>>();
/** So many tries find every look that a kind has. */
const TRIES = 1000;

/** A variant for each of the looks that a kind can have, by their names. */
export function variantsOf(kind: string): ReadonlyMap<string, number> {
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
