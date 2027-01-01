import { useMemo } from 'react';
import * as THREE from 'three';
import { useOwn } from '../../app/own/known';
import { canPick, tableSeen, useStore } from '../../app/store';
import { type SceneryItem, isSignal } from '../../core/layout';
import { isDrawn } from '../../core/roads/drawn';
import { getSceneryDef } from '../../core/scenery';
import { isOwn } from '../../core/scenery/own';
import type { Ground } from '../../core/terrain/ground';
import { pointing, useCrowd } from '../crowds';
import { solidMesh } from '../drawing/build';
import type { Placed } from '../drawing/crowd';
import { MAT } from '../drawing/look';
import { plateOf } from '../shown/marks';
import { useGround } from '../terrain/useGround';
import { type Look, sceneryLook, wholeLook } from './looks';

const placed = new WeakMap<SceneryItem, Placed>();

/** An item as it stands on the ground. It is the same object as long as it stands there and looks like that. */
function placedOn(ground: Ground, item: SceneryItem): Placed {
  const { id, kind, pose } = item;
  const z = ground.standing(item);
  const above = ground.under(pose);
  let known = placed.get(item);
  // a mast has another stand when the ground goes away from under it
  if (known?.pose.z !== z || ((isOwn(kind) || getSceneryDef(kind).trackside?.hangs) && known.model !== sceneryLook(item, above).model)) {
    placed.set(item, (known = { id, pose: z === pose.z ? pose : { ...pose, z }, ...sceneryLook(item, above) }));
  }
  return known;
}

/** A wash over all of something that looks like this. */
function Washed({ look: { model, fit }, material }: { look: Look; material: THREE.Material }) {
  const { geometry } = model;
  const mesh = useMemo(() => {
    const all = new THREE.Mesh(geometry, material);
    if (fit) all.applyMatrix4(fit);
    return all;
  }, [geometry, fit, material]);
  return <primitive object={mesh} />;
}

/** A wash over an item that is picked out, and over the ground that it stands on. Roads that are drawn have one of their own. */
function Marked({ id, over, under }: { id: string | null; over: THREE.Material; under: THREE.Material }) {
  const item = useStore((s) => (id ? tableSeen(s).layout.scenery.find((i) => i.id === id && !isDrawn(i)) : undefined));
  const ground = useGround();
  const look = useMemo(() => item && sceneryLook(item, ground.under(item.pose)), [item, ground]);
  if (!item || !look) return null;
  const { x, y, h } = item.pose;
  const z = ground.standing(item);
  return (
    <group position={[x, z, -y]} rotation-y={h}>
      <Washed look={look} material={over} />
      <mesh geometry={plateOf(item.kind)} material={under} />
    </group>
  );
}

/** The piece of scenery being held, shown where a click would put it. */
function HeldItem() {
  const prop = useStore((s) => (s.prop && isDrawn(s.prop.item) ? null : s.prop));
  const ground = useGround();
  const look = prop && wholeLook(prop.item, ground.under(prop.item.pose));
  // something else may stand in for it until it has been read, if it has a file of its own
  const geometry = look?.model.geometry;
  const mesh = useMemo(() => {
    if (!geometry) return null;
    const solid = solidMesh(geometry, look.model.material);
    if (look.fit) solid.applyMatrix4(look.fit);
    return solid;
  }, [geometry]);
  if (!prop || !mesh) return null;
  const material = prop.blocked ? MAT.plateBlocked : prop.snapped ? MAT.plateSnapped : MAT.plateFree;
  const { x, y, h } = prop.item.pose;
  const z = ground.wouldStand(prop.item);
  return (
    <group position={[x, z, -y]} rotation-y={h}>
      <primitive object={mesh} />
      {look && prop.blocked && <Washed look={look} material={MAT.blockedAll} />}
      <mesh geometry={plateOf(prop.item.kind)} material={material} />
    </group>
  );
}

/** Everything on the table that is not track. The signals are in signals/, but for what is drawn of anything that is picked out or in hand, and roads that are drawn from spot to spot in roads/. */
export function Scenery() {
  const items = useStore((s) => tableSeen(s).layout.scenery);
  const selected = useStore((s) => s.selected);
  const hovered = useStore((s) => s.hovered);
  // scenery can be picked out only by somebody who builds and has nothing else in hand
  const active = useStore((s) => canPick(s) && s.drawer !== 'size');

  const ground = useGround();
  // what somebody has brought along looks different when they have changed it
  const brought = useOwn((s) => s.all);
  const crowd = useCrowd(useMemo(() => items.filter((item) => !isSignal(item) && !isDrawn(item) && !ground.covers(item)).map((item) => placedOn(ground, item)), [items, ground, brought]));
  const handlers = useMemo(() => pointing(crowd, () => true, useStore.getState().clickScenery), [crowd]);

  return (
    <>
      <primitive object={crowd.group} {...(active ? handlers : {})} />
      <Marked id={selected} over={MAT.selectedAll} under={MAT.selected} />
      <Marked id={hovered === selected ? null : hovered} over={MAT.hoverAll} under={MAT.hover} />
      <HeldItem />
    </>
  );
}
