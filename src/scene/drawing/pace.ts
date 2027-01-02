import { Card, SIXTIETH, type Work } from './card';
import { type Choice, type Page, SETTLED, type Step, isNear, ladder, shareOf } from './quality';

/**
 * How finely to draw, and how often.
 *
 * Lines are at their best if a picture is worked out in twice as many pixels
 * as the page has along each side, which is four times the work. Not every
 * computer can do that sixty times a second. So the pictures are watched all
 * along: when they come late, they get coarser, and when all is calm, finer.
 *
 * Nobody likes to see that happen. A picture that is a little late now and
 * then is not worth it, and neither is one that is late for another reason
 * than the graphics card. What the card can do is remembered, so that when
 * another layout is put on the table, the right step is there at once.
 */

/** A second, with a little to spare, for all the pictures that there are to be in it. */
const SECOND = 1020;
/** What is on the screen already may stay although the card needs a little longer than it should, and if it is known what the card can do, nothing finer is begun that needs nearly all the time there is. */
const TIGHT = 1.03;
const LOOSE = 0.92;
/** If it is busy for this part of the time there is, it is the card that a late picture had to wait for, unless there was twice as long to the next one. */
const FULL = 0.85;
const HALF = 0.5;
/** A card that is busy for less than this part of the time between two refreshes can have a new picture at each of them for a while. */
const SWIFT = 0.8;
/** A card that saves power may be so many times better than it has shown. */
const SAVING = 2;
/** Where more pictures than are enough have been too much, there are to be no more than enough with this part of what was in them either. */
const MUCH = 0.8;
/** While it is not known what a card can do, more may be worth a try as long as it does not look like so many times too much. */
const HOPELESS = 1.6;

/** The pictures of so many milliseconds are judged together, and not fewer than so many unless it takes very long. */
const SPELL = 400;
const FEW = 8;
const LONG = 1500;
/** After something has been made for a picture, the card has more to do than usual for so many milliseconds, and nothing is judged. */
const AFTERWARDS = 500;
/** All has to be calm for so long before anything gets finer. */
const CALM = 2500;
/** This part of the pictures may be late, and nobody minds. What is more than that adds up, and so many milliseconds are too much. */
const SPARE = 1 / 20;
const TOO_MUCH = 80;
/** After it has been too much, nothing is tried again for so long, or if the card has done better before, for a shorter time, and for twice as long each time. After the last of these that is forgotten. */
const REST = 300_000;
const SHORT_REST = 20_000;
const LONGEST_REST = 1_200_000;
const FORGOTTEN = 1_800_000;

/** There is a new picture at one of so many refreshes of the screen at least, or at half of those that would be enough. */
const RAREST = 4;
/** No screen takes longer than so many milliseconds from one refresh to the next. */
const SLOWEST = 24;

const middle = (values: number[]): number => values.sort((a, b) => a - b)[values.length >> 1];
const sum = (values: number[]): number => values.reduce((all, one) => all + one, 0);

export class Pace {
  /** Whether nobody is looking very closely, because another window is in use. There are fewer pictures then. */
  resting = false;
  /** Until when the view is being moved by somebody. They notice every picture that there could have been, and for so short a time the computer does not get hot. */
  lively = -Infinity;
  /** Milliseconds that the card has needed for a picture lately, or null if it does not say. */
  busy: number | null = null;

  private page: Page = { width: 0, height: 0, screen: 1 };
  /** The size that it has had since then, if it is another one. */
  private pulled = { width: 0, height: 0, since: 0 };
  /** The ways to draw it, the finest first, and which of them it is now. */
  private steps: Step[];
  private at = 0;
  /** Millions of triangles that there would be in a picture of the finest grade. */
  private triangles = 0;

  /** Milliseconds between one time that the screen shows something new and the next, and at which of them there is a new picture. */
  private tick = SIXTIETH;
  private every = 1;
  private lastTick = -Infinity;
  private lastPicture = -Infinity;

