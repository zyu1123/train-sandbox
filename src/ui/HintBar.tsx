import type { ReactNode } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useStore } from '../app/store';
import { isFull } from '../core/carry';
import { isSignal } from '../core/layout';
import { canSlope, getDef } from '../core/pieces';
import { type LinkSort, type SceneryDef, getSceneryDef } from '../core/scenery';
import { tableAt } from '../core/turntable';
import { lookName } from '../scene/scenery/looks';
import { describeAspect, describePiece } from './labels';
import { sceneryName } from './scenery';

/** Some keys and what they do, all on one line. */
const Press = ({ keys, children }: { keys: string; children: ReactNode }) => (
  <span className="press">
    {keys.split(' ').map((key) => (
      <kbd key={key}>{key}</kbd>
    ))}
    {children}
  </span>
);

const REFUSED: Record<string, string> = {
  outside: '超出桌面了，桌子可以在“桌面大小”里加大',
  overlap: '已经有轨道',
  headroom: '上下两条线离得太近，要升到高架的高度才跨得过去',
  pier: '桥墩会压到下面的轨道，挪一挪或者换成桥',
  hill: '隧道的山体会盖住旁边的轨道',
  joint: 'T 轨和 K 轨的接头不一样',
  raised: '隧道、路面轨道、转车台和机车库要铺在地面上',
  table: '这座机车库配的不是这种转车台，换另一种',
  scenery: '有别的场景挡着',
  track: '压到轨道了',
  edge: '要整个站在站台上，再往里挪一点',
  water: '这里是水，只有船、石头和芦苇站得住',
};

const NO_TRACK = '旁边没有轨道，不起作用';

const ENDS: Record<LinkSort, string> = { road: '路的尽头', field: '另一块田', water: '河的尽头', fence: '另一段的一头' };

/** Where something finds its place by itself, what it is like once it has, and what R does then. */
function placeOf({ trackside, through, links, drives, on, island, last }: SceneryDef): { where: string; there: string; turned?: string } {
  if (island) return { where: '移到两条平行的轨道中间，会自动量好宽度', there: '已经贴着轨道', turned: '掉个头' };
  if (last) return { where: '靠近一排站台的头上会自动接上', there: '已经贴着轨道', turned: '换个方向' };
  if (trackside) return { where: '靠近轨道会自动贴上去', there: '已经贴着轨道' };
  if (through) return { where: '移到轨道上会自动骑好', there: links ? '已经接好' : '已经骑在轨道上', turned: '掉个头' };
  if (links) return { where: `靠近${ENDS[links.sort]}会自动接上`, there: '已经接上', turned: links.ends.length > 1 ? '换一头接' : undefined };
  if (drives) return { where: '移到路上会自动开进车道', there: '已经在车道上', turned: '掉个头' };
  return { where: on?.includes('platform') ? '桌面、站台、路边都能放' : '点桌面放下，可以连着放', there: '' };
}

/** What the signal that the mouse is over shows, and what a click on it does. */
function SignalHint({ id }: { id: string }) {
  const kind = useStore((s) => s.topo.signals.find((signal) => signal.id === id)?.kind);
  const aspect = useStore((s) => s.aspects[id]);
  const held = useStore((s) => s.held.includes(id));
  if (!kind || !aspect) return <>这架信号机{NO_TRACK}</>;
  return held ? <>红灯，由你扣住，来的车都停在这里 · 点一下放开</> : <>{describeAspect(kind, aspect)} · 点一下把它扣在红灯</>;
}

/** What to do with everything that there is on the table, once it is in hand. */
function AllHint() {
  // the table goes the other way while it is moved, and there is as much room on it as before
  const full = useStore((s) => !s.carrying && isFull(s.layout));
  const centre = useStore((s) => s.centre);
  if (full) return <>桌上的东西占满了，挪不动：先在“桌面大小”里把桌子加大 · <Press keys="Esc">放下</Press></>;
  return (
    <>
      按住鼠标拖动，桌上的东西一起搬 · <Press keys="方向键">挪 10 mm</Press>
      <button className="btn small quiet" onClick={centre}>
        放到正中
      </button>
      <Press keys="Esc">放下</Press>
    </>
  );
}

