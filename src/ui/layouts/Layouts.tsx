import { type Drawer as DrawerId, useStore } from '../../app/store';
import { t } from '../../lang';
import { Drawer } from '../Drawer';
import { MyLayouts } from './MyLayouts';
import { Samples } from './Samples';

const SHELVES: { id: DrawerId; name: string; about: string }[] = [
  { id: 'mine', name: t('我的布局'), about: t('每张都连车一起存着，点一张铺到桌上') },
  { id: 'samples', name: t('示例布局'), about: t('点一张铺到桌上，连车一起换好。原来的布局可以用“撤销”找回来') },
];

/** All the layouts there are to put up: one's own, and those that come with the app. */
export function Layouts() {
  const drawer = useStore((s) => s.drawer);
  const toggleDrawer = useStore((s) => s.toggleDrawer);
  const open = SHELVES.find(({ id }) => id === drawer) ?? SHELVES[0];
  return (
    <Drawer name="layouts" title={t('布局')} about={open.about}>
      <div className="segmented wide" role="tablist" aria-label={t('哪些布局')}>
        {SHELVES.map(({ id, name }) => (
          <button key={id} role="tab" aria-selected={id === open.id} onClick={() => id === open.id || toggleDrawer(id)}>
            {name}
          </button>
        ))}
      </div>
      {open.id === 'mine' ? <MyLayouts /> : <Samples />}
    </Drawer>
  );
}
