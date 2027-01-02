import { type Assembly, type Face, type Figures, letter, lay, lightUp, sheet } from '../../drawing/build';

type Fill = string | CanvasGradient;

const GLASS = ['#46514e', '#909d9a'] as const;
export const SASH = '#c8ccc9'; // unpainted aluminium
export const GASKET = '#2f3332'; // the rubber round a fixed window

/** A canvas in millimetres with y up. Heights are above the rail head. */
class Pen {
  readonly canvas: HTMLCanvasElement;
  protected readonly ctx: CanvasRenderingContext2D;

  constructor(
    readonly width: number,
    readonly low: number,
    readonly high: number,
    pxPerMm: number,
  ) {
    const made = sheet(width, high - low, pxPerMm);
    this.canvas = made.canvas;
    this.ctx = made.ctx;
  }

  /** Is there a room behind the windows that are drawn with it, in which there may be light? */
  protected readonly hasRooms: boolean = false;
  /** So many windows have been drawn. */
  private windows = 0;

  /**
   * Make a hole in the paint where the glass is that has just been drawn. How
   * much is left tells the card that this is glass, and how bright it is in
   * there: see `uCabin` in drawing/ink.ts.
   */
  lit(bright = 0.6 + 0.4 * (((this.windows++ * 7) % 11) / 10)): void {
    if (!this.hasRooms) return;
    this.ctx.save();
    this.ctx.globalCompositeOperation = 'destination-out';
    this.ctx.fillStyle = `rgba(0, 0, 0, ${(0.6 + 0.2 * bright).toFixed(3)})`;
    this.ctx.fill();
    this.ctx.restore();
  }

  /** The same for glass of any shape that has been painted over since, by what is mirrored in it. */
  shineThrough(points: ReadonlyArray<readonly [number, number]>, bright?: number): void {
    this.trace(points);
    this.ctx.closePath();
    this.lit(bright);
  }

  /** Glass with a dark rim, which has been painted already: all but the rim is seen through. */
  seenThrough(points: ReadonlyArray<readonly [number, number]>, rim = 0.93): void {
    const [cx, cy] = [0, 1].map((k) => points.reduce((sum, p) => sum + p[k], 0) / points.length);
    this.shineThrough(points.map(([x, y]) => [cx + (x - cx) * rim, cy + (y - cy) * rim] as const));
  }

  /** Where a distance along the sheet falls on the canvas. */
  protected at(x: number): number {
    return x;
  }

