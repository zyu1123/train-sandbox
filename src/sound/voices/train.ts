import { type Train, type TrainSpec, powerOf, sim } from '../../app/fleet';
import { tableSeen, useStore } from '../../app/store';
import type { SceneryItem } from '../../core/layout';
import { clamp } from '../../core/math';
import { type PieceDef, isSteel } from '../../core/pieces';
import { PLATFORM_GAP, footprintDistance, getSceneryDef, sortOf } from '../../core/scenery';
import { groundOf } from '../../core/terrain/ground';
import { type CarPose, poseOnRoute } from '../../core/train';
import { HAULED, type TrainType, type Unit, driveOf, modelSpeedToKmh, plainModel, roleOf, streamlined, trainType } from '../../data/trains';
import type { Clock } from '../clock';
import { type Ears, type Heard, type Spot, hear, hearAll } from '../hearing';
import type { Mixer } from '../mixer';
import type { LoopName, SoundName } from '../recipes';
import { type Recordings, type Common, commonFor, recordingsFor } from '../recordings';
import { type Knock, groundUnder, knocksOf } from '../wheels';
import { Engines } from './diesel';
import { type Doing, Watch } from './doing';
import { Motoring } from './electric';
import { Blast } from './horn';
import { type Part, Way } from './nodes';
import { Rolling } from './rolling';
import { Screech } from './screech';
import { Steaming } from './steam';
import { type Doors, Stops } from './stops';

/** A train as somebody sees it who draws it. */
export interface Seen {
  /** What was asked for when it was made. If something else is wanted by now, that is still to come. */
  spec: TrainSpec;
  units: readonly Unit[];
  poses: readonly CarPose[];
  /** Millimetres that it has come in all, less those that it went backwards. */
  travelled: number;
  /** How far behind the front of the train each of its axles is. */
  axles: readonly number[];
  /** Millimetres from one beat of a steam engine's exhaust to the next. */
  beat?: number;
}

/** Whoever listens: where they are, and the number of the train if they sit at its front window. */
export interface Listener {
  ears: Ears;
  aboard: number | null;
}

/** A blow of a wheel, as it reaches the listener. */
export interface Strike {
  name: SoundName;
  at: number;
  heard: Heard;
  gain: number;
  echo: number;
}

/** What makes the noise of a car is so high above the rails. */
const MIDDLE = 10;
/** How loud one car of many is. */
const ONE_OF_MANY = 0.62;
/** What a hill leaves of a train that is in it, for somebody outside, and how much of that comes back from the walls. */
const COVERED = 0.42;
const DULL_INSIDE = 1500;
const ECHO = 0.55;
/** A driver hears their own train through the floor and the walls, but the horn is right over their head. */
const OWN_WORKS: Heard = { gain: 0.72, pan: 0, dull: 1900 };
const OWN_WHEELS: Heard = { gain: 0.66, pan: 0, dull: 1250 };
const OWN_HORN: Heard = { gain: 0.42, pan: 0, dull: 3400 };
/** What the windows let through of the other trains. */
const WINDOWS = { gain: 0.5, dull: 2400 };
/** And a wheel the less the further back it is. */
const FLOOR = 75;
/** How quickly the blows of the other wheels are lost, for somebody beside the track. */
const APART = 3;
const UNDER_THE_SEAT = 0.7;

/** How loud a horn is beside everything else on a train: it is there to be heard. */
const HORN = 2.6;
/** A steam engine that has been standing for longer than this whistles before it goes, for so many seconds, and not as loud as when somebody asks for it. */
const LONG = 4;
const WHISTLE = 0.55;
/** How loud the conductor is, and the seconds after which the engine answers, or later if he has more to say. */
const [CONDUCTOR, ANSWER] = [0.55, 1.2];
const SOFTLY = 0.55;

/** Trains from before this had blocks of iron for brakes, and doors that nobody was warned of. */
const OLD = 1990;
const FANS: Partial<Record<TrainType['family'], number>> = { 新干线: 0.07, 动车组: 0.07, 高速列车: 0.07, 电力机车: 0.11, 内燃机车: 0.05, 特急: 0.025, 通勤近郊: 0.022, 地铁: 0.03 };

