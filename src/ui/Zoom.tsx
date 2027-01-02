import type { CSSProperties } from 'react';
import { useStore, isFixed } from '../app/store';
import { t } from '../lang';
import { MOST, useZoom, zoomTo } from '../scene/camera/zoom';

/** So many steps from one end of the slider to the other, every one of which makes things larger by the same part. */
const STEPS = 200;
/** What a click on plus does. */
const CLICK = 1.25;

const shown = (times: number): string => `${times < 10 ? times.toFixed(1) : Math.round(times)}×`;

/** How near the camera is: a slider at the edge of the window, with a button at either end. */
export function Zoom() {
  const { times, least, wanted } = useZoom();
  // whoever is on the train cannot go nearer
  const fixed = useStore((s) => isFixed(s.seat));
  const now = wanted ?? times;
  const part = Math.min(Math.max(Math.log(now / least) / Math.log(MOST / least), 0), 1);
  return (
    <div className="panel zoom" role="group" aria-label={t('镜头远近')}>
      <button className="btn" disabled={fixed} onClick={() => zoomTo(now * CLICK)} title={t('拉近（=）')} aria-label={t('拉近（=）')}>
        +
      </button>
      <input
        type="range"
        min={0}
        max={STEPS}
        value={Math.round(part * STEPS)}
        disabled={fixed}
        style={{ '--filled': `${part * 100}%` } as CSSProperties}
        aria-label={t('镜头远近')}
        aria-valuetext={shown(now)}
        title={t('镜头远近，1× 是站在桌边看')}
        onChange={(e) => zoomTo(least * (MOST / least) ** (Number(e.target.value) / STEPS))}
        // the arrows go back to driving the train
        onPointerUp={(e) => e.currentTarget.blur()}
      />
      <button className="btn" disabled={fixed} onClick={() => zoomTo(now / CLICK)} title={t('拉远（-）')} aria-label={t('拉远（-）')}>
        −
      </button>
      <button className="btn times" disabled={fixed} onClick={() => zoomTo(1)} title={t('回到 1×')}>
        {shown(now)}
      </button>
    </div>
  );
}
