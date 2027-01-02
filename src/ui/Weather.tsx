import type { ReactNode } from 'react';
import { useAir } from '../app/air';
import type { Hour, Season, Weather as Sort } from '../core/air';
import { t } from '../lang';
import { Slip } from './Slip';

const SEASON: Readonly<Record<Season, string>> = { spring: t('春|季节'), summer: t('夏|季节'), autumn: t('秋|季节'), winter: t('冬|季节') };
const HOUR: Readonly<Record<Hour, string>> = { dawn: t('清晨'), day: t('白天'), dusk: t('黄昏'), night: t('夜晚') };
const SORT: Readonly<Record<Sort, string>> = { fair: t('晴|天气'), cloudy: t('阴|天气'), rain: t('雨|天气'), snow: t('雪|天气'), fog: t('雾|天气') };

const CLOUD = 'M5.2 9.8a3 3 0 0 1 .5-5.9 4.4 4.4 0 0 1 8.3.9 2.6 2.6 0 0 1 .4 5z';
/** The sun as it stands over the horizon, and a mark that says whether it goes up or down. */
const low = (way: string): ReactNode => (
  <>
    <path className="warm" d="M5.6 11.4a4.4 4.4 0 0 1 8.8 0z" />
    <path d={`M1.8 11.4h16.4M5 14.4h10M3.6 7.6l1.2.8M16.4 7.6l-1.2.8M10 1v3.4${way}`} />
  </>
);
const MOON = <path className="filled" d="M12.9 11.8A5.6 5.6 0 0 1 9 2.1a6.1 6.1 0 1 0 7 8 5.6 5.6 0 0 1-3.1 1.7z" />;
/** What there is in the sky, as a small sign of it. */
const SIGNS: Readonly<Record<Sort, ReactNode>> = {
  fair: (
    <>
      <circle className="filled" cx="10" cy="8" r="3.4" />
      <path d="M10 1.2v1.6M10 13.2v1.6M3.2 8h1.6M15.2 8h1.6M5.2 3.2l1.1 1.1M13.7 11.7l1.1 1.1M14.8 3.2l-1.1 1.1M6.3 11.7l-1.1 1.1" />
    </>
  ),
  cloudy: <path className="grey" d={CLOUD} transform="translate(0 1.2)" />,
  rain: (
    <>
      <path className="grey" d={CLOUD} />
      <path className="water" d="M6.6 11.8l-.9 2.6M10.3 11.8l-.9 2.6M14 11.8l-.9 2.6" />
    </>
  ),
  snow: (
    <>
      {[0, 60, 120, 180, 240, 300].map((turn) => (
        <path key={turn} className="water" d="M10 8V1.2M8.1 2.3L10 4.2l1.9-1.9" transform={`rotate(${turn} 10 8)`} />
      ))}
    </>
  ),
  fog: <path d="M3 4.3h9M14.5 4.3H17M3 8h2.5M8 8h9M3 11.7h7.5M13 11.7h4" />,
};

const HOURS: Readonly<Record<Hour, ReactNode>> = { dawn: low('M8.2 2.6L10 .9l1.8 1.7'), day: SIGNS.fair, dusk: low('M8.2 2.8L10 4.5l1.8-1.7'), night: MOON };
const TRUNK = 'M10 15V8.4';
const SEASONS: Readonly<Record<Season, ReactNode>> = {
  spring: (
    <>
      {[0, 72, 144, 216, 288].map((turn) => (
        <ellipse key={turn} className="pink" cx="10" cy="4.2" rx="2.1" ry="2.9" transform={`rotate(${turn} 10 8)`} />
      ))}
      <circle className="filled" cx="10" cy="8" r="1.3" />
    </>
  ),
  summer: (
    <>
      <path d={TRUNK} />
      <path className="green" d="M6.3 11a3.3 3.3 0 0 1-1-6.2 4.8 4.8 0 0 1 9.4 0 3.3 3.3 0 0 1-1 6.2z" />
      <path d="M10 11V7.6" />
    </>
  ),
  autumn: (
    <>
      <path className="warm" d="M4.6 12.6C3 6 8 1.8 16 2c.2 7.6-4.4 12.4-11.4 10.6z" />
      <path d="M2.6 14.8C5.6 11 8.6 8 12.4 5.6" />
    </>
  ),
  winter: <path d={`${TRUNK}M10 15L10 1.4M10 9.4L5.2 5.2M10 9.4l4.8-4.2M10 5.8L7.4 2.8M10 5.8l2.6-3M7.2 7V4M12.8 7V4M6 15h8`} />,
};

const Sign = ({ children }: { children: ReactNode }) => (
  <svg className="sky-sign" viewBox="0 0 20 16" aria-hidden>
    {children}
  </svg>
);

/** One of several things to choose, side by side: a sign for each, and below it what that means. */
function Row<T extends string>({ title, all, signs, chosen, onChoose, children }: { title: string; all: Readonly<Record<T, string>>; signs: Readonly<Record<T, ReactNode>>; chosen: T | null; onChoose: (one: T) => void; children?: ReactNode }) {
  return (
    <section className="setting">
      <h3>{title}</h3>
      <div className="segmented wide signs" role="group" aria-label={title}>
        {(Object.keys(all) as T[]).map((one) => (
          <button key={one} aria-pressed={one === chosen} onClick={() => onChoose(one)}>
            <Sign>{signs[one]}</Sign>
            {all[one]}
          </button>
        ))}
        {children}
      </div>
    </section>
  );
}

/** What time of the day it is on the table, and of the year. */
export function Time() {
  const { season, hour, flows, set } = useAir();
  return (
    <Slip
      name={t('时刻')}
      title={t('时刻和季节：{season}天，{hour}（N 换白天黑夜）|例如：春天，白天', { season: SEASON[season], hour: HOUR[hour] })}
      bare
      // a clock, and not the sun or the moon: the weather next to it may have a sun of its own
      mark={
        <Sign>
          <circle className="filled" cx="10" cy="8" r="6.6" />
          <path d="M10 4.2V8l2.7 1.7" />
        </Sign>
      }
    >
      <Row title={t('时刻')} all={HOUR} signs={HOURS} chosen={hour} onChoose={(hour) => set({ hour, flows: false })}>
        <button aria-pressed={flows} title={t('清晨、白天、黄昏、夜晚自己轮流来')} onClick={() => set({ flows: !flows })}>
          <Sign>
            <path d="M15.8 6.4A6.2 6.2 0 0 0 4.6 5M4.2 9.6A6.2 6.2 0 0 0 15.4 11M4.4 1.8V5h3.2M15.6 14.2V11h-3.2" />
          </Sign>
          {t('流转')}
        </button>
      </Row>
      <Row title={t('季节')} all={SEASON} signs={SEASONS} chosen={season} onChoose={(season) => set({ season })} />
    </Slip>
  );
}

/** The weather on the table. */
export function Weather() {
  const { weather, set } = useAir();
  return (
    <Slip name={t('天气')} title={t('天气：{weather}|例如：晴', { weather: SORT[weather] })} bare mark={<Sign>{SIGNS[weather]}</Sign>}>
      <Row title={t('天气')} all={SORT} signs={SIGNS} chosen={weather} onChoose={(weather) => set({ weather })} />
    </Slip>
  );
}
