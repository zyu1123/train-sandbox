import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import type * as THREE from 'three';
import { gauges } from '../../app/gauges';
import { useAir } from '../../app/air';
import { useTaste } from '../../app/taste';
import { InkRenderer } from './draughtsman';
import { cardName, usePace } from './pacing';
import { GRADES, SETTLED, type Step } from './quality';
import { Stopwatch } from './stopwatch';
import { weather as sky } from './fall';
import { AIR } from './air';
import { roofs } from './roofs';
import { useStore } from '../../app/store';
import { roofsOf } from '../../core/terrain/roofed';

/** Draws the scene in pen and wash, as finely as the pace has it. `onDrawn` is called after the first picture. */
export function InkPass({ onDrawn }: { onDrawn: () => void }) {
  const get = useThree((s) => s.get);
  const gl = useThree((s) => s.gl);
  const ink = useMemo(() => new InkRenderer(), []);
  const watch = useMemo(() => new Stopwatch<Step>(gl.getContext() as WebGL2RenderingContext), [gl]);
  const pace = usePace((s) => s.pace);
  const stage = useRef<'preparing' | 'ready' | 'drawn'>('preparing');

  useEffect(() => {
    let left = false;
    const { scene, camera, invalidate } = get();
    void ink.prepare(gl, scene, camera).then(() => {
      if (left) return;
      stage.current = 'ready';
      invalidate();
    });
    return () => {
      left = true;
      stage.current = 'preparing';
      ink.dispose();
    };
  }, [get, gl, ink]);

  // What is drawn for the graphics card once is kept nowhere else. Should the
  // card ever lose it, as it does when its driver is renewed, the page begins
  // anew: what is on the table has been put down long before.
  useEffect(() => {
    const again = (): void => location.reload();
    gl.domElement.addEventListener('webglcontextrestored', again);
    return () => gl.domElement.removeEventListener('webglcontextrestored', again);
  }, [gl]);

  useEffect(() => {
    const { memory } = gl.info;
    gauges.drawn = () => ({ calls: ink.calls, triangles: ink.triangles, ...ink.size, geometries: memory.geometries, textures: memory.textures });
    gauges.card = () => cardName(gl.getContext());
    return () => {
      gauges.drawn = gauges.card = null;
    };
  }, [gl, ink]);

  const lighting = useTaste((s) => s.lighting);
  const weather = useAir((s) => s.weather);
  useEffect(() => {
    ink.light = lighting;
    ink.weather = weather;
    get().invalidate();
  }, [get, ink, lighting, weather]);
  // between two pictures only what falls goes on
  useEffect(() => () => void (sky.drip = null), []);

  const settling = useRef(0);
  useEffect(() => () => window.clearTimeout(settling.current), []);

  // a frame callback with a priority takes over the drawing from React Three Fiber
  useFrame(({ scene, camera, controls, size, invalidate }, dt) => {
    if (stage.current !== 'drawn') pace.excuse();
    if (stage.current === 'preparing') return;
    const { step } = pace;
    if (ink.drift(dt)) invalidate();
    if (ink.isFalling || AIR.uSeason.value.w) roofs.list = roofsOf(useStore.getState().layout);
    sky.drip = ink.isFalling ? () => ink.drip(gl) : null;
    for (const [time, before] of watch.read()) if (before === step) pace.took(time);
    const target = (controls as unknown as { target: THREE.Vector3 } | null)?.target;
    const focus = target ? camera.position.distanceTo(target) : 1500;
    watch.time(step, () => ink.render(gl, scene, camera as THREE.PerspectiveCamera, focus, size, { fineness: step.fineness, speck: GRADES[step.grade].speck }));
    pace.weigh(ink.lasting);
    if (ink.isMakeshift) {
      window.clearTimeout(settling.current);
      settling.current = window.setTimeout(invalidate, SETTLED);
    }
    if (stage.current === 'drawn') return;
    stage.current = 'drawn';
    onDrawn();
  }, 1);
  return null;
}
