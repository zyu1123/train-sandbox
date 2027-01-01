import { filesOf } from '../../app/own';
import { ownOn } from '../../app/own/known';
import { useStore } from '../../app/store';
import type { Kept } from '../../app/store/kept';
import { fileNameOf, serializeFile } from '../../core/save';
import { t } from '../../lang';
import { packed } from '../archive';
import { saveAs } from '../saveAs';

/** Layouts as files, to send to somebody or to take to another computer. */

/** No layout is as large as this, whatever is on the table. */
const TOO_LARGE = 20_000_000;

/** Hand one out as a file. If models of one's own stand on it, they are in there with it. */
export async function sendOut({ name, time, data }: Kept): Promise<void> {
  const [title, text] = [`${t('火车沙盘')}-${name}`, serializeFile({ name, time, data })];
  const { trains, things } = ownOn(data);
  const models = await filesOf([...trains, ...things]);
  const n = Object.keys(models).length;
  if (!n) return saveAs(`${title}.json`, 'application/json', text);
  saveAs(`${title}.zip`, 'application/zip', await packed({ [fileNameOf(`${title}.json`)]: new TextEncoder().encode(text), ...models }));
  useStore.getState().notify(t('这张布局用了 {n} 个自己的模型，一起装进了压缩包。对方不用解压，拖进窗口就行', { n }), true);
}

/** Read files that somebody has picked, or dropped on the table. */
export async function takeIn(files: Iterable<File>): Promise<void> {
  const texts = await Promise.all(
    [...files].map(async (file) => ({ name: file.name, text: file.size > TOO_LARGE ? '' : await file.text().catch(() => '') })),
  );
  useStore.getState().bringIn(texts);
}
