import type { HornName } from '../data/trains';

/**
 * Recordings that somebody has put beside the code for an engine of their own:
 * `whistle`, `whistle-end` for what is heard when it is let go, `boiler` for the hiss that never stops, `brake` for the blocks on the wheels, `conductor` for his whistle, and any number of
 * `chuff-1`, `chuff-2` and so on, as wav, mp3, m4a or ogg. They take the place of what is made here. As a rule they belong to
 * others, so that they are not handed on with the code.
 */
const FILES = import.meta.glob<string>('/sound/*/*.{wav,mp3,m4a,ogg}', { query: '?url', import: 'default', eager: true });

/** In which folder of `sound` those of an engine are, by its whistle. What one of them has no brake or conductor for it borrows from the first. */
const FOLDERS: Partial<Record<HornName, string>> = { baden: 'ivh', bigboy: 'bigboy' };
const FIRST = 'ivh';

export interface Recordings {
  whistle: Endless | null;
  /** How much faster than it was recorded the whistle is played, which makes it higher. */
  rate: number;
  /** How loud it has to be played, as not all of them have been recorded alike. */
  loud: number;
  /** How the whistle ends. Its tone sinks for a moment when the steam is shut off. */
  ending: AudioBuffer | null;
  boiler: Endless | null;
  /** The beats of the exhaust in the order in which they follow each other round the wheel, four to a turn. */
  chuffs: AudioBuffer[];
  /** There are beats for it. Until they have been read it goes without any, and not with others, unless none of them can be. */
  beats: boolean;
}

/** A recording of which the part between two moments, in seconds, can go round and round. */
export interface Endless {
  sound: AudioBuffer;
  from: number;
  to: number;
}

type Part = 'whistle' | 'whistle-end' | 'boiler' | 'brake' | 'conductor' | 'chuff';

/** What a file is, by its name, and which one of several: nothing if it is none of these. */
export function partOf(path: string): { part: Part; n: number } | null {
  const [, part, n] = /^(whistle-end|whistle|boiler|brake|conductor|chuff(?=-?\d))-?(\d*)\.\w+$/.exec(path.split('/').pop()!.toLowerCase()) ?? [];
  return part ? { part: part as Part, n: Number(n) } : null;
}

/** So many seconds before the end of what goes round melt into those before its beginning, or it would click every time. */
const MELT = 0.08;

/** Have the part between two moments go round without a seam. */
function endless(sound: AudioBuffer, from: number, to: number): Endless {
  const { sampleRate } = sound;
  const many = Math.floor(MELT * sampleRate);
  const [first, last] = [Math.round(from * sampleRate), Math.round(to * sampleRate)];
  for (let side = 0; side < sound.numberOfChannels; side++) {
    const x = sound.getChannelData(side);
    for (let i = 0; i < many && first >= many; i++) {
      const a = ((i + 1) / many) * (Math.PI / 2);
      x[last - many + i] = x[last - many + i] * Math.cos(a) + x[first - many + i] * Math.sin(a);
    }
  }
  return { sound, from: first / sampleRate, to: last / sampleRate };
}

const filesOf = (folder: string, wanted: Part): string[] =>
  Object.keys(FILES).filter((path) => path.startsWith(`/sound/${folder}/`) && partOf(path)?.part === wanted).sort((a, b) => partOf(a)!.n - partOf(b)!.n);

async function read(path: string, ctx: BaseAudioContext, url = FILES[path]): Promise<AudioBuffer | null> {
  try {
    return await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer());
  } catch {
    console.warn(`${path} cannot be played`);
    return null;
  }
}

/** The whistle of a real engine, which anybody may hand on: see recorded/README.md. It has four notes that make one chord. */
const WHISTLE = { whistle: new URL('./recorded/whistle.m4a', import.meta.url).href, 'whistle-end': new URL('./recorded/whistle-end.m4a', import.meta.url).href };
/** How much higher it sounds on each engine that has none of its own. The large ones have deep voices. */
const OF: Partial<Record<HornName, number>> = { bigboy: 0.88, gs4: 0.95, qj: 1, j3a: 1.05, rm: 1.1, d51: 1.06, c62: 1.12, a4: 1.16, a3: 1.24, baden: 1.24 };

/** And how much louder they have to be than those that somebody has put beside the code, which are as loud as can be. */
const SOFT = 2.2;

