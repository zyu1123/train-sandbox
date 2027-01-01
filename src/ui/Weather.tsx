import type { ReactNode } from 'react';
import { useAir } from '../app/air';
import type { Hour, Season, Weather as Sort } from '../core/air';
import { t } from '../lang';
import { Slip } from './Slip';

const SEASON: Readonly<Record<Season, string>> = { spring: t('春|季节'), summer: t('夏|季节'), autumn: t('秋|季节'), winter: t('冬|季节') };
const HOUR: Readonly<Record<Hour, string>> = { dawn: t('清晨'), day: t('白天'), dusk: t('黄昏'), night: t('夜晚') };
const SORT: Readonly<Record<Sort, string>> = { fair: t('晴|天气'), cloudy: t('阴|天气'), rain: t('雨|天气'), snow: t('雪|天气'), fog: t('雾|天气') };

const CLOUD = 'M5.2 9.8a3 3 0 0 1 .5-5.9 4.4 4.4 0 0 1 8.3.9 2.6 2.6 0 0 1 .4 5z';
/** What there is in the sky, as a small sign of it. */
const SIGNS: Readonly<Record<Sort | 'night', ReactNode>> = {
  fair: (
    <>
      <circle className="filled" cx="10" cy="8" r="3.4" />
      <path d="M10 1.2v1.6M10 13.2v1.6M3.2 8h1.6M15.2 8h1.6M5.2 3.2l1.1 1.1M13.7 11.7l1.1 1.1M14.8 3.2l-1.1 1.1M6.3 11.7l-1.1 1.1" />
    </>
  ),
  night: <path className="filled" d="M12.9 11.8A5.6 5.6 0 0 1 9 2.1a6.1 6.1 0 1 0 7 8 5.6 5.6 0 0 1-3.1 1.7z" />,
  cloudy: <path className="filled" d={CLOUD} transform="translate(0 1.2)" />,
  rain: (
    <>
      <path className="filled" d={CLOUD} />
      <path d="M6.6 11.8l-.9 2.6M10.3 11.8l-.9 2.6M14 11.8l-.9 2.6" />
    </>
  ),
  snow: <path d="M10 1.6v12.8M4.5 4.8l11 6.4M15.5 4.8l-11 6.4M8.3 2.9L10 4.4l1.7-1.5M8.3 13.1l1.7-1.5 1.7 1.5" />,
  fog: <path d="M3 4.3h9M14.5 4.3H17M3 8h2.5M8 8h9M3 11.7h7.5M13 11.7h4" />,
};

/** One of several things to choose, side by side. */
function Row<T extends string>({ title, all, chosen, onChoose, children }: { title: string; all: Readonly<Record<T, string>>; chosen: T | null; onChoose: (one: T) => void; children?: ReactNode }) {
  return (
    <section className="setting">
      <h3>{title}</h3>
      <div className="segmented wide" role="group" aria-label={title}>
        {(Object.keys(all) as T[]).map((one) => (
          <button key={one} aria-pressed={one === chosen} onClick={() => onChoose(one)}>
            {all[one]}
          </button>
        ))}
        {children}
      </div>
    </section>
  );
}

/** The season, the hour and the weather on the table. */
export function Weather() {
  const { season, hour, weather, flows, set } = useAir();
  return (
    <Slip
      name={t('天气')}
      title={t('{season}天，{hour}，{weather}|例如：春天，白天，晴', { season: SEASON[season], hour: HOUR[hour], weather: SORT[weather] })}
      mark={
        <svg className="sky-sign" viewBox="0 0 20 16" aria-hidden>
          {SIGNS[weather === 'fair' && hour === 'night' ? 'night' : weather]}
        </svg>
      }
    >
      <Row title={t('季节')} all={SEASON} chosen={season} onChoose={(season) => set({ season })} />
      <Row title={t('时刻')} all={HOUR} chosen={hour} onChoose={(hour) => set({ hour, flows: false })}>
        <button aria-pressed={flows} title={t('清晨、白天、黄昏、夜晚自己轮流来')} onClick={() => set({ flows: !flows })}>
          {t('流转')}
        </button>
      </Row>
      <Row title={t('天气')} all={SORT} chosen={weather} onChoose={(weather) => set({ weather })} />
    </Slip>
  );
}
