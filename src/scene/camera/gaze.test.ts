import { describe, expect, it, vi } from 'vitest';
import { Gaze, ROUND } from './gaze';

const DEG = Math.PI / 180;

/** What the page tells about a mouse at that spot, with its button down or not. */
const mouse = (type: string, clientX: number, clientY: number, buttons = 1): Event => Object.assign(new Event(type), { pointerId: 1, clientX, clientY, buttons });

/** Somebody at a window 900 pixels high, and what their mouse does. */
function atWindow() {
  const page = Object.assign(new EventTarget(), { clientHeight: 900, setPointerCapture: vi.fn() });
  const gaze = new Gaze();
  const moved = vi.fn();
  const leave = gaze.listen(page as unknown as HTMLElement, moved);
  const press = (x = 800, y = 400): void => void page.dispatchEvent(mouse('pointerdown', x, y));
  const go = (x: number, y = 400): void => void page.dispatchEvent(mouse('pointermove', x, y));
  const letGo = (x = 0, y = 400): void => void page.dispatchEvent(mouse('pointerup', x, y, 0));
  return { page, gaze, moved, leave, press, go, letGo };
}

/** Lets it come to rest, and tells how long that has taken in seconds. */
function settle(gaze: Gaze): number {
  for (let frame = 1; frame < 600; frame++) if (!gaze.step(1 / 60, false)) return frame / 60;
  throw new Error('it never comes to rest');
}

describe('the head of somebody in the cab', () => {
  it('turns the other way from the one that the picture is drawn, and stays there', () => {
    const { gaze, press, go, letGo } = atWindow();
    press();
    go(400);
    letGo(400);
    expect(settle(gaze)).toBeLessThan(1);
    expect(gaze.now.right).toBeCloseTo((400 / 900) * 2.8, 6);
    expect(gaze.now.up).toBe(0);
    expect(gaze.step(1, false)).toBe(false);
    press(400);
    go(800, 500);
    letGo();
    settle(gaze);
    expect(gaze.now.right).toBe(0);
    expect(gaze.now.up).toBeCloseTo((100 / 900) * 2.8, 6);
  });

  it('turns to the side with one sweep of the hand, and as far as back along the train with two', () => {
    const { gaze, press, go, letGo } = atWindow();
    press(1100);
    go(600);
    letGo();
    settle(gaze);
    expect(gaze.now.right / DEG).toBeGreaterThan(80);
    press(1100);
    go(200);
    letGo();
    settle(gaze);
    expect(gaze.now.right).toBe(ROUND);
    expect(ROUND / DEG).toBeLessThan(165);
  });

  it('looks straight ahead if it is let go near to that, but not while somebody still draws or steers', () => {
    const { gaze, press, go, letGo } = atWindow();
    press();
    go(790);
    expect(settle(gaze)).toBeLessThan(0.5);
    expect(gaze.now.right).toBeGreaterThan(0.02);
    letGo();
    settle(gaze);
    expect(gaze.now.right).toBe(0);
    for (let i = 0; i < 30; i++) {
      gaze.turn(0.001, 0);
      gaze.step(1 / 60, true);
    }
    expect(gaze.now.right).toBeGreaterThan(0.015);
  });

  it('goes back to the front after two clicks, softly and from wherever it was', () => {
    const { page, gaze, moved, press, go, letGo } = atWindow();
    press();
    go(0, 500);
    letGo();
    settle(gaze);
    const from = gaze.now.right;
    press(800);
    letGo();
    moved.mockClear();
    page.dispatchEvent(mouse('dblclick', 800, 400, 0));
    expect(moved).toHaveBeenCalledTimes(1);
    gaze.step(1 / 60, false);
    expect(gaze.now.right).toBeGreaterThan(from * 0.9);
    expect(settle(gaze)).toBeLessThan(1.5);
    expect(gaze.now).toEqual({ right: 0, up: 0 });
  });

  it('takes it for no two clicks if the picture is drawn on again and again', () => {
    const { page, gaze, press, go, letGo } = atWindow();
    for (let i = 0; i < 2; i++) {
      press();
      go(600);
      letGo();
    }
    page.dispatchEvent(mouse('dblclick', 600, 400, 0));
    settle(gaze);
    expect(gaze.now.right).toBeCloseTo((400 / 900) * 2.8, 6);
  });

  it('is let go if the button comes up where nobody hears of it', () => {
    const { page, gaze, press, go } = atWindow();
    press();
    go(600);
    page.dispatchEvent(mouse('pointermove', 300, 400, 0));
    go(100);
    settle(gaze);
    expect(gaze.now.right).toBeCloseTo((200 / 900) * 2.8, 6);
  });

  it('has what was on the right on the left at the other end of the train', () => {
    const { gaze } = atWindow();
    gaze.turn(1.2, 0.3);
    settle(gaze);
    gaze.mirror();
    expect(gaze.step(1 / 60, false)).toBe(false);
    expect(gaze.now).toEqual({ right: -1.2, up: 0.3 });
  });

  it('starts anew for whoever sits down next, and hears nothing of them after that', () => {
    const { page, gaze, moved, leave, press, go } = atWindow();
    press();
    go(300);
    settle(gaze);
    leave();
    moved.mockClear();
    const again = gaze.listen(page as unknown as HTMLElement, moved);
    expect(gaze.now).toEqual({ right: 0, up: 0 });
    go(100);
    expect(gaze.step(1 / 60, false)).toBe(false);
    again();
    press();
    go(200);
    expect(moved).not.toHaveBeenCalled();
  });
});
