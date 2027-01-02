import type { RefCallback } from 'react';
import { reportOn } from '../../app/inspect';
import { shownNow, useStore, isFixed } from '../../app/store';
import { midOf } from '../../core/layout';
import type { Pose } from '../../core/math';
import { t } from '../../lang';
import { pins } from '../../scene/shown/pins';
import { pointAt } from './CheckList';

/** Has a pin kept at a spot on the table for as long as it is there. */
const standAt = (spot: Pose): RefCallback<HTMLElement> => (pin) => {
  if (!pin) return;
  pins.set(pin, spot);
  return () => void pins.delete(pin);
};

const Drop = () => (
  <svg viewBox="-13 -34 26 34" aria-hidden>
    <path d="M0 0C-3 -7 -11 -12.5 -11 -21.5A11 11 0 0 1 11 -21.5C11 -12.5 3 -7 0 0Z" />
  </svg>
);

/** One for everything that has been found, with the number that it has in the list. */
function Found() {
  const { faults, real } = useStore(reportOn);
  const shown = useStore((s) => shownNow(s)?.key);
  return [...faults, ...real].map((finding, i) => (
    <button
      key={finding.key}
      ref={standAt(finding.spot)}
      className="pin"
      data-real={i >= faults.length || undefined}
      aria-pressed={shown === finding.key}
      aria-label={t('第 {i} 条', { i: i + 1 })}
      onClick={() => pointAt(finding)}
    >
      <Drop />
      <span>{i + 1}</span>
    </button>
  ));
}

/** One on each of the things that a line of the list is about, which may be small and far apart. */
function Picked() {
  const shown = useStore(shownNow);
  const topo = useStore((s) => s.topo);
  if (!shown) return null;
  const spots = [...shown.pieces.map((id) => midOf(topo.pieces.get(id)!)), ...shown.spots];
  return spots.map((spot, i) => (
    <span key={i} ref={standAt(spot)} className="pin picked">
      <Drop />
    </span>
  ));
}

/** The pins that stick in the table while the list of its parts is open, or that of its faults. */
export function Pins() {
  const checking = useStore((s) => s.drawer === 'check');
  const inCab = useStore((s) => isFixed(s.seat));
  return !inCab && <div className="pins">{checking ? <Found /> : <Picked />}</div>;
}