  fill(x0: number, x1: number, y0: number, y1: number, color: Fill): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.min(this.at(x0), this.at(x1)), y0 - this.low, Math.abs(x1 - x0), y1 - y0);
  }

  round(x0: number, x1: number, y0: number, y1: number, r: number, color: Fill): void {
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.roundRect(Math.min(this.at(x0), this.at(x1)), y0 - this.low, Math.abs(x1 - x0), y1 - y0, r);
    this.ctx.fill();
  }

  disc(x: number, y: number, r: number, color: Fill): void {
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.arc(this.at(x), y - this.low, r, 0, Math.PI * 2);
    this.ctx.fill();
  }

  poly(points: ReadonlyArray<readonly [number, number]>, color: Fill): void {
    this.trace(points);
    this.ctx.closePath();
    this.ctx.fillStyle = color;
    this.ctx.fill();
  }

  line(points: ReadonlyArray<readonly [number, number]>, width: number, color: string): void {
    this.trace(points);
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = width;
    this.ctx.lineJoin = 'round';
    this.ctx.stroke();
  }

  private trace(points: ReadonlyArray<readonly [number, number]>): void {
    this.ctx.beginPath();
    points.forEach(([x, y], i) => {
      if (i) this.ctx.lineTo(this.at(x), y - this.low);
      else this.ctx.moveTo(this.at(x), y - this.low);
    });
  }

  text(text: string, x: number, y: number, size: number, color: string, maxWidth?: number, face?: Face): void {
    letter(this.ctx, text, this.at(x), y - this.low, size, color, maxWidth, face);
  }

  /** The numbers that are to be written, where they are along the sheet and how high. */
  readonly numbers: (Omit<Figures, 'at' | 'way'> & { x: number; y: number })[] = [];
  /** A number that is another one on every vehicle. It is not drawn, but laid on top: see figures.ts. */
  number(text: string, x: number, y: number, size: number, color: string, max?: number, part?: readonly [from: number, to: number]): void {
    this.numbers.push({ text, x, y, size, color, max, part });
  }

  /** Keep the pen off a patch: thin markings on it stay paint, and are not outlined. */
  quiet(x0: number, x1: number, y0: number, y1: number): void {
    this.ctx.save();
    this.ctx.globalCompositeOperation = 'destination-out';
    this.fill(x0, x1, y0, y1, 'rgba(0, 0, 0, 0.2)');
    this.ctx.restore();
  }

  /** There is a lamp behind this, and at night it shines in its own colours: a blind or a board that says where the train goes. */
  backlit(x0: number, x1: number, y0: number, y1: number): void {
    this.backlitPart([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
  }
  /** The same for one of another shape, without any dents. */
  backlitPart(points: ReadonlyArray<readonly [number, number]>): void {
    lightUp(this.canvas, this.onSheet(points));
  }
  /** This is on a board that stands out by so much: whoever draws it has to put the board there. */
  raised(x0: number, x1: number, y0: number, y1: number, out: number): void {
    lay(this.canvas, this.onSheet([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]), out);
  }
  private onSheet(points: ReadonlyArray<readonly [number, number]>): (readonly [number, number])[] {
    return points.map(([x, y]) => [this.at(x) / this.width, (y - this.low) / (this.high - this.low)] as const);
  }

  /** A thin line of paint, without a line of ink along its edges. */
  stripe(x0: number, x1: number, y0: number, y1: number, color: Fill): void {
    this.fill(x0, x1, y0, y1, color);
    this.quiet(x0, x1, y0 - 0.2, y1 + 0.2);
  }

  /** Glass, dark at the bottom where it looks into the car and pale at the top where it catches the sky. */
  private glassFill(y0: number, y1: number): CanvasGradient {
    const g = this.ctx.createLinearGradient(0, y0 - this.low, 0, y1 - this.low);
    g.addColorStop(0, GLASS[0]);
    g.addColorStop(1, GLASS[1]);
    return g;
  }

  /** Where there is glass that one could look in through, each pane as an outline. Whoever furnishes the vehicle cuts it out: see `withRooms` in hull.ts. */
  readonly panes: (readonly (readonly [x: number, y: number])[])[] = [];
  /** Say that there is such a pane. Those that are drawn by `pane` are known already. */
  pierce(x0: number, x1: number, y0: number, y1: number, r: number): void {
    const round = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2);
    this.panes.push(([[x1, y1, 0], [x0, y1, 1], [x0, y0, 2], [x1, y0, 3]] as const).flatMap(([x, y, turn]) =>
      Array.from({ length: 5 }, (_, i) => {
        const way = ((turn + i / 4) * Math.PI) / 2;
        return [x + (x === x1 ? -round : round) + round * Math.cos(way), y + (y === y1 ? -round : round) + round * Math.sin(way)] as const;
      }),
    ));
  }

  /** A window: glass inside a frame `rim` wide. */
  pane(x0: number, x1: number, y0: number, y1: number, r = 0.5, frame = GASKET, rim = 0.15): void {
    if (rim) this.round(x0 - rim, x1 + rim, y0 - rim, y1 + rim, r + rim, frame);
    this.round(x0, x1, y0, y1, r, this.glassFill(y0, y1));
    this.lit();
    this.pierce(x0, x1, y0, y1, r);
  }

  /** A board made of small lights that says where the train goes, with a dark one behind them. */
  board(x0: number, x1: number, y0: number, y1: number, says: string, dark = '#14171a'): void {
    this.fill(x0, x1, y0, y1, dark);
    const size = (y1 - y0) * 0.78;
    this.text(says, (x0 + x1) / 2, (y0 + y1) / 2, size, LED, Math.abs(x1 - x0) * 0.92, 'hei');
    this.quiet(x0, x1, y0, y1);
  }

  /** A window that is always dark, as there is no lamp behind it. */
  dark(x0: number, x1: number, y0: number, y1: number, r: number, frame: string, rim: number): void {
    this.round(x0 - rim, x1 + rim, y0 - rim, y1 + rim, r + rim, frame);
    this.round(x0, x1, y0, y1, r, '#20272b');
  }

  /** White glass, which glows a little less than clear glass. */
  milky(x0: number, x1: number, y0: number, y1: number, r: number, color: string): void {
    this.round(x0, x1, y0, y1, r, color);
    this.lit(0.8);
  }

  /** A window of any shape in a thin frame. */
  glazed(points: ReadonlyArray<readonly [number, number]>, frame = GASKET, rim = 0.16): void {
    const heights = points.map(([, y]) => y);
    this.poly(points, this.glassFill(Math.min(...heights), Math.max(...heights)));
    this.lit();
    this.line([...points, points[0], points[1]], rim, frame);
  }

  /** A row of sash windows in one frame, each with a meeting rail across it. */
  sashes(x0: number, count: number, each: number, y0: number, y1: number, frame = SASH, post = 0.4): void {
    const total = count * each + (count - 1) * post;
    this.fill(x0 - 0.3, x0 + total + 0.3, y0 - 0.3, y1 + 0.3, frame);
    for (let i = 0; i < count; i++) {
      const a = x0 + i * (each + post);
      this.round(a, a + each, y0, y1, 0, this.glassFill(y0, y1));
      this.lit();
      this.fill(a, a + each, (y0 + y1) / 2 - 0.14, (y0 + y1) / 2 + 0.14, frame);
    }
  }

  /** The seams of a door leaf or a hatch, as a thin line round it. */
  seam(x0: number, x1: number, y0: number, y1: number, color: string, width = 0.14): void {
    this.line(
      [
        [x0, y0],
        [x0, y1],
        [x1, y1],
        [x1, y0],
        [x0, y0],
      ],
      width,
      color,
    );
  }

  /** Slats across an opening. */
  louvre(x0: number, x1: number, y0: number, y1: number, slats: number, dark: string, lit: string): void {
    this.fill(x0, x1, y0, y1, dark);
    const step = (y1 - y0) / slats;
    for (let i = 0; i < slats; i++) this.fill(x0 + 0.12, x1 - 0.12, y0 + (i + 0.45) * step, y0 + (i + 0.95) * step, lit);
  }

  /** Slight darkening towards the bottom, where less light reaches. */
  modelling(strength = 0.13): void {
    const g = this.ctx.createLinearGradient(0, 0, 0, this.high - this.low);
    g.addColorStop(0, `rgba(0, 0, 0, ${strength})`);
    g.addColorStop(0.4, 'rgba(0, 0, 0, 0)');
    g.addColorStop(1, `rgba(255, 255, 255, ${strength * 0.4})`);
    this.ctx.fillStyle = g;
    this.ctx.fillRect(0, 0, this.width, this.high - this.low);
  }
}

