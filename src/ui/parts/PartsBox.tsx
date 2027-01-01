import { type ReactNode, useState } from 'react';
import { useStore } from '../../app/store';
import { LEAST, STEEPEST, gradeOf, nextGradient } from '../../core/gradient';
import { DEG } from '../../core/math';
import { LEVEL, type PieceDef, canSlope, getDef } from '../../core/pieces';
import { t } from '../../lang';
import { SYSTEMS, type SignalLabel, TINTS, describePiece } from '../labels';
import { Figure } from './Figure';
import { GroundTools } from './GroundTools';
import { type Tab, kept } from './kept';
import { OwnTrack } from './OwnTrack';
import { PieceIcon } from './PieceIcon';
import { pulling } from './pulling';
import { Rules } from './Rules';
import { SceneryParts } from './SceneryParts';
import { ShelfNames } from './ShelfNames';
import { SignalIcon } from './SignalIcon';
import { LYING, OWN_SHELF, SHELVES, bedOn, coloursOf, contents, slopes } from './shelves';

const TABS: readonly { tab: Tab; name: string; about: string }[] = [
  { tab: 'track', name: t('轨道'), about: t('点一样拿起来放到桌上，拖过去也行') },
  { tab: 'scenery', name: t('场景'), about: t('点一样拿起来放到桌上，拖过去也行') },
  { tab: 'ground', name: t('地形'), about: t('选一样，按住鼠标在桌面上涂') },
];

function useKept<K extends 'tab' | 'system' | 'shelf' | 'bed'>(key: K): [(typeof kept)[K], (value: (typeof kept)[K]) => void] {
  const [value, set] = useState(kept[key]);
  return [value, (next) => {
    kept[key] = next;
    set(next);
  }];
}

function Card(props: { held: boolean; onPick(): void; icon: ReactNode; name: string; detail: string; model?: string; modelNote?: string }) {
  return (
    <button className="part" aria-pressed={props.held} {...pulling(props.held, props.onPick)} title={props.modelNote}>
      <span className="part-icon">{props.icon}</span>
      <span>
        <span className="part-name">{props.name}</span>
        <span className="part-detail">
          {props.model && <span className="part-model">{props.model}</span>}
          <span className="part-about">{props.detail}</span>
        </span>
      </span>
    </button>
  );
}

/** A signal, which is held as something to stand beside the track. */
function SignalPart({ kind, ...label }: SignalLabel) {
  const held = useStore((s) => s.tool.type === 'scenery' && s.tool.kind === kind);
  return <Card held={held} onPick={() => useStore.getState().pickScenery({ kind })} icon={<SignalIcon kind={kind} />} {...label} />;
}

/** A piece of track, in the colour that was last taken of it. */
function TrackPart({ def }: { def: PieceDef }) {
  const held = useStore((s) => (s.tool.type === 'place' ? s.tool.def : null));
  const pickPart = useStore((s) => s.pickPart);
  const [taken, take] = useState(kept.colours[def.id]);
  const colours = coloursOf(def);
  const shown = colours.find(({ id }) => id === taken) ?? def;
  return (
    <div className="part-place">
      <Card held={held === shown.id} onPick={() => pickPart(shown.id)} icon={<PieceIcon def={shown} />} {...describePiece(shown)} />
      {colours.length > 1 && (
        <span className="part-colours" role="group" aria-label={t('颜色')}>
          {colours.map(({ id, tint = 'red' }) => (
            <button
              key={id}
              data-tint={tint}
              aria-pressed={id === shown.id}
              aria-label={TINTS[tint]}
              title={TINTS[tint]}
              onClick={() => {
                kept.colours[def.id] = id;
                take(id);
                if (held !== id) pickPart(id);
              }}
            />
          ))}
        </span>
      )}
    </div>
  );
}

const SLOPES = [
  { slope: -1, name: t('下坡'), title: t('从这里往下铺（↓）') },
  { slope: 0, name: t('平'), title: t('平着铺') },
  { slope: 1, name: t('上坡'), title: t('从这里往上铺（↑）') },
] as const;

