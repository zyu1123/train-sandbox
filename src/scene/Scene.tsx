import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useState } from 'react';
import { expose } from '../app/debug';
import { useAir } from '../app/air';
import { useStore } from '../app/store';
import { t } from '../lang';
import { AirMover } from './Air';
import { CameraRig, LENS, VIEWS } from './camera/CameraRig';
import { AreaLayer } from './carry/AreaLayer';
import { CarryLayer } from './carry/CarryLayer';
import { LiftLayer } from './carry/LiftLayer';
import { Clockwork } from './Clockwork';
import { AIR } from './drawing/air';
import { InkPass } from './drawing/InkPass';
import { lamplight } from './drawing/lamplight';
import { usePace } from './drawing/pacing';
import { GRADES } from './drawing/quality';
import { sheets } from './drawing/sheets';
import { workshop } from './drawing/workshop';
import { Falling } from './Falling';
import { running } from './fleet/running';
import { Joints } from './fleet/Joints';
import { TagMover } from './fleet/TagMover';
import { Trains } from './fleet/TrainView';
import { Hearing } from './Hearing';
import { PortraitStudio } from './portraits/PortraitStudio';
import { Roads } from './roads/Roads';
import { Crossings } from './scenery/Crossings';
import { Scenery } from './scenery/Scenery';
import { Signals } from './signals/Signals';
import { SymbolMover } from './signals/SymbolMover';
import { PinMover } from './shown/PinMover';
import { Shown } from './shown/Shown';
import { SizeHandles } from './SizeHandles';
import { Light, Table } from './Table';
import { BrushLayer } from './terrain/BrushLayer';
import { BuildLayer } from './track/BuildLayer';
import { Tracks } from './track/Tracks';
import { Turntables } from './track/Turntables';

/** There is a new picture only when something has changed. What moves by itself asks for the next one; this asks for one whenever the store changes. */
function Redraw() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(
    () =>
      useStore.subscribe((now, before) => {
        if (now.origin?.id !== before.origin?.id) usePace.getState().renew();
        invalidate();
      }),
    [invalidate],
  );
  return null;
}

/** Whoever only looks at the table has the mouse for the camera, which does not ask what it is over. */
function Untouched() {
  const admiring = useStore((s) => s.admiring);
  const setEvents = useThree((s) => s.setEvents);
  useEffect(() => setEvents({ enabled: !admiring }), [admiring, setEvents]);
  return null;
}

/** Before each picture, a little of the work is done on the models that are still to come, and then on what is drawn on them. */
function Workshop() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    sheets.onWanted = workshop.onRing = invalidate;
    return () => {
      sheets.onWanted = workshop.onRing = null;
    };
  }, [invalidate]);
  useFrame(({ gl }) => {
    const { pace } = usePace.getState();
    if (workshop.busy || sheets.wanted) pace.excuse();
    if (workshop.work() || sheets.draw()) invalidate();
    sheets.finest = GRADES[pace.step.grade].drawings;
    sheets.settle(gl);
  }, -4);
  return null;
}

export function Scene() {
  const pointerLeft = useStore((s) => s.pointerLeft);
  const fineness = usePace((s) => s.step.fineness);
  const [drawn, setDrawn] = useState(false);
  return (
    <>
      <Canvas
        className="scene"
        data-drawn={drawn || undefined}
        // the clockwork inside says when there is a new picture
        frameloop="never"
        flat
        shadows="percentage"
        // all that ever gets on to the canvas is one finished picture
        gl={{ antialias: false, alpha: false, depth: false, stencil: false }}
        // the screen's own pixels, or fewer if the computer cannot keep up
        dpr={[0.5, fineness]}
        camera={{ ...LENS, far: 60000, position: VIEWS.angled }}
        onCreated={({ get }) => expose({ three: get, running, usePace, AIR, lamplight, useAir })}
        onPointerLeave={pointerLeft}
      >
        <Clockwork>
          <Workshop />
          <Light />
          <AirMover />
          <Falling />
          <Table />
          <SizeHandles />
          <Tracks />
          <Turntables />
          <Scenery />
          <Roads />
          <Crossings />
          <Signals />
          <BuildLayer />
          <BrushLayer />
          <CarryLayer />
          <AreaLayer />
          <LiftLayer />
          <Shown />
          <Trains />
          <CameraRig />
          <Joints />
          <TagMover />
          <SymbolMover />
          <PinMover />
          <Hearing />
          {drawn && <PortraitStudio />}
          <Redraw />
          <Untouched />
          <InkPass onDrawn={() => setDrawn(true)} />
        </Clockwork>
      </Canvas>
      {!drawn && <p className="laying">{t('正在摆桌子……')}</p>}
    </>
  );
}
