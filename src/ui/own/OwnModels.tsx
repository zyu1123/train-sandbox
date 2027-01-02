import { useRef, useState } from 'react';
import { changeModel } from '../../app/own';
import { useStore } from '../../app/store';
import { type OwnWords, type Role, editionOf } from '../../core/own/model';
import { DRAFT } from '../../core/scenery/own';
import { trainType } from '../../data/trains';
import { listed, t, together } from '../../lang';
import { useSceneryPortrait } from '../../scene/portraits/scenery';
import { useOwnPortrait } from '../../scene/portraits/trains';
import { ENDINGS } from '../../scene/own/read';
import { Drawer } from '../Drawer';
import { Files } from './Files';
import { PartForm } from './PartForm';
import { WordsForm } from './WordsForm';
import { type Words, change, finish, leaveOut, makeOf, putAway, turnTo, useBench } from './atWork';
import { showOwn } from './drop';

/** The drawer in which somebody makes trains and things for the table of models that they have brought along. */

const ROLES: readonly { role: Role; name: string; without: string }[] = [
  { role: 'head', name: t('车头'), without: '' },
  { role: 'middle', name: t('中间车'), without: t('没有单独的中间车时，整列都用车头') },
  { role: 'tail', name: t('车尾'), without: t('没有单独的车尾时，把车头反过来挂在后面') },
];

/** The last picture stays until there is another one. */
function Picture({ address, children }: { address: string | null; children?: React.ReactNode }) {
  const last = useRef(address);
  if (address) last.current = address;
  return (
    <div className="portrait own-picture">
      {last.current && <img src={last.current} alt="" draggable={false} />}
      {children}
    </div>
  );
}

const VehiclePicture = ({ id, edition, role, doing }: { id: string; edition: string; role: Role; doing?: string | null }) => (
  <Picture address={useOwnPortrait(id, edition, role)}>{doing && <span className="own-doing">{doing}</span>}</Picture>
);
const ThingPicture = ({ id, edition, doing }: { id: string; edition: string; doing?: string | null }) => (
  <Picture address={useSceneryPortrait(id, edition, true)}>{doing && <span className="own-doing">{doing}</span>}</Picture>
);

/** Nothing has been brought along yet. */
function Empty() {
  const { doing, trouble } = useBench();
  return (
    <div className="own-empty">
      {trouble && <p className="own-warning">{trouble}</p>}
      {doing ? (
        <p className="own-wait">{doing}</p>
      ) : (
        <>
          <p>{together(t('把模型文件拖到窗口里，或者点按钮选。'), t('贴图、材质是单独文件的，要一起放进来：整个文件夹、没解压的 ZIP 都可以直接拖。'))}</p>
          <div className="own-begin">
            <Files className="btn primary" what="train">
              {t('做成火车')}
            </Files>
            <Files className="btn primary" what="thing">
              {t('做成场景')}
            </Files>
          </div>
        </>
      )}
      <p className="own-note">
        {together(t('能读的格式：{list}。', { list: listed(ENDINGS.map((ending) => ending.toUpperCase())) }), t('只放自己做的，或者作者允许这样用的模型。'))}
      </p>
      {globalThis.modelFolder && (
        <p className="own-note">
          {t('做好的模型都存在电脑里，每个一个文件。')}
          <button className="btn small quiet" onClick={() => globalThis.modelFolder?.show()}>
            {t('打开文件夹')}
          </button>
        </p>
      )}
    </div>
  );
}

