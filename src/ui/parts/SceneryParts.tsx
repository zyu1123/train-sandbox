import { useState } from 'react';
import { type Wish, isChinaHere, useStore } from '../../app/store';
import { middleOf } from '../../core/board';
import { chineseOf, isInBoth } from '../../core/scenery';
import { t } from '../../lang';
import { useSceneryPortrait } from '../../scene/portraits/scenery';
import { variantsOf } from '../../scene/scenery/looks';
import { SHELVES, type SceneryLabel } from '../scenery';
import { pulling } from './pulling';
import { ShelfNames } from './ShelfNames';

/** This kind of thing with one of these looks, if they matter. Undefined if it has none of them. */
function wishFor(kind: string, looks?: readonly string[]): Wish | undefined {
  if (!looks) return { kind };
  const known = variantsOf(kind);
  const variants = looks.flatMap((look) => known.get(look) ?? []);
  return variants.length ? { kind, looks: variants } : undefined;
}

/** What to take in hand for one of the parts, and what that is where it is China, if there is the same thing there. */
const wishesFor = ({ kind, looks }: SceneryLabel): [what: Wish, china?: Wish] => [
  wishFor(kind, looks) ?? { kind },
  isInBoth(kind) ? wishFor(chineseOf(kind), looks) : undefined,
];

/** Something to stand on the table, with a picture of the model itself as it is `inChina`, or in Japan. */
function SceneryPart({ part, inChina }: { part: SceneryLabel; inChina: boolean }) {
  const { detail, looks } = part;
  const name = t(part.name);
  const [what, china] = wishesFor(part);
  const { kind } = (inChina && china) || what;
  const picture = useSceneryPortrait(kind, looks?.[0] ?? [...variantsOf(kind).keys()][0]);
  const held = useStore(({ tool }) => tool.type === 'scenery' && tool.kind === what.kind && tool.looks?.join() === what.looks?.join());
  return (
    <button className="stamp" aria-pressed={held} {...pulling(held, () => useStore.getState().pickScenery(what, china))} title={detail ? t('{name}：{about}', { name, about: t(detail) }) : name}>
      <span className="stamp-picture">{picture && <img src={picture} alt="" draggable={false} />}</span>
      <span className="stamp-name">{name}</span>
    </button>
  );
}

/** The shelf that was open when the box was last put away: that is where it opens again. */
let last = 0;

/** All the scenery there is, a shelf at a time. Pictures are taken only of what is on the open one. */
export function SceneryParts() {
  const [open, setOpen] = useState(last);
  const inChina = useStore((s) => isChinaHere(s, ...middleOf(s.layout.board)));
  const shelf = SHELVES[open];
  return (
    <>
      <ShelfNames about={t('哪一类场景')} names={SHELVES.map(({ name }) => t(name))} open={open} onOpen={(at) => setOpen((last = at))} across={7} />
      <div key={shelf.name} className="parts-list stamps">
        {shelf.parts.map((part) => (
          <SceneryPart key={part.name} part={part} inChina={inChina} />
        ))}
      </div>
    </>
  );
}
