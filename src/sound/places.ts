import type { Heard } from './hearing';

/** So many steps there are from the middle to one side, and so many between a pitch and twice of it. Nobody hears less than that. */
const SIDES = 10;
const SHADES = 5;
/** Seconds that a place is still kept for after the last sound there is over. */
const LINGER = 0.5;

interface Place {
  in: AudioNode;
  out: AudioNode;
  until: number;
}

/**
 * When trains run fast there are a hundred knocks a second, and no two of them
 * come from the same spot. But those that come from nearly the same one can go
 * the rest of the way to the listener together, so that there is only as much
 * to work out as there are places from which anything is heard.
 */
export class Places {
  private readonly all = new Map<string, Place>();

  constructor(
    private readonly to: AudioNode,
    /** Where something goes that is heard to go round in a tunnel, too. */
    private readonly tunnel: AudioNode,
  ) {}

  /** What to play a sound into that is heard like this and is over by then. How loud it is, is up to that sound. */
  at({ pan, dull }: Omit<Heard, 'gain'>, echo: number, until: number): AudioNode {
    const [side, shade] = [Math.round(pan * SIDES), Math.round(Math.log2(dull) * SHADES)];
    const key = `${side},${shade},${echo}`;
    let place = this.all.get(key);
    if (!place) this.all.set(key, (place = this.begin(side / SIDES, 2 ** (shade / SHADES), echo)));
    place.until = Math.max(place.until, until);
    return place.in;
  }

  /** Leave the places alone where nothing is heard any more. */
  step(now: number): void {
    for (const [key, { out, until }] of this.all) {
      if (now < until + LINGER) continue;
      out.disconnect();
      this.all.delete(key);
    }
  }

  private begin(pan: number, dull: number, echo: number): Place {
    const { context } = this.to;
    const filter = new BiquadFilterNode(context, { type: 'lowpass', frequency: dull, Q: 0.5 });
    const out = new StereoPannerNode(context, { pan });
    filter.connect(out).connect(this.to);
    if (echo) out.connect(new GainNode(context, { gain: echo })).connect(this.tunnel);
    return { in: filter, out, until: 0 };
  }
}
