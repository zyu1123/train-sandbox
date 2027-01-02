import { useAir } from '../app/air';
import { gauges } from '../app/gauges';
import { isLoose, sim } from '../app/fleet';
import { type State, useStore } from '../app/store';
import { paces } from '../app/turner';
import { crossingsOf } from '../core/crossings';
import { isRoofed, roofsOf } from '../core/terrain/roofed';
import { Ambience } from './ambience';
import { Bells } from './bells';
import { Clock } from './clock';
import { jointsFor, switchFor } from './recordings';
import { APART, LOUD, USUAL, eventsOf } from './events';
import { hear } from './hearing';
import { Mixer } from './mixer';
import { nearest } from './nearest';
import { needsOf } from './needs';
import { type Volume, useSettings } from './settings';
import { Shelf } from './shelf';
import { RATE } from './sounds';
import { Turntables } from './turntables';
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

/** Seconds after which the sounds go on without a new frame, and milliseconds after which somebody looks whether that is so. */
const PATIENCE = 0.1;
const LOOK = 50;
/** A step that took longer than this was not one: the page was hidden, or the computer was busy. */
const LONGEST = 0.25;
/** Seconds in which a train dies away that is still there, but is not one of those that are heard any more. */
const FADES = 0.4;
/** So many wheels can be told apart that knock within one step, and those that are this much softer than the loudest are lost in it. With more of them it would crackle. */
const MOST_KNOCKS = 3;
const LOST = 0.35;
/** Milliseconds after the start that the sound comes on: until then there is enough to do. And how long it may be silent before all sounds are thrown away. */
const SOON = 1200;
const AWAY = 180_000;
/** How loud a wheel is that knocks at full speed beside the listener: a little above the noise of the rolling. */
const KNOCK = 0.75;
/** What it strikes: the heavier that is, the lower it sounds. */
const PITCH: Partial<Record<Strike['name'], number>> = { joint: 1, below: 0.8, frog: 0.9, girder: 0.78 };

/** Is any of this to be heard, or of anything? */
const isLoud = (which: Volume = 'all'): boolean => {
  const settings = useSettings.getState();
  return settings.on && settings.all > 0 && settings[which] > 0;
};

/** Everything that sounds as long as the audio is on. */
class Sounding {
  readonly mixer: Mixer;
  private readonly clock = new Clock();
  private readonly voices = new Map<number, TrainVoice>();
  /** Those that die away, and when that is over. */
  private readonly fading = new Map<TrainVoice, number>();
  /** What there is besides the trains, unless nobody wants to hear it. */
  private world: { ambience: Ambience; bells: Bells; turntables: Turntables } | null = null;
  private last: number;
  /** The blow of a wheel that was heard last, which does not come twice in a row. */
  private struck = 0;

