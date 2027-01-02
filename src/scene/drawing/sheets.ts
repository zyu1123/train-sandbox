import * as THREE from 'three';
import { gauges } from '../../app/gauges';
import { type CabinLight, inked, ownInked, withLight, panes } from './ink';
import { Pass } from './pass';
import { type Print, textureOf } from './print';

/**
 * What is drawn on a car is on a sheet of its own, so finely that it can be
 * looked at from near by. Hardly any car ever is: from where a whole table is
 * seen, not a sixteenth of all that can be told apart. So that is all that
 * stays on the graphics card, and there is more of a sheet only for as long
 * as somebody is near. It has to be drawn again then, which is done between
 * the pictures.
 */

/** So many times smaller, along a side, is what stays. */
const SMALL = 4;
/** It may be stretched a little before it is too coarse: by a fourth. */
const STRETCHED = 1.25;
/** Bytes that may go on being used for sheets that somebody has been near, and is not any more. */
const KEPT = 32e6;
/** So many are drawn beside the page at a time. The others wait, as somebody may come nearer to another one in the meantime. */
const AHEAD = 2;

const uWhole = { value: null as THREE.Texture | null };
const shrinking = (level: number): Pass => new Pass(`uniform sampler2D tWhole;\nvoid main() { result = texelFetch(tWhole, ivec2(gl_FragCoord.xy), ${level}); }`, { tWhole: uWhole });
/** What a sheet looks like four times smaller, and twice. The card has worked that out already, in order to show it from further off. */
export const SHRINK = { 4: shrinking(2), 2: shrinking(1) };

/** A smaller copy of a sheet. */
function shrunk(gl: THREE.WebGLRenderer, whole: THREE.Texture, { width, height }: Size, by: keyof typeof SHRINK): THREE.WebGLRenderTarget {
  const small = new THREE.WebGLRenderTarget(width / by, height / by, { depthBuffer: false, colorSpace: THREE.SRGBColorSpace, anisotropy: 8, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true });
  uWhole.value = whole;
  SHRINK[by].draw(gl, small);
  uWhole.value = null;
  gl.setRenderTarget(null);
  return small;
}

interface Size {
  width: number;
  height: number;
}

/** What is on the graphics card. */
interface Held {
  texture: THREE.Texture;
  dispose(): void;
}

/** A sheet that somebody beside the page has drawn: how large it is, and the small copy of it. */
export interface Drawn {
  size: Size;
  small: Print;
}

/** Draws all of a sheet again, or so many times less along a side. Either it does that now, or it says when somebody else has done it, or has not been able to. */
type Again = (by: 1 | 2) => HTMLCanvasElement | Promise<Print | null>;

/** With all that is needed to show it from further off. */
const bytesOf = ({ width, height }: Size, by = 1): number => (width * height * 4 * 4) / 3 / by ** 2;

/** What has been drawn, for the graphics card. Once it is there, the canvas is empty: it takes up as much room again, and nobody looks at it any more. */
function asTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.onUpdate = () => {
    canvas.width = canvas.height = 0;
  };
  return texture;
}

/** Pictures that have been taken since the beginning. */
let picture = 1;
/** The sheets by what is made of them. */
const known = new WeakMap<THREE.Material, Sheet>();
/** Those of which there is more than the small copy, the longest unused first. */
const large = new Set<Sheet>();
gauges.stores.sheets = () => [...large].map(({ more, spare }) => ({ bytes: more, idle: spare > 0 }));
/** Those that somebody is too near to for what there is of them. */
const wanted = new Set<Sheet>();
/** How many are being drawn beside the page. */
let coming = 0;
/** Is it worth having more of a sheet when somebody comes near it? */
let isWorthIt = true;

