import { useState } from 'react';
import { fileOf, forgetModel } from '../../app/own';
import { broughtBy } from '../../app/own/known';
import { useStore } from '../../app/store';
import { t } from '../../lang';
import { saveAs } from '../saveAs';
import { beginChanging } from './atWork';

/** What can be done with a model that is there: write something else on its card, send it to somebody, or throw it away. */
export function Tools({ id }: { id: string }) {
  // what is thrown away does not come back, so it takes a second click
  const [sure, setSure] = useState(false);
  const { toggleDrawer, pickScenery } = useStore.getState();
  const change = (): void => {
    const words = broughtBy(id)?.words;
    if (!words) return;
    beginChanging(words);
    toggleDrawer('own', useStore.getState().adding);
  };
  const send = async (): Promise<void> => {
    const file = await fileOf(id);
    if (file) saveAs(file.name, 'application/octet-stream', file.bytes);
  };
  const forget = (): void => {
    setSure(false);
    // whoever has it in hand puts it back first
    const { tool } = useStore.getState();
    if (tool.type === 'scenery' && tool.kind === id) pickScenery({ kind: id });
    void forgetModel(id);
  };
  if (sure) {
    return (
      <span className="card-tools">
        <span>{t('删了就找不回来：')}</span>
        <button className="btn danger" onClick={forget}>
          {t('删掉')}
        </button>
        <button className="btn small" onClick={() => setSure(false)}>
          {t('留着|不删了')}
        </button>
      </span>
    );
  }
  return (
    <span className="card-tools">
      <button className="btn small" onClick={change} title={t('改名字、说明和跑法')}>
        {t('修改')}
      </button>
      <button className="btn small" onClick={() => void send()} title={t('存成文件，可以发给别人')}>
        {t('导出')}
      </button>
      <button className="btn small" onClick={() => setSure(true)}>
        {t('删除')}
      </button>
    </span>
  );
}
