import { useOwn } from '../../app/own/known';
import { useStore } from '../../app/store';
import { editionOf } from '../../core/own/model';
import { t } from '../../lang';
import { Portrait } from '../shed/Portrait';
import { Tools } from './Tools';

/** The trains that somebody has brought along, in the shed: a click takes one as it does with any other. */
export function OwnTrains({ current, onPick }: { current: string | null; onPick(id: string): void }) {
  const all = useOwn((s) => s.all);
  return (
    <div className="cards own-cards">
      <button className="card" onClick={() => useStore.getState().toggleDrawer('own', useStore.getState().adding)}>
        <span className="portrait front add-own">＋</span>
        <span className="card-name">{t('放进自己的模型')}</span>
        <span className="card-line">{t('也可以把文件拖到窗口里')}</span>
      </button>
      {all.map(({ words }) => {
        const { id, what, name, train } = words;
        if (what !== 'train') return null;
        return (
          <article key={id} className="card kept" data-on-table={id === current || undefined}>
            <button className="card-open" onClick={() => onPick(id)} title={name}>
              <Portrait type={id} livery={editionOf(words)} view="front" />
              <span className="card-name">{name}</span>
            </button>
            <span className="card-line">
              {t('{speed} km/h', { speed: train!.top })} · 1:{train!.scale}
            </span>
            <Tools id={id} />
          </article>
        );
      })}
    </div>
  );
}
