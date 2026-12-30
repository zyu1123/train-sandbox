import type { Control, Drive, Motors, Stage } from '../../data/trains';
import type { Endless } from '../mixer';
import { Valve } from '../valve';
import { type Doing, Watch } from './doing';
import { Bank, Hiss, type Noise, type Part, type Tone, type Way, peaking } from './nodes';

/**
 * The tones of a train that goes by electricity. Every one of them has a
 * reason: the teeth of the gears, the slots of the motors, and the valves
 * that make the current for them. So all of them follow from its speed.
 */

/** The motors have four poles, so that their current makes two waves to every turn. */
const WAVES_A_TURN = 2;
/** And it is ahead of the motor by so many waves a second when that pulls its hardest. */
const SLIP = 1.4;
/** A motor with a cage of bars for a rotor sings at so many times the frequency of its current: measured on an E231. */
const SLOTS = 19;
/** Seconds that each note of the scale lasts that some inverters set off with. */
const NOTE = 0.22;

const turnsOfAxle = (kmh: number, wheel: number): number => kmh / 3.6 / ((Math.PI * wheel) / 1000);

/** Waves a second of the current in the motors. */
export const currentOf = ({ gear: [motor, axle], wheel }: Motors, kmh: number, effort = 0): number =>
  turnsOfAxle(kmh, wheel) * (axle / motor) * WAVES_A_TURN + SLIP * effort;

/** How often a second one tooth of a gear follows on another. */
export const teethOf = ({ gear: [, axle], wheel }: Motors, kmh: number): number => turnsOfAxle(kmh, wheel) * axle;

const line = (hz: number, loud: number): Tone => ({ hz: Math.max(hz, 0), loud });

/** What a carrier with a pitch of its own sounds like: the waves of the current are on either side of it, and further from it the faster the train goes. */
const free = (carrier: number, hz: number): Tone[] => [
  line(carrier - hz, 0.6),
  line(carrier + hz, 0.5),
  line(carrier, 0.2),
  line(carrier - 3 * hz, 0.13),
  line(carrier + 3 * hz, 0.12),
  line(2 * carrier, 0.13),
];

/** And one that goes with the current, at so many pulses to every wave of it. Of all the multiples only every sixth is heard, those nearest to the number of pulses loudest. */
function locked(pulses: number, hz: number): Tone[] {
  const low = Math.max(6, 6 * Math.round((pulses - 3) / 6));
  const single = pulses === 1;
  const twice = Math.max(low + 12, 6 * Math.round(pulses / 3));
  return [
    line(low * hz, single ? 0.8 : 0.62),
    line((low + 6) * hz, single ? 0.07 : 0.6),
    line(twice * hz, single ? 0.03 : 0.26),
    line((twice + 6) * hz, single ? 0 : 0.12),
    line((low + 18) * hz, single ? 0 : 0.08),
    line(0, 0),
  ];
}

function inverter(stages: readonly Stage[], hz: number): Tone[] {
  let from = 0;
  for (const stage of stages) {
    if (hz >= stage.upTo) {
      from = stage.upTo;
      continue;
    }
    if ('pulses' in stage) return locked(stage.pulses, hz);
    const [first, last] = stage.carrier;
    return free(first + ((last - first) * Math.max(hz - from, 0)) / (stage.upTo - from), hz);
  }
  return locked(1, hz);
}

/** The notes that it sings are clean ones, for it has hardly begun to move. */
const note = (hz: number): Tone[] => [line(hz, 0.85), line(2 * hz, 0.24), line(3 * hz, 0.16), line(4 * hz, 0.05), line(5 * hz, 0.04), line(0, 0)];

/** What comes from between the wire and the motors. `work` is how hard they work, whether they pull or brake. */
function controlled(control: Control, hz: number, { going, effort }: Doing, work: number, mains = 0): Tone[] {
  const at = (first: number, loud: number, ...parts: number[]): Tone[] => parts.map((part, i) => line(first * (i + 1), part * loud * work));
  switch (control.by) {
    case 'steps':
      return [];
    case 'phase':
      return at(2 * mains, control.loud, 0.5, 0.42, 0.36, 0.22, 0.12, 0.14);
    case 'chopper':
      return at(control.hz, control.loud, 0.6, 0.2, 0.12);
    case 'inverter': {
      const { sings, stages, loud } = control;
      const singing = sings && effort > 0 && going < sings.length * NOTE;
      // the faster the motors turn, the weaker is the field in them
      const strong = loud * work * (singing ? 1 : 1 / Math.hypot(1, hz / 120));
      return (singing ? note(sings[Math.floor(going / NOTE)]) : inverter(stages, hz)).map((tone) => ({ ...tone, loud: tone.loud * strong }));
    }
  }
}

/** How hard the motors work, whichever way. Before the train stands the brakes take over from them. */
const workOf = ({ kmh, effort }: Doing): number => (kmh ? Math.abs(effort) * (effort < 0 ? 0.75 * Math.min(1, kmh / 9) : 1) : 0);

