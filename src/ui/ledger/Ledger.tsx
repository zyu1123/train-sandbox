import { reportOn } from '../../app/inspect';
import { type Drawer as DrawerId, useStore } from '../../app/store';
import { t } from '../../lang';
import { Drawer } from '../Drawer';
import { CheckList } from './CheckList';
import { PartsList } from './PartsList';

const PAGES: { id: DrawerId; name: string; about: string }[] = [
  { id: 'list', name: t('零件清单'), about: t('照着桌上这张搭，要买哪些') },
  { id: 'check', name: t('布局检查'), about: t('哪里没接好，跑不跑得通') },
];

/** The table in writing: the parts that it takes, and what is wrong with it. */
export function Ledger() {
  const drawer = useStore((s) => s.drawer);
  const toggleDrawer = useStore((s) => s.toggleDrawer);
  const faults = useStore((s) => reportOn(s).faults.length);
  const open = PAGES.find(({ id }) => id === drawer) ?? PAGES[0];
  return (
    <Drawer name="ledger" title={t('清单与检查')} about={open.about}>
      <div className="segmented wide" role="tablist" aria-label={t('看哪一样')}>
        {PAGES.map(({ id, name }) => (
          <button key={id} role="tab" aria-selected={id === open.id} onClick={() => id === open.id || toggleDrawer(id)}>
            {name}
            {id === 'check' && faults > 0 && <span className="fault-count">{faults}</span>}
          </button>
        ))}
      </div>
      {open.id === 'list' ? <PartsList /> : <CheckList />}
    </Drawer>
  );
}
