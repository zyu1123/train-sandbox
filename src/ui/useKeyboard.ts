import { useEffect } from 'react';
import { SEATS, chosenTrain, useStore } from '../app/store';
import { t } from '../lang';
import { useSettings } from '../sound';
import { honk } from './horn';

const THROTTLE_STEP = 0.05;

/** A key by what is printed on it, or by where it lies if that is no letter of ours, as on a keyboard set to kana. */
const keyOf = ({ key, code }: KeyboardEvent): string => (key.length === 1 && key > '~' && code.startsWith('Key') ? code.slice(3).toLowerCase() : key);

/** Keyboard shortcuts for the whole app. */
export function useKeyboard(): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      const s = useStore.getState();
      // somebody is writing
      if (e.target instanceof HTMLInputElement && e.target.type === 'text') return;

      if (e.metaKey || e.ctrlKey) {
        const key = keyOf(e).toLowerCase();
        if (key !== 'z' && key !== 'y' && key !== 's' && key !== 'a') return;
        e.preventDefault();
        // nobody works on the table without seeing what they do
        if (s.admiring) return;
        if (key === 's') s.keep();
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
        case 'v':
        case 'V':
          s.setSeat(SEATS[(SEATS.indexOf(s.seat) + 1) % SEATS.length]);
          break;
        case 'g':
        case 'G':
          if (!e.repeat) s.admire(!s.admiring);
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
        // with a piece of track in hand the arrows lay it uphill or downhill, and otherwise they drive
        case 'ArrowUp':
          if (s.mode === 'build' && s.tool.type === 'place') s.setSlope(Math.min(s.tool.slope + 1, 1) as -1 | 0 | 1);
          else s.setThrottle((chosenTrain(s)?.throttle ?? 0) + THROTTLE_STEP);
          break;
        case 'ArrowDown':
          if (s.mode === 'build' && s.tool.type === 'place') s.setSlope(Math.max(s.tool.slope - 1, -1) as -1 | 0 | 1);
          else s.setThrottle((chosenTrain(s)?.throttle ?? 0) - THROTTLE_STEP);
          break;
        case ' ':
          if (e.shiftKey) s.stopAll();
          else s.setThrottle(0);
          break;
        default:
          // the trains go by their numbers
          if (!/^[1-9]$/.test(e.key)) return;
          s.chooseTrain(Number(e.key));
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