/** The blows of wheels at the joints of a real track, each by itself. */
const JOINTS = Object.values(import.meta.glob<string>('./recorded/joint-*.wav', { query: '?url', import: 'default', eager: true }));
const joints = new WeakMap<BaseAudioContext, AudioBuffer[]>();
/** Several of them, as no two are the same. They come in when they have been read. */
export function jointsFor(ctx: BaseAudioContext): readonly AudioBuffer[] {
  const before = joints.get(ctx);
  if (before) return before;
  const own: AudioBuffer[] = [];
  joints.set(ctx, own);
  void Promise.all(JOINTS.map((url, i) => read(`joint-${i + 1}`, ctx, url))).then((list) => own.push(...list.filter((one) => one !== null)));
  return own;
}

/** A light switch, which anybody may hand on: see recorded/README.md. */
const SWITCH = { on: new URL('./recorded/switch-on.wav', import.meta.url).href, off: new URL('./recorded/switch-off.wav', import.meta.url).href };
const switches = new WeakMap<BaseAudioContext, Partial<Record<'on' | 'off', AudioBuffer>>>();
/** The click of it, in either direction. They come in when they have been read. */
export function switchFor(ctx: BaseAudioContext): Partial<Record<'on' | 'off', AudioBuffer>> {
  const before = switches.get(ctx);
  if (before) return before;
  const own: Partial<Record<'on' | 'off', AudioBuffer>> = {};
  switches.set(ctx, own);
  for (const way of ['on', 'off'] as const) void read(`switch-${way}`, ctx, SWITCH[way]).then((one) => one && (own[way] = one));
  return own;
}

/** What one recording does for with every train that has a steam engine and none of its own: the iron on the wheels, and the conductor. */
export interface Common {
  brake: Endless | null;
  conductor: AudioBuffer | null;
}

const common = new WeakMap<BaseAudioContext, Map<string, Common>>();

/** They come in when they have been read, and until then there are none. */
export function commonFor(horn: HornName, ctx: BaseAudioContext): Common {
  const folder = FOLDERS[horn] ?? FIRST;
  const all = common.get(ctx) ?? new Map<string, Common>();
  common.set(ctx, all);
  const before = all.get(folder);
  if (before) return before;
  const own: Common = { brake: null, conductor: null };
  all.set(folder, own);
  const or = (part: Part): string[] => [filesOf(folder, part), filesOf(FIRST, part)].find((list) => list.length) ?? [];
  for (const path of or('brake')) void read(path, ctx).then((one) => one && (own.brake = endless(one, 0.1, one.duration)));
  for (const path of or('conductor')) void read(path, ctx).then((one) => (own.conductor = one));
  return own;
}

const known = new WeakMap<BaseAudioContext, Map<string, Recordings>>();

/** Those for engines with this whistle. They come in when they have been read, and until then there are none. */
export function recordingsFor(horn: HornName, ctx: BaseAudioContext): Recordings | null {
  const common = OF[horn];
  if (!common) return null;
  // those that somebody has put there come first, and whatever is not among them is one of ours
  const folder = FOLDERS[horn] ?? '';
  const all = known.get(ctx) ?? new Map<string, Recordings>();
  known.set(ctx, all);
  const before = all.get(horn);
  if (before) return before;
  const isTheirs = !!folder && !!filesOf(folder, 'whistle').length;
  const own: Recordings = { rate: isTheirs ? 1 : common, loud: isTheirs ? 1 : SOFT, whistle: null, ending: null, boiler: null, chuffs: [], beats: !!filesOf(folder, 'chuff').length };
  all.set(horn, own);
  void Promise.all(filesOf(folder, 'chuff').map((path) => read(path, ctx))).then((list) => {
    own.chuffs.push(...list.filter((one) => one !== null));
    own.beats = !!own.chuffs.length;
  });
  const files = (part: 'whistle' | 'whistle-end'): (readonly [path: string, url?: string])[] =>
    isTheirs ? filesOf(folder, part).map((path) => [path] as const) : [[part, WHISTLE[part]]];
  for (const [path, url] of files('whistle')) void read(path, ctx, url).then((one) => one && (own.whistle = endless(one, 0.3 * one.duration, 0.9 * one.duration)));
  for (const [path, url] of files('whistle-end')) void read(path, ctx, url).then((one) => (own.ending = one));
  for (const path of filesOf(folder, 'boiler')) void read(path, ctx).then((one) => one && (own.boiler = endless(one, 0.1, one.duration)));
  return own;
}
