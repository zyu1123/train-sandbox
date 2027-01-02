import { useAir } from '../app/air';
import { t } from '../lang';

/** Turns day into night and back: a sun and a moon, and a knob that lies over the one that is out. */
export function Hour() {
  const night = useAir((s) => s.hour === 'night');
  return (
    <button className="btn hour" data-switch role="switch" aria-checked={night} aria-label={t('夜晚')} title={night ? t('现在是夜晚，点一下天亮（N）') : t('现在是白天，点一下天黑（N）')} onClick={() => useAir.getState().set({ hour: night ? 'day' : 'night', flows: false })}>
      <svg viewBox="0 0 44 22" aria-hidden>
        <rect className="track" x="1" y="1" width="42" height="20" rx="10" />
        <circle className="knob" cx="11" cy="11" r="8" />
        <g className="sun">
          <circle cx="11" cy="11" r="3" />
          <path d="M11 5v1.6M11 15.4V17M5 11h1.6M15.4 11H17M6.8 6.8l1.1 1.1M14.1 14.1l1.1 1.1M6.8 15.2l1.1-1.1M14.1 7.9l1.1-1.1" />
        </g>
        <path className="moon" d="M36.4 13.1a5.2 5.2 0 1 1-4.5-7.2 4.2 4.2 0 0 0 4.5 7.2z" />
      </svg>
    </button>
  );
}