/** The coaches behind an engine have doors that are opened by hand. */
const doorsOf = (type: TrainType): Doors => (HAULED.includes(type.family) || driveOf(type).slam ? null : type.since < OLD ? 'air' : 'chime');

/** All that a train of this type may be heard of, what goes on all the time first. */
export function soundsOf(type: TrainType): (LoopName | SoundName)[] {
  const { motors, mains, steam } = driveOf(type);
  const old = type.since < OLD;
  const doors = doorsOf(type);
  return [
    'noise',
    ...(motors || mains ? (['drift'] as const) : []),
    ...(steam ? (['steam', 'squeal', 'conductor', 'slowBeat', 'cock', 'beat', 'rods', 'fastBeat', 'pump'] as const) : []),
    'release',
    'breath',
    ...(streamlined(type) ? [] : (['joint', 'frog'] as const)),
    ...(motors?.control.by === 'steps' ? (['contactor'] as const) : []),
    ...(steam ? [] : [old ? ('compressor' as const) : ('screw' as const)]),
    ...(doors === 'chime' ? (['chimeOpen', 'chimeClose'] as const) : []),
    // whoever is late has to get out of the way in a hurry, whatever the doors are
    ...(doors === 'air' ? (['airOpen'] as const) : []),
    ...(doors ? (['airClose'] as const) : []),
  ];
}

/** Whether it is this vehicle that makes a train go, which is of this type unless the vehicle says that it is another one's. */
function works(type: TrainType, { model, of }: Unit): boolean {
  const { motors, diesel, steam } = driveOf(of ? trainType(of.type) : type);
  const kind = plainModel(model);
  // of one that a player has brought along nobody knows more than that its front goes
  const role = roleOf(kind);
  if (role) return role === 'head';
  return steam ? kind === 'engine' : [motors, diesel].some((by) => by && (!by.on || by.on.includes(kind)));
}

/** How hard the wheels knock at a joint. */
const knocking = ({ kmh }: Doing): number => (0.22 + 0.78 * Math.min(1, kmh / 75)) * (1 - 0.72 * clamp((kmh - 130) / 110, 0, 1));

function struck({ gap, frame }: Knock, aboard: boolean): SoundName {
  if (aboard) return 'below';
  if (isSteel({ frame })) return 'girder';
  return gap === 'joint' ? 'joint' : 'frog';
}

/** Everything that is heard of one train. */
export class TrainVoice {
  private readonly type: TrainType;
  private readonly watch: Watch;
  /** One way for what makes it go, which comes from the vehicles that have it, one for the wheels, which are everywhere, and one for the horn. */
  private readonly engine: Way;
  private readonly wheels: Way;
  private readonly horn: Way;
  private readonly makers: number[];
  /** How far behind the front of the train the middle of every vehicle is. */
  private readonly middles: number[] = [];
  private readonly parts: Part[] = [];
  private readonly rolling: Rolling;
  private readonly stops: Stops;
  private readonly whistles: boolean;
  private readonly recorded: Recordings | null = null;
  private common: Common | null = null;
  private blast: Blast | null = null;
  /** Seconds until the engine answers the conductor, if it has to. */
  private answer = 0;