/** The drawings on a model. */
export class Sheet {
  readonly material: THREE.ShaderMaterial;
  private many: THREE.ShaderMaterial | null = null;
  /** The same with the light on behind the windows, by what light that is. */
  private readonly lit = new Map<string, THREE.ShaderMaterial>();
  private again: Again | null = null;
  /** All of it, or half of it along a side. */
  private near: (Held & { by: 1 | 2 }) | null = null;
  private small: Held | null = null;
  readonly size: Size;
  /** Is somebody beside the page drawing it? */
  private isComing = false;
  /** The last picture that somebody was near in, and how many millimetres a pixel took in then where it was nearest. */
  private last = 0;
  private speck = Infinity;
  /** Has anybody looked at it at all since it has been drawn? */
  private isSeen = false;

  /** `density` is how many of its pixels there are to a millimetre at the least. `isOwn` if a player has brought it along. */
  constructor(
    drawing: HTMLCanvasElement | Drawn,
    readonly density: number,
    private readonly isOwn = false,
  ) {
    this.material = isOwn ? ownInked() : inked(undefined, undefined, false);
    known.set(this.material, this);
    if ('small' in drawing) {
      this.size = drawing.size;
      const texture = textureOf(drawing.small);
      this.small = { texture, dispose: () => texture.dispose() };
      this.show(null);
    } else {
      this.size = { width: drawing.width, height: drawing.height };
      this.fill(drawing);
    }
  }

  /** What to wear with the light on. */
  withLight(light: CabinLight): THREE.ShaderMaterial {
    const key = `${light.hue}:${light.strength}:${light.span?.join()}:${light.hall?.strength}:${light.seats}:${light.folk}:${light.tinted}:${light.open?.span.join()}:${light.open?.strength}:${light.ends}`;
    let material = this.lit.get(key);
    if (!material) {
      this.lit.set(key, (material = withLight(this.material, light)));
      known.set(material, this);
    }
    return material;
  }

  /** The glass in the windows of a cab: see `panes` in ink.ts. */
  glass(span: readonly [from: number, to: number], atBoth: boolean, isTinted: boolean): THREE.ShaderMaterial {
    const key = `glass:${span.join()}:${atBoth}:${isTinted}`;
    let material = this.lit.get(key);
    if (!material) this.lit.set(key, (material = panes(this.material, span, atBoth, isTinted)));
    return material;
  }

  static of(material: THREE.Material): Sheet | null {
    return known.get(material) ?? null;
  }

  /** The same for models drawn many at a time, which takes another variant of the shader. */
  get forMany(): THREE.ShaderMaterial {
    return (this.many ??= Object.assign(this.isOwn ? ownInked() : inked(undefined, undefined, false), { uniforms: this.material.uniforms }));
  }

  /** What has been drawn, before anybody has looked at it. */
  get canvas(): HTMLCanvasElement | null {
    return this.near ? (this.near.texture.image as HTMLCanvasElement) : null;
  }

  /** Bytes that it takes up on the graphics card as long as nobody is near. */
  get bytes(): number {
    return bytesOf(this.size, SMALL);
  }

  private fill(canvas: HTMLCanvasElement): void {
    const texture = asTexture(canvas);
    const dispose = (): void => {
      texture.dispose();
      canvas.width = canvas.height = 0;
    };
    this.show({ texture, by: 1, dispose });
    this.isSeen = false;
  }

  private show(near: Sheet['near']): void {
    this.near?.dispose();
    this.near = near;
    this.material.uniforms.uSheet.value = near?.texture ?? this.small!.texture;
    large.delete(this);
    if (near && this.again) large.add(this);
  }

  /** It need not all be there all the time, because this draws it again. Without that it stays as it is. */
  comesFrom(again: Again): void {
    this.again = again;
    if (this.near) large.add(this);
  }

