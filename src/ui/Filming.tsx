import { useEffect, useState } from 'react';
import { t } from '../lang';
import { canFilm, useFilm } from '../scene/film';
import { film } from './film';

/** Starts and ends a film of the table, and says how long it is by now. */
export function Filming() {
  const since = useFilm((s) => s.since);
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (since === null) return;
    const count = (): void => setSeconds(Math.floor((performance.now() - since) / 1000));
    count();
    const ticking = window.setInterval(count, 250);
    return () => window.clearInterval(ticking);
  }, [since]);

  const on = since !== null;
  return (
    <button className="btn filming" aria-pressed={on} disabled={!canFilm()} onClick={() => film()} title={on ? t('停止录像并存下来（P）') : t('只录沙盘和声音，按钮和面板都不会录进去，录的时候照常操作（P）')}>
      <i aria-hidden />
      {on ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : t('录像')}
    </button>
  );
}
