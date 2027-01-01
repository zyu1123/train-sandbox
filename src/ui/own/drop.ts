import { ENDING, takeModels } from '../../app/own';
import { useStore } from '../../app/store';
import type { OwnWords } from '../../core/own/model';
import { t } from '../../lang';
import { ENDINGS, PARTS } from '../../scene/own/read';
import { unpacked } from '../archive';
import { takeIn } from '../layouts/files';
import { openAtOwn } from '../parts/kept';
import { bringFiles, useBench } from './atWork';

/** What becomes of files that somebody has chosen, or let go of over the window. */

const [RAW, LAYOUT] = [ENDINGS.map((ending) => `.${ending}`), ['.json']];
/** What the names of all the files end with that can be used here, and of what holds them. */
export const USEFUL = [...PARTS.map((ending) => `.${ending}`), ENDING, ...LAYOUT, '.zip'];

const endsWith = (name: string, endings: readonly string[]): boolean => endings.some((ending) => name.toLowerCase().endsWith(ending));
export const isUseful = (name: string): boolean => endsWith(name, USEFUL);

/** Show somebody the model that they have just made or been sent: a train in the shed, and a thing in the parts box. */
export function showOwn(what: OwnWords['what']): void {
  const { adding, drawer, mode, setMode, toggleDrawer } = useStore.getState();
  if (what === 'train') {
    if (drawer !== 'shed') toggleDrawer('shed', adding);
    return;
  }
  openAtOwn();
  if (drawer) toggleDrawer(drawer, adding);
  if (mode !== 'build') setMode('build');
}

/** Models as other programs write them go to whoever makes something of them, those that have been made here to the others of their kind, and anything else is a layout. */
export async function takeFiles(given: readonly File[], what?: OwnWords['what']): Promise<void> {
  const { admiring, admire, drawer, notify, toggleDrawer } = useStore.getState();
  if (admiring) admire(false);
  const files = await unpacked(given, isUseful);
  if (!files) return notify(t('压缩包打不开：先解压，再把里面的文件一起放进来'));
  if (!files.length) return notify(t('里面没有布局，也没有能读的模型'));
  const [made, layouts] = [[ENDING], LAYOUT].map((endings) => files.filter(({ name }) => endsWith(name, endings)));
  if (made.length) {
    const last = await takeModels(made);
    // a layout has come together with the models that stand on it
    if (layouts.length) return takeIn(layouts);
    if (!last) return;
    useBench.setState({ fresh: last.id });
    showOwn(last.what);
  } else if (files.some(({ name }) => endsWith(name, RAW))) {
    if (drawer !== 'own') toggleDrawer('own');
    await bringFiles(files, what);
  } else await takeIn(files);
}