/** One line at the bottom of the screen saying what the mouse and keys do right now. */
export function HintBar() {
  const mode = useStore((s) => s.mode);
  const tool = useStore((s) => s.tool);
  // what is in hand goes where the mouse goes, and as a rule that makes no difference to what is said here
  const ghost = useStore(
    useShallow(({ ghost }) => ghost && { def: ghost.piece.def, z: ghost.piece.pose.z, blocked: ghost.blocked, snapped: ghost.snapped, chained: ghost.chained, gap: Math.round(ghost.closing?.gap ?? 0), joins: !!ghost.closing?.pieces, cuts: !!ghost.closing?.cut }),
  );
  const prop = useStore(useShallow(({ prop }) => prop && { blocked: prop.blocked, snapped: !!prop.snapped }));
  const selectedPiece = useStore((s) => (s.selected ? s.topo.pieces.get(s.selected) : undefined));
  const selectedScenery = useStore((s) => (s.selected ? s.layout.scenery.find((i) => i.id === s.selected) : undefined));
  const noTrack = useStore((s) => s.layout.pieces.length === 0);
  const noEnds = useStore((s) => s.topo.freePorts.length === 0);
  const placingTrain = useStore((s) => s.placingTrain);
  const chosen = useStore((s) => s.chosen);
  const many = useStore((s) => s.trains.length > 1);
  const seat = useStore((s) => s.seat);
  const sizing = useStore((s) => s.drawer === 'size');
  const signals = useStore((s) => s.topo.signals);
  const hovered = useStore((s) => s.hovered);
  const dark = useStore((s) => s.selected !== null && !s.aspects[s.selected]);
  const deleteSelected = useStore((s) => s.deleteSelected);

  const refused = (tool.type === 'place' ? ghost?.blocked : tool.type === 'scenery' ? prop?.blocked : null) ?? null;
  // how high the piece in hand would lie, if it is off the table, and what the arrows do about that
  const heights = tool.type === 'place' && ghost ? getDef(ghost.def).ports.map((port) => Math.round(ghost.z + port.pose.z)) : [];
  const [lowest, highest] = [Math.min(...heights), Math.max(...heights)];
  const height = !heights.length || highest < 1 ? null : lowest === highest ? `高 ${highest} mm · ` : `坡道 ${lowest} → ${highest} mm · `;
  // its far end may all but meet another one
  const gap = ghost?.gap ?? 0;
  const both = gap > 0 && ghost?.joins ? `点一下两头都接上，差的 ${gap} mm 匀进各个接头` : null;
  const cut = !both && ghost?.cuts && (
    <>
      {' '}
      · <Press keys="T">裁一块正好的</Press>
    </>
  );
  const short = gap > 0 && !both && (
    <>
      ，不过另一头还差 {gap} mm{cut}
    </>
  );
  // it is all the same by which end a turntable is held
  const ends = tool.type === 'place' && !getDef(tool.def).places;
  const slopes = tool.type === 'place' && canSlope(getDef(tool.def)) && (
    <>
      {' '}
      · <Press keys="↑ ↓">上坡下坡</Press>
    </>
  );
  const selectedName = selectedPiece
    ? describePiece(getDef(selectedPiece.def)).name
    : selectedScenery
      ? sceneryName(selectedScenery.kind, lookName(selectedScenery.kind, selectedScenery.variant))
      : null;

  // what can be clicked on the table while the trains run
  const byHand = mode === 'run' && !sizing && !placingTrain && `点道岔${signals.length && seat !== 'cab' ? '或信号机' : ''}扳动 · `;
  const signal = signals.find(({ id }) => id === hovered);
  const table = useStore(({ mode: now, topo, hovered: id }) => (now === 'run' && id && topo.pieces.has(id) && !getDef(topo.pieces.get(id)!.def).states ? tableAt(topo, id, 0, 0)?.id : undefined));
  let hint: ReactNode;
  if (sizing) {
    hint = (
      <>
        拖桌边的圆钮改大小 · <Press keys="Esc">关上</Press>
      </>
    );
  } else if (mode === 'run') {
    if (placingTrain) {
      hint = (
        <>
          点一段轨道，把{many && chosen !== null ? ` ${chosen} 号车` : '列车'}放上去 · <Press keys="Esc">取消</Press>
        </>
      );
    } else if (signal) {
      hint = <SignalHint id={signal.id} />;
    } else if (table) {
      hint = table === hovered ? <>点一条股道，桥就转过去 · 点桥，带着上面的车原地掉头</> : <>点一下，转车台的桥就转过来对准这条股道</>;
    } else if (chosen === null) {
      hint = <>桌上没有车：点“加一列”去车库里挑，或点“放上轨道”把盒子里的这列放回去</>;
    } else if (many) {
      hint = (
        <>
          点列车或按它的号码换着开 · <Press keys="↑ ↓">调速</Press> · <Press keys="空格">停车</Press> · <Press keys="H">鸣笛</Press>
        </>
      );
    } else {
      hint = (
        <>
          拖动旋钮或按 <Press keys="↑ ↓">调速</Press> · <Press keys="空格">停车</Press> · <Press keys="H">鸣笛</Press>
        </>
      );
    }
  } else if (refused) {
    hint = (
      <>
        这里放不下：{REFUSED[refused]}
        {refused === 'joint' && (
          <>
            {' '}
            · <Press keys="T">换成转接轨</Press>
          </>
        )}
        {cut}
        {ends && ghost?.snapped && refused !== 'joint' && (
          <>
            {' '}
            · <Press keys="R">换个方向试试</Press>
          </>
        )}
      </>
    );
  } else if (tool.type === 'place') {
    if (ghost?.chained) {
      hint = (
        <>
          {height}{both ?? '再点一下，接着往前铺'}{short}{ends && <> · <Press keys="R">换一端</Press></>}{!both && slopes} · <Press keys="Esc">放下零件</Press>
        </>
      );
    } else if (ghost?.snapped) {
      hint = (
        <>
          {height}{both ?? '点一下接上'}{short}{ends && <> · <Press keys="R">换一端</Press></>}{!both && slopes} · <Press keys="Esc">取消</Press>
        </>
      );
    } else if (noEnds) {
      hint = (
        <>
          {height}{noTrack ? '点桌面放下第一块' : '桌上的轨道都接好了，这一块可以另外放'} · <Press keys="R">旋转</Press>{ends && <> · <Press keys="F">换一端</Press></>}{slopes}
        </>
      );
    } else {
      hint = (
        <>
          {height}移到蓝色圆环上会自动接上 · <Press keys="R">旋转</Press>{ends && <> · <Press keys="F">换一端</Press></>}{slopes} · <Press keys="Esc">取消</Press>
        </>
      );
    }
  } else if (tool.type === 'scenery') {
    const { where, there, turned } = placeOf(getSceneryDef(tool.kind));
    if (isSignal(tool)) {
      hint = (
        <>
          {prop?.snapped ? '箭头是它管的区间，管这个方向开的车 · 点一下放下' : '移到轨道旁边会自动立好，在哪一侧就管哪个方向的车'} · <Press keys="Esc">取消</Press>
        </>
      );
    } else if (prop?.snapped) {
      hint = (
        <>
          {there} · 点一下放下 ·{' '}
          {turned && (
            <>
              <Press keys="R">{turned}</Press> ·{' '}
            </>
          )}
          <Press keys="Esc">取消</Press>
        </>
      );
    } else {
      hint = (
        <>
          {where} · <Press keys="R">旋转</Press> · <Press keys="Esc">取消</Press>
        </>
      );
    }
  } else if (tool.type === 'all') {
    hint = <AllHint />;
  } else if (tool.type === 'terrain') {
    hint = (
      <>
        按住鼠标在桌面上涂，松手算一步 · <Press keys="R">换大小</Press> · <Press keys="Esc">放下</Press>
      </>
    );
  } else if (selectedName) {
    hint = (
      <>
        已选中“{selectedName}”{selectedScenery && isSignal(selectedScenery) && (dark ? `，${NO_TRACK}` : '，箭头是它管的区间')}
        <span className="press">
          <button className="btn danger" onClick={deleteSelected}>
            删除
          </button>
          <kbd>Delete</kbd>
        </span>
      </>
    );
  } else if (noTrack) {
    hint = <>桌面上还没有轨道：从左边的零件盒拿一块开始</>;
  } else {
    hint = <>从零件盒拿轨道或场景来放，或点桌面上的东西选中它</>;
  }

  return (
    <footer className="panel hint" data-warn={refused ? true : undefined}>
      <div className="hint-main">{hint}</div>
      <div className="hint-camera">
        {byHand}
        {seat === 'table' && `${tool.type === 'terrain' || tool.type === 'all' ? '' : '拖动或 '}WASD 平移 · 右键、Shift+拖动或 QE 旋转 · 滚轮缩放`}
        {seat === 'beside' && '跟车中：拖动或 AD 绕着看 · 滚轮或 WS 远近 · '}
        {seat === 'cab' && '前方视野 · '}
        {seat !== 'table' && (
          <>
            <Press keys="V">换视角</Press> · <Press keys="Esc">回沙盘</Press>
          </>
        )}
      </div>
    </footer>
  );
}
