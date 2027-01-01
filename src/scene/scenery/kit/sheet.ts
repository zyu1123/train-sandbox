import * as THREE from 'three';
import { FOR_MANY, inked } from '../../drawing/ink';
import { Pass } from '../../drawing/pass';
import { type Place, Room } from '../../drawing/room';
import { dependsOnRegion, here } from './country';
import { SignPen } from './pen';

/**
 * Everything that is written or pictured in the street, from shop signs to the
 * fronts of vending machines, is on one large sheet, so that a whole town takes
 * a single material. A drawing is made the first time it is asked for.
 *
 * The sheet is on the graphics card only. It is far too large to be sent there
 * again whenever there is something new on it. So drawings are made on a
 * smaller board, which is sent over before the next picture, and they are
 * printed on the sheet from that.
 */

const WIDTH = 2048;
/** Hardly any table needs all of a sheet, so it begins with its upper part, and gets longer step by step when that is full. */
const STEP = 512;
/** Room round each drawing, so that they do not run into each other seen from afar. */
const MARGIN = 6;

const empty = (length: number): THREE.WebGLRenderTarget =>
  Object.assign(new THREE.WebGLRenderTarget(WIDTH, length, { depthBuffer: false, colorSpace: THREE.SRGBColorSpace, anisotropy: 8, minFilter: THREE.LinearMipmapLinearFilter }), {
    scissorTest: true, // the place of one drawing is all that is touched at a time
  });

const known = { tBoard: { value: null as THREE.Texture | null }, uFrom: { value: new THREE.Vector4() }, uTo: { value: new THREE.Vector2() } };

/** Prints one drawing. Its outermost pixels carry on into the margin. */
export const PRINT = new Pass(
  /* glsl */ `
uniform sampler2D tBoard;
uniform ivec4 uFrom; // where the drawing is on the board: its lower left corner and its size
uniform ivec2 uTo;   // where that corner goes on the sheet

void main() {
  result = texelFetch(tBoard, uFrom.xy + clamp(ivec2(gl_FragCoord.xy) - uTo, ivec2(0), uFrom.zw - 1), 0);
}
`,
  known,
);

/** Where drawings are made. It is used once. */
interface Board {
  ctx: CanvasRenderingContext2D;
  room: Room;
  /** What is on it that belongs on the sheet, and where. */
  drawn: { from: Place; to: Place }[];
}

/** A drawing on a sheet: its corner and size as parts of the whole, and its size on a model. */
export interface Drawing {
  at: readonly [u: number, v: number, du: number, dv: number];
  width: number;
  height: number;
}

class StreetSheet {
  /** What all is made of that has something on it from here. */
  readonly material: THREE.ShaderMaterial;
  /** The same for models drawn many at a time, which takes another variant of the shader. */
  private readonly forMany: THREE.ShaderMaterial;
  private readonly uFull: { value: number };
  private sheet = empty(2 * STEP);
  private room: Room;
  /** As a rule one is enough for whatever is needed before a picture. */
  private boards: Board[] = [];
  private readonly drawings = new Map<string, Drawing>();

  /** It may get as long as `height`. */
  constructor(private readonly height: number) {
    this.uFull = { value: height / this.sheet.height };
    this.room = new Room(WIDTH, height);
    this.material = inked(this.sheet.texture, this.uFull, true);
    this.forMany = inked(this.sheet.texture, this.uFull, true);
    FOR_MANY.set(this.material, this.forMany);
    this.material.onBeforeRender = this.forMany.onBeforeRender = (gl) => this.print(gl);
    this.drawBlank();
  }

  /** The drawing of this name, `width` by `height` millimetres, made by `draw` if it is not there yet. */
  drawing(name: string, width: number, height: number, draw: (pen: SignPen) => void, pxPerMm: number): Drawing {
    const { drawings } = this;
    const own = here(name, `${name} in China`, `${name} in the West`);
    const there = drawings.get(own);
    if (there) return there;
    const { board, from } = this.onBoard(Math.round(width * pxPerMm), Math.round(height * pxPerMm));
    const pen = new SignPen(board.ctx, from, width, height, pxPerMm);
    const local = dependsOnRegion(() => draw(pen));
    pen.layDown();
    // what is alike everywhere is on the sheet only once
    const result = (!local && drawings.get(name)) || { at: this.put(board, from) ?? drawings.get('blank')!.at, width, height };
    drawings.set(own, result);
    if (!local) drawings.set(name, result);
    return result;
  }

  /** What a sign shows if there is no room left for it. */
  private drawBlank(): void {
    this.drawing('blank', 1, 1, (pen) => pen.ground('#e8dfca'), 8);
  }

  /** Room for a drawing on a board. */
  private onBoard(width: number, height: number): { board: Board; from: Place } {
    const board = this.boards.at(-1);
    const from = board?.room.take(width, height);
    if (board && from) return { board, from };
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [WIDTH, Math.max(1024, height)];
    this.boards.push({ ctx: canvas.getContext('2d')!, room: new Room(canvas.width, canvas.height), drawn: [] });
    return this.onBoard(width, height);
  }

