/** Seconds after which nothing is left of a sound that has been turned down. */
const FADED = 1;

/**
 * Lets a sound go on its way, or not. What goes nowhere is not worked out at
 * all, and of everything that there could be heard of a train there is hardly
 * ever more than a half. Nor may anything be turned on the way to a valve that
 * is shut: all that would be kept until somebody listens again.
 */
export class Valve {
  private isOpen = false;
  private last = -Infinity;

  constructor(
    private readonly from: AudioNode,
    private readonly to: AudioNode,
  ) {}

  /** Say again and again whether there is anything to hear. When there is no more, it has time to die away. Returns whether anything still gets through. */
  let(sounds: boolean, now: number): boolean {
    if (sounds) {
      this.last = now;
      if (!this.isOpen) this.from.connect(this.to);
      this.isOpen = true;
    } else if (this.isOpen && now - this.last > FADED) this.shut();
    return this.isOpen;
  }

  shut(): void {
    if (this.isOpen) this.from.disconnect(this.to);
    this.isOpen = false;
  }
}
