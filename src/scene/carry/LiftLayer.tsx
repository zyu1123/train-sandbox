import { useFrame, useThree } from '@react-three/fiber';
import { useCallback, useEffect } from 'react';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { liftedNow, useStore } from '../../app/store';
import { trainAcross } from '../../app/store/aloft';
import { CLICK_SLOP } from '../crowds';
import { presses } from '../presses';
import { pointedAt } from '../sight';
import { Aloft } from './Aloft';

/** So many milliseconds something has to be pressed before it comes off the table. */
const LONG = 380;
/** What the camera does while nobody moves it with the mouse. */
const NOTHING: OrbitControls['state'] = -1;

/** The element that has the mouse for the scene. */
export const usePage = (): HTMLElement => useThree((s) => (s.events.connected as HTMLElement | undefined) ?? s.gl.domElement);

/** Something has been pressed so `high` above the table, and is to be picked up by the spot that the mouse is over. Returns whether it has come off. */
export function useGrasp(): (id: string, high: number) => boolean {
  const get = useThree((s) => s.get);
  return useCallback((id, high) => {
    const { camera, pointer, raycaster, size, controls } = get();
    raycaster.setFromCamera(pointer, camera);
    const at = pointedAt(raycaster.ray, camera, size.height);
    if (!at || !useStore.getState().lift(id, at, high)) return false;
    presses.spend();
    // the same button has the camera slide the table, which it does not go on with
    if (controls) (controls as OrbitControls).state = NOTHING;
    return true;
  }, [get]);
}

/** Nothing is in hand. Whatever is pressed for a while without the mouse going anywhere comes off the table. */
function Waiting() {
  const grasp = useGrasp();
  useEffect(() => {
    let timer = 0;
    let [x, y] = [0, 0];
    const callOff = (): void => window.clearTimeout(timer);
    const leave = presses.take((id, e) => {
      callOff();
      if (id === null || e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey) return;
      [x, y] = [e.clientX, e.clientY];
      const high = e.point.y;
      timer = window.setTimeout(() => grasp(id, high), LONG);
    });
    const ended = new AbortController();
    const { signal } = ended;
    window.addEventListener('pointermove', (e) => Math.hypot(e.clientX - x, e.clientY - y) > CLICK_SLOP && callOff(), { signal });
    for (const name of ['pointerup', 'pointercancel', 'wheel', 'blur']) window.addEventListener(name, callOff, { signal });
    return () => {
      callOff();
      leave();
      ended.abort();
    };
  }, [grasp]);
  return null;
}

/** Something has come off the table. It goes where the mouse goes, and is put down where the button is let go. */
function Following() {
  const page = usePage();
  useEffect(() => {
    const { putDown } = useStore.getState();
    const before = page.style.cursor;
    page.style.cursor = 'grabbing';
    const ended = new AbortController();
    const { signal } = ended;
    // over a panel it is not over the table
    const letGo = ({ clientX, clientY }: PointerEvent): void => putDown(page.contains(document.elementFromPoint(clientX, clientY)));
    window.addEventListener('pointerup', letGo, { signal, capture: true });
    window.addEventListener('pointermove', (e) => !(e.buttons & 1) && letGo(e), { signal, capture: true });
    for (const name of ['pointercancel', 'blur']) window.addEventListener(name, () => putDown(false), { signal });
    return () => {
      page.style.cursor = before;
      ended.abort();
    };
  }, [page]);

  // a train has run on to it, or off it
  useFrame(() => {
    const { tool, putDown } = useStore.getState();
    if (tool.type === 'lift' && trainAcross(tool.picked) !== null) putDown(false);
  }, -2.5);
  return null;
}

/** Whoever builds takes hold of something that lies on the table, and puts it down somewhere else on it. */
export function LiftLayer() {
  const waiting = useStore((s) => s.mode === 'build' && s.tool.type === 'select' && s.drawer !== 'size' && !s.admiring);
  const lifted = useStore((s) => !!liftedNow(s));
  return (
    <>
      {waiting && <Waiting />}
      {lifted && <Following />}
      <Aloft />
    </>
  );
}
