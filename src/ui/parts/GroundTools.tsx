import { useStore } from '../../app/store';
import { BRUSHES, type Brush, type Size } from '../../core/terrain/brush';
import { t } from '../../lang';
import { Rules } from './Rules';

/** What each of them is called and does, and a picture of the ground when it is done: where it is grass, earth, water, and lines, of which some are only what was there before. */
const TOOLS: Record<Brush, { name: string; about: string; grass?: string; earth?: string; water?: string; lines: string; before?: string }> = {
  raise: {
    name: t('堆山'),
    about: t('按住不放，山越堆越高'),
    grass: 'M8 47C19 44 24 22 36 17C45 13 50 29 56 37C61 43 65 46 70 47Z',
    lines: 'M4 47H74M29 31C32 29 34 30 37 28M36 12V4M32.5 7.5L36 4L39.5 7.5',
  },
  dig: {
    name: t('挖低'),
    about: t('挖出一块洼地，深到见水就成了池塘'),
    earth: 'M4 25H19C27 26 28 42 39 42C50 42 51 26 59 25H74V52H4Z',
    water: 'M26 36C29 40 33 42 39 42C45 42 49 40 52 36Z',
    lines: 'M39 8V27M34.5 22.5L39 27L43.5 22.5',
  },
  river: {
    name: t('挖河'),
    about: t('拖到哪里，河就流到哪里'),
    grass: 'M3 6H75V52H3Z',
    water: 'M3 13C22 8 28 29 42 28C56 27 60 40 75 39V50C58 52 52 39 42 40C27 41 20 22 3 26Z',
    lines: 'M13 18C16 18 17 19 19 21M36 34C39 35 41 34 44 34M58 43C61 45 63 45 66 45',
  },
  smooth: {
    name: t('抹顺'),
    about: t('把凹凸和陡坡抹得圆一些'),
    grass: 'M4 47C18 46 22 27 39 27C56 27 60 46 74 47Z',
    lines: 'M4 47H74',
    before: 'M8 45L19 28L25 33L34 14L43 23L52 18L59 36L70 45',
  },
  level: {
    name: t('整平'),
    about: t('整成按下去那一点的高度，能在山上做出台地'),
    grass: 'M7 47L22 26H56L71 47Z',
    lines: 'M4 47H74M28 16H50M31.5 12.5L28 16L31.5 19.5M46.5 12.5L50 16L46.5 19.5',
  },
  clear: {
    name: t('复原'),
    about: t('刷过的地方变回平的桌面'),
    earth: 'M4 45H74V51H4Z',
    lines: 'M39 22V38M34.5 33.5L39 38L43.5 33.5',
    before: 'M8 45C19 42 24 18 36 13C45 9 50 27 56 35C61 41 65 44 70 45',
  },
};

const SIZES: readonly { size: Size; name: string }[] = [{ size: 0, name: t('小') }, { size: 1, name: t('中') }, { size: 2, name: t('大') }];

const RULES = [
  [t('隧道'), t('山堆到比轨道高 5 厘米以上，底下的轨道就变成隧道，洞口会自己砌好。道岔和桥不进山，山到那里会让开。')],
  [t('桥'), t('河从铁路桥和高架底下流过，桥墩一直立到河底。普通轨道要躺在地上，河到那里会留一段路堤。')],
  [t('房子和树'), t('跟着地面升降。挖河时站在河里的会收起来，撤销就回来。')],
];

function Tool({ brush }: { brush: Brush }) {
  const held = useStore((s) => s.tool.type === 'terrain' && s.tool.brush === brush);
  const pickBrush = useStore((s) => s.pickBrush);
  const { name, about, grass, earth, water, lines, before } = TOOLS[brush];
  return (
    <button className="stamp" aria-pressed={held} onClick={() => pickBrush(brush)} title={t('{name}：{about}', { name, about })}>
      <span className="stamp-picture">
        <svg className="ground-icon" viewBox="0 0 78 58" aria-hidden>
          {grass && <path className="grass" d={grass} />}
          {earth && <path className="earth" d={earth} />}
          {water && <path className="water" d={water} />}
          {before && <path className="before" d={before} />}
          <path className="lines" d={lines} />
        </svg>
      </span>
      <span className="stamp-name">{name}</span>
    </button>
  );
}

/** What the ground is worked on with. */
export function GroundTools() {
  const brush = useStore((s) => (s.tool.type === 'terrain' ? s.tool.brush : null));
  const size = useStore((s) => s.brushSize);
  const setBrushSize = useStore((s) => s.setBrushSize);
  const uneven = useStore((s) => !!s.layout.terrain);
  const levelAll = useStore((s) => s.levelAll);
  return (
    <div className="parts-list ground-tools">
      <div className="stamps">
        {BRUSHES.map((one) => (
          <Tool key={one} brush={one} />
        ))}
      </div>
      <div className="segmented wide" role="group" aria-label={t('大小')}>
        {SIZES.map(({ size: one, name }) => (
          <button key={one} aria-pressed={one === size} onClick={() => setBrushSize(one)}>
            {name}
          </button>
        ))}
      </div>
      <p className="sub">{brush ? TOOLS[brush].about : t('一次涂抹算一步，能撤销')}</p>
      <Rules rules={RULES} />
      <button className="btn quiet" disabled={!uneven} onClick={levelAll}>
        {t('整张推平')}
      </button>
    </div>
  );
}
