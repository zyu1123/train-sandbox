import { useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo } from 'react';
import type * as THREE from 'three';
import { canPick, tableSeen, useStore } from '../../app/store';
import type { PlacedPiece, SceneryItem } from '../../core/layout';
import { type Drawn, isDrawn } from '../../core/roads/drawn';
import { strandsAlone, strandsOf } from '../../core/roads/strands';
import { CLIMB, railsBy } from '../../core/roads/track';
import { pointing } from '../crowds';
import { MAT } from '../drawing/look';
import { groundAt, useGround } from '../terrain/useGround';
import { RoadHandles } from './handles';
import { Patches, waysOf } from './patches';
import { RoadKnobs } from './RoadKnobs';
import { stripOver } from './strip';

/** The roads that are drawn from spot to spot, and where they meet. */

const NONE: readonly string[] = [];
const NOTHING: readonly PlacedPiece[] = [];

/** A wash over all of one road. */
function Washed({ road, pieces, material }: { road: Drawn; pieces: readonly PlacedPiece[]; material: THREE.Material }) {
  const ground = useGround();
  const strip = useMemo(() => stripOver(road, ground, railsBy(strandsAlone([road]), pieces, CLIMB, groundAt(ground))), [road, ground, pieces]);
  useEffect(() => () => strip.dispose(), [strip]);
  return <mesh geometry={strip} material={material} />;
}

/** The roads that somebody has hold of, and the track that lies beside them there: what is being drawn or pulled, or has been picked up off the table. */
function useHeld(): { roads: readonly Drawn[]; pieces: readonly PlacedPiece[]; look: (road: Drawn) => THREE.Material } {
  const prop = useStore((s) => (s.prop && isDrawn(s.prop.item) ? s.prop : null));
  const aloft = useStore((s) => (s.aloft?.items.some(isDrawn) ? s.aloft : null));
  return useMemo(() => {
    const [items, pieces, isSnapped, isBlocked]: [readonly SceneryItem[], readonly PlacedPiece[], boolean, (id: string) => boolean] = aloft
      ? [aloft.items, aloft.pieces, aloft.snapped && !aloft.against.size, (id) => aloft.against.has(id)]
      : [prop ? [prop.item] : [], NOTHING, !!prop?.snapped, () => !!prop?.blocked];
    return { roads: items.filter(isDrawn), pieces, look: ({ id }) => (isBlocked(id) ? MAT.blockedAll : isSnapped ? MAT.selectedAll : MAT.hoverAll) };
  }, [prop, aloft]);
}

export function Roads() {
  const { scenery, pieces: laid } = useStore((s) => tableSeen(s).layout);
  const selected = useStore((s) => s.selected);
  const hovered = useStore((s) => s.hovered);
  const picked = useStore((s) => (s.tool.type === 'area' ? s.tool.picked : NONE));
  const active = useStore((s) => canPick(s) && s.drawer !== 'size');
  const ground = useGround();
  const invalidate = useThree((s) => s.invalidate);
  const held = useHeld();

  // those in hand are there already, with all their junctions: the one that is drawn in the place of the one that it goes on from
  const [roads, pieces] = useMemo((): [readonly SceneryItem[], readonly PlacedPiece[]] => {
    const names = new Set(held.roads.map(({ id }) => id));
    return [names.size ? [...scenery.filter(({ id }) => !names.has(id)), ...held.roads] : scenery, held.pieces.length ? [...laid, ...held.pieces] : laid];
  }, [scenery, laid, held]);
  const patches = useMemo(() => new Patches(), []);
  useLayoutEffect(() => {
    const strands = strandsOf(roads);
    patches.show(waysOf(strands, strands.length ? railsBy(strands, pieces, CLIMB, groundAt(ground)) : []), ground);
    invalidate();
  }, [patches, roads, pieces, ground, invalidate]);
  useEffect(() => () => patches.dispose(), [patches]);

  const lying = useMemo(() => scenery.filter(isDrawn), [scenery]);
  const handles = useMemo(() => new RoadHandles(), []);
  useLayoutEffect(() => {
    handles.roads = lying;
    handles.ground = ground;
  }, [handles, lying, ground]);
  const handlers = useMemo(() => pointing(handles, () => true, useStore.getState().clickScenery), [handles]);
  /** What is picked out, or the mouse is over, unless somebody has hold of it. */
  const marked = lying.flatMap((road): [Drawn, THREE.Material][] => {
    if (held.roads.some(({ id }) => id === road.id)) return [];
    if (road.id === selected || picked.includes(road.id)) return [[road, MAT.selectedAll]];
    return road.id === hovered ? [[road, MAT.hoverAll]] : [];
  });
  return (
    <>
      <primitive object={patches.group} />
      <primitive object={handles} {...(active ? handlers : {})} />
      {marked.map(([road, material]) => (
        <Washed key={road.id} road={road} pieces={pieces} material={material} />
      ))}
      <RoadKnobs />
      {held.roads.map((road) => (
        <Washed key={road.id} road={road} pieces={pieces} material={held.look(road)} />
      ))}
    </>
  );
}