/** The tones that the current makes: always as many of them for one kind of train, and in the same order. */
export function currentTones({ motors, mains }: Drive, doing: Doing): Tone[] {
  const work = workOf(doing);
  // the transformer hums for as long as there is a wire over it
  const hum = mains ? [line(2 * mains, 0.03 + 0.05 * work), line(4 * mains, 0.02 + 0.03 * work)] : [];
  return motors ? [...hum, ...controlled(motors.control, currentOf(motors, doing.kmh, doing.effort), doing, work, mains)] : hum;
}

/**
 * What gears sing at, as multiples of the time that a tooth takes, and how
 * loud: new ones, those of motors with brushes, which hum an octave below as
 * well, and those of motors that hang on the axles, measured on a train of
 * the 三岐鉄道.
 */
const NEW = [[1, 1], [2, 0.4]] as const;
const WORN = [[1, 1], [2, 0.4], [0.5, 0.8], [3, 0.45]] as const;
const HUNG = [[1, 1.5], [1.5, 0.85], [0.5, 0.6], [2, 0.6], [2.5, 0.4]] as const;

/** And those that come from what turns. */
export function turningTones(motors: Motors, doing: Doing): Tone[] {
  const { kmh, effort } = doing;
  const { control, hung } = motors;
  const [work, turning] = [workOf(doing), Math.min(1, kmh / 28)];
  const [teeth, meshing] = [teethOf(motors, kmh), 0.1 * turning * (0.35 + 0.65 * work)];
  const brushes = control.by !== 'inverter';
  const gears = (hung ? HUNG : brushes ? WORN : NEW).map(([times, loud]) => line(times * teeth, loud * meshing));
  return brushes ? gears : [...gears, line(SLOTS * currentOf(motors, kmh, effort), 0.19 * control.loud ** 0.5 * turning * (0.25 + 0.75 * work))];
}

/** The air that the fan on the shaft of every motor blows through it, which roars at a pitch of its own. Closed motors have none of that inside. */
function draughtOf({ control, gear: [motor, axle], wheel }: Motors, doing: Doing): Noise {
  const turns = (turnsOfAxle(doing.kmh, wheel) * axle) / motor;
  return { loud: (control.by === 'inverter' ? 0.08 : 0.15) * Math.min(1.3, (turns / 48) ** 1.6), bright: 180 + 13 * turns };
}

/** How many notches the switches go through that let a motor have more and more, and up to which part of the highest speed. */
const NOTCHES = 14;
const ALL_OUT = 0.55;

/** How far the pitch of what turns is off at any time, in hundredths of a semitone, for no two wheels are of quite the same size, nor any of them quite round. */
const UNSTEADY = 24;

/** The motors of a train, and what feeds them. */
export class Motoring implements Part {
  private readonly current: Bank;
  private readonly turning?: Bank;
  private readonly draught: Hiss;
  private readonly out: Valve;
  private readonly nodes: Endless[];
  private notch = 0;

  constructor(
    private readonly drive: Drive,
    private readonly way: Way,
  ) {
    const { ctx } = way.mixer;
    // the cases of the motors and the floor above them like some pitches better than others
    const body = peaking(ctx, 620, 1, 5);
    const floor = peaking(ctx, 2300, 0.7, -5);
    body.connect(floor);
    this.out = new Valve(floor, way.in);
    // there are many motors, and no two of them turn quite alike
    const late = ctx.createDelay(0.05);
    late.delayTime.value = 0.013;
    const depth = ctx.createGain();
    depth.gain.value = 0.0011;
    const wobble = ctx.createOscillator();
    wobble.frequency.value = 0.63;
    wobble.connect(depth).connect(late.delayTime);
    wobble.start();
    const others = ctx.createGain();
    others.gain.value = 0.6;
    const all = ctx.createGain();
    all.connect(body);
    all.connect(late).connect(others).connect(body);
    const { doing } = new Watch();
    this.current = new Bank(ctx, currentTones(drive, doing).length, all);

    const shake = ctx.createGain();
    shake.gain.value = UNSTEADY;
    const drift = way.mixer.loop('drift', shake);
    if (drive.motors) this.turning = new Bank(ctx, turningTones(drive.motors, doing).length, all, shake);
    this.draught = new Hiss(way, 'noise', 'bandpass', 0.55);
    this.nodes = [wobble, drift];
  }

  step(doing: Doing, now: number): void {
    const { motors } = this.drive;
    const hums = this.current.play(currentTones(this.drive, doing), now);
    const sings = !!motors && !!this.turning?.play(turningTones(motors, doing), now);
    this.out.let(hums || sings, now);
    if (!motors) return;
    this.draught.play(draughtOf(motors, doing), now);
    if (motors.control.by !== 'steps') return;
    const notch = doing.effort > 0.05 ? Math.min(Math.floor((doing.pace / ALL_OUT) * NOTCHES) + 1, NOTCHES) : 0;
    if (notch !== this.notch) this.way.play('contactor', { gain: notch && this.notch ? 0.22 : 0.42 });
    this.notch = notch;
  }

  stop(): void {
    this.current.stop();
    this.turning?.stop();
    this.draught.stop();
    for (const node of this.nodes) node.stop();
  }
}