  constructor(
    readonly ctx: AudioContext,
    shelf: Shelf,
  ) {
    this.mixer = new Mixer(ctx, shelf);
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
    mixer.step(now);

    const { trains, layout, topo, closed, chosen } = useStore.getState();
    const all = isLoud('trains') ? trains.filter(({ id }) => !isLoose(id)) : [];
    const heard = nearest(all, moment.ears, ({ id }) => {
      const poses = moment.trains.get(id)?.poses ?? [];
      return { spot: poses[poses.length >> 1]?.body, goes: !!sim.get(id)?.v, heard: voices.has(id), own: id === chosen || id === moment.aboard };
    });
    for (const [voice, end] of this.fading) {
      if (now < end) continue;
      voice.close();
      this.fading.delete(voice);
    }
    for (const [id, voice] of voices) {
      const train = all.find((t) => t.id === id);
      const isThere = train?.spec === voice.spec && moment.trains.has(id);
      if (isThere && heard.includes(train)) continue;
      voices.delete(id);
      if (!isThere) voice.close();
      else {
        voice.fade(now);
        this.fading.set(voice, now + FADES);
      }
    }
    const strikes: Strike[] = [];
    for (const train of heard) {
      const seen = moment.trains.get(train.id);
      if (seen?.spec !== train.spec) continue;
      let voice = voices.get(train.id);
      if (!voice) voices.set(train.id, (voice = new TrainVoice(mixer, train.spec, seen, clock, !!sim.get(train.id)?.v)));
      strikes.push(...voice.step(train, seen, moment, step, now));
    }
    const loud = ({ heard, gain }: Strike): number => heard.gain * gain;
    strikes.sort((a, b) => loud(b) - loud(a));
    const joints = jointsFor(this.ctx);
    for (const strike of strikes.slice(0, MOST_KNOCKS)) {
      if (loud(strike) < LOST * loud(strikes[0])) break;
      const how = { ...strike, gain: KNOCK * strike.gain * (0.8 + 0.4 * Math.random()), rate: 0.97 + 0.06 * Math.random() };
      const pitch = PITCH[strike.name];
      if (!joints.length || !pitch) {
        mixer.play(strike.name, 'trains', how);
        continue;
      }
      this.struck = (this.struck + 1 + Math.floor(Math.random() * (joints.length - 1))) % joints.length;
      mixer.sound(joints[this.struck], 'trains', { ...how, rate: how.rate * pitch });
    }
    if (!isLoud('world')) return this.hush();
    const { ambience, bells, turntables } = (this.world ??= { ambience: new Ambience(mixer), bells: new Bells(mixer), turntables: new Turntables(mixer) });
    const inside = moment.aboard !== null;
    ambience.step(layout, useAir.getState(), moment.ears, inside, step, now, isRoofed(roofsOf(layout), moment.ears.at.x, moment.ears.at.y, moment.ears.at.z));
    bells.step(crossingsOf(layout), closed, moment.ears, inside, dt, now);
    turntables.step(paces(), topo, moment.ears, inside, step, now);
  }

  private hush(): void {
    this.world?.ambience.close();
    this.world?.turntables.close();
    this.world = null;
  }

  /** Whether anybody would hear it now. What nobody hears must not wait until somebody does. */
  get audible(): boolean {
    return this.ctx.state === 'running' && useSettings.getState().on;
  }

  /** Blow the horn of this train, and let go of any other: somebody may have gone over to the next train with the key held down. */
  blow(train: number | null, on: boolean): void {
    for (const [id, voice] of this.voices) voice.blow(on && id === train && this.audible);
  }

  /** Have the conductor of this train blow his whistle. */
  conduct(train: number | null): void {
    if (train !== null && this.audible) this.voices.get(train)?.conduct();
  }
}

const shelf = new Shelf();
gauges.stores.sounds = () => shelf.contents;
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

/** Have the conductor of the chosen train blow his whistle. Returns whether there is anything to hear. */
export function conduct(): boolean {
  const { on: audible, all, trains } = useSettings.getState();
  sounding?.conduct(useStore.getState().chosen);
  return audible && all > 0 && trains > 0;
}

/** When each of those sounds was last heard that must not come too often. */
const heardAt = new Map<string, number>();

let foreseeing = 0;

/** What is likely to be heard next is made in time, though not for every single tree that somebody puts down. */
function foresee(): void {
  window.clearTimeout(foreseeing);
  foreseeing = window.setTimeout(() => isLoud() && shelf.foresee(needsOf(useStore.getState(), useAir.getState())), 100);
}

