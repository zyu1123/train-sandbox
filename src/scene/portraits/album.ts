import { useEffect, useSyncExternalStore } from 'react';
import type * as THREE from 'three';
import { gauges } from '../../app/gauges';

/** The pictures that have been taken for the shed and for the parts box, and those that somebody is waiting for. */

/** What stands before the camera. */
export interface Sitting {
  model: THREE.Object3D;
  /** The spots that have to be in the picture. */
  corners: THREE.Vector3[];
  /** Which way the camera stands from it. */
  from: THREE.Vector3;
  /** Put it away again. */
  clear(): void;
}

/** There is more to do, or nothing until something has been brought. */
export type Pause = 'waiting' | undefined;

/** A picture to be taken. */
export interface Shot {
  /** Its size in CSS pixels. */
  size: readonly [width: number, height: number];
  /** Get everything ready. That takes longer than a frame may, so it is done a little at a time, or somebody else does it and it says that it is waiting. */
  sit(): Generator<Pause, Sitting>;
}

interface Picture {
  /** For <img>. */
  address: string;
  bytes: number;
}

/** Bytes that pictures may take up that nobody is looking at. That is room for all the scenery and all the trains; but a goods train has another one with every load that somebody makes up. */
const SPARE = 16e6;

/** The pictures taken so far, the longest unused first. */
const taken = new Map<string, Picture>();
/** How many places on the page show each of them. */
const shown = new Map<string, number>();
gauges.stores.portraits = () => [...taken].map(([name, { bytes }]) => ({ bytes, idle: !shown.has(name) }));
const wanted = new Map<string, Shot>();
const watchers = new Set<() => void>();
/** Called when there is something to do in the studio. */
let ring: () => void = () => undefined;

const watch = (changed: () => void): (() => void) => {
  watchers.add(changed);
  return () => watchers.delete(changed);
};

/** Somebody has begun to look at a picture, or has stopped. */
function look(name: string, more: 1 | -1): void {
  const now = (shown.get(name) ?? 0) + more;
  if (now) shown.set(name, now);
  else shown.delete(name);
  const picture = taken.get(name);
  if (!picture) return;
  taken.delete(name);
  taken.set(name, picture);
}

/** Throw away the oldest pictures that nobody looks at, as far as they are too many. */
function clearOut(): void {
  let bytes = 0;
  for (const [name, picture] of [...taken].reverse()) {
    if (shown.has(name)) continue;
    bytes += picture.bytes;
    if (bytes <= SPARE) continue;
    taken.delete(name);
    URL.revokeObjectURL(picture.address);
  }
}

/** The picture of this name, or null while it is being taken. `shot` says how that is done, and is only asked if it has to be. */
export function usePicture(name: string, shot: () => Shot): string | null {
  const picture = useSyncExternalStore(watch, () => taken.get(name)?.address ?? null);
  useEffect(() => {
    look(name, 1);
    return () => look(name, -1);
  }, [name]);
  useEffect(() => {
    if (taken.has(name)) return;
    const asked = shot();
    wanted.set(name, asked);
    ring();
    return () => {
      // nobody is looking any more, unless it is already in the camera
      if (wanted.get(name) === asked) wanted.delete(name);
    };
    // the name says all there is to know about the shot
  }, [name]);
  return picture;
}

/** What the studio does with it. */
export const album = {
  /** Say what is to be done when there is work, or null when nobody is there to do it. */
  onRing(call: (() => void) | null): void {
    ring = call ?? (() => undefined);
    if (call && wanted.size) call();
  },
  /** Whether anybody is waiting for a picture. */
  get waiting(): boolean {
    return wanted.size > 0;
  },
  /** The next picture that somebody is waiting for. */
  next(): [name: string, shot: Shot] | null {
    const first = wanted.entries().next().value ?? null;
    if (first) wanted.delete(first[0]);
    return first;
  },
  add(name: string, picture: Blob): void {
    taken.set(name, { address: URL.createObjectURL(picture), bytes: picture.size });
    clearOut();
    for (const changed of watchers) changed();
  },
};
