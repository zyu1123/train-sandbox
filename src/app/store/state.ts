import type { StoreApi } from 'zustand';
import type { Board } from '../../core/board';
import type { Way } from '../../core/carry';
import type { Wanted } from '../../core/check';
import type { Closing } from '../../core/easing';
import type { Aspect } from '../../core/interlocking';
import type { Layout, PlacedPiece, SceneryItem, Topology, TrackPoint } from '../../core/layout';
import type { Blocked } from '../../core/laying';
import type { Pose } from '../../core/math';
import type { Conflicts, End, Meeting, Motion, Part, Rest, Rides } from '../../core/moving';
import { type Region, type SceneryConflict, regionAt } from '../../core/scenery';
import type { Brush, Size, Spot } from '../../core/terrain/brush';
import type { TrainState, TurnoutThrow } from '../../core/train';
import { type Country, type Extra, type Word, countryOf, isCabBuilt, trainType } from '../../data/trains';
import { type Rake, type Train, type TrainSpec, isLoose, unitsOf } from '../fleet';
import type { Place } from './folder';
import type { Kept } from './kept';
import type { Begun } from './roads';

/** What the store holds and what can be done with it. The doing is in the folder `actions`. */

export type Mode = 'build' | 'run';

/** A kind of scenery to take in hand, of any look or of one of these. */
export interface Wish {
  kind: string;
  looks?: readonly number[];
}

/** One that is in hand. `variant` is its look. */
export interface InHand extends Wish {
  variant: number;
}

/** What something is instead in other parts of the world, if there is anything like it there. */
export type Abroad<T> = Readonly<Partial<Record<Region, T>>>;

export type Tool =
  | { type: 'select' }
  /**
   * Holding a piece of track by its port `port`; `rot` is the way it points
   * while not snapped. With `slope` 1 the line climbs from here on, with -1 it
   * falls, for as far as there is anywhere to climb or to fall to.
   */
  | { type: 'place'; def: string; port: number; rot: number; slope: -1 | 0 | 1 }
  /**
   * Holding a piece of scenery; `rot` is the way it faces while it belongs to
   * nothing near by, and `turn` how many times it has been turned while it did.
   * What is drawn from spot to spot goes on from one click to the next once it has `begun`.
   */
  | (InHand & { type: 'scenery'; rot: number; turn: number; abroad?: Abroad<InHand>; begun?: Begun })
  /** Holding something to work on the ground with. */
  | { type: 'terrain'; brush: Brush }
  /** Holding everything that there is on the table, to move it. */
  | { type: 'all' }
  /** Picking out part of what is on the table, by drawing a frame round it. These are the names of what is picked out. */
  | { type: 'area'; picked: readonly string[] }
  | Lifted;

/**
 * Holding what has been picked up off the table, to put it down somewhere else
 * on it. The table itself stays as it is until that is done, so that nothing
 * can get lost: it is only shown without it meanwhile.
 */
export interface Lifted {
  type: 'lift';
  /** The names of what was picked up, all of it as it lay, and what goes along only because it stands on some of it or hangs there. */
  picked: readonly string[];
  part: Part;
  rides: Rides;
  /** Its ends, those of the rest that they could be joined to, and whether it was joined to that, or had its place beside something. */
  ends: readonly End[];
  open: readonly End[];
  settled: boolean;
  /** The thing that the mouse has hold of, if that is none of the track. */
  lead: SceneryItem | null;
  /** The very spot that the mouse has hold of, where that was. */
  grip: Readonly<{ x: number; y: number; z: number }>;
  /** How high above the table that thing stood, or the track lay there, and how high the ground was. */
  foot: number;
  bed: number;
  /** How high the lowest of it was that is not as high as the ground is anyway. */
  low: number;
  /** How far it has been turned since while it was joined to nothing, and how many times while it had its place beside something. */
  rot: number;
  turn: number;
  /** The trains that stand on it, which go along. */
  trains: readonly number[];
  /** The table that it was picked up from. It is back there once the layout is another one: ask `liftedNow`. */
  from: Layout;
  /** What is left on the table meanwhile. */
  rest: Rest;
  layout: Layout;
  topo: Topology;
  /** What was in hand before that, and is so again afterwards. */
  back: Tool;
}

