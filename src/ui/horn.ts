import { useStore } from '../app/store';
import { t } from '../lang';
import { blow } from '../sound';

/** Sound the horn of the chosen train for as long as `on`. Whoever has turned the sound off is told why there is nothing to hear. */
export function honk(on: boolean): void {
  const { chosen, notify } = useStore.getState();
  if (chosen === null && on) return;
  if (!blow(on) && on) notify(t('声音关着，听不见鸣笛：按 M 打开'));
}
