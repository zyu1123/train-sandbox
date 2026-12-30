/** What a train does at the moment, as far as it can be heard. */
export interface Doing {
  /** Seconds since the moment before, and millimetres that it has come since then and in all. Those are negative when it goes backwards. */
  dt: number;
  moved: number;
  travelled: number;
  /** How fast it goes, whichever way. */
  kmh: number;
  /** The same as a part of the fastest it can. */
  pace: number;
  /** How hard it is pulled, up to 1, or braked, down to -1. */
  effort: number;
  /** How far the driver has turned the dial, from 0 to 1. */
  asked: number;
  /** Seconds since it set off, or 0 while it stands. */
  going: number;
  /** Seconds since it came to a stand, or 0 while it goes. */
  standing: number;
}

/** What can be seen of a train at a moment. */
interface Glimpse {
  dt: number;
  travelled: number;
  /** Millimetres a second, and the same as if it were a real one. */
  speed: number;
  kmh: number;
  pace: number;
  /** How fast its speed changes, as a part of its hardest pull or of its hardest braking. */
  change: number;
  asked: number;
}

/** What it takes to go on as fast as before: more, the faster it is. */
const KEEPING = [0.1, 0.24] as const;
/** One that is there when somebody begins to listen has been standing for long, unless it is on its way. */
const LONG = 1000;
/** Nobody has seen how it got there if it has come more than so many times as far as it would at its speed, and so many millimetres. */
const [TIMES, SPARE] = [3, 20];

/** Keeps an eye on a train, and tells from what it sees what the train does. */
export class Watch {
  readonly doing: Doing;

  constructor(travelled = 0, moves = false) {
    this.doing = { dt: 0, moved: 0, travelled, kmh: 0, pace: 0, effort: 0, asked: 0, going: 0, standing: moves ? 0 : LONG };
  }

  note({ dt, travelled, speed, kmh, pace, change, asked }: Glimpse): Doing {
    const { doing } = this;
    const moves = pace > 0;
    const moved = travelled - doing.travelled;
    // it does not jerk from one moment to the next, whatever the frames do
    const wanted = Math.abs(change) < 0.02 && asked > 0 ? KEEPING[0] + KEEPING[1] * pace : change;
    const effort = moves ? doing.effort + (wanted - doing.effort) * (1 - Math.exp(-dt / 0.06)) : 0;
    return Object.assign(doing, {
      dt,
      moved: Math.abs(moved) > TIMES * speed * dt + SPARE ? 0 : moved,
      travelled,
      kmh,
      pace,
      asked,
      effort,
      going: moves ? doing.going + dt : 0,
      standing: moves ? 0 : doing.standing + dt,
    });
  }
}
