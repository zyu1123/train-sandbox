import { useState } from 'react';
import { type Abroad, type Wish, regionHere, useStore } from '../../app/store';
import { middleOf } from '../../core/board';
import { REGIONS, type Region, isEverywhere, kindIn } from '../../core/scenery';
import { t } from '../../lang';
import { useSceneryPortrait } from '../../scene/portraits/scenery';
import { variantsOf } from '../../scene/scenery/looks';
import { OwnThings } from '../own/OwnThings';
import { SHELVES, type SceneryLabel } from '../scenery';
import { OWN_THINGS, kept } from './kept';
import { pulling } from './pulling';
import { ShelfNames } from './ShelfNames';

/** This kind of thing with one of these looks, if they matter. Undefined if it has none of them. */
function wishFor(kind: string, looks?: readonly string[]): Wish | undefined {
  if (!looks) return { kind };
  const known = variantsOf(kind);
  const variants = looks.flatMap((look) => known.get(look) ?? []);
  return variants.length ? { kind, looks: variants } : undefined;
}

/** What to take in hand for one of the parts, and what that is in other parts of the world, if there is the same thing there. */
const wishesFor = ({ kind, looks }: SceneryLabel): [what: Wish, abroad: Abroad<Wish>] => [
  wishFor(kind, looks) ?? { kind },
  Object.fromEntries((isEverywhere(kind) ? REGIONS : []).flatMap((region) => {
    const wish = wishFor(kindIn(region, kind), looks);
    return wish ? [[region, wish]] : [];
  })),
];

/** Something to stand on the table, with a picture of the model itself as it is in this part of the world, or in Japan. */
function SceneryPart({ part, region }: { part: SceneryLabel; region: Region }) {
  const { detail, looks } = part;
  const name = t(part.name);
  const [what, abroad] = wishesFor(part);
  const { kind } = abroad[region] ?? what;
  const picture = useSceneryPortrait(kind, looks?.[0] ?? [...variantsOf(kind).keys()][0]);
  const held = useStore(({ tool }) => tool.type === 'scenery' && tool.kind === what.kind && tool.looks?.join() === what.looks?.join());
  return (
    <button className="stamp" aria-pressed={held} {...pulling(held, () => useStore.getState().pickScenery(what, abroad))} title={detail ? t('{name}：{about}', { name, about: t(detail) }) : name}>
      <span className="stamp-picture">{picture && <img src={picture} alt="" draggable={false} />}</span>
      <span className="stamp-name">{name}</span>
    </button>
  );
}

/** All the scenery there is, a shelf at a time. Pictures are taken only of what is on the open one. */
export function SceneryParts() {
  const [open, setOpen] = useState(kept.scenery);
  const region = useStore((s) => regionHere(s, ...middleOf(s.layout.board)));
  const shelf = SHELVES[open];
  return (
    <>
      <ShelfNames about={t('哪一类场景')} names={[...SHELVES.map(({ name }) => t(name)), t('我的')]} open={open} onOpen={(at) => setOpen((kept.scenery = at))} across={6} />
      {open === OWN_THINGS ? (
        <OwnThings />
      ) : (
        <div key={shelf.name} className="parts-list stamps">
          {shelf.parts.map((part) => (
            <SceneryPart key={part.name} part={part} region={region} />
          ))}
        </div>
      )}
    </>
  );
}
