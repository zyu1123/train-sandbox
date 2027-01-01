import type { Goods } from '../../data/trains';
import { t } from '../../lang';

/** Whole trains to choose from, as there really are behind such an engine. */
export function MakeUps({ goods, chosen, onPick }: { goods: Goods; chosen?: Goods['makeUps'][number]; onPick(one: Goods['makeUps'][number]): void }) {
  return (
    <div className="chips" role="group" aria-label={t('整列编组')}>
      {goods.makeUps.map((one) => (
        <button key={one.name} className="chip" aria-pressed={one === chosen} onClick={() => onPick(one)}>
          {t(one.name)}
        </button>
      ))}
    </div>
  );
}