  /** The last picture tells nothing about the computer, and those until then do not either. */
  private excused = false;
  private until = -Infinity;
  /** There is another layout on the table, and it has not been seen as a whole yet. */
  private isNew = false;

  /** What there is to judge by: how long after the last one each picture came, how long the card took, and how often the screen was ready. */
  private gaps: number[] = [];
  private times: number[] = [];
  private ticks: number[] = [];
  private calm = 0;
  private missed = 0;
  private wasFull = false;
  /** When it last was too much. From when on this layout may be drawn finer again, and from when on more may be tried than is known to go. */
  private fallen = -Infinity;
  private falls = 0;
  private again = -Infinity;
  private bold = -Infinity;
  /** The least that has been too much for more pictures than are enough, be it for the card or for the rest of the computer. */
  private burden = Infinity;

  constructor(
    public card = new Card(),
    private choice: Choice = 'auto',
  ) {
    this.steps = ladder(choice, this.page);
  }

  /** How it is drawn at the moment. */
  get step(): Step {
    return this.steps[this.at];
  }

  /** Milliseconds from one picture to the next, if none comes late. */
  get interval(): number {
    const { busy, every, tick } = this;
    if (this.lastTick < this.lively && !this.resting && every === this.fewest && busy !== null && busy < SWIFT * tick) return tick;
    return (this.resting ? Math.max(this.every, this.enoughFor(30)) : this.every) * this.tick;
  }

  /** Say how large the page is, how many pixels the screen has to each of its own, and when that is. */
  fit(width: number, height: number, screen: number, now = Infinity): void {
    const { page, pulled } = this;
    if (width === page.width && height === page.height && screen === page.screen) return;
    if (width !== pulled.width || height !== pulled.height) this.pulled = { width, height, since: now };
    if (screen === page.screen && isNear(width, page.width) && isNear(height, page.height) && now - this.pulled.since < SETTLED) return;
    this.page = { width, height, screen };
    this.anew();
  }

  /** Leave it to the computer, or not. */
  choose(choice: Choice): void {
    this.choice = choice;
    this.anew();
  }

  /** The card was busy for so many milliseconds with a picture. */
  took(time: number): void {
    this.times.push(time);
  }

  /** There were so many triangles in the last picture that will be in the next one as well. */
  weigh(triangles: number): void {
    this.triangles = triangles / 1e6 / shareOf(this.step);
    // when a great deal more has come on to the table than this computer is good for, it need not come to a standstill first
    const { knows } = this.card;
    const most = knows !== 'all' ? SAVING * HOPELESS : this.isNew ? TIGHT : HOPELESS;
    if (this.needs(this.step) <= most * this.time) return;
    const coarser = this.best(knows === 'all' ? 1 : SAVING);
    // where there is none, it goes on being watched: the card may only have been kept from its work
    if (coarser > this.at) this.start(coarser);
  }

  /** There is something else on the table altogether. */
  renew(): void {
    this.isNew = this.excused = true;
    this.again = -Infinity;
    this.start(this.at);
  }

  /** Something has been done for this picture that others do not need, like making models. However long it takes, that is no measure. */
  excuse(): void {
    this.excused = true;
  }

  /** The screen was ready for something new at this time. Is it to be the next picture? If nothing has moved for a while, it does not `follow` the last one. */
  due(now: number, follows: boolean): boolean {
    const telling = follows && !this.excused && now >= this.until;
    if (follows && !this.excused) this.listen(now - this.lastTick);
    this.lastTick = now;
    const gap = now - this.lastPicture;
    if (gap < this.interval - this.tick / 2) return false;
    this.lastPicture = now;
    if (this.excused) this.until = now + AFTERWARDS;
    else if (this.isNew) this.begin();
    this.excused = false;
    if (now < this.until || this.resting) this.times = [];
    // while the window is hidden, nothing is drawn at all
    if (!telling || this.resting || gap > LONG) return true;
    this.gaps.push(gap);
    const spell = sum(this.gaps);
    if (spell >= (this.gaps.length < FEW ? LONG : SPELL)) this.judge(now);
    return true;
  }

