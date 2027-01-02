import { fetchModel, useOwn } from '../../app/own/known';
import { useStore } from '../../app/store';
import { type OwnWords, editionOf } from '../../core/own/model';
import { t } from '../../lang';
import { useSceneryPortrait } from '../../scene/portraits/scenery';
import { pulling } from '../parts/pulling';
import { Tools } from './Tools';

function Thing({ words }: { words: OwnWords }) {
  const { id: kind, name, about } = words;
  const picture = useSceneryPortrait(kind, editionOf(words));
  const held = useStore(({ tool }) => tool.type === 'scenery' && tool.kind === kind);
  return (
    // whoever has the mouse over it may be about to take it, so it is read by then
    <button className="stamp" aria-pressed={held} onPointerEnter={() => void fetchModel(kind)} {...pulling(held, () => useStore.getState().pickScenery({ kind }))} title={about ? t('{name}：{about}', { name, about }) : name}>
      <span className="stamp-picture">{picture && <img src={picture} alt="" draggable={false} />}</span>
      <span className="stamp-name">{name}</span>
    </button>
  );
}

/** The things that somebody has brought along to stand on the table, on a shelf of their own in the parts box. */
export function OwnThings() {
  const all = useOwn((s) => s.all);
  const held = useStore(({ tool }) => (tool.type === 'scenery' && all.some(({ words }) => words.id === tool.kind) ? tool.kind : null));
  return (
    <>
      {held && <Tools key={held} id={held} />}
      <div className="parts-list stamps">
        <button className="stamp" onClick={() => useStore.getState().toggleDrawer('own')} title={t('把自己做的房子、车、树放进来，摆到桌上')}>
          <span className="stamp-picture add-own">＋</span>
          <span className="stamp-name">{t('放进模型')}</span>
        </button>
        {all.map(({ words }) => words.what === 'thing' && <Thing key={words.id} words={words} />)}
      </div>
    </>
  );
}