/** The piece of track under the cursor that a click would put down. */
export interface Ghost {
  piece: PlacedPiece;
  /** The end that it is held by. */
  via: number;
  /** Joined to an open end, rather than floating under the cursor. */
  snapped: boolean;
  /** Offered at the end of the piece just laid, so clicking again continues the line. */
  chained: boolean;
  blocked: Blocked | null;
  /** Its far end all but meets another one. If the track does not give way so far, what is `cut` to measure would meet it. */
  closing: (Closing & { cut: Wanted[] | null }) | null;
  /** It is the last of a slope, which has come up to the top of a hill with it. */
  ends: boolean;
}

/** The piece of scenery under the cursor that a click would put down. */
export interface PropGhost {
  item: SceneryItem;
  /** Standing beside the track or joined to its like, rather than wherever the cursor is. */
  snapped: boolean;
  blocked: SceneryConflict | null;
  /**
   * It is a road that is drawn from spot to spot. A click here begins it, or has it `go` on to this spot, or `end`
   * where it has got to, if there is any of it yet: else it has to `stay` in the hand. Or one of its spots is being
   * pulled. The trees that it `clears` have to go for it.
   */
  road?: { step: 'begin' | 'stay' | 'go' | 'end' | 'pull'; clears: readonly string[] };
}

/** What has been picked up, as it would lie if it were put down now. */
export interface Aloft extends Part {
  /** How high above the table each of the things stands. */
  heights: readonly number[];
  /** The way that it has gone from where it lay, and the trains on it too. */
  motion: Motion;
  /** It is where it was. */
  home: boolean;
  /** Joined to something, or beside what it belongs to, rather than wherever the mouse is, and by which of its ends, if it has any. */
  snapped: boolean;
  meeting: Meeting | null;
  /** All of it that cannot lie there. If there is any, none of it is put down. */
  against: Conflicts;
  /** The same as for a piece out of the box, if it is no more than that. */
  closing: Ghost['closing'];
}

export type ViewPreset = 'angled' | 'top';

/** A step on the table for every millimetre of height. */
export interface Lean {
  x: number;
  y: number;
}

/**
 * Where the mouse points on the table. `lean` is how far from there its line of
 * sight passes for every millimetre above the table, which tells what it points
 * at up on a viaduct, and `grain` how many millimetres a pixel covers.
 */
export interface Pointer {
  x: number;
  y: number;
  lean: Lean;
  grain: number;
}

/** Where the viewer is: at the table, beside the train and going along with it, fixed beside one of its vehicles and turning with that, in front of it, in the driver's cab, in one of its coaches, or beside its engine, which is cut open there. */
export const SEATS = ['table', 'beside', 'along', 'orbit', 'cab', 'drive', 'saloon', 'works'] as const;
export type Seat = (typeof SEATS)[number];
/** Whether that is on the train itself, from where nothing on the table can be taken hold of. */
export const isAboard = (seat: Seat): boolean => seat === 'cab' || seat === 'drive' || seat === 'saloon';
/** Whether the camera is fixed to the train, so that it cannot be moved as at the table, and nothing on that can be taken hold of. */
export const isFixed = (seat: Seat): boolean => isAboard(seat) || seat === 'works' || seat === 'along';
/** The vehicle of the chosen train that one goes along with. */
export const carNow = (s: Pick<State, 'trains' | 'chosen' | 'car'>): number => {
  const train = chosenTrain(s);
  return train ? Math.min(s.car, unitsOf(train.spec).length - 1) : 0;
};
/** Those that the chosen train has. Few have a coach that one can sit in. */
export function seatsIn(s: Pick<State, 'trains' | 'chosen'>): readonly Seat[] {
  const train = chosenTrain(s);
  if (!train) return ['table'];
  const type = trainType(train.spec.type);
  const { saloons, works } = type;
  const isOpen = !!saloons && unitsOf(train.spec).some(({ model }) => saloons.includes(model));
  return SEATS.filter((seat) => (isLoose(train.id) ? !['cab', 'drive', 'works'].includes(seat) : (seat !== 'works' || works) && (seat !== 'drive' || isCabBuilt(type))) && (seat !== 'saloon' || isOpen));
}