/** Which way the track in hand is laid: level, or up or down a slope, and how steep that is. Only plain track can lie on one. */
function Slope() {
  const tool = useStore((s) => s.tool);
  const gradient = useStore((s) => s.gradient);
  const setSlope = useStore((s) => s.setSlope);
  const setGradient = useStore((s) => s.setGradient);
  const able = tool.type === 'place' && canSlope(getDef(tool.def));
  const slope = tool.type === 'place' && able ? tool.slope : 0;
  const grade = gradeOf(gradient);
  return (
    <div className="slope" data-idle={able ? undefined : true}>
      <div className="segmented wide" role="group" aria-label={t('坡道')}>
        {SLOPES.map((s) => (
          <button key={s.slope} aria-pressed={able && slope === s.slope} disabled={!able} title={s.title} onClick={() => setSlope(s.slope)}>
            {s.name}
          </button>
        ))}
      </div>
      <Figure name={t('坡度')} unit="‰" note={t('平常的坡道是 36‰。真的铁路上，碓冰峠是 66.7‰，箱根登山铁道是 80‰')} value={gradient} limits={[LEAST, STEEPEST]} next={nextGradient} disabled={!able} onChange={setGradient} />
      <p className="sub">
        {able ? (
          <>
            {t('约 {degrees} 度，每 140 mm 升降 {mm} mm', { degrees: +(Math.atan(grade) / DEG).toFixed(1), mm: +(140 * grade).toFixed(1) })}
            <br />
            {t('升到 {level} mm 的高架要铺 {length} mm', { level: LEVEL, length: Math.round(LEVEL / grade) })}
          </>
        ) : (
          t('拿一段直线或曲线，就能选上坡、下坡')
        )}
      </p>
    </div>
  );
}

/** What the signals do. */
const RULES = [
  [t('管哪一段'), t('管迎面开来的车。从它到下一架信号机是一个区间，里面只让进一列车。')],
  [t('灯的意思'), t('红灯停车；黄灯，前面只空着一个区间；绿灯，空着两个以上。')],
  [t('进站信号机'), t('本来的股道有车，就自己扳道岔，把车引到空着的股道。单线会车靠它。')],
  [t('架几架'), t('同方向绕圈的，信号机要比列车多一架，车才跑得顺。')],
];

function Group({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="group-title">
        {title}
        {note && <span className="group-note">{note}</span>}
      </h3>
      {children}
    </section>
  );
}

/** All the track there is, that of each system by itself and a shelf at a time. */
function Track() {
  const [system, setSystem] = useKept('system');
  const [open, setOpen] = useKept('shelf');
  const [bed, setBed] = useKept('bed');
  const shelves = SHELVES[system];
  const shelf = shelves.find(({ id }) => id === open) ?? shelves[0];
  const lying = bedOn(shelf, bed);
  const groups = contents(shelf, bed);
  const own = shelf.id === OWN_SHELF;
  return (
    <>
      <div className="segmented wide systems" role="group" aria-label={t('哪一家的轨道')}>
        {(['t', 'k'] as const).map((of) => (
          <button key={of} aria-pressed={of === system} title={t('尺寸和接头照着 {range}', { range: SYSTEMS[of].range })} onClick={() => setSystem(of)}>
            {SYSTEMS[of].name}
            <span className="maker">{SYSTEMS[of].maker}</span>
          </button>
        ))}
      </div>
      <ShelfNames
        about={t('哪一类轨道')}
        names={shelves.map(({ name }) => name)}
        open={shelves.indexOf(shelf)}
        onOpen={(at) => setOpen(shelves[at].id)}
        across={6}
      />
      {shelf.beds && (
        <div className="segmented wide" role="group" aria-label={t('铺在什么上面')}>
          {shelf.beds.map((on) => (
            <button key={on} aria-pressed={on === lying} onClick={() => setBed(on)}>
              {LYING[on]}
            </button>
          ))}
        </div>
      )}
      {(own || slopes(groups)) && <Slope />}
      {/* another shelf is seen from its top */}
      <div key={`${system}${shelf.id}${lying}`} className="parts-list">
        {own && <OwnTrack system={system} card={(id) => <TrackPart key={id} def={getDef(id)} />} />}
        {groups.map(({ title, note, parts, signals }, i) => (
          <Group key={i} title={title} note={note}>
            {parts.map((def) => (
              <TrackPart key={def.id} def={def} />
            ))}
            {signals?.map((label) => <SignalPart key={label.kind} {...label} />)}
            {signals && <Rules rules={RULES} />}
          </Group>
        ))}
      </div>
    </>
  );
}

export function PartsBox() {
  const [tab, setTab] = useKept('tab');
  /** Whoever turns to something else has done with the ground, and does not mean to pile it up with the next click. */
  const turnTo = (next: Tab): void => {
    const { tool, pickBrush } = useStore.getState();
    if (tool.type === 'terrain' && next !== 'ground') pickBrush(tool.brush);
    setTab(next);
  };
  return (
    <aside className="panel parts" aria-label={t('零件盒')}>
      <h2>{t('零件盒')}</h2>
      <p className="sub">{TABS.find((one) => one.tab === tab)!.about}</p>
      <div className="segmented wide" role="tablist" aria-label={t('零件种类')}>
        {TABS.map((one) => (
          <button key={one.tab} role="tab" aria-selected={one.tab === tab} onClick={() => turnTo(one.tab)}>
            {one.name}
          </button>
        ))}
      </div>
      {tab === 'track' ? <Track /> : tab === 'scenery' ? <SceneryParts /> : <GroundTools />}
    </aside>
  );
}
