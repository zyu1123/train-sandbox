import { useMemo } from 'react';
import * as THREE from 'three';
import { useStore } from '../../app/store';
import { type SceneryItem, isSignal } from '../../core/layout';
import { getSceneryDef } from '../../core/scenery';
import type { Ground } from '../../core/terrain/ground';
import { pointing, useCrowd } from '../crowds';
import { once, solidMesh } from '../drawing/build';
import type { Placed } from '../drawing/crowd';
import { MAT } from '../drawing/look';
import { useGround } from '../terrain/useGround';
import { type Look, sceneryLook, wholeLook } from './looks';

const placed = new WeakMap<SceneryItem, Placed>();

/** An item as it stands on the ground. It is the same object as long as it stands there. */
function placedOn(ground: Ground, item: SceneryItem): Placed {
  const z = ground.standing(item);
  let known = placed.get(item);
  if (known?.pose.z !== z) placed.set(item, (known = { id: item.id, pose: z === item.pose.z ? item.pose : { ...item.pose, z }, ...sceneryLook(item) }));
  return known;
}

/** A flat patch a little larger than the ground an item covers. */
function plateGeometry(kind: string): THREE.BufferGeometry {
  return once(`plate:${kind}`, () => {
    const fp = getSceneryDef(kind).footprint;
    return fp.shape === 'circle' ? new THREE.CircleGeometry(fp.r + 7, 28) : new THREE.PlaneGeometry(fp.w + 6, fp.d + 6);
  });
}

function Plate({ kind, material }: { kind: string; material: THREE.Material }) {
  return <mesh geometry={plateGeometry(kind)} material={material} position-y={0.35} rotation-x={-Math.PI / 2} />;
}

/** A wash over all of something that looks like this. */
function Washed({ look: { model, fit }, material }: { look: Look; material: THREE.Material }) {
  const mesh = useMemo(() => {
    const all = new THREE.Mesh(model.geometry, material);
    if (fit) all.applyMatrix4(fit);
    return all;
  }, [model, fit, material]);
  return <primitive object={mesh} />;
}

/** A wash over an item that is picked out, and over the ground that it stands on. */
function Marked({ id, over, under }: { id: string | null; over: THREE.Material; under: THREE.Material }) {
  const item = useStore((s) => (id ? s.layout.scenery.find((i) => i.id === id) : undefined));
  const ground = useGround();
  const look = useMemo(() => item && sceneryLook(item, ground.under(item.pose)), [item, ground]);
  if (!item || !look) return null;
  const { x, y, h } = item.pose;
  const z = ground.standing(item);
  return (
    <group position={[x, z, -y]} rotation-y={h}>
      <Washed look={look} material={over} />
      <Plate kind={item.kind} material={under} />
    </group>
  );
}

/** The piece of scenery being held, shown where a click would put it. */
function HeldItem() {
  const prop = useStore((s) => s.prop);
  const ground = useGround();
  const look = prop && wholeLook(prop.item, ground.under(prop.item.pose));
  const model = look?.model;
  const mesh = useMemo(() => {
    if (!model) return null;
    const solid = solidMesh(model.geometry, model.material);
    if (look.fit) solid.applyMatrix4(look.fit);
    return solid;
  }, [model]);
  if (!prop || !mesh) return null;
  const material = prop.blocked ? MAT.plateBlocked : prop.snapped ? MAT.plateSnapped : MAT.plateFree;
  const { x, y, h } = prop.item.pose;
  const z = ground.wouldStand(prop.item);
  return (
    <group position={[x, z, -y]} rotation-y={h}>
      <primitive object={mesh} />
      {look && prop.blocked && <Washed look={look} material={MAT.blockedAll} />}
      <Plate kind={prop.item.kind} material={material} />
    </group>
  );
}

/** Everything on the table that is not track. The signals are in signals/, but for what is drawn of anything that is picked out or in hand. */
export function Scenery() {
  const items = useStore((s) => s.layout.scenery);
  const selected = useStore((s) => s.selected);
  const hovered = useStore((s) => s.hovered);
  // scenery can be picked up only while building with nothing in hand
  const active = useStore((s) => s.mode === 'build' && s.tool.type === 'select' && s.drawer !== 'size');

  const ground = useGround();
  const crowd = useCrowd(useMemo(() => items.filter((item) => !isSignal(item) && !ground.covers(item)).map((item) => placedOn(ground, item)), [items, ground]));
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
