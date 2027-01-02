import { useEffect } from 'react';
import { useAir } from '../app/air';
import { chosenTrain, seatsIn, useStore } from '../app/store';
import { nextGradient } from '../core/gradient';
import { clamp } from '../core/math';
import { t } from '../lang';
import { useSettings } from '../sound';
import { film } from './film';
import { honk, whistleOff } from './horn';

const THROTTLE_STEP = 0.05;

/** A key by what is printed on it, or by where it lies if that is no letter of ours, as on a keyboard set to kana. */
const keyOf = ({ key, code }: KeyboardEvent): string => (key.length === 1 && key > '~' && code.startsWith('Key') ? code.slice(3).toLowerCase() : key);

/** The keys of the trains, by their numbers: those above the letters from left to right. */
export const TRAIN_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='] as const;
/** The number of the train that a key is for, or 0. What is on the last two of them differs from keyboard to keyboard, but not where they lie. */
const trainOf = ({ key, code }: KeyboardEvent): number => {
  const label = code === 'Minus' ? '-' : code === 'Equal' ? '=' : key;
  return (TRAIN_KEYS as readonly string[]).indexOf(label) + 1;
};

/** Keyboard shortcuts for the whole app. */
export function useKeyboard(): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const s = useStore.getState();
      // somebody is writing, or looks for something in a list by its first letters
      if ((e.target instanceof HTMLInputElement && e.target.type === 'text') || e.target instanceof HTMLTextAreaElement || (e.target instanceof HTMLSelectElement && e.key !== 'Escape')) return;

      if (e.metaKey || e.ctrlKey) {
        const key = keyOf(e).toLowerCase();
        if (key !== 'z' && key !== 'y' && key !== 's' && key !== 'a' && key !== 'd') return;
        e.preventDefault();
        // nobody works on the table without seeing what they do
        if (s.admiring) return;
        if (key === 's') s.keep();
        else if (key === 'd') s.copy();
        else if (key === 'a') s.tool.type !== 'all' && s.takeAll();
        else if (e.shiftKey || key === 'y') s.redo();
        else s.undo();
        return;
      }
      if (e.altKey) return;

      // Space and Enter belong to whichever button has the focus.
      const onControl = e.target instanceof HTMLElement && e.target.closest('button, input, select, textarea');
      if (onControl && (e.key === ' ' || e.key === 'Enter')) return;
      // and the arrows to a slider, or to whoever moves everything on the table
      if ((e.target instanceof HTMLInputElement || s.tool.type === 'all') && /^(Arrow|Page|Home|End)/.test(e.key)) return;

      switch (keyOf(e)) {
        case 'Escape':
          s.cancel();
          break;
        case 'Enter':
          if (s.tool.type !== 'scenery' || !s.tool.begun) return;
          s.endRoad();
          break;
        case 'r':
        case 'R':
          s.turn(e.shiftKey ? -1 : 1);
          break;
        case 'f':
        case 'F':
          s.flip();
          break;
        case 't':
        case 'T':
          s.makeFit();
          break;
        case 'b':
        case 'B':
          if (!s.admiring && !e.repeat) s.takeArea();
          break;
        case 'v':
        case 'V':
          s.setSeat(seatsIn(s)[(seatsIn(s).indexOf(s.seat) + 1) % seatsIn(s).length]);
          break;
        case 'g':
        case 'G':
          if (!e.repeat) s.admire(!s.admiring);
          break;
        case 'x':
        case 'X':
          if (!e.repeat) s.shunt(!s.shunting);
          break;
        case 'c':
        case 'C':
          if (!e.repeat) whistleOff();
          break;
        case 'n':
        case 'N':
          if (!e.repeat) useAir.getState().set({ hour: useAir.getState().hour === 'night' ? 'day' : 'night', flows: false });
          break;
        case 'p':
        case 'P':
          if (!e.repeat) film();
          break;
        case 'h':
        case 'H':
          if (!e.repeat) honk(true);
          break;
        case 'm':
        case 'M':
          useSettings.getState().toggle();
          s.notify(useSettings.getState().on ? t('声音打开了') : t('静音了，再按一次 M 打开'), true);
          break;
        case 'Delete':
        case 'Backspace':
          s.deleteSelected();
          break;
        // with a piece of track in hand the arrows lay it uphill or downhill, and with Shift steeper or gentler. Otherwise they drive
        case 'ArrowUp':
        case 'ArrowDown': {
          const way = e.key === 'ArrowUp' ? 1 : -1;
          if (s.mode !== 'build' || s.tool.type !== 'place') s.setThrottle((chosenTrain(s)?.throttle ?? 0) + way * THROTTLE_STEP);
          else if (e.shiftKey) s.setGradient(nextGradient(s.gradient, way));
          else s.setSlope(clamp(s.tool.slope + way, -1, 1) as -1 | 0 | 1);
          break;
        }
        case ' ':
          if (e.shiftKey) s.stopAll();
          else s.setThrottle(0);
          break;
        default: {
          const train = trainOf(e);
          if (!train) return;
          s.chooseTrain(train);
        }
      }
      e.preventDefault();
    };
    // The horn sounds for as long as its key is held, or the page has the keyboard.
    const offKey = (e: KeyboardEvent): void => {
      if (keyOf(e).toLowerCase() === 'h') honk(false);
    };
    const away = (): void => honk(false);
    // A button clicked with the mouse must not keep the keyboard, or the next
    // Space would press that button again instead of stopping the train.
    // Keyboard-made clicks report a click count of zero and are left alone.
    const releaseFocus = (e: MouseEvent): void => {
      const focused = document.activeElement;
      if (e.detail > 0 && focused instanceof HTMLElement && focused.closest('button')) focused.blur();
    };

    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', offKey);
    window.addEventListener('blur', away);
    window.addEventListener('click', releaseFocus);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', offKey);
      window.removeEventListener('blur', away);
      window.removeEventListener('click', releaseFocus);
    };
  }, []);
}
