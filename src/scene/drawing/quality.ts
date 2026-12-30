/**
 * How much goes into a picture: how many pixels are worked out for it, how
 * often there is a new one, how sharp its shadows are. There are three grades
 * of that. Whoever plays can choose one of them, or leave it to the computer.
 */

export type Grade = 'smooth' | 'balanced' | 'fine';
export type Choice = 'auto' | Grade;

export const CHOICES: readonly Choice[] = ['auto', 'smooth', 'balanced', 'fine'];

/** What a picture may take. */
export interface Means {
  /** Pixels that are worked out for each pixel of the page, along a side, at the most. */
  finest: number;
  /** And in the whole picture, in millions, or a very large screen would take up more memory than some cards have. */
  most: number;
  /** Pixels of the shadows, along a side, at the most. */
  shadows: number;
  /** So many times smaller than they could be, along a side, are the drawings on the trains even for somebody who is near. */
  drawings: 1 | 2;
  /** Models are drawn without anything that is no larger than so many of the pixels that are worked out. */
  speck: number;
}

export const GRADES: Readonly<Record<Grade, Means>> = {
  smooth: { finest: 1, most: 4, shadows: 1024, drawings: 2, speck: 1.5 },
  balanced: { finest: 1.5, most: 9, shadows: 2048, drawings: 1, speck: 1.5 },
  fine: { finest: 2, most: 16, shadows: 4096, drawings: 1, speck: 1 },
};

/** One way to draw the table. */
export interface Step {
  grade: Grade;
  /** Pixels to work out for each pixel of the page, along a side. */
  fineness: number;
  /** So many pictures a second are enough. */
  rate: 30 | 60;
}

/** So much is left of the triangles that there are at the finest step, more or less: the larger what is left out, the fewer. That has been counted on the layouts that come along. */
export const shareOf = ({ grade, fineness }: Pick<Step, 'grade' | 'fineness'>): number => Math.min(((2 * GRADES[grade].speck) / fineness) ** -0.55, 1);

/** The page, in its own pixels, and how many the screen has to each of them, along a side. */
export interface Page {
  width: number;
  height: number;
  screen: number;
}

/**
 * While somebody pulls at the edge of the window, the page is of another size
 * in every picture. What depends on that can wait until nothing has changed
 * for so many milliseconds, unless it is so many times larger or smaller by then.
 */
export const SETTLED = 250;
const STRETCHED = 1.18;
export const isNear = (a: number, b: number): boolean => Math.max(a / b, b / a) < STRETCHED;

/** Pixels that are worked out for each pixel of the screen, or of the page, along a side. */
const STEPS = [2, 1.5, 1.25, 1, 0.8, 0.6];
const COARSEST = STEPS[STEPS.length - 1];
/** Two steps that are no further apart than this are as good as one. */
const ALIKE = 1.15;
/** From this on a picture is as sharp as pen lines call for, and below the other there are rather fewer pictures than coarser ones. */
const SHARP = 1.45;
const BLURRED = 0.78;

/**
 * What there is to choose from up to a fineness: the pixels of the screen
 * itself, and parts and multiples of them. Where a screen is so fine that this
 * does not go far down, the pixels of the page take over.
 */
function choices(screen: number, finest: number): number[] {
  const own = STEPS.map((step) => step * screen).filter((fineness) => fineness <= finest && fineness >= COARSEST);
  const list = own[0] > finest / ALIKE ? own : [finest, ...own];
  return [...list, ...STEPS.filter((fineness) => fineness < list[list.length - 1] / ALIKE)];
}

/** All the ways to draw a page that a choice leaves open, the finest first. There is always one at least. */
export function ladder(choice: Choice, { width, height, screen }: Page): Step[] {
  const steps = (grade: Grade, rate: 30 | 60, least: number, finest = GRADES[grade].finest): Step[] => {
    const room = Math.sqrt((GRADES[grade].most * 1e6) / Math.max(width * height, 1));
    const list = choices(screen, Math.min(finest, room));
    const sharp = list.filter((fineness) => fineness >= least);
    return (sharp.length ? sharp : list.slice(0, 1)).map((fineness) => ({ grade, fineness, rate }));
  };
  switch (choice) {
    case 'auto':
      return [...steps('fine', 60, SHARP), ...steps('balanced', 60, BLURRED), ...steps('smooth', 30, 0)];
    // whoever wants it as fine as can be has rather fewer pictures than coarser ones
    case 'fine':
      return [...steps('fine', 60, SHARP).slice(0, 1), ...steps('fine', 30, 0)];
    case 'balanced':
      return [...steps('balanced', 60, BLURRED), ...steps('balanced', 30, 0, 1)];
    case 'smooth':
      return steps('smooth', 30, 0);
  }
}
