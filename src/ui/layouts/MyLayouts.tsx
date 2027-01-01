import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { canGo } from '../../app/fleet';
import { homeOf, useStore } from '../../app/store';
import type { Kept } from '../../app/store/kept';
import { isBare } from '../../core/layout';
import { sampleById } from '../../core/samples';
import { LONGEST_NAME } from '../../core/save';
import { language, t } from '../../lang';
import { USEFUL, takeFiles } from '../own/drop';
import { LayoutMap } from './LayoutMap';
import { sendOut } from './files';
import { usePlan } from './plans';

const when = (time: number): string => {
  const then = new Date(time);
  const year = then.getFullYear() === new Date().getFullYear() ? undefined : 'numeric';
  return then.toLocaleString(language, { year, month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
};

/** What is on the table, and whether it has been put away. */
function useTableNote(): string {
  return useStore((s) => {
    if (isBare(s.layout)) return t('桌面还空着');
    const same = s.origin?.layout === s.layout;
    const home = homeOf(s);
    if (home?.spare) return same ? t('桌上这张是自动留下的，还没取名') : t('桌上这张还没存过');
    if (home) return same ? t('桌上是“{name}”，和存的一样', { name: home.name }) : t('桌上是“{name}”，存过以后又改了', { name: home.name });
    const sample = same && s.origin && sampleById(s.origin.id);
    return sample ? t('桌上是示例“{name}”，还没动过', { name: t(sample.name) }) : t('桌上这张还没存过');
  });
}

/** The table now, to be put away, and files to be brought in. */
function Bar() {
  const note = useTableNote();
  const bare = useStore((s) => isBare(s.layout));
  const again = useStore((s) => !!homeOf(s) && !homeOf(s)?.spare);
  const keep = useStore((s) => s.keep);
  const picker = useRef<HTMLInputElement>(null);
  return (
    <div className="shelf-bar">
      <p>{note}</p>
      <button className="btn small primary" onClick={() => keep()} disabled={bare} title={again ? t('盖掉上次存的那一张') : undefined}>
        {t('存下')}
      </button>
      {again && (
        <button className="btn small quiet" onClick={() => keep(true)} disabled={bare} title={t('上次存的那一张不动，另外再存一张')}>
          {t('另存一张')}
        </button>
      )}
      <span className="divider" />
      <button className="btn small quiet" onClick={() => picker.current?.click()} title={t('也可以把文件直接拖到窗口里')}>
        {t('导入文件')}
      </button>
      <input
        ref={picker}
        type="file"
        accept={USEFUL.join()}
        multiple
        hidden
        onChange={(e) => {
          void takeFiles([...(e.currentTarget.files ?? [])]);
          e.currentTarget.value = ''; // or the same file could not be picked again
        }}
      />
    </div>
  );
}

/** Where the files of them lie. Somebody may put some there, or take some away, while this is open. */
function Place() {
  const place = useStore((s) => s.place);
  const { lookAgain, movePlace } = useStore.getState();
  useEffect(() => {
    const look = (): void => void lookAgain();
    look();
    window.addEventListener('focus', look);
    return () => window.removeEventListener('focus', look);
  }, [lookAgain]);
  if (!place) return null;
  const { path, shut } = place;
  return (
    <div className="shelf-place" data-shut={shut || undefined}>
      <p title={path}>
        {shut ? t('存布局的文件夹打不开：') : t('每张一个文件，存放在：')}
        {path}
      </p>
      {shut ? (
        <button className="btn small quiet" onClick={() => void lookAgain()}>
          {t('再看看')}
        </button>
      ) : (
        <button className="btn small quiet" onClick={() => globalThis.layoutFolder?.show()}>
          {t('打开文件夹')}
        </button>
      )}
      <button className="btn small quiet" onClick={() => void movePlace()} title={shut ? t('换一个文件夹来存') : t('换一个文件夹来存，现有的一起搬过去')}>
        {t('更改位置')}
      </button>
    </div>
  );
}

/** Where the name of one of them is written. Esc leaves it as it was. */
function NameField({ kept: { id, name } }: { kept: Kept }) {
  const { renameKept, setNaming } = useStore.getState();
  const left = useRef(false);
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    // Enter also ends the writing of a Chinese word
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Enter') e.currentTarget.blur();
    else if (e.key === 'Escape') {
      left.current = true;
      setNaming(null);
    }
  };
  return (
    <input
      className="card-name"
      type="text"
      aria-label={t('名字')}
      defaultValue={name}
      maxLength={LONGEST_NAME}
      autoFocus
      onFocus={(e) => e.currentTarget.select()}
      onBlur={(e) => left.current || renameKept(id, e.currentTarget.value)}
      onKeyDown={onKeyDown}
    />
  );
}

function Card({ kept }: { kept: Kept }) {
  const { openKept, setNaming, discard } = useStore.getState();
  const naming = useStore((s) => s.naming === kept.id);
  const onTable = useStore((s) => s.origin?.id === kept.id);
  // what is thrown away does not come back, so it takes a second click
  const [sure, setSure] = useState(false);
  const plan = usePlan(kept.data);
  const { board, pieces } = kept.data;
  const trains = kept.data.trains.filter(({ spec }) => canGo(spec));
  return (
    <article className="card kept" data-on-table={onTable || undefined}>
      <button className="card-open" onClick={() => openKept(kept.id)} title={t('铺到桌上')}>
        <LayoutMap map={plan?.map ?? { board, paths: [] }} trains={plan?.trains} />
        {!naming && <span className="card-name">{kept.name}</span>}
      </button>
      {naming && <NameField kept={kept} />}
      <span className="card-line">
        {/* one without a name goes by that already */}
        {!kept.spare && <span className="card-train">{when(kept.time)}</span>}
        <span className="card-train">
          {t('轨道 {n} 块', { n: pieces.length })}
          {trains.length > 0 && ` · ${t('{n} 列车', { n: trains.length })}`}
        </span>
      </span>
      {sure ? (
        <span className="card-tools">
          <span>{t('删了就找不回来：')}</span>
          <button className="btn danger" onClick={() => discard(kept.id)}>
            {t('删掉')}
          </button>
          <button className="btn small" onClick={() => setSure(false)}>
            {t('留着')}
          </button>
        </span>
      ) : (
        <span className="card-tools">
          <button className="btn small" onClick={() => setNaming(kept.id)}>
            {kept.spare ? t('取名留下') : t('改名')}
          </button>
          <button className="btn small" onClick={() => void sendOut(kept)} title={t('存成文件，可以发给别人')}>
            {t('导出')}
          </button>
          <button className="btn small" onClick={() => setSure(true)}>
            {t('删除')}
          </button>
        </span>
      )}
    </article>
  );
}

/** The layouts that somebody has put away, and below them those that they have not. */
export function MyLayouts() {
  const kept = useStore((s) => s.kept);
  const sealed = useStore((s) => s.sealed);
  const shut = useStore((s) => !!s.place?.shut);
  const [own, spares] = [kept.filter((k) => !k.spare), kept.filter((k) => k.spare)];
  const cards = (list: Kept[]) => (
    <div className="cards">
      {list.map((k) => (
        <Card key={k.id} kept={k} />
      ))}
    </div>
  );
  return (
    <>
      <Bar />
      <Place />
      {shut && <p className="nothing-kept">{t('可能是移动硬盘没插上，或者文件夹被挪走、改名了。布局都还在那个文件夹里：接好以后点“再看看”；要是文件夹搬了家，点“更改位置”重新选它。')}</p>}
      {own.length > 0 && cards(own)}
      {!own.length && !shut && <p className="nothing-kept">{t('还没有存过。搭好一张就点“存下”，取个名字，以后随时能换回来；别人发来的布局文件，拖进窗口就能打开。')}</p>}
      {spares.length > 0 && (
        <>
          <h3 className="shelf-name">{t('没存过就换下来的')}</h3>
          <p className="sub">{t('自动替你留着最近几张，不要的可以删掉')}</p>
          {cards(spares)}
        </>
      )}
      {sealed > 0 && <p className="nothing-kept">{t('另有 {n} 张这一版读不出来，多半是更新的版本存的。都还留着，更新火车沙盘以后再来看。', { n: sealed })}</p>}
    </>
  );
}