/**
 * What opens over the table, one at a time: the trains to choose from, the
 * layouts that somebody has put away, those that come with the app, the size of
 * the table, the list of the parts on it, what there is to say about it, and
 * the models that somebody brings along.
 */
export type Drawer = 'shed' | 'mine' | 'samples' | 'size' | 'list' | 'check' | 'own';

/** What is pointed out on the table, because a line of the list is about it, or something that has been found. */
export interface Shown {
  /** Tells which line that is. */
  key: string;
  pieces: readonly string[];
  /** Where those things stand that are no pieces of track, or the spot that matters. */
  spots: readonly Pose[];
  /** What would close a gap there, or end a line. */
  wanted?: readonly Wanted[];
  /** It has been found in a check, and is to be looked at from close by: something `wrong`, or something to `mind` with real track. */
  found?: 'wrong' | 'mind';
}

/**
 * Everything on the table on its way over it. Until it is set down it is the
 * table that has gone the other way, which is much less to be worked out: the
 * camera goes along with it, so that nobody can tell.
 */
export interface Carrying {
  way: Way;
  /** The table before that, and as it is meanwhile. It is over once the layout is another one: ask `carryingNow`. */
  before: Layout;
  layout: Layout;
}

/** What the table was put up from: one of the layouts put away, or a sample. */
export interface Origin {
  id: string;
  /** The table as it was then. Null if that is not known, only that it has been changed since. */
  layout: Layout | null;
}

/** How the points lie, which signals are kept at red, and what stands on the track. */
export interface Setting {
  switches: Record<string, number>;
  held: string[];
  trains: { train: Train; at: TrainState }[];
  chosen: number | null;
  boxed: TrainSpec;
  origin: Origin | null;
}

/** A table to go back or forward to. It has a setting if everything on the table was changed at once. */
export interface Step {
  layout: Layout;
  setting?: Setting;
}

export interface State {
  mode: Mode;
  layout: Layout;
  topo: Topology;
  switches: Record<string, number>;
  /** The signals that somebody keeps at red, by their ids. */
  held: string[];
  /** What each of the signals shows. One that is not in here has no track to be for, and stays dark. */
  aspects: Readonly<Record<string, Aspect>>;
  /** The level crossings that are closed to the road, by their ids. */
  closed: readonly string[];
  past: Step[];
  future: Step[];
  origin: Origin | null;
  /** The layouts that have been put away, the latest first. */
  kept: Kept[];
  /** And how many more there are that this version cannot read. */
  sealed: number;
  /** The folder in which they are. Null in a browser, which has none, and as long as nobody has looked into it. */
  place: Place | null;
  /** The one of them whose name is being written. */
  naming: string | null;

  tool: Tool;
  /** How steep slopes are laid, in thousandths: see core/gradient.ts. */
  gradient: number;
  /** How large whatever is that the ground is worked on with. */
  brushSize: Size;
  /** Track that lies on the ground goes up and down with it: see core/grading. */
  follows: boolean;
  /** It is doing so just now: somebody is at work on the ground. */
  shaping: boolean;
  carrying: Carrying | null;
  ghost: Ghost | null;
  prop: PropGhost | null;
  aloft: Aloft | null;
  /** The id of the selected piece of track or scenery. */
  selected: string | null;
  hovered: string | null;

  /** The trains on the table, in the order of their numbers. */
  trains: Train[];
  /** The number of the one that the controller drives. Null only if there is none on the table. */
  chosen: number | null;
  /** The train in the box: the one to put on the track when there is none on it. */
  boxed: TrainSpec;
  /** The trains that have to slow down or to wait for another one, and the number of that one. It is 0 for those that somebody holds up with a signal. */
  waiting: Readonly<Record<number, number>>;
  /** Waiting for a click on the track to put the chosen train there, or the one from the box. */
  placingTrain: boolean;
  /** The next train picked in the shed joins the others, instead of taking the place of the chosen one. */
  adding: boolean;
  /** As in a yard, trains are taken apart where somebody clicks between two vehicles, and the chosen one is coupled to whatever stands before it. */
  shunting: boolean;

