import { useTaste } from '../app/taste';
import { usePace } from '../scene/drawing/pacing';
import { CHOICES, type Choice } from '../scene/drawing/quality';
import { Slip } from './Slip';
import { QUALITIES } from './labels';

const ABOUT: Record<Choice, string> = {
  auto: '按电脑快慢自己调',
  smooth: '每秒 30 帧，画得粗一点，电脑省力',
  balanced: '每秒 60 帧，线条和阴影稍微粗一点',
  fine: '线条阴影都最细，吃力时先减帧数',
};

/** How finely everything is drawn: as whoever plays wants it, or as the computer can do it. */
function Quality() {
  const choice = usePace((s) => s.choice);
  const grade = usePace((s) => s.step.grade);
  const choose = usePace((s) => s.choose);
  return (
    <section className="setting">
      <h3>画质</h3>
      <div className="segmented wide" role="group" aria-label="画质">
        {CHOICES.map((one) => (
          <button key={one} aria-pressed={one === choice} title={ABOUT[one]} onClick={() => one === choice || choose(one)}>
            {QUALITIES[one]}
          </button>
        ))}
      </div>
      <p>
        {ABOUT[choice]}
        {choice === 'auto' && `，现在是${QUALITIES[grade]}`}
      </p>
    </section>
  );
}

/** Whether it can be told from afar which way the points are set. */
function Points() {
  const bold = useTaste((s) => s.boldPoints);
  const setBold = useTaste((s) => s.setBoldPoints);
  return (
    <section className="setting">
      <h3>醒目的道岔指示</h3>
      <div className="segmented wide" role="group" aria-label="醒目的道岔指示">
        <button aria-pressed={bold} onClick={() => setBold(true)}>
          打开
        </button>
        <button aria-pressed={!bold} onClick={() => setBold(false)}>
          关闭
        </button>
      </div>
      <p>{bold ? '粗线是道岔现在通的方向，绿色直行，黄色拐弯，缩远了也看得清' : '铁轨中间只留一条细线，走近了才看得清'}</p>
    </section>
  );
}

/** What can be had another way, and is kept for the next time. */
export function Settings() {
  return (
    <Slip name="设置" title="画质、道岔指示">
      <Quality />
      <Points />
    </Slip>
  );
}
