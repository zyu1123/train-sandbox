import { useEffect, useState } from 'react';
import { gauges } from '../../app/gauges';
import { useStore } from '../../app/store';
import { t } from '../../lang';
import { CloseButton } from '../Drawer';
import { Frames } from './frames';
import { type Line, readings, report } from './readings';

/** The key that shows it, as in some other games. Nothing else tells of it: it is there to find out what makes the sandbox slow. */
const KEY = 'F3';
/** Milliseconds from one reading to the next. */
const OFTEN = 500;

/** What the computer has to do at the moment, and how it copes with it. */
export function Monitor() {
  const [isOpen, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== KEY) return;
      e.preventDefault();
      if (!e.repeat) setOpen((was) => !was);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return isOpen && <Readings onClose={() => setOpen(false)} />;
}

function Readings({ onClose }: { onClose: () => void }) {
  const [lines, setLines] = useState<Line[]>([]);

  useEffect(() => {
    const frames = new Frames();
    let left = false;
    const read = async (): Promise<void> => {
      const processes = (await globalThis.memoryUse?.processes()) ?? null;
      if (!left) setLines(readings(frames, processes));
    };
    gauges.onPicture = (gap, work) => frames.add(performance.now(), gap, work);
    void read();
    const timer = window.setInterval(read, OFTEN);
    return () => {
      left = true;
      gauges.onPicture = null;
      window.clearInterval(timer);
    };
  }, []);

  const copy = (): void => {
    void navigator.clipboard.writeText(report(lines)).then(() => useStore.getState().notify(t('性能数据复制好了，可以粘贴给别人看'), true));
  };

  return (
    <section className="panel monitor" aria-label={t('性能监控')}>
      <header className="drawer-head">
        <h2>{t('性能监控')}</h2>
        <button className="btn" onClick={copy}>
          {t('复制')}
        </button>
        <CloseButton keyName={KEY} onClose={onClose} />
      </header>
      <dl>
        {lines.map(([name, reading], i) => (
          <div key={i}>
            <dt>{name}</dt>
            <dd>{reading}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