  /** `fine` if it is good news, and not the reason why something cannot be done. */
  toast: { id: number; text: string; fine?: boolean } | null;
  /** Where the camera was last sent. With `whole` that is to see the table from edge to edge, instead of what has been built on it. */
  view: { preset: ViewPreset; nonce: number; whole?: boolean };
  seat: Seat;
  /** Where whoever sits in a coach, or looks into an engine, has been before that, and beside which vehicle. */
  stood: { seat: Seat; car: number } | null;
  /** Which vehicle of the chosen train one goes along with, counted from its front. The train may have become shorter than that: ask `carNow`. */
  car: number;
  /** Whoever watches sees nothing but the sandbox: no panels, no marks on the table, and nothing on it can be clicked. */
  admiring: boolean;
  drawer: Drawer | null;
  /** It is over once the drawer is another one that it was pointed out from, or the layout: ask `shownNow`. */
  shown: (Shown & { from: Drawer; layout: Layout }) | null;

  setMode(mode: Mode): void;
  pickPart(def: string): void;
  /** Take a piece of scenery in hand, and what it is elsewhere if that is another kind. */
  pickScenery(what: Wish, abroad?: Abroad<Wish>): void;
  /** R: turn what is held, or have it join another way round if it is snapped. What is selected turns where it is. A brush gets larger or smaller. */
  turn(sign: 1 | -1): void;
  /** F: hold the piece of track by its next end. */
  flip(): void;
  /** Lay the track that is held uphill (1), downhill (-1) or level from here on. */
  setSlope(slope: -1 | 0 | 1): void;
  /** Lay slopes so steep from here on, or as nearly so as they can be laid. */
  setGradient(gradient: number): void;
  /** Take in hand what the ground is worked on with, or put it back. */
  pickBrush(brush: Brush): void;
  setBrushSize(size: Size): void;
  setFollows(on: boolean): void;
  /** The same as `setGradient`, and the slopes that have just come about because the track went along with the ground are laid anew like that. */
  regrade(gradient: number): void;
  /** Go over the ground with it from one spot to another, which may be the same, for so many seconds. */
  stroke(from: Spot, to: Spot, seconds: number): void;
  /** The button is let go. All that has been done since it was pressed is undone at once. */
  endStroke(): void;
  /** Make all of the ground as level as the table was. */
  levelAll(): void;
  /** Take everything on the table in hand, or let go of it. */
  takeAll(): void;
  /** Move it so far from where it was when it was last set down, or as far that way as there is room. */
  carry(way: Way): void;
  /** Leave it where it has got to. That can be undone at once. */
  setDown(): void;
  /** Move it to the middle of the table. */
  centre(): void;
  /** Take in hand what a frame is drawn with round part of what is on the table, or put it back. */
  takeArea(): void;
  /** Pick these things out, by their names, instead of those that are picked out. What stands on any of them is with them. */
  pickOut(names: readonly string[]): void;
  /**
   * Pick something up off the table, and with it all that is picked out if it
   * is one of that. The mouse has hold of it at a spot so `high` above the
   * table. Returns whether it came off.
   */
  lift(id: string, at: Pointer, high: number): boolean;
  /** Put down what has been picked up, where it is now, or back where it was if there is no room for it there or it is not over the table. */
  putDown(onTable: boolean): void;
  /** Where the mouse points on the table: see `Pointer`. */
  pointerAt(x: number, y: number, lean?: Lean, grain?: number): void;
  pointerLeft(): void;
  clickTable(x: number, y: number, lean?: Lean, grain?: number): void;
  /** Lay what is cut to measure where the piece in hand all but closes a line, or take an adapter in hand where it is of the wrong system. */
  makeFit(): void;
  /** Whatever is being drawn from spot to spot ends where it has got to. The next click begins another one. */
  endRoad(): void;
  /** Pull one of the spots of a drawn road to where the mouse points, for as long as it is held. */
  pullRoad(id: string, which: number, x: number, y: number, lean?: Lean, grain?: number): void;
  /** Leave it there, if there is room for it. */
  setRoadDown(): void;
  /** What has been pulled out of the box with the mouse is let go: over the table it is put down, if there is room for it, and anywhere else it goes back. */
  letGo(onTable: boolean): void;
  clickPiece(id: string, x: number, y: number): void;
  clickScenery(id: string): void;
  clickTrain(id: number): void;
  hover(id: string | null): void;
  cancel(): void;
  /** Take another one in hand that is just like the one selected. */
  copy(): void;
  /** Have the selected piece of scenery look another way. */
  restyle(variant: number): void;
  deleteSelected(): void;
  /**
   * Lay several pieces at once, which are to close a gap or to end a line, or
   * have all the `track` lie as it has been worked out, with them in it.
   * Returns whether there was room for them.
   */
  layAll(wanted: readonly Wanted[], track?: readonly PlacedPiece[]): boolean;
  undo(): void;
  redo(): void;
  clearTable(): void;
  /** Give the table other edges. While one of them is being dragged, that is not `done`, and cannot be undone step by step. */
  setBoard(board: Board, done?: boolean): void;
  /** Clear the table for one of the samples, with its own trains on it. */
  loadSample(id: string): void;