  /** Find out how often the screen can show something new. It may often be kept from it, so the shortest times tell. */
  private listen(gap: number): void {
    if (gap < 2 || gap > 100 || this.ticks.push(gap) < 30) return;
    const ticks = this.ticks.sort((a, b) => a - b);
    const tick = middle(ticks.filter((tick) => tick < 1.2 * ticks[2]));
    const areAlike = ticks[ticks.length - 4] < 1.1 * ticks[2];
    this.ticks = [];
    if (tick > 0.99 * this.tick && !(areAlike && this.isAnother(tick))) return;
    // on a slower one there are to be as many pictures as before
    if (tick > this.tick) this.every = Math.max(Math.round((this.every * this.tick) / tick), 1);
    this.tick = tick;
    this.start(this.at);
  }

  /** Pictures that have to wait come so many refreshes later, and no part of one. If the times between them are something else, and all alike, it is another screen that the window has been moved to, with the usual sixty refreshes a second or more. */
  private isAnother(gap: number): boolean {
    const refreshes = gap / this.tick;
    return gap < 1.03 * SIXTIETH && refreshes > 1.1 && Math.abs(refreshes - Math.round(refreshes)) > 0.1;
  }

  /** All of the new layout is there. If it is known by now how finely it can be drawn, that is the time for it, as everything looks different anyway. */
  private begin(): void {
    this.isNew = false;
    const finer = this.best(this.sure);
    if (finer < this.at) this.start(finer);
    else if (this.card.knows === 'all' && this.needs(this.step) > TIGHT * this.time) this.start(this.best());
    if (this.load < MUCH * this.burden) this.every = this.fewest;
  }

  private judge(now: number): void {
    const { gaps, times, every, tick } = this;
    const spell = sum(gaps);
    const usual = middle(gaps);
    const mean = spell / gaps.length;
    // which part of its time a picture was late, but not more than all of it: what takes very long has other reasons
    const late = sum(gaps.map((gap) => Math.min(gap / (every * tick), 2) - 1)) / gaps.length;
    // whatever the card says, it cannot need longer for a picture than it takes from one to the next
    const time = times.length ? Math.min(middle(times), mean) : null;
    this.busy = time;
    this.gaps = [];
    this.times = [];
    this.calm = late < 0.1 ? this.calm + spell : 0;
    this.missed = Math.max(this.missed + (late - SPARE) * spell, 0);
    // a card that could do more if it had to is never late, or only for a moment
    const isFull = late > SPARE && (time === null || time > Math.max(FULL * every * tick, HALF * mean));
    const isAllItCan = isFull && this.wasFull;
    this.wasFull = isFull;
    const isMore = every < this.enough;
    const isTooMuch = this.missed > TOO_MUCH && (isAllItCan || !isFull || isMore);
    if (isTooMuch) {
      this.calm = this.missed = 0;
      // a screen that is to save power may have a slower pace than the usual sixty times a second, but it is an even one
      if (spell < 1.03 * usual * gaps.length && (time ?? 0) < 0.9 * usual) {
        if (tick > 16 && usual < SLOWEST * every) {
          this.tick = usual / every;
          return;
        }
        // another one will be noticed in a moment
        if (this.isAnother(usual)) return;
      }
    }
    const { card } = this;
    if (isAllItCan && !isMore) card.saw(this.work(this.step), time ?? mean, every * tick);
    else if (!isFull) card.saw(this.work(this.step), time ?? mean);
    // what has been learnt another time holds for a while, but if something has only kept the card from its work, that may be over sooner
    if (this.bold < 0) this.bold = card.knows === 'all' ? now + REST : now;
    if (card.isBetter && now > this.fallen + this.rest(true)) {
      card.relent();
      this.again = this.bold = now;
    }
    // it is not always the card that keeps a picture waiting, and then coarser ones would not come any sooner
    if (isTooMuch && isMore) {
      this.burden = Math.min(this.burden, this.load);
      this.every++;
      this.start(this.at);
    } else if (isTooMuch && isFull) this.less(now);
    else if (this.calm >= CALM && this.missed === 0) this.more(now);
  }

