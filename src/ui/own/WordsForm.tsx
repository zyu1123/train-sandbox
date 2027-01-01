import { LONGEST_ABOUT, type OwnWords } from '../../core/own/model';
import { LONGEST_NAME } from '../../core/save';
import { COUNTRIES, TRAINS, countryOf, trainType } from '../../data/trains';
import { t } from '../../lang';
import { canHaul } from '../../scene/own/bench';
import { Figure, stepsOf } from '../parts/Figure';
import { Line } from './Line';
import type { Words } from './atWork';

/** All the types of ours, to choose from. */
function Types({ value, onPick }: { value: string; onPick(id: string): void }) {
  return (
    <select value={value} onChange={(e) => onPick(e.target.value)} title={t('声音、快慢、比例和灯都跟着它')}>
      {COUNTRIES.map((country) => (
        <optgroup key={country} label={t(country)}>
          {TRAINS.filter((type) => countryOf(type) === country).map(({ id, name }) => (
            <option key={id} value={id}>
              {t(name)}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

/** What is written on the card of a train or of a thing that somebody brings along, and how it runs or where it may stand. */
export function WordsForm({ what, words, onChange }: { what: OwnWords['what']; words: Words; onChange(changes: Partial<Words>): void }) {
  const { name, about, like, top, hauls, free } = words;
  const type = trainType(like);
  return (
    <>
      <Line name={t('名字')}>
        <input type="text" value={name} maxLength={LONGEST_NAME} placeholder={what === 'train' ? t('我的列车') : t('我的模型')} aria-label={t('名字')} onChange={(e) => onChange({ name: e.target.value })} />
      </Line>
      <Line name={t('说明')}>
        <textarea value={about} rows={2} maxLength={LONGEST_ABOUT} placeholder={t('可以不写')} aria-label={t('说明')} onChange={(e) => onChange({ about: e.target.value })} />
      </Line>
      {what === 'train' ? (
        <>
          <Line name={t('跑法')} note={t('声音、快慢和比例跟它一样')}>
            <Types value={type.id} onPick={(id) => onChange({ like: id, top: undefined, hauls: false })} />
          </Line>
          <Line name={t('最高速度')}>
            <Figure name={t('最高速度')} bare unit="km/h" value={top ?? type.maxSpeedKmh} digits={0} limits={[5, 600]} next={stepsOf(10)} onChange={(to) => onChange({ top: to })} />
          </Line>
          {canHaul(type) && (
            <Line name={t('车厢')}>
              <div className="segmented">
                <button aria-pressed={!hauls} onClick={() => onChange({ hauls: false })}>
                  {t('只跑自己')}
                </button>
                <button aria-pressed={hauls} onClick={() => onChange({ hauls: true })} title={t('跟它拉一样的车，在车库里编组')}>
                  {t('拉 {train} 的车', { train: t(type.name) })}
                </button>
              </div>
            </Line>
          )}
        </>
      ) : (
        <Line name={t('摆在哪')}>
          <div className="segmented">
            <button aria-pressed={!free} onClick={() => onChange({ free: false })}>
              {t('空地上')}
            </button>
            <button aria-pressed={free} onClick={() => onChange({ free: true })} title={t('跟轨道、别的东西叠在一起也行')}>
              {t('哪里都行')}
            </button>
          </div>
        </Line>
      )}
    </>
  );
}
