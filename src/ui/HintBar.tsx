import { type ReactNode, useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { isLoose } from '../app/fleet';
import { canShunt, isStill, sidesOf } from '../app/shunting';
import { type Lifted, type PropGhost, chosenTrain, isFixed, useStore, whyNotThere } from '../app/store';
import { REFUSED } from '../app/store/conflicts';
import { useTaste } from '../app/taste';
import { isFull } from '../core/carry';
import { gradientOf } from '../core/gradient';
import { isSignal } from '../core/layout';
import { canSlope, getDef, steepnessOf } from '../core/pieces';
import { type LinkSort, type SceneryDef, getSceneryDef } from '../core/scenery';
import { tableAt } from '../core/turntable';
import { t } from '../lang';
import { lookName, variantsOf } from '../scene/scenery/looks';
import { Fold } from './Fold';
import { describeAspect, describePiece } from './labels';
import { sceneryName } from './scenery';

/** Some keys and what they do, all on one line. One that is called by a word comes by itself. */
const Press = ({ keys, children }: { keys: string | readonly [word: string]; children: ReactNode }) => (
  <span className="press">
    {(typeof keys === 'string' ? keys.split(' ') : keys).map((key) => (
      <kbd key={key}>{key}</kbd>
    ))}
    {children}
  </span>
);

const COPY = /mac/i.test(navigator.platform) ? '⌘D' : 'Ctrl+D';

/** Where the next one of a sort goes that is joined end to end. */
const JOINED: Record<LinkSort, string> = {
  road: t('靠近路的尽头会自动接上'),
  field: t('靠近另一块田会自动接上'),
  water: t('靠近河的尽头会自动接上'),
  fence: t('靠近另一段的一头会自动接上'),
};

/** Where something finds its place by itself, what it is like once it has, and what R does then. */
function placeOf({ trackside, through, links, drives, spans, on, island, last }: SceneryDef): { where: string; there: string; turned?: string } {
  if (island) return { where: t('移到两条平行的轨道中间，会自动量好宽度'), there: t('已经贴着轨道'), turned: t('掉个头') };
  if (last) return { where: t('靠近一排站台的头上会自动接上'), there: t('已经贴着轨道'), turned: t('换个方向') };
  if (trackside) return { where: t('靠近轨道会自动贴上去'), there: t('已经贴着轨道') };
  if (through) return { where: t('移到轨道上会自动骑好'), there: links ? t('已经接好') : t('已经骑在轨道上'), turned: t('掉个头') };
  if (links) return { where: JOINED[links.sort], there: t('已经接上'), turned: links.ends.length > 1 ? t('换一头接') : undefined };
  if (drives) return { where: t('移到路上会自动开进车道'), there: t('已经在车道上'), turned: t('掉个头') };
  if (spans) return { where: t('移到路上会自动横跨过去，也能放在别处'), there: t('已经跨在路上'), turned: t('掉个头') };
  return { where: on?.includes('platform') ? t('桌面、站台、路边都能放') : t('点桌面放下，可以连着放'), there: '' };
}

/** What the signal that the mouse is over shows, and what a click on it does. */
function SignalHint({ id }: { id: string }) {
  const kind = useStore((s) => s.topo.signals.find((signal) => signal.id === id)?.kind);
  const aspect = useStore((s) => s.aspects[id]);
  const held = useStore((s) => s.held.includes(id));
  if (!kind || !aspect) return <>{t('这架信号机旁边没有轨道，不起作用')}</>;
  return held ? <>{t('红灯，由你扣住，来的车都停在这里 · 点一下放开')}</> : <>{describeAspect(kind, aspect)} · {t('点一下把它扣在红灯')}</>;
}

/** What there is to do while trains are taken apart and coupled, and what a click does on the joint that the mouse is over. */
function ShuntHint() {
  const sides = useStore(useShallow((s) => sidesOf(s, s.hovered)));
  // somebody who has only trains on the move finds nothing to click
  const isStanding = useStore((s) => s.trains.some((train) => canShunt(train) && isStill(train)));
  if (sides?.coupled) return <>{t('点一下从这里摘开：前面 {a} 节，后面 {b} 节', { a: sides.ahead, b: sides.behind })}</>;
  if (sides) return <>{t('点一下挂上，连成一列，一共 {n} 节', { n: sides.ahead + sides.behind })}</>;
  return (
    <>
      {isStanding ? t('点两节车之间的圆点摘开') : t('停稳了才能摘开')} · {t('机车开到停着的车厢跟前，会自己挂上')} · <Press keys="X">{t('完成')}</Press>
    </>
  );
}

/** How high a piece in hand lies if it is off the table. On a slope that is from where to where, seen from the end `via` that it is joined by, and how steeply. */
function Height({ def: id, z, via = 0 }: { def: string; z: number; via?: number }) {
  const def = getDef(id);
  const heights = def.ports.map((port) => Math.round(z + port.pose.z));
  const [lowest, highest] = [Math.min(...heights), Math.max(...heights)];
  if (highest < 1) return null;
  const [from, to] = heights[via] === lowest ? [lowest, highest] : [highest, lowest];
  return <>{def.rise ? t('坡道 {from} → {to} mm，{n}‰', { from, to, n: gradientOf(steepnessOf(def)) }) : t('高 {mm} mm', { mm: highest })} · </>;
}

/** What comes of what has been picked up off the table if it is let go now. */
function LiftHint({ lead }: Pick<Lifted, 'lead'>) {
  const now = useStore(
    useShallow(({ aloft }) => {
      if (!aloft) return null;
      const { pieces, home, snapped, meeting, closing } = aloft;
      const { def = null, pose = null } = pieces.length === 1 ? pieces[0] : {};
      return { def, z: pose?.z ?? 0, home, blocked: whyNotThere(aloft), snapped, meets: !!meeting, gap: Math.round(closing?.gap ?? 0), joins: !!closing?.pieces };
    }),
  );
  if (!now) return null;
  const { def, z, home, blocked, snapped, meets, gap, joins } = now;
  if (blocked) return <>{t('这里放不下：{why}', { why: REFUSED[blocked] })} · {t('松手就放回原处')}</>;
  const { there, turned } = snapped && !meets && lead ? placeOf(getSceneryDef(lead.kind)) : { there: '', turned: meets ? t('换一端') : t('旋转') };
  const joined = gap && joins ? t('松手两头都接上，差的 {mm} mm 匀进各个接头', { mm: gap }) : gap ? t('松手接上，不过另一头还差 {mm} mm', { mm: gap }) : t('松手就接上');
  return (
    <>
      {def && <Height def={def} z={z} />}
      {there && !home && <>{there} · </>}
      {home ? t('拖到想放的地方再松手') : meets ? joined : t('松手就放在这里')} ·{' '}
      {turned && (
        <>
          <Press keys="R">{turned}</Press> ·{' '}
        </>
      )}
      <Press keys="Esc">{t('放回原处')}</Press>
    </>
  );
}

/** What to do with a frame, and then with what has been in it. */
function AreaHint({ picked }: { picked: number }) {
  const deleteSelected = useStore((s) => s.deleteSelected);
  if (!picked) return <>{t('按住鼠标拉一个框，框住的就选中了')} · <Press keys="Esc">{t('放下')}</Press></>;
  return (
    <>
      {t('选中了 {n} 样|轨道和场景都算在内', { n: picked })} · {t('按住它们拖动，一起搬')}
      <span className="press">
        <button className="btn danger" onClick={deleteSelected}>
          {t('删除')}
        </button>
        <kbd>Delete</kbd>
      </span>
      <Press keys="Esc">{t('重新选')}</Press>
    </>
  );
}

/** What to do with everything that there is on the table, once it is in hand. */
function AllHint() {
  // the table goes the other way while it is moved, and there is as much room on it as before
  const full = useStore((s) => !s.carrying && isFull(s.layout));
  const centre = useStore((s) => s.centre);
  if (full) return <>{t('桌上的东西占满了，挪不动：先在“桌面大小”里把桌子加大')} · <Press keys="Esc">{t('放下')}</Press></>;
  return (
    <>
      {t('按住鼠标拖动，桌上的东西一起搬')} · <Press keys={[t('方向键')]}>{t('挪 10 mm')}</Press>
      <button className="btn small quiet" onClick={centre}>
        {t('放到正中')}
      </button>
      <Press keys="Esc">{t('放下')}</Press>
    </>
  );
}

/** What a click does while a road is being drawn from spot to spot. */
function RoadHint({ step, snapped, begun }: { step?: NonNullable<PropGhost['road']>['step']; snapped: boolean; begun: boolean }) {
  const [enter, esc] = [<Press keys="Enter">{t('画完')}</Press>, <Press keys="Esc">{begun ? t('停在这里') : t('取消')}</Press>];
  if (!begun) return <>{snapped ? t('已经接上 · 点一下，从这里画起') : t('点一下，路从这里画起 · 靠近别的路会自动接上')} · {esc}</>;
  if (step === 'end') return <>{t('再点一下或按|后面是 Enter 键：画完')} {enter} · {t('移开再点，接着往前画')}</>;
  if (step !== 'go') return <>{t('移到下一处点一下，路就画到那里')} · {esc}</>;
  return snapped ? <>{t('点一下接上，这条路就画完了')} · {esc}</> : <>{t('点一下画到这里，还可以接着画 · 拐弯会自己变圆')} · {enter}</>;
}

/** What the mouse and keys do right now, or only a question mark if somebody knows that already. While building, the buttons for what is selected are on it: so it comes by itself then, and if it is sent away, only until something else is picked out or taken in hand. */
export function HintBar() {
  const isFolded = useTaste((s) => s.folded.includes('hints'));
  const isBuilding = useStore((s) => s.mode === 'build');
  const about = useStore((s) => `${s.mode} ${s.selected ?? s.tool.type}`);
  const [sentAway, setSentAway] = useState(false);
  useEffect(() => setSentAway(false), [about]);
  if (isBuilding ? !sentAway : !isFolded) return <Hints away={isBuilding ? () => setSentAway(true) : undefined} />;
  return (
    <button className="panel hint-tab" aria-expanded={false} title={t('显示操作提示')} aria-label={t('显示操作提示')} onClick={() => (isBuilding ? setSentAway(false) : useTaste.getState().fold('hints', false))}>
      ?
    </button>
  );
}

/** One line at the bottom of the screen that says it. */
function Hints({ away }: { away?: () => void }) {
  const mode = useStore((s) => s.mode);
  const tool = useStore((s) => s.tool);
  // what is in hand goes where the mouse goes, and as a rule that makes no difference to what is said here
  const ghost = useStore(
    useShallow(({ ghost }) => ghost && { def: ghost.piece.def, z: ghost.piece.pose.z, via: ghost.via, blocked: ghost.blocked, snapped: ghost.snapped, chained: ghost.chained, gap: Math.round(ghost.closing?.gap ?? 0), joins: !!ghost.closing?.pieces, cuts: !!ghost.closing?.cut }),
  );
  const prop = useStore(useShallow(({ prop }) => prop && { blocked: prop.blocked, snapped: !!prop.snapped, step: prop.road?.step }));
  const selectedPiece = useStore((s) => (s.selected ? s.topo.pieces.get(s.selected) : undefined));
  const selectedScenery = useStore((s) => (s.selected ? s.layout.scenery.find((i) => i.id === s.selected) : undefined));
  const noTrack = useStore((s) => s.layout.pieces.length === 0);
  const noEnds = useStore((s) => s.topo.freePorts.length === 0);
  const placingTrain = useStore((s) => s.placingTrain);
  const chosen = useStore((s) => s.chosen);
  const many = useStore((s) => s.trains.filter(({ id }) => !isLoose(id)).length > 1);
  const shunting = useStore((s) => s.shunting);
  const loose = useStore((s) => s.chosen !== null && isLoose(s.chosen) && !!chosenTrain(s));
  const seat = useStore((s) => s.seat);
  const sizing = useStore((s) => s.drawer === 'size');
  const follows = useStore((s) => s.follows);
  const signals = useStore((s) => s.topo.signals);
  const hovered = useStore((s) => s.hovered);
  const dark = useStore((s) => s.selected !== null && !s.aspects[s.selected]);
  const deleteSelected = useStore((s) => s.deleteSelected);
  const { copy, turn, restyle } = useStore.getState();
  // there is no other look for most things
  const looks = selectedScenery && !isSignal(selectedScenery) ? [...variantsOf(selectedScenery.kind)] : [];

  const refused = (tool.type === 'place' ? ghost?.blocked : tool.type === 'lift' ? null : prop?.blocked) ?? null;
  const isStuck = useStore((s) => !!s.aloft?.against.size);
  const height = tool.type === 'place' && ghost && <Height def={ghost.def} z={ghost.z} via={ghost.via} />;
  // its far end may all but meet another one
  const gap = ghost?.gap ?? 0;
  const both = gap > 0 && ghost?.joins ? t('点一下两头都接上，差的 {mm} mm 匀进各个接头', { mm: gap }) : null;
  const cut = !both && ghost?.cuts && (
    <>
      {' '}
      · <Press keys="T">{t('裁一块正好的')}</Press>
    </>
  );
  const short = gap > 0 && !both;
  // it is all the same by which end a turntable is held
  const ends = tool.type === 'place' && !getDef(tool.def).places;
  const slopes = tool.type === 'place' && canSlope(getDef(tool.def)) && (
    <>
      {' '}
      · <Press keys="↑ ↓">{t('上坡下坡')}</Press>
      {tool.slope !== 0 && (
        <>
          {' '}
          · <Press keys="Shift ↑ ↓">{t('改坡度')}</Press>
        </>
      )}
    </>
  );
  const selectedName = selectedPiece
    ? describePiece(getDef(selectedPiece.def)).name
    : selectedScenery
      ? sceneryName(selectedScenery.kind, lookName(selectedScenery.kind, selectedScenery.variant))
      : null;

  // what can be clicked on the table while the trains run
  const byHand = mode === 'run' && !sizing && !placingTrain && <>{signals.length && !isFixed(seat) ? t('点道岔或信号机扳动') : t('点道岔扳动')} · </>;
  const signal = signals.find(({ id }) => id === hovered);
  const table = useStore(({ mode: now, topo, hovered: id }) => (now === 'run' && id && topo.pieces.has(id) && !getDef(topo.pieces.get(id)!.def).states ? tableAt(topo, id, 0, 0)?.id : undefined));
  let hint: ReactNode;
  if (sizing) {
    hint = (
      <>
        {t('拖桌边的圆钮改大小')} · <Press keys="Esc">{t('关上')}</Press>
      </>
    );
  } else if (mode === 'run') {
    if (placingTrain) {
      hint = (
        <>
          {loose ? t('点一段轨道，把这些车厢放上去') : many && chosen !== null ? t('点一段轨道，把 {id} 号车放上去', { id: chosen }) : t('点一段轨道，把列车放上去')} ·{' '}
          <Press keys="Esc">{t('取消')}</Press>
        </>
      );
    } else if (signal) {
      hint = <SignalHint id={signal.id} />;
    } else if (table) {
      hint = table === hovered ? t('点一条股道，桥就转过去 · 点桥，带着上面的车原地掉头') : t('点一下，转车台的桥就转过来对准这条股道');
    } else if (shunting) {
      hint = <ShuntHint />;
    } else if (loose) {
      hint = (
        <>
          {t('这些车厢没有机车，自己开不动：点一列有机车的车，开过来挂上')} · <Press keys="X">{t('摘挂')}</Press>
        </>
      );
    } else if (chosen === null) {
      hint = t('桌上没有车：点“加一列”去车库里挑，或点“放上轨道”把盒子里的这列放回去');
    } else if (many) {
      hint = (
        <>
          {t('点列车或按它的号码换着开')} · <Press keys="↑ ↓">{t('调速')}</Press> · <Press keys={[t('空格')]}>{t('停车')}</Press> · <Press keys="H">{t('鸣笛')}</Press>
        </>
      );
    } else {
      hint = (
        <>
          {t('拖动旋钮或按|后面是 ↑ ↓ 键：调速')} <Press keys="↑ ↓">{t('调速')}</Press> · <Press keys={[t('空格')]}>{t('停车')}</Press> · <Press keys="H">{t('鸣笛')}</Press>
        </>
      );
    }
  } else if (refused) {
    hint = (
      <>
        {t('这里放不下：{why}', { why: REFUSED[refused] })}
        {refused === 'joint' && (
          <>
            {' '}
            · <Press keys="T">{t('换成转接轨')}</Press>
          </>
        )}
        {cut}
        {ends && ghost?.snapped && refused !== 'joint' && (
          <>
            {' '}
            · <Press keys="R">{t('换个方向试试')}</Press>
          </>
        )}
      </>
    );
  } else if (tool.type === 'place') {
    if (ghost?.chained) {
      hint = (
        <>
          {height}{both ?? (short ? t('再点一下，接着往前铺，不过另一头还差 {mm} mm', { mm: gap }) : t('再点一下，接着往前铺'))}{short && cut}{ends && <> · <Press keys="R">{t('换一端')}</Press></>}{!both && slopes} · <Press keys="Esc">{t('放下零件')}</Press>
        </>
      );
    } else if (ghost?.snapped) {
      hint = (
        <>
          {height}{both ?? (short ? t('点一下接上，不过另一头还差 {mm} mm', { mm: gap }) : t('点一下接上'))}{short && cut}{ends && <> · <Press keys="R">{t('换一端')}</Press></>}{!both && slopes} · <Press keys="Esc">{t('取消')}</Press>
        </>
      );
    } else if (noEnds) {
      hint = (
        <>
          {height}{noTrack ? t('点桌面放下第一块') : t('桌上的轨道都接好了，这一块可以另外放')} · <Press keys="R">{t('旋转')}</Press>{ends && <> · <Press keys="F">{t('换一端')}</Press></>}{slopes}
        </>
      );
    } else {
      hint = (
        <>
          {height}{t('移到蓝色圆环上会自动接上')} · <Press keys="R">{t('旋转')}</Press>{ends && <> · <Press keys="F">{t('换一端')}</Press></>}{slopes} · <Press keys="Esc">{t('取消')}</Press>
        </>
      );
    }
  } else if (tool.type === 'scenery' && getSceneryDef(tool.kind).drawn) {
    hint = <RoadHint step={prop?.step} snapped={!!prop?.snapped} begun={!!tool.begun} />;
  } else if (prop?.step === 'pull') {
    hint = prop.snapped ? t('松手就接上') : t('拖着圆钮改路的走向，松手放下');
  } else if (tool.type === 'scenery') {
    const { where, there, turned } = placeOf(getSceneryDef(tool.kind));
    if (isSignal(tool)) {
      hint = (
        <>
          {prop?.snapped ? t('箭头是它管的区间，管这个方向开的车 · 点一下放下') : t('移到轨道旁边会自动立好，在哪一侧就管哪个方向的车')} · <Press keys="Esc">{t('取消')}</Press>
        </>
      );
    } else if (prop?.snapped) {
      hint = (
        <>
          {there} · {t('点一下放下')} ·{' '}
          {turned && (
            <>
              <Press keys="R">{turned}</Press> ·{' '}
            </>
          )}
          <Press keys="Esc">{t('取消')}</Press>
        </>
      );
    } else {
      hint = (
        <>
          {where} · <Press keys="R">{t('旋转')}</Press> · <Press keys="Esc">{t('取消')}</Press>
        </>
      );
    }
  } else if (tool.type === 'lift') {
    hint = <LiftHint lead={tool.lead} />;
  } else if (tool.type === 'area') {
    hint = <AreaHint picked={tool.picked.length} />;
  } else if (tool.type === 'all') {
    hint = <AllHint />;
  } else if (tool.type === 'terrain') {
    hint = (
      <>
        {follows && tool.brush !== 'river' ? t('按住鼠标在桌面上涂，轨道跟着升降，松手算一步') : t('按住鼠标在桌面上涂，松手算一步')} · <Press keys="R">{t('换大小')}</Press> · <Press keys="Esc">{t('放下')}</Press>
      </>
    );
  } else if (selectedName) {
    const name = selectedName;
    hint = (
      <>
        {selectedScenery?.way ? t('已选中“{name}”，拖路上的圆钮改走向', { name }) : !selectedScenery || !isSignal(selectedScenery) ? t('已选中“{name}”', { name }) : dark ? t('已选中“{name}”，旁边没有轨道，不起作用', { name }) : t('已选中“{name}”，箭头是它管的区间', { name })}
        {!selectedScenery?.way && <> · {t('按住它就能搬走')}</>}
        <span className="press">
          <button className="btn quiet" onClick={() => turn(1)} title={t('就在原地转；Shift+R 往回转')}>
            {t('旋转')}
          </button>
          <kbd>R</kbd>
        </span>
        <span className="press">
          <button className="btn quiet" onClick={copy} title={t('照样再拿一个在手上，可以连着放')}>
            {t('复制')}
          </button>
          <kbd>{COPY}</kbd>
        </span>
        {looks.length > 1 && (
          <button
            className="btn quiet"
            onClick={() => {
              const now = looks.findIndex(([look]) => look === lookName(selectedScenery!.kind, selectedScenery!.variant));
              restyle(looks[(now + 1) % looks.length][1]);
            }}
          >
            {t('换个样子')}
          </button>
        )}
        <span className="press">
          <button className="btn danger" onClick={deleteSelected}>
            {t('删除')}
          </button>
          <kbd>Delete</kbd>
        </span>
      </>
    );
  } else if (noTrack) {
    hint = t('桌面上还没有轨道：从左边的零件盒拿一块开始');
  } else {
    hint = t('从零件盒拿轨道或场景来放 · 桌上的东西点一下选中，按住不放就能抬起来搬走');
  }

  // what the left button does instead of moving the table, it does not do as well
  const moves =
    tool.type === 'area'
      ? `${t('点一下增减，Shift+拉框 加选')} · ${t('WASD 平移 · 右键或 QE 旋转 · 滚轮缩放')}`
      : tool.type === 'lift'
        ? t('WASD 平移 · QE 旋转 · 滚轮缩放')
        : tool.type === 'terrain' || tool.type === 'all'
          ? t('WASD 平移 · 右键、Shift+拖动或 QE 旋转 · 滚轮缩放')
          : t('拖动或 WASD 平移 · 右键、Shift+拖动或 QE 旋转 · 滚轮缩放');

  return (
    <footer className="panel hint" data-warn={refused || isStuck ? true : undefined}>
      <Fold what="hints" title={t('收起操作提示')} away={away} />
      <div className="hint-main">{hint}</div>
      <div className="hint-camera">
        {byHand}
        {seat === 'table' && moves}
        {seat === 'beside' && <>{t('跟车中：拖动或 AD 绕着看 · 滚轮或 WS 远近')} · </>}
        {seat === 'along' && <>{t('随车中：拖动换角度 · 滚轮远近 · WS 前后移 · AD 换一侧看')} · </>}
        {seat === 'orbit' && <>{t('环绕中：拖动换角度，松开接着转 · 滚轮或 WS 远近')} · </>}
        {seat === 'cab' && (
          <>
            {t('前方视野')} · {t('拖动或 WASD 转头看 · 双击看回前方')} ·{' '}
          </>
        )}
        {seat === 'drive' && <>{t('驾驶室里：拖动四处看 · 滚轮远近 · WS 前倾后靠 · AD 换座')} · </>}
        {seat === 'saloon' && <>{t('车厢里：拖动四处看 · 滚轮远近 · WS 在过道里走 · AD 坐到窗边')} · </>}
        {seat === 'works' && <>{t('机芯剖视：拖动换角度 · 滚轮远近 · WS 前后移 · AD 换一侧看')} · </>}
        {seat !== 'table' && (
          <>
            <Press keys="V">{t('换视角')}</Press> · <Press keys="Esc">{t('回沙盘')}</Press>
          </>
        )}
      </div>
    </footer>
  );
}