/** The colour of the small lights on a board. The ink knows it, and lets it shine. */
const LED = '#ff7400';

/** The side of a vehicle. Distances run from its rear end to its front, on either side of it. */
export class SidePen extends Pen {
  protected override readonly hasRooms = true;

  constructor(
    length: number,
    low: number,
    high: number,
    private readonly mirrored: boolean,
    pxPerMm: number,
  ) {
    super(length, low, high, pxPerMm);
  }

  /** Whether this is the left-hand side, for coaches whose two sides are not alike. */
  get far(): boolean {
    return this.mirrored;
  }

  // the far side is drawn mirrored, so that its lettering still reads forwards
  protected override at(x: number): number {
    return this.mirrored ? this.width - x : x;
  }
}

/** Whether one looks into the cab of what is being made just now. */
let isOpen = false;
/** Make something whose cab can be looked into, if it `is` so: the windows that are drawn on its ends are glass then, like those on its sides. */
export function withCab<T>(is: boolean, make: () => T): T {
  const before = isOpen;
  isOpen = is;
  try {
    return make();
  } finally {
    isOpen = before;
  }
}

/** An end of a vehicle as seen from in front. Distances are from the middle, positive to the viewer's right. */
export class FacePen extends Pen {
  /** With a cab behind it there may be light behind its windows. */
  constructor(half: number, low: number, high: number, pxPerMm: number, protected override readonly hasRooms = isOpen) {
    super(half * 2, low, high, pxPerMm);
    this.hasRooms ||= isOpen;
  }

  protected override at(x: number): number {
    return x + this.width / 2;
  }
}

/** The two sides of a vehicle, drawn once for the near side and once mirrored for the far one. */
export const bothSides = (length: number, low: number, high: number, px: number, draw: (pen: SidePen) => void, seen?: (pen: SidePen) => void): [HTMLCanvasElement, HTMLCanvasElement] => {
  const side = (mirrored: boolean): HTMLCanvasElement => {
    const pen = new SidePen(length, low, high, mirrored, px);
    draw(pen);
    seen?.(pen);
    return pen.canvas;
  };
  return [side(false), side(true)];
};

/** What the leaves of a sliding door look like, from the middle of the opening outwards. */
interface Leaves {
  /** Half the opening, and its lower and upper edge. */
  half: number;
  y: readonly [number, number];
  /** The window in each leaf: how far it stays from the middle and from the outer edge, and its heights. */
  glass: readonly [post: number, jamb: number, y0: number, y1: number];
  r?: number;
  frame?: string;
  seam: string;
}

/** A pair of sliding doors with their middle at c. */
export function doorway(pen: SidePen, c: number, { half, y: [y0, y1], glass: [post, jamb, g0, g1], r = 0.35, frame, seam }: Leaves): void {
  pen.seam(c - half, c + half, y0, y1, seam, 0.18);
  pen.line([[c, y0], [c, y1]], 0.16, seam);
  pen.pane(c - half + jamb, c - post, g0, g1, r, frame);
  pen.pane(c + post, c + half - jamb, g0, g1, r, frame);
}

/** The plain end of most cars: a gangway door between two small windows. */
export function plainEnd(pen: FacePen, body: string, windows = true): void {
  const w = pen.width / 2;
  pen.fill(-w, w, pen.low, pen.high, body);
  pen.fill(-3, 3, pen.low + 1.6, pen.low + 14.2, '#a9adab');
  pen.pane(-1.8, 1.8, pen.low + 7.8, pen.low + 12.4, 0.2, SASH, 0.15);
  if (!windows) return;
  for (const x of [-6.6, 3.8]) pen.pane(x, x + 2.8, pen.low + 7.4, pen.low + 12.8, 0.2, SASH, 0.2);
}

/** How far in front of a wall its number is. */
const OVER = 0.03;
/** Have the numbers on a vehicle that somebody wanted on its side, which begins at `x0` and is at `z` at some height. */
export function numbered(kit: Assembly, { numbers }: SidePen, x0: number, z: (y: number) => number): void {
  for (const { x, y, ...one } of numbers) {
    const out = z(y);
    const way = out < 0 ? -1 : 1;
    kit.figures.push({ ...one, at: [x0 + x, y, out + way * OVER], way });
  }
}
