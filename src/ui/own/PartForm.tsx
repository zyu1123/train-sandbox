import type { OwnWords, PartWords, Ride } from '../../core/own/model';
import { trainType } from '../../data/trains';
import { t } from '../../lang';
import { type PartAtWork, type Understood, tidied, turned } from '../../scene/own/bench';
import { Figure, stepsOf } from '../parts/Figure';
import { Line } from './Line';

/** What is to be said of one part of a model that the file does not say. */

const RIDES: readonly { ride: Ride; name: string; title: string }[] = [
  { ride: 'found', name: t('自己的|模型自带的转向架'), title: t('模型里的转向架认出来了：过弯时跟着转，车轮也会滚') },
  { ride: 'ours', name: t('配一副'), title: t('模型只有车身时，给它装上“跑法”那种车的转向架') },
  { ride: 'whole', name: t('不动|过弯时转向架不转'), title: t('整个模型连成一体，过弯时转向架不转') },
];

/** Vehicles wider than this brush against what stands beside the track. */
const WIDEST = 21.2;

const hexOf = (colour: readonly number[]): string => `#${colour.map((part) => part.toString(16).padStart(2, '0')).join('')}`;
const colourFrom = (hex: string): [number, number, number] => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)) as [number, number, number];

interface PartFormProps {
  what: OwnWords['what'];
  part: PartAtWork;
  /** How it has been understood, and what it looks like by now. Undefined until it has been drawn. */
  like: Understood | null | undefined;
  drawn: PartWords | undefined;
  /** The type of ours that it runs like. */
  type: string;
  onChange(part: PartAtWork): void;
}

function Turns({ what, part, onChange }: Pick<PartFormProps, 'what' | 'part' | 'onChange'>) {
  const isTrain = what === 'train';
  const turn = (how: 'round' | 'over' | 'aside', times = 1): void => onChange(Array.from({ length: times }).reduce<PartAtWork>((one) => turned(one, how, isTrain), part));
  return (
    <Line name={t('方向')}>
      <button className="btn small quiet" onClick={() => turn('round')} title={t('在桌面上转 90 度')}>
        {t('转一下')}
      </button>
      {isTrain && (
        <button className="btn small quiet" onClick={() => turn('round', 2)} title={t('车头车尾对调')}>
          {t('掉头')}
        </button>
      )}
      <button className="btn small quiet" onClick={() => turn('over')} title={t('模型竖起来或者倒着时，往前翻 90 度')}>
        {t('往前翻')}
      </button>
      <button className="btn small quiet" onClick={() => turn('aside')} title={t('模型侧躺着时，往旁边翻 90 度')}>
        {t('往旁翻')}
      </button>
    </Line>
  );
}

/** How large it is: somebody who knows the real one says it in metres. */
function Sizes({ what, part, drawn, type, onChange }: PartFormProps) {
  const isTrain = what === 'train';
  const { metres } = part;
  const name = isTrain ? t('真车长') : t('实物高');
  const [long, wide, high] = drawn?.size ?? [0, 0, 0];
  const scale = isTrain ? trainType(type).scale : 150;
  return (
    <>
      <Line name={name} note={drawn && t('桌上 {long} × {wide} × {high} mm，1:{scale}', { long: tidied(long), wide: tidied(wide), high: tidied(high), scale })}>
        <Figure name={name} bare unit={t('米')} value={metres} digits={2} limits={isTrain ? [2, 60] : [0.05, 400]} next={stepsOf(metres < 3 ? 0.1 : metres < 30 ? 0.5 : 5)} onChange={(to) => onChange({ ...part, metres: to })} />
      </Line>
      {isTrain && wide > WIDEST && <p className="own-warning">{t('车宽 {mm} mm，比一般的车宽，过站台和会车时会蹭到旁边', { mm: tidied(wide) })}</p>}
    </>
  );
}