  constructor(
    mixer: Mixer,
    readonly spec: TrainSpec,
    { units, beat, travelled }: Seen,
    private readonly clock: Clock,
    /** It is on its way already when somebody begins to listen. */
    moves = false,
  ) {
    this.watch = new Watch(travelled, moves);
    const type = (this.type = trainType(spec.type));
    const drive = driveOf(type);
    const old = type.since < OLD;
    this.engine = new Way(mixer, 'trains');
    this.wheels = new Way(mixer, 'trains');
    this.horn = new Way(mixer, 'trains');
    this.horn.lasts(0);
    this.whistles = !!drive.steam;
    const makers = units.flatMap((unit, i) => (works(type, unit) ? [i] : []));
    // a train too short to have any of them goes all the same
    this.makers = makers.length ? makers : units.map((_, i) => i);
    let head = 0;
    for (const { length, gap = type.gap } of units) {
      this.middles.push(head + length / 2);
      head += length + gap;
    }

    if (drive.motors || drive.mains) this.parts.push(new Motoring(drive, this.engine));
    if (drive.diesel) this.parts.push(new Engines(drive.diesel, this.engine));
    if (drive.steam && beat) {
      this.recorded = recordingsFor(drive.horn, mixer.ctx);
      this.parts.push(new Steaming(beat, this.engine, clock.at, this.recorded));
    }
    this.rolling = new Rolling(this.wheels, old && !streamlined(type), FANS[type.family] ?? 0, !drive.steam);
    this.stops = new Stops(this.wheels, doorsOf(type), old, !drive.steam);
    this.parts.push(this.rolling, this.stops);
    if (drive.steam) {
      const own = (this.common = commonFor(drive.horn, mixer.ctx));
      this.parts.push(new Screech(this.wheels, () => own.brake));
    }
  }

  /** What the train does now is taken over into its sounds. Returns the blows of its wheels since the last time. */
  step(train: Train, { poses, travelled, axles }: Seen, { ears, aboard }: Listener, dt: number, now: number): Strike[] {
    const moving = sim.get(train.id);
    if (!moving || poses.length !== this.middles.length) return [];
    const { type } = this;
    const { topo } = useStore.getState();
    const { top, pull, brake } = powerOf(this.spec);
    const speed = Math.abs(moving.v);
    const gaining = moving.a * Math.sign(moving.v);
    const stood = this.watch.doing.standing;
    const doing = this.watch.note({
      dt,
      travelled,
      speed,
      kmh: modelSpeedToKmh(speed, type.scale),
      pace: speed / top,
      change: gaining / (gaining > 0 ? pull : brake),
      asked: train.throttle,
    });

    const hills = groundOf(tableSeen(useStore.getState()).layout);
    const isRoofed = (frame: PieceDef['frame'], { x, y, z }: Spot): boolean => frame === 'tunnel' || hills.hides(x, y, z);
    const own = aboard === train.id;
    const outside = (heard: Heard): Heard =>
      aboard === null ? heard : { ...heard, gain: heard.gain * WINDOWS.gain, dull: Math.min(heard.dull, WINDOWS.dull) };
    const cars = poses.map(({ body: { x, y, z } }, i) => {
      const spot: Spot = { x, y, z: z + MIDDLE };
      const ground = groundUnder(topo, moving.at, this.middles[i]);
      const covered = isRoofed(ground.frame, spot);
      return { spot, ground, covered, near: hear(ears, spot).gain ** 2, loud: ONE_OF_MANY * (covered && !own ? COVERED : 1) };
    });
    /** How much of what is heard of these cars has something to it, `of` telling how much one of them has. */
    const share = (which: typeof cars, of: (car: (typeof cars)[number]) => number): number => {
      const all = which.reduce((sum, { near }) => sum + near, 0);
      return all ? which.reduce((sum, car) => sum + car.near * of(car), 0) / all : 0;
    };
    const turn = (way: Way, which: typeof cars, inside: Heard, alone = false): void => {
      const covered = share(which, (car) => Number(car.covered));
      const heard = own ? inside : outside(hearAll(ears, alone ? which.map((car) => ({ ...car, loud: car.loud / ONE_OF_MANY })) : which));
      way.turn(own ? heard : { ...heard, dull: heard.dull + (Math.min(heard.dull, DULL_INSIDE) - heard.dull) * covered }, covered * ECHO, now);
    };
    const makers = this.makers.map((i) => cars[i]);
    turn(this.engine, makers, OWN_WORKS, makers.length < 3);
    turn(this.wheels, cars, OWN_WHEELS);
    // an engine has its own horn, and all other trains have one at either end
    const front = HAULED.includes(type.family) ? this.makers[0] : train.direction < 0 ? cars.length - 1 : 0;
    turn(this.horn, [cars[front]], OWN_HORN, true);

    this.rolling.bend = share(cars, ({ ground }) => ground.bend);
    this.rolling.steel = share(cars, ({ ground }) => Number(isSteel(ground)));
    if (doing.standing && doing.standing <= dt) this.stops.platform = this.atPlatform(cars);
    const answers = this.answer > 0 && (this.answer -= dt) <= 0;
    const leaves = !!doing.going && stood > LONG && this.whistles;
    // at a platform it is the conductor who says when, and the engine answers
    if (leaves && this.atPlatform(cars)) {
      this.conduct();
      this.answer = Math.max(ANSWER, (this.common?.conductor?.duration ?? 0) - 0.1);
    } else if (leaves || answers) this.blow(true, WHISTLE);
    for (const part of this.parts) part.step(doing, now);

    // an engine with a voice of its own goes without these knocks: ten of them in a second drown its steam, and sound like a drum
    if (this.recorded?.beats) return [];
    // the rails of the fast trains are welded together, and so are the points of their turnouts closed
    if (streamlined(type)) return [];
    const hard = knocking(doing);
    /** Beside the track one hears the joint that is nearest, and those along the rest of the train far less: all of them at once are no more than a crackle. */
    const nearest = Math.max(...cars.map(({ spot }) => hear(ears, spot).gain), 1e-3);
    return knocksOf(topo, moving.at, doing.moved, axles).map((knock): Strike => {
      const { route, front } = moving.at;
      const spot = poseOnRoute(topo, route, front - axles[knock.axle]);
      const covered = isRoofed(knock.frame, spot);
      const heard = outside(hear(ears, spot));
      const far = Math.hypot(spot.x - ears.at.x, spot.y - ears.at.y);
      return {
        name: struck(knock, own),
        at: this.clock.at(knock.when),
        heard: own ? { gain: UNDER_THE_SEAT * Math.exp(-far / FLOOR), pan: 0, dull: 1600 } : { ...heard, gain: heard.gain ** 1.3 * Math.min(heard.gain / nearest, 1) ** APART },
        gain: hard * (covered && !own ? COVERED : 1),
        echo: covered ? ECHO : 0,
      };
    });
  }

