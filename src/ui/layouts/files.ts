import { useStore } from '../../app/store';
import type { Kept } from '../../app/store/kept';
import { serializeFile } from '../../core/save';
import { t } from '../../lang';
import { saveAs } from '../saveAs';

/** Layouts as files, to send to somebody or to take to another computer. */

/** No layout is as large as this, whatever is on the table. */
const TOO_LARGE = 20_000_000;

export const sendOut = ({ name, time, data }: Kept): void => saveAs(`${t('火车沙盘')}-${name}.json`, 'application/json', serializeFile({ name, time, data }));

/** Read files that somebody has picked, or dropped on the table. */
export async function takeIn(files: Iterable<File>): Promise<void> {
  const texts = await Promise.all(
    [...files].map(async (file) => ({ name: file.name, text: file.size > TOO_LARGE ? '' : await file.text().catch(() => '') })),
  );
  useStore.getState().bringIn(texts);
}
