import { useEffect, useState } from 'react';
import { t } from '../../lang';
import { takeIn } from './files';

const holdsFiles = (e: DragEvent): boolean => !!e.dataTransfer?.types.includes('Files');

/** A file dragged over the window is a layout that somebody has sent: it can be let go of anywhere. */
export function DropFiles() {
  const [over, setOver] = useState(false);

  useEffect(() => {
    const onOver = (e: DragEvent): void => {
      if (!holdsFiles(e)) return;
      e.preventDefault();
      setOver(true);
    };
    // between two things on the page it leaves one for the other, and the page for nothing
    const onLeave = (e: DragEvent): void => {
      if (!e.relatedTarget) setOver(false);
    };
    const onDrop = (e: DragEvent): void => {
      if (!holdsFiles(e)) return;
      e.preventDefault();
      setOver(false);
      void takeIn(e.dataTransfer!.files);
    };
    window.addEventListener('dragover', onOver);
    window.addEventListener('dragleave', onLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragover', onOver);
      window.removeEventListener('dragleave', onLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, []);

  return over ? (
    <div className="drop-here">
      <p className="panel">{t('松手，把这张布局铺到桌上')}</p>
    </div>
  ) : null;
}
