import { version } from '../../package.json';
import { type Seat, useStore } from '../app/store';
import { isBare } from '../core/layout';
import { t } from '../lang';
import { Filming } from './Filming';
import { Hour } from './Hour';
import { Settings } from './Settings';
import { Sound } from './Sound';
import { Weather } from './Weather';

/** The icon of the application, small: a piece of track on a sheet of old paper with stains of colour. */
function Logo() {
  return (
    <svg className="logo" viewBox="0 0 26 26" aria-hidden>
      <rect className="sheet" x="1" y="1" width="24" height="24" rx="6" />
      <path className="green" d="M1 11C4 11 3 7 7 6.5 10 6 9 3 13 1H7A6 6 0 0 0 1 7zM25 16C21 16 23 20 19 20.5 16 21 16 24 12 25H19A6 6 0 0 0 25 19z" />
      <path className="ochre" d="M25 7C22.5 7 24 10 21 11 19 12 21 15 25 14zM1 15C4 14 6 17 4 19 3 21 5 24 6 24.9A6 6 0 0 1 1 19z" />
      <rect className="rim" x="1" y="1" width="24" height="24" rx="6" />
      <path className="sleepers" d="M4.5 5.5h17v3h-17zM4.5 11.5h17v3h-17zM4.5 17.5h17v3h-17z" />
      <path className="rails" d="M7.5 3.5h2v19h-2zM16.5 3.5h2v19h-2z" />
    </svg>
  );
}

/** The keys for undoing, redoing, taking all of it in hand and putting the table away, as the keyboard has them. */
const [UNDO, REDO, ALL, KEEP] = /mac/i.test(navigator.platform) ? ['⌘Z', '⇧⌘Z', '⌘A', '⌘S'] : ['Ctrl+Z', 'Ctrl+Y', 'Ctrl+A', 'Ctrl+S'];

/** The places on the train to watch from: those that every train has. For the others see `Aboard` in Controller.tsx. */
const ABOARD: { seat: Seat; name: string; title: string }[] = [
  { seat: 'beside', name: t('跟车'), title: t('镜头跟着列车走，拖动绕着看（V）') },
  { seat: 'along', name: t('随车'), title: t('镜头固定在车旁，跟着这一节一起转弯，拖动换角度（V）') },
  { seat: 'orbit', name: t('环绕'), title: t('镜头跟着列车，自己绕着它慢慢转（V）') },
  { seat: 'cab', name: t('前方'), title: t('从车头往前看，拖动左右看（V）') },
  { seat: 'drive', name: t('驾驶室'), title: t('坐在驾驶室里，拖动四处看（V）') },
];

export function TopBar() {
  const mode = useStore((s) => s.mode);
  const canUndo = useStore((s) => s.past.length > 0);
  const canRedo = useStore((s) => s.future.length > 0);
  const empty = useStore((s) => isBare(s.layout));
  const all = useStore((s) => s.tool.type === 'all');
  const area = useStore((s) => s.tool.type === 'area');
  const drawer = useStore((s) => s.drawer);
  const layouts = drawer === 'mine' || drawer === 'samples';
  const ledger = drawer === 'list' || drawer === 'check';
  const anyKept = useStore((s) => s.kept.length > 0);
  const seat = useStore((s) => s.seat);
  const onTrack = useStore((s) => s.chosen !== null);
  const { setMode, undo, redo, takeArea, takeAll, clearTable, setView, setSeat, admire, toggleDrawer } = useStore.getState();

  return (
    <header className="topbar">
      <div className="panel brand">
        <Logo />
        <span className="brand-name">{t('火车沙盘')}</span>
        <span className="brand-version">{version.replace(/\.0$/, '')}</span>
        <div className="segmented" role="tablist" aria-label={t('模式')}>
          <button role="tab" aria-selected={mode === 'build'} onClick={() => setMode('build')}>
            {t('搭建')}
          </button>
          <button role="tab" aria-selected={mode === 'run'} onClick={() => setMode('run')}>
            {t('运转')}
          </button>
        </div>
      </div>

      <div className="panel actions">
        <button className="btn" onClick={undo} disabled={!canUndo} title={t('撤销（{keys}）', { keys: UNDO })}>
          {t('撤销')}
        </button>
        <button className="btn" onClick={redo} disabled={!canRedo} title={t('重做（{keys}）', { keys: REDO })}>
          {t('重做')}
        </button>
        <button className="btn" aria-pressed={area} onClick={takeArea} disabled={empty} title={t('拉一个框选中桌上的一片，一起搬动或删除（B）')}>
          {t('框选')}
        </button>
        <button className="btn" aria-pressed={all} onClick={takeAll} disabled={empty} title={t('把桌上的东西全选，一起搬动（{keys}）', { keys: ALL })}>
          {t('全选')}
        </button>
        <span className="divider" />
        <button className="btn" aria-expanded={drawer === 'shed'} onClick={() => toggleDrawer('shed')}>
          {t('车库')}
        </button>
        <button className="btn" aria-expanded={layouts} onClick={() => toggleDrawer(layouts ? drawer : anyKept ? 'mine' : 'samples')} title={t('存下和打开布局（{keys} 存下）', { keys: KEEP })}>
          {t('布局')}
        </button>
        <button className="btn" aria-expanded={drawer === 'size'} onClick={() => toggleDrawer('size')}>
          {t('桌面大小')}
        </button>
        <button className="btn" aria-expanded={ledger} onClick={() => toggleDrawer(ledger ? drawer : 'list')} title={t('照着搭要买哪些零件，布局有没有没接好的地方')}>
          {t('清单')}
        </button>
        <button className="btn" onClick={clearTable} disabled={empty}>
          {t('清空')}
        </button>
        <span className="divider" />
        <button className="btn" onClick={() => setView('top')}>
          {t('俯视')}
        </button>
        <button className="btn" onClick={() => setView('angled')}>
          {t('斜视')}
        </button>
        {ABOARD.map(({ seat: id, name, title }) => (
          <button
            key={id}
            className="btn"
            aria-pressed={seat === id}
            onClick={() => setSeat(seat === id ? 'table' : id)}
            disabled={!onTrack}
            title={onTrack ? title : t('先把列车放上轨道')}
          >
            {name}
          </button>
        ))}
        <button className="btn" onClick={() => admire(true)} title={t('观景模式：工具栏都收起来，只看沙盘，欣赏、拍照都合适（G）')}>
          {t('观景')}
        </button>
        <Filming />
        <span className="divider" />
        <Hour />
        <Weather />
        <Settings />
        <Sound />
      </div>
    </header>
  );
}
