import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useState } from 'react';
import { expose } from '../app/debug';
import { useStore } from '../app/store';
import { CameraRig, LENS, VIEWS } from './camera/CameraRig';
import { InkPass } from './drawing/InkPass';
import { usePace } from './drawing/pacing';
import { workshop } from './drawing/workshop';
import { running } from './fleet/running';
import { TagMover } from './fleet/TagMover';
import { Trains } from './fleet/TrainView';
import { Hearing } from './Hearing';
import { PortraitStudio } from './portraits/PortraitStudio';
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

/** A frame is drawn only when something has changed. What moves by itself asks for the next one; this asks for one whenever the store changes. */
function Redraw() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => useStore.subscribe(() => invalidate()), [invalidate]);
  return null;
}

/** Before each picture, a little of the work is done on the models that are still to come. */
function Workshop() {
  useFrame(({ invalidate }) => {
    if (workshop.work()) invalidate();
  }, -4);
  return null;
}

export function Scene() {
  const pointerLeft = useStore((s) => s.pointerLeft);
  const fineness = usePace((s) => s.fineness);
  const [drawn, setDrawn] = useState(false);
  return (
    <>
      <Canvas
        className="scene"
        data-drawn={drawn || undefined}
        frameloop="demand"
        flat
        shadows="percentage"
        // all that ever gets on to the canvas is one finished picture
        gl={{ antialias: false, alpha: false, depth: false, stencil: false }}
        // the screen's own pixels, or fewer if the computer cannot keep up
        dpr={[0.5, fineness]}
        camera={{ ...LENS, far: 60000, position: VIEWS.angled }}
        onCreated={({ get }) => expose({ three: get, running, usePace })}
        onPointerLeave={pointerLeft}
      >
        <Workshop />
        <Light />
        <Table />
        <SizeHandles />
        <Tracks />
        <Scenery />
        <Crossings />
        <Signals />
        <BuildLayer />
        <BrushLayer />
        <Shown />
        <Trains />
        <CameraRig />
        <TagMover />
        <SymbolMover />
        <PinMover />
        <Hearing />
        {drawn && <PortraitStudio />}
        <Redraw />
        <InkPass onDrawn={() => setDrawn(true)} />
      </Canvas>
      {!drawn && <p className="laying">正在摆桌子……</p>}
    </>
  );
}
