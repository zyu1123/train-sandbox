import { type State, useStore } from '../app/store';
import { crossingsOf } from '../core/crossings';
import { Ambience } from './ambience';
import { Bells } from './bells';
import { Clock } from './clock';
import { APART, LOUD, USUAL, eventsOf } from './events';
import { hear } from './hearing';
import { Mixer } from './mixer';
import { useSettings } from './settings';
import { Shelf } from './shelf';
import { RATE } from './sounds';
import { type Listener, type Seen, type Strike, TrainVoice } from './voices/train';

/**
 * All that is to be heard. The scene tells it in every frame where somebody
 * listens from and what the trains do; what is done to the table it finds out
 * from the store; and what is not over by itself goes on by the clock, whether
 * a frame is drawn or not.
 */

export { leanIn } from './hearing';
export { type Volume, useSettings } from './settings';
export type { Seen } from './voices/train';

/** What the scene knows of a moment. */
interface Moment extends Listener {
  trains: ReadonlyMap<number, Seen>;
}

/** Seconds after which the sounds go on without a new frame. */
const PATIENCE = 0.1;
/** A step that took longer than this was not one: the page was hidden, or the computer was busy. */
const LONGEST = 0.25;
/** So many wheels can be told apart that knock within one step, and those that are this much softer than the loudest are lost in it. */
const MOST_KNOCKS = 7;
const LOST = 0.16;
/** How loud a wheel is that knocks at full speed beside the listener: well above the noise of the rolling, as it is beside a real train. */
const KNOCK = 2.1;

/** Everything that sounds as long as the audio is on. */
class Sounding {
  readonly mixer: Mixer;
  private readonly clock = new Clock();
  private readonly voices = new Map<number, TrainVoice>();
  private readonly ambience: Ambience;
  private readonly bells: Bells;
  private last: number;

  constructor(
    readonly ctx: AudioContext,
    shelf: Shelf,
  ) {
    this.mixer = new Mixer(ctx, shelf);
    this.ambience = new Ambience(this.mixer);
    this.bells = new Bells(this.mixer);
    this.last = ctx.currentTime;
  }

  /** The loudness that the viewer has chosen, or silence. */
  setVolume(): void {
    const { on, all, trains, world, desk } = useSettings.getState();
    // as it is with a dial that is turned: half way up is much less than half as loud
    this.mixer.setVolume(on ? all ** 1.6 : 0, { trains: trains ** 1.6, world: world ** 1.6, desk: desk ** 1.6 });
  }

  step(moment: Moment, patience = 0): void {
    const { mixer, clock, voices } = this;
    const now = mixer.now;
    const dt = now - this.last;
    if (dt <= patience) return;
    this.last = now;
    const step = Math.min(dt, LONGEST);
    clock.step(step, now);

    const { trains, layout, closed } = useStore.getState();
    for (const [id, voice] of voices) {
      const train = trains.find((t) => t.id === id);
      if (train?.spec === voice.spec && moment.trains.has(id)) continue;
      voice.close();
      voices.delete(id);
    }
    const strikes: Strike[] = [];
    for (const train of trains) {
      const seen = moment.trains.get(train.id);
      if (seen?.spec !== train.spec) continue;
      let voice = voices.get(train.id);
      if (!voice) voices.set(train.id, (voice = new TrainVoice(mixer, train.spec, seen, clock)));
      strikes.push(...voice.step(train, seen, moment, step, now));
    }
    const loud = ({ heard, gain }: Strike): number => heard.gain * gain;
    strikes.sort((a, b) => loud(b) - loud(a));
    for (const strike of strikes.slice(0, MOST_KNOCKS)) {
      if (loud(strike) < LOST * loud(strikes[0])) break;
      mixer.play(strike.name, 'trains', { ...strike, gain: KNOCK * strike.gain * (0.8 + 0.4 * Math.random()), rate: 0.95 + 0.1 * Math.random() });
    }
    this.ambience.step(layout, moment.ears, moment.aboard !== null, step, now);
    this.bells.step(crossingsOf(layout.scenery), closed, moment.ears, moment.aboard !== null, dt, now);
  }