  /** Is there a platform beside any of the cars? */
  private atPlatform(cars: readonly { spot: Spot }[]): boolean {
    const platforms = useStore.getState().layout.scenery.filter(({ kind }) => sortOf(kind) === 'platform');
    const isBeside = (item: SceneryItem, { x, y, z }: Spot): boolean => Math.abs(z - MIDDLE - (getSceneryDef(item.kind).level ?? 0)) < MIDDLE && footprintDistance(item, x, y) < PLATFORM_GAP + 2;
    return cars.some(({ spot }) => platforms.some((item) => isBeside(item, spot)));
  }

  /** The conductor blows his whistle, on any train with a steam engine. */
  conduct(): void {
    if (!this.common) return;
    const { conductor } = this.common;
    if (conductor) this.wheels.sound(conductor, { gain: CONDUCTOR });
    else this.wheels.play('conductor', { gain: 0.64 * CONDUCTOR });
  }

  /** Blow the horn for as long as `on`, or only for so many seconds. */
  blow(on: boolean, seconds?: number): void {
    if (on === !!this.blast) return;
    const { horn } = this;
    if (!on) {
      if (this.blast) horn.lasts(this.blast.end());
      this.blast = null;
      return;
    }
    horn.lasts(Infinity);
    const blast = new Blast(driveOf(this.type).horn, horn, seconds ? SOFTLY * HORN : HORN);
    if (seconds) horn.lasts(blast.end(horn.mixer.now + seconds));
    else this.blast = blast;
  }

  /** It is to be closed in a moment. */
  fade(now: number): void {
    this.blow(false);
    for (const way of [this.engine, this.wheels, this.horn]) way.fade(now);
  }

  close(): void {
    this.blow(false);
    for (const part of this.parts) part.stop();
    for (const way of [this.engine, this.wheels, this.horn]) way.close();
  }
}
