import type { CSSProperties } from 'react';
import { t } from '../lang';
import { type Volume, useSettings } from '../sound';
import { Slip } from './Slip';

/** What there is to turn up and down, from all of it to the smallest part. */
const DIALS: { which: Volume; name: string; about: string }[] = [
  { which: 'all', name: t('总音量'), about: t('所有的声音') },
  { which: 'trains', name: t('列车'), about: t('电机、柴油机、蒸汽、轮轨、车门和汽笛') },
  { which: 'world', name: t('环境'), about: t('鸟叫、蛙鸣、风和街上的声音') },
  { which: 'desk', name: t('操作'), about: t('拿起、放下、扳道岔和按钮') },
];

/** A loudspeaker, with waves in front of it or crossed out. */
function Speaker({ on }: { on: boolean }) {
  return (
    <svg className="speaker" viewBox="0 0 20 16" aria-hidden>
      <path className="speaker-body" d="M1.6 5.4h3.3L9.4 1.7v12.6L4.9 10.6H1.6z" />
      {on ? <path d="M12.3 5.2q1.7 2.8 0 5.6M15 3q3.2 5 0 10" /> : <path d="M12.6 5.3l5.2 5.4M17.8 5.3l-5.2 5.4" />}
    </svg>
  );
}

/** The button for the sound, and its dials. */
export function Sound() {
  const settings = useSettings();
  const { on, toggle, setVolume } = settings;
  return (
    <Slip name={t('声音')} title={on ? t('调音量（M 静音）') : t('已经静音（M 打开）')} mark={<Speaker on={on} />}>
      <div className="segmented wide" role="group" aria-label={t('开关')}>
        <button aria-pressed={on} onClick={() => on || toggle()}>
          {t('打开')}
        </button>
        <button aria-pressed={!on} onClick={() => on && toggle()}>
          {t('静音')}
        </button>
      </div>
      {DIALS.map(({ which, name, about }) => (
        <label key={which} className="volume" title={about} data-off={!on || undefined}>
          <span>{name}</span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(settings[which] * 100)}
            style={{ '--filled': `${settings[which] * 100}%` } as CSSProperties}
            onChange={(e) => setVolume(which, Number(e.target.value) / 100)}
            // the arrow keys are for the train again once it is let go
            onPointerUp={(e) => e.currentTarget.blur()}
          />
          <output>{Math.round(settings[which] * 100)}</output>
        </label>
      ))}
    </Slip>
  );
}