/** What has been done to the table. */
function changed(s: State, before: State): void {
  if (s.trains !== before.trains || s.layout !== before.layout || s.seat !== before.seat || s.mode !== before.mode) foresee();
  if (!sounding?.audible || !isLoud('desk')) return;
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

/** What is lit or put out clicks once, like the switch on a wall, in the one direction or the other. */
const SNAP = 0.5;

/** Every button clicks, unless there is something better to hear of what it does. One that is marked `data-sounds` sees to that itself. */
function clicked({ target }: MouseEvent): void {
  const button = target instanceof Element ? target.closest('button:not([data-sounds])') : null;
  if (!button) return;
  if (button.hasAttribute('data-switch')) {
    if (!sounding?.audible || !isLoud('desk')) return;
    // it says how it has been until now
    const was = [button.getAttribute('aria-pressed'), button.getAttribute('aria-checked')].includes('true');
    const snap = switchFor(sounding.ctx)[was ? 'off' : 'on'];
    if (snap) sounding.mixer.sound(snap, 'desk', { gain: SNAP });
    return;
  }
  answered = false;
  setTimeout(() => {
    if (!answered && sounding?.audible && isLoud('desk')) sounding.mixer.play('press', 'desk', { gain: LOUD.press });
  });
}

/** Seconds that the audio is worked out ahead. Nobody notices them between a click and its sound, but to do everything at the last moment is much more work, and it crackles as soon as the computer is busy with something else. */
const AHEAD = 0.03;

let ctx: AudioContext | null = null;
const loudspeakers = (): AudioContext => (ctx ??= new AudioContext({ latencyHint: AHEAD, sampleRate: RATE }));

/** Open the loudspeakers, if they are going to be used. The page stands still for a moment while that is done. */
export function openSound(): void {
  if (isLoud()) loudspeakers();
}

/** Somebody makes a film. The sound has to go on for that, even if there is nothing to hear any more. */
let taping = false;

/** What there is to hear, for a film. Null if nothing has sounded yet. */
export function soundtrack(): { stream: MediaStream; end(): void } | null {
  if (sounding?.ctx.state !== 'running') return null;
  const { ctx, mixer } = sounding;
  const tape = ctx.createMediaStreamDestination();
  mixer.out.connect(tape);
  taping = true;
  return {
    stream: tape.stream,
    end: () => {
      mixer.out.disconnect(tape);
      taping = false;
      if (!isLoud()) void ctx.suspend();
    },
  };
}

/**
 * Begin to listen for what happens. The sound comes on by itself a little
 * after the first picture, unless it is turned off. An ordinary browser, in
 * which the page is only worked on, keeps it back until the first click or key.
 */
export function startSound(): void {
  let ticking = 0;
  let leaving = 0;
  /** It takes a moment to stop, and says that it runs until then. */
  let stops = false;
  const wake = (): void => {
    if (!isLoud() || document.hidden) return;
    if (!sounding) {
      sounding = new Sounding(loudspeakers(), shelf);
      sounding.setVolume();
      switchFor(sounding.ctx);
    }
    if (stops || sounding.ctx.state !== 'running') void sounding.ctx.resume();
    stops = false;
    if (ticking) return;
    window.clearTimeout(leaving);
    foresee();
    ticking = window.setInterval(() => {
      if (moment) sounding?.step(moment, PATIENCE);
      shelf.look();
    }, LOOK);
  };
  /** Nobody hears anything for the time being. If that goes on for long, nothing is kept for it. */
  const rest = (): void => {
    if (taping) return;
    void sounding?.ctx.suspend();
    stops = true;
    window.clearInterval(ticking);
    window.clearTimeout(leaving);
    ticking = 0;
    leaving = window.setTimeout(() => shelf.clear(), AWAY);
  };
  window.setTimeout(wake, SOON);
  for (const touch of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(touch, wake, true);

  document.addEventListener('visibilitychange', () => (document.hidden ? rest() : wake()));
  let resting = 0;
  useSettings.subscribe(() => {
    window.clearTimeout(resting);
    wake();
    sounding?.setVolume();
    // once it has faded away there is no need to go on with it
    if (!isLoud()) resting = window.setTimeout(rest, 400);
  });

  useStore.subscribe(changed);
  useAir.subscribe(foresee);
  document.addEventListener('click', clicked, true);
}
