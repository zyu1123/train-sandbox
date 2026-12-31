import { useStore } from '../../app/store';
import { t } from '../../lang';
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
          <span className="card-name">{t(sample.name)}</span>
          <span className="card-line">
            {trains.map(({ name, colour }, i) => (
              <span key={i} className="card-train">
                <i className="swatch" style={{ background: colour }} />
                {name}
              </span>
            ))}
            <span className="card-train">{t('轨道 {n} 块', { n: pieces })}</span>
          </span>
          <span className="card-about">{t(sample.about)}</span>
        </button>
      ))}
    </div>
  );
}
