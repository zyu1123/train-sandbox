import { useStore } from '../app/store';
import { Scene } from '../scene/Scene';
import { Admiring } from './Admiring';
import { Controller } from './Controller';
import { HintBar } from './HintBar';
import { InkFilters } from './InkFilters';
import { DropFiles } from './layouts/DropFiles';
import { Layouts } from './layouts/Layouts';
import { Ledger } from './ledger/Ledger';
import { Pins } from './ledger/Pins';
import { Monitor } from './monitor/Monitor';
import { OwnModels } from './own/OwnModels';
import { PartsBox } from './parts/PartsBox';
import { TrainShed } from './shed/TrainShed';
import { SignalSymbols } from './SignalSymbols';
import { Measures, TableSize } from './TableSize';
import { Toast } from './Toast';
import { TopBar } from './TopBar';
import { TrainNumbers } from './TrainNumbers';
import { Zoom } from './Zoom';
import { useKeyboard } from './useKeyboard';

/** Everything that lies over the table and round it. */
function Panels() {
  const building = useStore((s) => s.mode === 'build');
  const drawer = useStore((s) => s.drawer);
  return (
    <>
      <SignalSymbols />
      <TrainNumbers />
      {(drawer === 'list' || drawer === 'check') && <Pins />}
      {drawer === 'size' && <Measures />}
      <TopBar />
      <Zoom />
      {building && !drawer && <PartsBox />}
      <div className="desk">
        <Controller />
        {(!drawer || drawer === 'size') && <HintBar />}
      </div>
      {drawer === 'shed' && <TrainShed />}
      {drawer === 'own' && <OwnModels />}
      {(drawer === 'mine' || drawer === 'samples') && <Layouts />}
      {(drawer === 'list' || drawer === 'check') && <Ledger />}
      {drawer === 'size' && <TableSize />}
      <Toast />
    </>
  );
}

export function App() {
  const building = useStore((s) => s.mode === 'build');
  const drawer = useStore((s) => s.drawer);
  const admiring = useStore((s) => s.admiring);
  // the mouse is over something in the scene that a click would act on
  const pointing = useStore((s) => s.hovered !== null);
  useKeyboard();
  return (
    <div className="app" data-pointing={pointing || undefined} data-building={building || undefined} data-drawer={drawer ?? undefined}>
      <InkFilters />
      <Scene />
      {admiring ? <Admiring /> : <Panels />}
      <Monitor />
      <DropFiles />
    </div>
  );
}