  /** Put the table away: in place of the layout that it was put up from, or as another one if there is none, or `anew`. */
  keep(anew?: boolean): void;
  /** Put up one of the layouts that have been put away. */
  openKept(id: string): void;
  renameKept(id: string, name: string): void;
  /** Throw one of them away for good. */
  discard(id: string): void;
  /** Take in layouts from files. A single one is put up at once. */
  bringIn(files: { name: string; text: string }[]): void;
  /** Begin to write the name of one of them, or stop it. */
  setNaming(id: string | null): void;
  /** See what there is in the folder now: somebody may have put something there, or taken it away. */
  lookAgain(): Promise<void>;
  /** Have another folder chosen for them, and take all of them there. */
  movePlace(): Promise<void>;

  toggleSwitch(id: string): void;
  /** Have the bridge of a turntable go to the place that is pointed at, by the shorter way, or turn right round if it is the bridge itself. */
  turnTable(id: string, x: number, y: number): void;
  applyThrows(throws: TurnoutThrow[]): void;
  /** Keep a signal at red, or leave it to itself again. */
  toggleSignal(id: string): void;

  /** Take the controls of another train. */
  chooseTrain(id: number): void;
  // these are about the chosen train, or about the one in the box if there is none on the table
  setThrottle(value: number): void;
  setDirection(direction: 1 | -1): void;
  /** Light something in its engine, or put it out. */
  toggleExtra(extra: Extra): void;
  setCars(cars: number): void;
  /** Make a goods train up of other wagons: the models of all of them, front first. */
  setLoad(load: readonly string[]): void;
  setLivery(id: string): void;
  /** Write something on the train, or have what its colours had there again if the text is empty. */
  setWord(word: Word, text: string): void;
  /** Couple another train to its rear end, one of this type that really ran with it, or take that off again. */
  couple(type: string | null): void;
  /** Change something about the train that is coupled to it. */
  setBehind(changes: Partial<Pick<Rake, 'cars' | 'livery'>>): void;
  /** Let a second engine help the first. */
  setDouble(on: boolean): void;
  /** Change to another type of train, in its usual length. */
  setTrainType(id: string): void;
  /** A type of train that somebody has brought along is not what it was, or gone: see to those of them that are about. */
  renewed(id: string): void;
  beginPlacingTrain(): void;
  /** Put it down with its middle at this spot, as nearly as that can be done. */
  putTrain(at: TrackPoint): void;
  /** Lift it and put it back facing the other way. */
  turnTrain(): void;
  removeTrain(id?: number): void;

  /** Put one more train of this type on the table, wherever there is a good place for it, and take its controls. */
  addTrain(type: string): void;
  /** Begin to take trains apart and to couple them, or stop it. */
  shunt(on: boolean): void;
  /** Take a train apart behind so many of its blocks. The engine keeps its number, and what is left without one gets a letter. */
  uncouple(id: number, after: number): void;
  /** Make one train of two that stand right before each other: of one by its front (1) or its rear (-1), and of the other one by that end of it. */
  coupleUp(id: number, end: 1 | -1, other: number, its: 1 | -1): void;
  stopAll(): void;
  /** A train has come to the end of the track. */
  reachedEnd(id: number, self?: boolean): void;
  /** A train stands on the bridge of a turntable. */
  reachedBridge(id: number): void;
  /** A train is held up by another, or by a signal that is kept at red (0), or no longer is. */
  setWaiting(id: number, by: number | null): void;