function Lamps({ part, drawn, onChange }: Pick<PartFormProps, 'part' | 'drawn' | 'onChange'>) {
  const { lamps } = part;
  const [first, second] = drawn?.lamps.front.length ? drawn.lamps.front : (drawn?.lamps.rear ?? []);
  const seen = { high: tidied(first?.[1] ?? 8), apart: tidied(first && second ? Math.abs(first[2] - second[2]) : 0) };
  const spots = typeof lamps === 'object' ? lamps : null;
  return (
    <Line name={t('车灯')}>
      <div className="segmented">
        <button aria-pressed={lamps === undefined} onClick={() => onChange({ ...part, lamps: undefined })} title={t('认得出灯就用模型的，认不出就装在车头常见的位置')}>
          {t('自动')}
        </button>
        <button aria-pressed={!!spots} onClick={() => spots ?? onChange({ ...part, lamps: seen })}>
          {t('自己定')}
        </button>
        <button aria-pressed={lamps === 'none'} onClick={() => onChange({ ...part, lamps: 'none' })}>
          {t('不要|不装车灯')}
        </button>
      </div>
      {spots && (
        <>
          <Figure name={t('高|车灯离铁轨多高')} unit="mm" value={spots.high} limits={[1, 30]} next={stepsOf(0.5)} onChange={(high) => onChange({ ...part, lamps: { ...spots, high } })} />
          <Figure name={t('间距|两盏车灯隔多远')} unit="mm" value={spots.apart} limits={[0, 20]} next={stepsOf(0.5)} onChange={(apart) => onChange({ ...part, lamps: { ...spots, apart } })} />
        </>
      )}
    </Line>
  );
}

function Paints({ what, part, onChange }: Pick<PartFormProps, 'what' | 'part' | 'onChange'>) {
  const { coat } = part;
  if (!coat) return null;
  const names = what === 'train' ? { walls: t('车身'), roof: t('车顶'), under: t('车底') } : { walls: t('墙面'), roof: t('屋顶'), under: t('底座') };
  return (
    <Line name={t('颜色')}>
      {(['walls', 'roof', 'under'] as const).map((where) => (
        <label key={where} className="own-paint">
          <input type="color" value={hexOf(coat[where])} onChange={(e) => onChange({ ...part, coat: { ...coat, [where]: colourFrom(e.target.value) } })} />
          {names[where]}
        </label>
      ))}
    </Line>
  );
}

export function PartForm(props: PartFormProps) {
  const { what, part, like, drawn, onChange } = props;
  const isTrain = what === 'train';
  const ride = part.ride ?? like?.ride;
  const long = drawn?.size[0] ?? 0;
  return (
    <>
      <Turns what={what} part={part} onChange={onChange} />
      <Sizes {...props} />
      {isTrain && (
        <Line name={t('转向架')}>
          <div className="segmented">
            {RIDES.map((one) => (
              <button key={one.ride} aria-pressed={one.ride === ride} disabled={one.ride === 'found' && like?.hasTrucks === false} title={one.title} onClick={() => onChange({ ...part, ride: one.ride, lift: undefined })}>
                {one.name}
              </button>
            ))}
          </div>
          {like?.ride === 'ours' && long > 0 && (
            <Figure name={t('离车端')} unit="mm" value={tidied(like.ends * long)} limits={[tidied(0.05 * long), tidied(0.45 * long)]} next={stepsOf(1)} onChange={(mm) => onChange({ ...part, ends: mm / long })} />
          )}
        </Line>
      )}
      <Line name={isTrain ? t('离铁轨') : t('离地面')}>
        <Figure name={isTrain ? t('离铁轨') : t('离地面')} bare unit="mm" value={part.lift ?? like?.lift ?? 0} limits={[-10, 30]} next={stepsOf(0.2)} onChange={(lift) => onChange({ ...part, lift })} />
      </Line>
      {isTrain && <Lamps part={part} drawn={drawn} onChange={onChange} />}
      <Paints what={what} part={part} onChange={onChange} />
    </>
  );
}
