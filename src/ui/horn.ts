import { chosenTrain, useStore } from '../app/store';
import { t } from '../lang';
import { driveOf, trainType } from '../data/trains';
import { blow, conduct } from '../sound';

/** Sound the horn of the chosen train for as long as `on`. Whoever has turned the sound off is told why there is nothing to hear. */
export function honk(on: boolean): void {
  const { chosen, notify } = useStore.getState();
  if (chosen === null && on) return;
  if (!blow(on) && on) notify(t('声音关着，听不见鸣笛：按 M 打开'));
}

/** Whether the chosen train has a conductor who blows a whistle, as those with a steam engine do. */
export const isConducted = (type: string): boolean => !!driveOf(trainType(type)).steam;

/** Have him blow it. */
export function whistleOff(): void {
  const s = useStore.getState();
  const train = chosenTrain(s);
  if (!train || !isConducted(train.spec.type)) return;
  if (!conduct()) s.notify(t('声音关着，听不见哨声：按 M 打开'));
}
