import { useStore } from '../../app/store';
import { LayoutMap } from './LayoutMap';
import { useSamples } from './plans';

/** The layouts that come with the app, each with a plan of it. The first time they come one after the other. */
export function Samples() {
  const loadSample = useStore((s) => s.loadSample);
  return (
    <div className="cards">
      {useSamples().map(({ sample, plan: { map, pieces, trains } }) => (
        <button key={sample.id} className="card" onClick={() => loadSample(sample.id)}>
          <LayoutMap map={map} trains={trains} />
          <span className="card-name">{sample.name}</span>
          <span className="card-line">
            {trains.map(({ name, colour }, i) => (
              <span key={i} className="card-train">
                <i className="swatch" style={{ background: colour }} />
                {name}
              </span>
            ))}
            <span className="card-train">轨道 {pieces} 块</span>
          </span>
          <span className="card-about">{sample.about}</span>
        </button>
      ))}
    </div>
  );
}
