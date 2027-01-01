import type { Place } from '../../drawing/room';
import { here } from './country';

/** The hands that sign writers work in: the first typefaces of each come with a Mac, then follow their like on Windows and on Linux. */
const TYPES = {
  /** Thick, for whoever wants to be read from the end of the street. */
  heavy: ['800', '"Toppan Bunkyu Midashi Gothic", "Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP", sans-serif'],
  plain: ['600', '"Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP", sans-serif'],
  round: ['700', '"Tsukushi A Round Gothic", "Hiragino Maru Gothic ProN", "HGMaruGothicMPRO", "Yu Gothic", "Noto Sans CJK JP", sans-serif'],
  mincho: ['800', '"Toppan Bunkyu Midashi Mincho", "Hiragino Mincho ProN", "Yu Mincho", "STZhongsong", "SimSun", "Noto Serif CJK JP", serif'],
  /** Square and broad, as cut into wooden boards. */
  clerk: ['400', '"Baoli TC", "Baoli SC", "Hiragino Mincho ProN", "KaiTi", "Yu Mincho", "Noto Serif CJK JP", serif'],
  /** Written with a brush. */
  brush: ['700', '"Xingkai TC", "Xingkai SC", "YuKyokasho", "Hiragino Mincho ProN", "KaiTi", "UD Digi Kyokasho NK-B", "Yu Mincho", serif'],
  /** The neat hand of schoolbooks. */
  school: ['700', '"YuKyokasho", "Klee", "Hiragino Mincho ProN", "UD Digi Kyokasho NK-B", "KaiTi", "Yu Mincho", serif'],
  /** For what is written in China: thick, with round ends, with feet, cut into wood, and written with a brush or a pen. */
  hei: ['700', '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif'],
  yuan: ['700', '"Yuanti SC", "YouYuan", "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif'],
  song: ['900', '"Songti SC", "STZhongsong", "SimSun", "Noto Serif CJK SC", serif'],
  li: ['400', '"Baoli SC", "STLiti", "LiSu", "Kaiti SC", "KaiTi", "Noto Serif CJK SC", serif'],
  xing: ['700', '"Xingkai SC", "STXingkai", "Kaiti SC", "KaiTi", "Noto Serif CJK SC", serif'],
  kai: ['700', '"Kaiti SC", "STKaiti", "KaiTi", "Noto Serif CJK SC", serif'],
  latin: ['700', '"Avenir Next", "Helvetica Neue", "Arial", sans-serif'],
  roman: ['700', '"Palatino", "Palatino Linotype", "Georgia", serif'],
  /** Close and thick, with feet, and as if written by hand. */
  poster: ['800', '"Avenir Next Condensed", "Arial Narrow", "Helvetica Neue", "Arial", sans-serif'],
  slab: ['700', '"Rockwell", "Roboto Slab", "Georgia", serif'],
  script: ['700', '"Snell Roundhand", "Segoe Script", "Lucida Handwriting", cursive'],
} as const;
type Type = keyof typeof TYPES;

/** What the sign writers of China take instead: a typeface made for Japan lacks many of their letters, and writes others in its own way. */
const CHINESE: Partial<Record<Type, Type>> = { heavy: 'hei', plain: 'hei', round: 'yuan', mincho: 'song', clerk: 'li', brush: 'xing', school: 'kai' };
/** And those of Europe and America, who have no use for any letters but their own. */
const WESTERN: Partial<Record<Type, Type>> = { heavy: 'poster', plain: 'latin', round: 'latin', mincho: 'roman', clerk: 'slab', brush: 'script', school: 'script' };

export interface Lettering {
  type?: Type;
  /** Made to fit if it would be longer than this: narrower at first, and then smaller. */
  max?: number;
  /** A line round every letter: its colour, and its width as a part of the size of the letters. */
  edge?: readonly [color: string, width: number];
  /** Space between letters, as a part of their size. */
  apart?: number;
}

/** Letters narrower than this are hard to read, and ugly. */
const NARROW = 0.82;

/** The size in pixels that all letters are asked for in, and then stretched to what they should be: a typeface takes a while to be made ready, and that for every size anew. */
const EM = 100;

/** These are written upright on a sign that reads across, and lie on their side on one that reads down. */
const LYING = new Set('ーｰ〜~-–—…（）()「」');
/** Small kana and points stand in the upper right corner of their square when they are written downwards. */
const SMALL = new Set('ぁぃぅぇぉっゃゅょァィゥェォッャュョ、。');