  /** Put one on the sheet that has been made, unless there is no room for it. */
  private put({ drawn }: Board, from: Place): Drawing['at'] | null {
    const { width, height } = from;
    const spot = this.room.take(width + 2 * MARGIN, height + 2 * MARGIN);
    if (!spot) return null;
    const [x, y] = [spot.x + MARGIN, spot.y + MARGIN];
    drawn.push({ from, to: { x, y, width, height } });
    return [x / WIDTH, 1 - (y + height) / this.height, width / WIDTH, height / this.height];
  }

  /** Before anything is drawn that has something on it from here: bring over what is new. */
  private print(gl: THREE.WebGLRenderer): void {
    const { boards } = this;
    if (!boards.length) return;
    const picture = gl.getRenderTarget(); // which is in the middle of being drawn
    const last = boards.at(-1)!.drawn.at(-1);
    const down = Math.max(...boards.flatMap(({ drawn }) => drawn.map(({ to }) => to.y + to.height + MARGIN)));
    const length = Math.min(Math.ceil(down / STEP) * STEP, this.height);
    if (length > this.sheet.height) this.lengthen(gl, length);
    const { sheet } = this;
    for (const { ctx, drawn } of boards) {
      const board = new THREE.CanvasTexture(ctx.canvas);
      board.colorSpace = THREE.SRGBColorSpace;
      board.generateMipmaps = false;
      board.minFilter = THREE.NearestFilter;
      known.tBoard.value = board;
      for (const one of drawn) {
        const { from, to } = one;
        const [up, upTo] = [ctx.canvas.height - from.y - from.height, sheet.height - to.y - to.height];
        known.uFrom.value.set(from.x, up, from.width, from.height);
        known.uTo.value.set(to.x, upTo);
        sheet.scissor.set(to.x - MARGIN, upTo - MARGIN, to.width + 2 * MARGIN, to.height + 2 * MARGIN);
        // the smaller copies of the sheet, for looking at it from further off, are made once for all of them
        sheet.texture.generateMipmaps = one === last;
        PRINT.draw(gl, sheet);
      }
      board.dispose();
      ctx.canvas.width = 0;
    }
    this.boards = [];
    gl.setRenderTarget(picture);
  }

  /** Go on with a longer sheet, on which there is all that is on this one. */
  private lengthen(gl: THREE.WebGLRenderer, length: number): void {
    const short = this.sheet;
    const sheet = empty(length);
    sheet.texture.generateMipmaps = false;
    known.tBoard.value = short.texture;
    known.uFrom.value.set(0, 0, WIDTH, short.height);
    known.uTo.value.set(0, length - short.height);
    sheet.scissor.set(0, length - short.height, WIDTH, short.height);
    PRINT.draw(gl, sheet);
    short.dispose();
    this.sheet = sheet;
    this.uFull.value = this.height / length;
    for (const { uniforms } of [this.material, this.forMany]) uniforms.uSheet.value = sheet.texture;
  }

  /** Is it so full that the drawings on one more model may find no room? */
  get isCrowded(): boolean {
    return this.room.depth > this.height / 2;
  }

  /** Begin again with nothing on it. Whatever has been made with drawings from here must be gone. */
  clear(): void {
    for (const { ctx } of this.boards) ctx.canvas.width = 0;
    this.boards = [];
    this.drawings.clear();
    this.room = new Room(WIDTH, this.height);
    this.drawBlank();
  }

  /** The same, and it takes up no room on the graphics card until it is needed again. */
  putAway(): void {
    this.sheet.dispose();
    this.clear();
  }
}

/** The one for everything on the table. Every look there is fits on it, in whatever order they are asked for. */
const table = new StreetSheet(8192);
/** And one for things that are only made to have their picture taken, of which nothing stays. */
let scratch: StreetSheet | null = null;
/** Which of them the drawings go on of what is being made just now. */
let current = table;

/** What everything is made of that stands in the street. */
export const STREET = table.material;
/** The same for what has something drawn on it that is being made just now. */
export const street = (): THREE.ShaderMaterial => current.material;

/** The drawing of this name, `width` by `height` millimetres, made by `draw` if it is not there yet. */
export const drawing = (name: string, width: number, height: number, draw: (pen: SignPen) => void, pxPerMm = 14): Drawing => current.drawing(name, width, height, draw, pxPerMm);

/** Make something for one picture only, so that the drawings on it do not stay on the sheet of the table. What has been made like that before must be gone. */
export function forPicture<T>(make: () => T): T {
  scratch ??= new StreetSheet(4 * STEP);
  if (scratch.isCrowded) scratch.clear();
  current = scratch;
  try {
    return make();
  } finally {
    current = table;
  }
}

/** No more pictures are taken for the time being. */
export const picturesTaken = (): void => scratch?.putAway();