  /** Too much: the next step down that will do, or if there is none, fewer pictures. */
  private less(now: number): void {
    const { at, every } = this;
    if (at < this.steps.length - 1) this.start(Math.max(this.best(), at + 1));
    else {
      this.every = Math.min(Math.max(every + 1, Math.ceil(this.needs(this.step) / this.tick)), Math.max(RAREST, 2 * this.enough));
      this.start(at);
    }
    // where nothing is left that could be done about it, it is no other fall, however long it lasts
    if (this.at === at && this.every === every) return;
    this.falls = now - this.fallen < FORGOTTEN ? this.falls + 1 : 0;
    this.fallen = now;
    this.again = this.bold = now + this.rest(this.card.isHeldUp);
  }

  /** So many milliseconds nothing is tried again. */
  private rest(isShort: boolean): number {
    return Math.min((isShort ? SHORT_REST : REST) * 2 ** this.falls, LONGEST_REST);
  }

  /** There may be time to spare. */
  private more(now: number): void {
    if (now < this.again) return;
    const most = now < this.bold ? this.sure : HOPELESS;
    if (this.every > this.enough) {
      if (this.needs(this.step) > most * (this.every - 1) * this.tick) return;
      this.every--;
      return this.start(this.at);
    }
    const finer = this.best(this.sure);
    if (finer < this.at) this.start(finer);
    else if (this.best(most) < this.at) this.start(this.at - 1);
  }

  /** Go on from one of the steps, and judge afresh. */
  private start(at: number): void {
    const { rate } = this.step;
    this.at = at;
    this.every = this.step.rate === rate ? Math.max(this.every, this.fewest) : this.enough;
    [this.gaps, this.times, this.calm, this.missed, this.wasFull] = [[], [], 0, 0, false];
  }

  /** Begin again with other steps, as if nothing had been tried yet. */
  private anew(): void {
    this.steps = ladder(this.choice, this.page);
    this.at = this.best(this.card.knows === 'least' ? SAVING : 1);
    this.every = this.fewest;
    this.start(this.at);
    this.again = -Infinity;
    this.burden = Infinity;
  }

  /** At every how many of its refreshes the screen still gets so many pictures a second. */
  private enoughFor(rate: number): number {
    return Math.max(1, Math.floor(SECOND / rate / this.tick));
  }

  private get enough(): number {
    return this.enoughFor(this.step.rate);
  }

  /** Sixty pictures a second, also on a screen that could show twice as many: unless somebody moves the view nobody sees the difference, but the computer gets hot. */
  private get fewest(): number {
    return this.enough;
  }

  /** The time there is for a picture of one of the steps, and of the one it is at. */
  private room({ rate }: Step): number {
    return this.enoughFor(rate) * this.tick;
  }

  private get time(): number {
    return this.room(this.step);
  }

  /** This part of it may be needed for something finer. What the card has done before is the least it can do. */
  private get sure(): number {
    return this.card.knows === 'all' ? LOOSE : 1;
  }

  private needs(step: Step): number {
    return this.card.needs(this.work(step));
  }

  /** How much there is in a picture, as a number to compare with others. */
  private get load(): number {
    const { pixels, triangles } = this.work(this.step);
    return pixels + 3 * triangles;
  }

  /** What one of the steps asks of the card. */
  private work(step: Step): Work {
    const { width, height } = this.page;
    return { pixels: (width * height * step.fineness ** 2) / 1e6, triangles: this.triangles * shareOf(step) };
  }

  /** The finest step that does not need more than there is time for, or no more than so many times that, and if there is none, the coarsest. */
  private best(times = 1): number {
    const at = this.steps.findIndex((step) => this.needs(step) <= times * this.room(step));
    return at < 0 ? this.steps.length - 1 : at;
  }
}
