import { type State, useStore } from '../app/store';
import { t } from '../lang';
import { endFilm, startFilm, useFilm } from '../scene/film';
import { saveBlob } from './saveAs';

const two = (n: number): string => String(n).padStart(2, '0');

/** Begin a film of the table, or end the one that is being made and save it. */
export function film({ mode, setMode, notify }: State = useStore.getState()): void {
  if (useFilm.getState().since !== null) return endFilm();
  const canvas = document.querySelector<HTMLCanvasElement>('.scene canvas');
  // the marks for laying track are drawn on the table itself, and nobody wants them in a film
  if (mode === 'build') setMode('run');
  const began = new Date();
  const begun =
    !!canvas &&
    startFilm(canvas, (made, ending) => {
      if (!made) return notify(t('没录成，什么都没存下来'));
      const day = `${began.getFullYear()}-${two(began.getMonth() + 1)}-${two(began.getDate())}`;
      saveBlob(`${t('火车沙盘')} ${day} ${two(began.getHours())}${two(began.getMinutes())}${two(began.getSeconds())}.${ending}`, made);
      notify(t('录好了，存成了一个视频文件'), true);
    });
  if (!begun) notify(t('这个浏览器录不了像，换 Chrome 或 Edge 试试'));
}