  /** Somebody looks at something that it is on, from where a pixel takes in so many millimetres. */
  seen(speck: number): void {
    if (!this.again) return;
    this.isSeen = true;
    const pixels = speck * this.density * STRETCHED;
    if (pixels >= SMALL || !isWorthIt) return;
    this.speck = this.last === picture ? Math.min(this.speck, speck) : speck;
    this.last = picture;
    if (this.near && (this.near.by <= sheets.finest || pixels >= this.near.by)) {
      large.delete(this);
      large.add(this);
    } else if (!wanted.has(this) && !this.isComing) {
      wanted.add(this);
      sheets.onWanted?.();
    }
  }

  /** Before a picture: see to it that there is the small copy, and nothing larger than there may be. */
  settle(gl: THREE.WebGLRenderer): void {
    const { near, size } = this;
    if (!near) return;
    this.small ??= shrunk(gl, near.texture, size, SMALL);
    if (near.by >= sheets.finest) return;
    const half = shrunk(gl, near.texture, size, 2);
    this.show({ texture: half.texture, by: 2, dispose: () => half.dispose() });
  }

  /** Is there any need for more than the small copy? Before anybody has looked at it, nobody knows. */
  get isIdle(): boolean {
    return this.isSeen && !this.last;
  }

  /** Bytes that it takes up besides the small copy. */
  get more(): number {
    return this.near ? bytesOf(this.size, this.near.by) : 0;
  }

  /** Those of them that nobody has needed for the last picture. */
  get spare(): number {
    return this.last < picture - 1 ? this.more : 0;
  }

  /** Go on with the small copy. */
  shrink(): void {
    if (this.small) this.show(null);
  }

  /** The one that somebody is nearest to among those that are still wanted. The others are taken off the list. */
  static next(): Sheet | null {
    let best: Sheet | null = null;
    for (const sheet of wanted) {
      if (sheet.last < picture) wanted.delete(sheet);
      else if (!best || sheet.speck < best.speck) best = sheet;
    }
    return best;
  }

  /** Have all of it there again, or as much of it as anybody gets to see. */
  draw(): void {
    wanted.delete(this);
    const by = sheets.finest;
    const drawn = this.again!(by);
    if ('then' in drawn) {
      this.isComing = true;
      coming++;
      void drawn.then((print) => this.receive(print, by));
    } else this.fill(drawn);
  }

  private receive(print: Print | null, by: 1 | 2): void {
    this.isComing = false;
    coming--;
    if (print && this.again) {
      const texture = textureOf(print);
      this.show({ texture, by, dispose: () => texture.dispose() });
    }
    // it is to be seen now, or to be asked for once more
    sheets.onWanted?.();
  }

  dispose(): void {
    this.again = null;
    wanted.delete(this);
    large.delete(this);
    this.near?.dispose();
    this.small?.dispose();
    this.material.dispose();
    this.many?.dispose();
    for (const material of this.lit.values()) material.dispose();
  }
}

/** All the sheets that there are. */
export const sheets = {
  /** The whole of a sheet is only drawn if this is 1. If it is 2, half of it along a side is all that anybody gets to see. */
  finest: 1 as 1 | 2,
  /** What to do when somebody comes near one: see to it that there is another picture. */
  onWanted: null as (() => void) | null,

  /** Before a picture. */
  settle(gl: THREE.WebGLRenderer): void {
    picture++;
    for (const sheet of [...large]) sheet.settle(gl);
    let sum = 0;
    for (const sheet of [...large].reverse()) {
      const { spare } = sheet;
      sum += spare;
      if (sheet.isIdle || (spare && sum > KEPT / sheets.finest ** 2)) sheet.shrink();
    }
  },

  /** Do something with what there is of them, such as a single picture, which is over before anybody could have drawn more. */
  asTheyAre(work: () => void): void {
    isWorthIt = false;
    work();
    isWorthIt = true;
  },

  /** Is there anything to be drawn again? */
  get wanted(): boolean {
    return wanted.size > 0;
  },

  /** Draw the one again that somebody is nearest to, and say whether there was any. */
  draw(): boolean {
    if (coming >= AHEAD) return false;
    const next = Sheet.next();
    next?.draw();
    return !!next;
  },
};
