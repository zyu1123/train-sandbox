import { useEffect, useRef, useState } from 'react';
import { useStore } from '../app/store';
import { t } from '../lang';
import { CLICK_SLOP } from '../scene/crowds';

/** Milliseconds that the word about how to get back stays, and after which a mouse at rest is no longer to be seen. */
const [STAYS, RESTS] = [4000, 2000];

/** Nothing is over the table while somebody only looks at it. At first a word is said about how to get back, and once more after a click, for whoever looks for something to press. */
export function Admiring() {
  const admire = useStore((s) => s.admire);
  const word = useRef<HTMLParagraphElement>(null);
  const [isSaid, setSaid] = useState(true);
  const [isStill, setStill] = useState(false);

  useEffect(() => {
    let [leaving, resting] = [0, 0];
    let [at, pressed] = [{ x: NaN, y: NaN }, { x: NaN, y: NaN }];
    const speak = (): void => {
      setSaid(true);
      window.clearTimeout(leaving);
      // it stays for as long as somebody is about to click it
      leaving = window.setTimeout(() => (word.current?.matches(':hover') ? speak() : setSaid(false)), STAYS);
    };
    const move = (): void => {
      setStill(false);
      window.clearTimeout(resting);
      resting = window.setTimeout(() => setStill(true), RESTS);
    };
    const onMove = ({ clientX: x, clientY: y }: PointerEvent): void => {
      // when the mouse is hidden, some browsers say that it has moved
      if (x === at.x && y === at.y) return;
      at = { x, y };
      move();
    };
    const onPress = ({ clientX: x, clientY: y }: PointerEvent): void => void (pressed = { x, y });
    // and not a drag of the camera
    const onClick = ({ clientX: x, clientY: y }: MouseEvent): void => void (Math.hypot(x - pressed.x, y - pressed.y) <= CLICK_SLOP && speak());

    speak();
    move();
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerdown', onPress);
    window.addEventListener('click', onClick);
    return () => {
      window.clearTimeout(leaving);
      window.clearTimeout(resting);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onPress);
      window.removeEventListener('click', onClick);
    };
  }, []);

  return (
    <div className="admiring" data-still={isStill || undefined}>
      {isSaid && (
        <p ref={word} className="toast" role="status">
          {t('观景模式 · 镜头照常能动')}
          <span className="press">
            <button className="btn small quiet" onClick={() => admire(false)}>
              {t('回来')}
            </button>
            <kbd>Esc</kbd>
          </span>
        </p>
      )}
    </div>
  );
}