/** Somebody is making something of a model. */
function AtWork() {
  const { work, role, draft, likes, doing, trouble } = useBench();
  if (!work) return null;
  const { what, parts, like } = work;
  const isTrain = what === 'train';
  const part = parts[role];
  const edition = draft && editionOf(draft);
  const drawn = draft?.what === what ? draft.parts[role] : undefined;
  const done = async (): Promise<void> => {
    if (await finish()) showOwn(what);
  };
  return (
    <>
      <div className="own-top">
        {edition && drawn ? (
          isTrain ? <VehiclePicture id={DRAFT} edition={edition} role={role} doing={doing} /> : <ThingPicture id={DRAFT} edition={edition} doing={doing} />
        ) : (
          <Picture address={null}>
            <span className="own-doing">{doing ?? (part ? t('正在画…') : ROLES.find((one) => one.role === role)?.without)}</span>
          </Picture>
        )}
        {trouble && <p className="own-warning">{trouble}</p>}
      </div>
      <div className="segmented wide" role="group" aria-label={t('做成什么|火车还是场景')}>
        <button aria-pressed={isTrain} onClick={() => makeOf('train')}>
          {t('火车')}
        </button>
        <button aria-pressed={!isTrain} onClick={() => makeOf('thing')}>
          {t('场景')}
        </button>
      </div>
      {isTrain && (
        <div className="segmented wide" role="group" aria-label={t('整列的哪一节')}>
          {ROLES.map((one) => (
            <button key={one.role} aria-pressed={one.role === role} onClick={() => turnTo(one.role)}>
              {parts[one.role] ? one.name : `＋ ${one.name}`}
            </button>
          ))}
        </div>
      )}
      {part ? (
        <PartForm key={role} what={what} part={part} like={likes[role]} drawn={drawn} type={like} onChange={(next) => change({ parts: { ...useBench.getState().work!.parts, [role]: next } })} />
      ) : null}
      <div className="own-files">
        <Files className="btn small quiet">{part ? t('换一个文件') : t('选文件')}</Files>
        {part && role !== 'head' && role !== 'thing' && (
          <button className="btn small quiet" onClick={() => leaveOut(role)}>
            {t('去掉这一节')}
          </button>
        )}
        {part && role === 'head' && <span className="own-note">{t('车头朝左才是往前开')}</span>}
        {part && role === 'tail' && <span className="own-note">{t('车尾要朝右')}</span>}
      </div>
      <div className="own-words">
        <WordsForm what={what} words={work} onChange={(changes) => change(changes)} />
      </div>
      <div className="own-end">
        <button className="btn primary" disabled={!drawn || !!doing} onClick={() => void done()}>
          {isTrain ? t('做好了，放进车库') : t('做好了，放进零件盒')}
        </button>
        <button className="btn quiet" onClick={putAway}>
          {t('不做了')}
        </button>
      </div>
    </>
  );
}

/** Somebody writes something else on the card of one that is there. */
function Changing({ own }: { own: OwnWords }) {
  const { id, what, train } = own;
  const edition = editionOf(own);
  const [words, write] = useState<Words>(() => ({
    name: own.name,
    about: own.about,
    like: train?.like ?? '',
    top: train?.top,
    hauls: train?.hauls ?? false,
    free: own.free ?? false,
  }));
  const isTrain = what === 'train';
  const done = async (): Promise<void> => {
    const { name, about, like, top, hauls, free } = words;
    const type = trainType(like);
    const isKept = await changeModel(id, {
      name: name.trim() || own.name,
      about: about.trim(),
      ...(isTrain ? { train: { like: type.id, scale: train!.scale, top: top ?? type.maxSpeedKmh, hauls } } : { free }),
    });
    if (!isKept) return;
    putAway();
    showOwn(what);
  };
  return (
    <>
      <div className="own-top">{isTrain ? <VehiclePicture id={id} edition={edition} role="head" /> : <ThingPicture id={id} edition={edition} />}</div>
      <div className="own-words">
        <WordsForm what={what} words={words} onChange={(changes) => write((before) => ({ ...before, ...changes }))} />
      </div>
      <div className="own-end">
        <button className="btn primary" onClick={() => void done()}>
          {t('改好了')}
        </button>
        <button
          className="btn quiet"
          onClick={() => {
            useBench.setState({ changing: null });
            showOwn(what);
          }}
        >
          {t('不改了')}
        </button>
      </div>
    </>
  );
}

export function OwnModels() {
  const changing = useBench((s) => s.changing);
  const work = useBench((s) => s.work);
  const mode = useStore((s) => s.mode);
  return (
    <Drawer name="own" title={t('自己的模型')} about={mode === 'build' ? t('把 3D 模型做成桌上的火车和场景') : t('把 3D 模型做成能开的火车和场景')}>
      {changing ? <Changing key={changing.id} own={changing} /> : work ? <AtWork /> : <Empty />}
    </Drawer>
  );
}