  /** Say something. It is the reason why something cannot be done, unless it is `fine`. */
  notify(text: string, fine?: boolean): void;
  dismissToast(id: number): void;
  /** Go back to the table and look at all that is on it, or at the `whole` of it, as whoever is setting its size wants to. */
  setView(preset: ViewPreset, whole?: boolean): void;
  /** Go along with the chosen train, or back to the table. It takes a train on the track. */
  setSeat(seat: Seat): void;
  /** Out of a coach or an engine that is cut open, and back to where one was before. */
  standUp(): void;
  /** Go along with another vehicle of the chosen train, or sit in it if one sits in such a one already. */
  setCar(car: number): void;
  /** Put away all that is in the way of the view, or have it back. */
  admire(on: boolean): void;
  /**
   * Open a drawer, or close it if it is open. With `adding` it is about what
   * the shed is open for: another train in place of the chosen one, or one more.
   */
  toggleDrawer(drawer: Drawer, adding?: boolean): void;
  /** Point something out on the table, or no longer if it is pointed out already. */
  point(what: Shown): void;
}

/** Some of the actions, made for the store that they change. */
export type Slice<Names extends keyof State> = (set: StoreApi<State>['setState'], get: StoreApi<State>['getState']) => Pick<State, Names>;

/** Is somebody at work on the table, who sees what there is to help with that? */
export const isBuilding = ({ mode, admiring }: Pick<State, 'mode' | 'admiring'>): boolean => mode === 'build' && !admiring;

/** Somebody builds and has nothing in hand that is to go on the table: what is there already can be pressed and clicked. */
export const canPick = ({ mode, tool }: Pick<State, 'mode' | 'tool'>): boolean => mode === 'build' && (tool.type === 'select' || tool.type === 'area');

/** The train that the controller drives, if there is one on the table. */
export const chosenTrain = ({ trains, chosen }: Pick<State, 'trains' | 'chosen'>): Train | undefined => trains.find((t) => t.id === chosen);

/** The layout put away that the table was put up from, if there is one and it is still there. */
export const homeOf = ({ origin, kept }: Pick<State, 'origin' | 'kept'>): Kept | undefined => kept.find(({ id }) => id === origin?.id);

/** What is pointed out on the table now. */
export const shownNow = ({ shown, drawer, layout }: Pick<State, 'shown' | 'drawer' | 'layout'>): Shown | null =>
  shown?.from === drawer && shown?.layout === layout ? shown : null;

/** How far everything on the table has been moved by whoever has it in hand. */
export const carryingNow = ({ carrying, layout }: Pick<State, 'carrying' | 'layout'>): Carrying | null => (carrying?.layout === layout ? carrying : null);

/** What has been picked up off the table, for as long as it has not been put down. */
export const liftedNow = ({ tool, layout }: Pick<State, 'tool' | 'layout'>): Lifted | null => (tool.type === 'lift' && tool.from === layout ? tool : null);

/** Why what has been picked up cannot be put down where it is, or null if it can. */
export const whyNotThere = ({ against }: Aloft): Blocked | SceneryConflict | null => against.values().next().value ?? null;

/** The table as it is to be seen: without what has been picked up. */
export const tableSeen = (s: Pick<State, 'tool' | 'layout' | 'topo'>): Pick<State, 'layout' | 'topo'> => liftedNow(s) ?? s;

/** What the controller is about: the chosen train, or the one in the box. */
export const specAtHand = (s: Pick<State, 'trains' | 'chosen' | 'boxed'>): TrainSpec => chosenTrain(s)?.spec ?? s.boxed;

/** The part of the world that the trains of a country run in. */
const REGION: Partial<Record<Country, Region>> = { 日本: 'japan', 中国: 'china' };

/** Where in the world is (x, y), or a `car` that is put down there? If nothing that stands on the table tells, the train at hand does. */
export const regionHere = (s: Pick<State, 'layout' | 'trains' | 'chosen' | 'boxed'>, x: number, y: number, car = false): Region =>
  regionAt(s.layout.scenery, x, y, car) ?? REGION[countryOf(trainType(specAtHand(s).type))] ?? 'west';