/** A part of a canvas in millimetres with y up and x to the right, for drawing a sign on. */
export class SignPen {
  constructor(
    readonly ctx: CanvasRenderingContext2D,
    private readonly place: Place,
    readonly width: number,
    readonly height: number,
    private readonly px: number,
  ) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(place.x, place.y, place.width, place.height);
    ctx.clip();
    ctx.setTransform(px, 0, 0, -px, place.x, place.y + place.height);
  }

  /** The sign is done, and the canvas is as it was for the next one. */
  layDown(): void {
    this.ctx.restore();
  }

  /** Paint all of it. Signs are left slightly see-through, which asks the pen to draw no lines on them. */
  ground(color: string): this {
    this.ctx.globalAlpha = 0.8;
    this.fill(0, this.width, 0, this.height, color);
    this.ctx.globalAlpha = 1;
    this.ctx.globalCompositeOperation = 'source-atop';
    return this;
  }

  fill(x0: number, x1: number, y0: number, y1: number, color: string): this {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    return this;
  }

  round(x0: number, x1: number, y0: number, y1: number, r: number, color: string): this {
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.roundRect(x0, y0, x1 - x0, y1 - y0, r);
    this.ctx.fill();
    return this;
  }

  /** A line of the given width just inside a rectangle. */
  frame(x0: number, x1: number, y0: number, y1: number, width: number, color: string): this {
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = width;
    this.ctx.strokeRect(x0 + width / 2, y0 + width / 2, x1 - x0 - width, y1 - y0 - width);
    return this;
  }

  disc(x: number, y: number, r: number, color: string, ry = r): this {
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
    this.ctx.fill();
    return this;
  }

  ring(x: number, y: number, r: number, width: number, color: string): this {
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = width;
    this.ctx.beginPath();
    this.ctx.arc(x, y, r, 0, Math.PI * 2);
    this.ctx.stroke();
    return this;
  }

  poly(points: ReadonlyArray<readonly [number, number]>, color: string): this {
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    for (const [x, y] of points) this.ctx.lineTo(x, y);
    this.ctx.closePath();
    this.ctx.fill();
    return this;
  }

  line(points: ReadonlyArray<readonly [number, number]>, width: number, color: string): this {
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = width;
    this.ctx.lineJoin = this.ctx.lineCap = 'round';
    this.ctx.beginPath();
    for (const [x, y] of points) this.ctx.lineTo(x, y);
    this.ctx.stroke();
    return this;
  }

  /** Upright stripes of two colours, as on an awning. */
  stripes(count: number, ...colors: string[]): this {
    const each = this.width / count;
    for (let i = 0; i < count; i++) this.fill(i * each, (i + 1) * each + 0.01, 0, this.height, colors[i % colors.length]);
    return this;
  }

  /** Take the letters of this hand. */
  private letters(type: Type): void {
    const [chinese, western] = [CHINESE[type], WESTERN[type]];
    const [weight, family] = TYPES[chinese && western ? here(type, chinese, western) : type];
    this.ctx.font = `${weight} ${EM}px ${family}`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
  }

  /** Write one letter, which may lie on its side, or a whole word, round a point. */
  private ink(text: string, x: number, y: number, size: number, color: string, edge: Lettering['edge'], { lying = false, max = Infinity } = {}): void {
    const { ctx, px, place } = this;
    const scale = (size * px) / EM;
    ctx.setTransform(scale, 0, 0, scale, place.x + x * px, place.y + place.height - y * px);
    if (lying) ctx.rotate(Math.PI / 2);
    const most = max < Infinity ? (max * px) / scale : undefined;
    if (edge) {
      ctx.strokeStyle = edge[0];
      ctx.lineWidth = edge[1] * EM * 2;
      ctx.lineJoin = 'round';
      ctx.strokeText(text, 0, 0, most);
    }
    ctx.fillStyle = color;
    ctx.fillText(text, 0, 0, most);
  }

  /** A line of lettering that reads across, its middle at (x, y). */
  text(text: string, x: number, y: number, size: number, color: string, { type = 'heavy', max, edge, apart = 0 }: Lettering = {}): this {
    this.ctx.save();
    this.letters(type);
    this.ctx.letterSpacing = `${apart * EM}px`;
    const fits = max === undefined ? 1 : (max * EM) / (this.ctx.measureText(text).width * size);
    const fitting = fits < NARROW ? (size * fits) / NARROW : size;
    // the space after the last letter would push the whole line to one side
    this.ink(text, x + (apart * fitting) / 2, y, fitting, color, edge, { max });
    this.ctx.restore();
    this.ctx.letterSpacing = '0px';
    return this;
  }

  /** Lettering that reads downwards. Its middle is at x, and the first letter begins at `top`. */
  down(text: string, x: number, top: number, size: number, color: string, { type = 'heavy', max, edge, apart = 0 }: Lettering = {}): this {
    const letters = [...text];
    const step = Math.min(size * (1 + apart), max === undefined ? Infinity : (max - size) / Math.max(letters.length - 1, 1));
    const fits = Math.min(size, step);
    this.ctx.save();
    this.letters(type);
    letters.forEach((letter, i) => {
      const small = SMALL.has(letter) ? 0.12 * fits : 0;
      this.ink(letter, x + small, top - fits / 2 - i * step + small, fits, color, edge, { lying: LYING.has(letter) });
    });
    this.ctx.restore();
    return this;
  }
}