  /** Whether anybody would hear it now. What nobody hears must not wait until somebody does. */
  get audible(): boolean {
    return this.ctx.state === 'running' && useSettings.getState().on;
  }

  blow(train: number | null, on: boolean): void {
    if (train !== null) this.voices.get(train)?.blow(on && this.audible);
  }
}

let sounding: Sounding | null = null;
let moment: Moment | null = null;
/** Whether something has been heard since the last click that it was the cause of. */
let answered = false;

/** Told by the scene in every frame. */
export function listen(now: Moment): void {
  moment = now;
  sounding?.step(now);
}

/** Sound the horn of the chosen train, or let it go. Returns whether there is anything to hear. */
export function blow(on: boolean): boolean {
  const { on: audible, all, trains } = useSettings.getState();
  sounding?.blow(useStore.getState().chosen, on);
  return audible && all > 0 && trains > 0;
}

/** When each of those sounds was last heard that must not come too often. */
const heardAt = new Map<string, number>();

/** What has been done to the table. */
function changed(s: State, before: State): void {
  if (!sounding?.audible) return;
  for (const { name, spot, gain = 1 } of eventsOf(s, before)) {
    answered = true;
    const apart = APART[name];
    if (apart && sounding.mixer.now - (heardAt.get(name) ?? -Infinity) < apart) continue;
    if (apart) heardAt.set(name, sounding.mixer.now);
    const heard = spot && moment ? hear(moment.ears, spot) : undefined;
    // it is under one's own hands, however far away the camera is
    sounding.mixer.play(name, 'desk', { heard: heard && { ...heard, gain: 0.5 + 0.5 * heard.gain, dull: 18000 }, gain: gain * (LOUD[name] ?? USUAL) });
  }
}

/** Every button clicks, unless there is something better to hear of what it does. One that is marked `data-sounds` sees to that itself. */
function clicked({ target }: MouseEvent): void {
  if (!(target instanceof Element) || !target.closest('button:not([data-sounds])')) return;
  answered = false;
  setTimeout(() => {
    if (!answered && sounding?.audible) sounding.mixer.play('press', 'desk', { gain: LOUD.press });
  });
}

let ctx: AudioContext | null = null;
const loudspeakers = (): AudioContext => (ctx ??= new AudioContext({ latencyHint: 'interactive', sampleRate: RATE }));

/** Open the loudspeakers, if they are going to be used. The page stands still for a moment while that is done. */
export function openSound(): void {
  if (useSettings.getState().on) loudspeakers();
}

/**
 * Begin to listen for what happens. The sound comes on by itself when all of
 * it has been made, unless it is turned off. An ordinary browser, in which the
 * page is only worked on, keeps it back until the first click or key.
 */
export function startSound(): void {
  const shelf = new Shelf();
  const wake = (): void => {
    if (!useSettings.getState().on || document.hidden) return;
    if (!sounding) {
      void shelf.fill();
      sounding = new Sounding(loudspeakers(), shelf);
      sounding.setVolume();
    }
    if (sounding.ctx.state !== 'running') void sounding.ctx.resume();
  };
  if (useSettings.getState().on) void shelf.fill().then(wake);
  for (const touch of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(touch, wake, true);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) void sounding?.ctx.suspend();
    else wake();
  });
  let resting = 0;
  useSettings.subscribe(({ on }) => {
    window.clearTimeout(resting);
    if (on) wake();
    sounding?.setVolume();
    // once it has faded away there is no need to go on with it
    if (!on) resting = window.setTimeout(() => void sounding?.ctx.suspend(), 400);
  });

  useStore.subscribe(changed);
  document.addEventListener('click', clicked, true);
  window.setInterval(() => moment && sounding?.step(moment, PATIENCE), 50);
}
